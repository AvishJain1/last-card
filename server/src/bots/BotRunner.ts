import { chooseBotAction, toClientView, type GameEvent } from '@last-card/shared';
import type { Room, RoomPlayer } from '../rooms/Room';
import type { RoomManager } from '../rooms/RoomManager';

export interface BotRunnerOptions {
  /** Bots wait a random time in this range before moving, so it feels human. */
  minDelayMs?: number;
  maxDelayMs?: number;
  /** A disconnected player's turn is played for them after this long offline. */
  takeoverMs?: number;
  /** Chance that a bot catches someone who forgot to call "Last Card!". */
  catchChance?: number;
  random?: () => number;
}

/** Tells everyone about a change (and lets the runner schedule the next bot move). */
export type Publish = (room: Room, events: GameEvent[]) => void;

interface RoomTimers {
  turn?: ReturnType<typeof setTimeout>;
  catch?: ReturnType<typeof setTimeout>;
}

/**
 * Plays for bots, and for humans who are offline on their turn. After every
 * change, schedule(room) works out who (if anyone) should act next and sets
 * a timer. Any newer change cancels and recomputes, so timers never act on an
 * old state. Bots pause while no human in the room is connected.
 */
export class BotRunner {
  private timers = new Map<string, RoomTimers>();
  private readonly minDelayMs: number;
  private readonly maxDelayMs: number;
  private readonly takeoverMs: number;
  private readonly catchChance: number;
  private readonly random: () => number;

  constructor(
    private readonly rooms: RoomManager,
    private readonly publish: Publish,
    options: BotRunnerOptions = {},
  ) {
    this.minDelayMs = options.minDelayMs ?? 1600;
    this.maxDelayMs = options.maxDelayMs ?? 2400;
    this.takeoverMs = options.takeoverMs ?? 15_000;
    this.catchChance = options.catchChance ?? 0.6;
    this.random = options.random ?? Math.random;
  }

  schedule(room: Room) {
    this.cancel(room.code);
    const game = room.game;
    if (!game || room.status !== 'playing' || game.phase !== 'playing') return;
    if (!room.players.some((p) => !p.isBot && p.connected)) return;

    const timers: RoomTimers = {};
    const now = Date.now();

    // Someone forgot to call "Last Card!": one bot gets a chance to catch them.
    const target = game.lastCardVulnerable;
    const catcher = target ? room.players.find((p) => p.isBot && p.id !== target) : undefined;
    if (catcher) {
      timers.catch = setTimeout(() => this.act(room, game, catcher.id), this.delay());
    }

    // The current player is a bot, or a human who has been offline long enough.
    const current = room.getPlayer(game.players[game.currentIndex]?.id ?? '');
    if (current && this.standsIn(current)) {
      const offlineFor = current.disconnectedAt === null ? 0 : now - current.disconnectedAt;
      const wait = current.isBot
        ? this.delay()
        : Math.max(this.delay(), this.takeoverMs - offlineFor);
      timers.turn = setTimeout(() => this.act(room, game, current.id), wait);
    }

    if (timers.turn || timers.catch) this.timers.set(room.code, timers);
  }

  cancel(code: string) {
    const timers = this.timers.get(code);
    if (!timers) return;
    clearTimeout(timers.turn);
    clearTimeout(timers.catch);
    this.timers.delete(code);
  }

  stop() {
    for (const code of [...this.timers.keys()]) this.cancel(code);
  }

  private standsIn(player: RoomPlayer) {
    return player.isBot || !player.connected;
  }

  private delay() {
    return this.minDelayMs + Math.floor(this.random() * (this.maxDelayMs - this.minDelayMs + 1));
  }

  private act(room: Room, scheduledFor: Room['game'], playerId: string) {
    // Ignore timers for rooms that closed or games that moved on.
    if (this.rooms.getRoom(room.code) !== room || room.game !== scheduledFor || !room.game) return;
    const action = chooseBotAction(toClientView(room.game, playerId), this.random, {
      catchChance: this.catchChance,
    });
    if (!action) return;
    const result = room.applyAction(playerId, action);
    if (!result.ok) {
      console.error(`bot ${playerId} tried ${action.type}: ${result.error}`);
      return;
    }
    this.publish(room, result.events);
  }
}
