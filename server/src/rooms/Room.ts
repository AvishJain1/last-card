import {
  applyAction,
  createGame,
  DEFAULT_ROOM_SETTINGS,
  type Action,
  type ActionResult,
  type GameEvent,
  type GameState,
  type PlayerId,
  type RoomSettings,
  type RoomStatus,
  type RoomView,
} from '@last-card/shared';
import { createPlayerId, createSessionToken, hashSessionToken } from './sessions';

export interface RoomPlayer {
  id: PlayerId;
  name: string;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  /** sha256 of the session token; null for bots. */
  sessionTokenHash: string | null;
  socketId: string | null;
  disconnectedAt: number | null;
}

/**
 * One room: its players, settings and (from M3) the game. It knows nothing
 * about sockets beyond remembering each player's socket id.
 */
export class Room {
  status: RoomStatus = 'lobby';
  players: RoomPlayer[] = [];
  settings: RoomSettings = { ...DEFAULT_ROOM_SETTINGS };
  game: GameState | null = null;
  readonly createdAt: number;
  lastActivityAt: number;
  private botCounter = 0;

  constructor(
    readonly code: string,
    now = Date.now(),
  ) {
    this.createdAt = now;
    this.lastActivityAt = now;
  }

  get isFull() {
    return this.players.length >= this.settings.maxPlayers;
  }

  get host(): RoomPlayer | undefined {
    return this.players.find((p) => p.isHost);
  }

  get humans(): RoomPlayer[] {
    return this.players.filter((p) => !p.isBot);
  }

  getPlayer(id: PlayerId): RoomPlayer | undefined {
    return this.players.find((p) => p.id === id);
  }

  findBySessionToken(token: string): RoomPlayer | undefined {
    const hash = hashSessionToken(token);
    return this.players.find((p) => p.sessionTokenHash === hash);
  }

  /** Adds a human player. The first human becomes host. Returns their secret token. */
  addHuman(name: string, socketId: string): { player: RoomPlayer; sessionToken: string } {
    const sessionToken = createSessionToken();
    const player: RoomPlayer = {
      id: createPlayerId(),
      name: this.uniqueName(name),
      isBot: false,
      isHost: !this.host,
      connected: true,
      sessionTokenHash: hashSessionToken(sessionToken),
      socketId,
      disconnectedAt: null,
    };
    this.players.push(player);
    this.touch();
    return { player, sessionToken };
  }

  addBot(): RoomPlayer {
    this.botCounter += 1;
    const bot: RoomPlayer = {
      id: createPlayerId(),
      name: this.uniqueName(`Bot ${this.botCounter}`),
      isBot: true,
      isHost: false,
      connected: true,
      sessionTokenHash: null,
      socketId: null,
      disconnectedAt: null,
    };
    this.players.push(bot);
    this.touch();
    return bot;
  }

  /**
   * A player leaves for good. In the lobby their seat is removed; during a
   * game a bot takes over the seat so the game can go on. Host passes to the
   * next human, if any.
   */
  removePlayer(id: PlayerId) {
    const player = this.getPlayer(id);
    if (!player) return;
    if (this.status === 'lobby') {
      this.players = this.players.filter((p) => p.id !== id);
    } else {
      Object.assign(player, {
        isBot: true,
        name: `${player.name} (bot)`,
        sessionTokenHash: null,
        socketId: null,
        connected: true,
      });
    }
    if (player.isHost) {
      player.isHost = false;
      const nextHost = this.players.find((p) => !p.isBot && p.id !== id);
      if (nextHost) nextHost.isHost = true;
    }
    this.touch();
  }

  /** Deals a new game for everyone seated (also used for rematches). */
  startGame(seed: number): GameEvent[] {
    const { state, events } = createGame(
      this.players.map((p) => p.id),
      { seed },
    );
    this.game = state;
    this.status = 'playing';
    this.touch();
    return events;
  }

  /** Runs one move through the engine. The room only changes if the move is legal. */
  applyAction(playerId: PlayerId, action: Action): ActionResult {
    if (!this.game) return { ok: false, error: 'NOT_IN_GAME' };
    const result = applyAction(this.game, playerId, action);
    if (result.ok) {
      this.game = result.state;
      if (result.state.phase === 'finished') this.status = 'finished';
      this.touch();
    }
    return result;
  }

  markConnected(player: RoomPlayer, socketId: string) {
    player.socketId = socketId;
    player.connected = true;
    player.disconnectedAt = null;
    this.touch();
  }

  markDisconnected(player: RoomPlayer, now = Date.now()) {
    player.socketId = null;
    player.connected = false;
    player.disconnectedAt = now;
    this.touch(now);
  }

  toView(youId: PlayerId): RoomView {
    return {
      code: this.code,
      status: this.status,
      players: this.players.map(({ id, name, isBot, isHost, connected }) => ({
        id,
        name,
        isBot,
        isHost,
        connected,
      })),
      settings: { ...this.settings },
      youId,
    };
  }

  touch(now = Date.now()) {
    this.lastActivityAt = now;
  }

  /** "Sam" → "Sam (2)" if a "Sam" is already seated. */
  private uniqueName(name: string): string {
    const taken = new Set(this.players.map((p) => p.name.toLowerCase()));
    if (!taken.has(name.toLowerCase())) return name;
    for (let n = 2; ; n++) {
      const candidate = `${name} (${n})`;
      if (!taken.has(candidate.toLowerCase())) return candidate;
    }
  }
}
