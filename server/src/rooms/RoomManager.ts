import { randomInt } from 'node:crypto';
import type { Action, ErrorCode, PlayerId, RoomSettings } from '@last-card/shared';
import { generateRoomCode, normalizeRoomCode } from './codes';
import { Room, type RoomPlayer } from './Room';

export type Result<T> = ({ ok: true } & T) | { ok: false; error: ErrorCode };

interface Binding {
  code: string;
  playerId: PlayerId;
}

const fail = (error: ErrorCode) => ({ ok: false, error }) as const;

export interface RoomManagerOptions {
  /** Room code generator (tests pass a fixed sequence). */
  newCode?: () => string;
  /** Shuffle seed for each new game (tests pass a fixed one). */
  newSeed?: () => number;
}

/**
 * Owns every room and remembers which socket sits in which seat. All lobby
 * rules live here, independent of Socket.IO, so they are easy to unit test.
 */
export class RoomManager {
  private rooms = new Map<string, Room>();
  private bySocket = new Map<string, Binding>();

  private readonly newCode: () => string;
  private readonly newSeed: () => number;

  constructor(options: RoomManagerOptions = {}) {
    this.newCode = options.newCode ?? generateRoomCode;
    this.newSeed = options.newSeed ?? (() => randomInt(0, 2 ** 32));
  }

  get roomCount() {
    return this.rooms.size;
  }

  getRoom(code: string): Room | undefined {
    const normalized = normalizeRoomCode(code);
    return normalized ? this.rooms.get(normalized) : undefined;
  }

  /** The room and player a socket is bound to, if any. */
  lookup(socketId: string): { room: Room; player: RoomPlayer } | undefined {
    const binding = this.bySocket.get(socketId);
    if (!binding) return undefined;
    const room = this.rooms.get(binding.code);
    const player = room?.getPlayer(binding.playerId);
    if (!room || !player) {
      this.bySocket.delete(socketId);
      return undefined;
    }
    return { room, player };
  }

  createRoom(socketId: string, name: string) {
    if (this.lookup(socketId)) return fail('ALREADY_IN_ROOM');
    let code = this.newCode();
    for (let tries = 0; this.rooms.has(code); tries++) {
      if (tries > 50) return fail('INTERNAL_ERROR');
      code = this.newCode();
    }
    const room = new Room(code);
    this.rooms.set(code, room);
    const { player, sessionToken } = room.addHuman(name, socketId);
    this.bind(socketId, room, player);
    return { ok: true, room, player, sessionToken } as const;
  }

  joinRoom(socketId: string, code: string, name: string) {
    if (this.lookup(socketId)) return fail('ALREADY_IN_ROOM');
    const room = this.getRoom(code);
    if (!room) return fail('ROOM_NOT_FOUND');
    if (room.status !== 'lobby') return fail('GAME_IN_PROGRESS');
    if (room.isFull) return fail('ROOM_FULL');
    const { player, sessionToken } = room.addHuman(name, socketId);
    this.bind(socketId, room, player);
    return { ok: true, room, player, sessionToken } as const;
  }

  /** Re-attaches a socket to its seat using the token saved by the client. */
  rejoinRoom(socketId: string, code: string, sessionToken: string) {
    const room = this.getRoom(code);
    if (!room) return fail('ROOM_NOT_FOUND');
    const player = room.findBySessionToken(sessionToken);
    if (!player) return fail('INVALID_SESSION');

    const current = this.lookup(socketId);
    if (current && current.player.id !== player.id) return fail('ALREADY_IN_ROOM');

    // If the seat is still bound to an older socket (e.g. a second tab), that one loses it.
    const previousSocketId = player.socketId !== socketId ? player.socketId : null;
    if (previousSocketId) this.bySocket.delete(previousSocketId);

    room.markConnected(player, socketId);
    this.bind(socketId, room, player);
    return { ok: true, room, player, previousSocketId } as const;
  }

  /** The player leaves for good. Returns the room, and whether it was closed. */
  leave(socketId: string) {
    const found = this.lookup(socketId);
    if (!found) return fail('NOT_IN_ROOM');
    const { room, player } = found;
    this.bySocket.delete(socketId);
    room.removePlayer(player.id);
    const closed = room.humans.length === 0;
    if (closed) this.closeRoom(room.code);
    return { ok: true, room, closed } as const;
  }

  /** The socket dropped (refresh, network). The seat is kept for a rejoin. */
  disconnect(socketId: string): Room | undefined {
    const found = this.lookup(socketId);
    this.bySocket.delete(socketId);
    if (!found) return undefined;
    found.room.markDisconnected(found.player);
    return found.room;
  }

  addBot(socketId: string) {
    const check = this.hostInLobby(socketId);
    if (!check.ok) return check;
    if (check.room.isFull) return fail('ROOM_FULL');
    const bot = check.room.addBot();
    return { ok: true, room: check.room, bot } as const;
  }

  removeBot(socketId: string, botId: PlayerId) {
    const check = this.hostInLobby(socketId);
    if (!check.ok) return check;
    const bot = check.room.getPlayer(botId);
    if (!bot?.isBot) return fail('NOT_A_BOT');
    check.room.removePlayer(botId);
    return { ok: true, room: check.room } as const;
  }

  updateSettings(socketId: string, changes: Partial<RoomSettings>) {
    const check = this.hostInLobby(socketId);
    if (!check.ok) return check;
    const { room } = check;
    if (changes.maxPlayers !== undefined && changes.maxPlayers < room.players.length) {
      return fail('INVALID_SETTINGS');
    }
    room.settings = { ...room.settings, ...changes };
    room.touch();
    return { ok: true, room } as const;
  }

  /** Host starts the first game from the lobby. */
  startGame(socketId: string) {
    const check = this.hostInLobby(socketId);
    if (!check.ok) return check;
    if (check.room.players.length < 2) return fail('NOT_ENOUGH_PLAYERS');
    const events = check.room.startGame(this.newSeed());
    return { ok: true, room: check.room, events } as const;
  }

  /** Host deals a new game with the same seats once a game has finished. */
  rematch(socketId: string) {
    const found = this.lookup(socketId);
    if (!found) return fail('NOT_IN_ROOM');
    const { room, player } = found;
    if (!player.isHost) return fail('NOT_HOST');
    if (room.status === 'lobby') return fail('GAME_NOT_STARTED');
    if (room.status === 'playing') return fail('GAME_IN_PROGRESS');
    const events = room.startGame(this.newSeed());
    return { ok: true, room, events } as const;
  }

  /** A player's move. The engine decides whether it is legal. */
  act(socketId: string, action: Action) {
    const found = this.lookup(socketId);
    if (!found) return fail('NOT_IN_ROOM');
    const { room, player } = found;
    if (!room.game) return fail('GAME_NOT_STARTED');
    const result = room.applyAction(player.id, action);
    if (!result.ok) return fail(result.error);
    return { ok: true, room, events: result.events } as const;
  }

  closeRoom(code: string) {
    const room = this.rooms.get(code);
    if (!room) return;
    for (const player of room.players) {
      if (player.socketId) this.bySocket.delete(player.socketId);
    }
    this.rooms.delete(code);
  }

  private hostInLobby(socketId: string) {
    const found = this.lookup(socketId);
    if (!found) return fail('NOT_IN_ROOM');
    if (!found.player.isHost) return fail('NOT_HOST');
    if (found.room.status !== 'lobby') return fail('GAME_IN_PROGRESS');
    return { ok: true, ...found } as const;
  }

  private bind(socketId: string, room: Room, player: RoomPlayer) {
    this.bySocket.set(socketId, { code: room.code, playerId: player.id });
  }
}
