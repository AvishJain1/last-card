import { describe, expect, it } from 'vitest';
import { RoomManager } from '../src/rooms/RoomManager';

/** Pulls the success value out of a result, failing the test otherwise. */
function ok<T extends { ok: boolean }>(result: T): Extract<T, { ok: true }> {
  if (!result.ok) throw new Error(`Expected success, got ${JSON.stringify(result)}`);
  return result as Extract<T, { ok: true }>;
}
function err(result: { ok: boolean; error?: string }) {
  if (result.ok) throw new Error('Expected an error');
  return result.error;
}

function setup() {
  const codes = ['AAAAAA', 'BBBBBB', 'CCCCCC'];
  const rooms = new RoomManager({ newCode: () => codes.shift() ?? 'ZZZZZZ', newSeed: () => 7 });
  const created = ok(rooms.createRoom('s-host', 'Avery'));
  return { rooms, room: created.room, host: created.player, hostToken: created.sessionToken };
}

describe('RoomManager', () => {
  it('creates a room with the creator as host', () => {
    const { room, host } = setup();
    expect(room.code).toBe('AAAAAA');
    expect(host.isHost).toBe(true);
    expect(room.toView(host.id).players).toHaveLength(1);
  });

  it('never stores the session token itself', () => {
    const { host, hostToken } = setup();
    expect(host.sessionTokenHash).not.toBe(hostToken);
    expect(JSON.stringify(host)).not.toContain(hostToken);
  });

  it('lets others join by code, case-insensitively, with unique names', () => {
    const { rooms } = setup();
    const joined = ok(rooms.joinRoom('s-2', 'aaaaaa', 'avery'));
    expect(joined.player.isHost).toBe(false);
    expect(joined.player.name).toBe('avery (2)');
  });

  it('rejects unknown codes, full rooms and double joins', () => {
    const { rooms } = setup();
    expect(err(rooms.joinRoom('s-2', 'QQQQQQ', 'Bo'))).toBe('ROOM_NOT_FOUND');
    expect(err(rooms.joinRoom('s-host', 'AAAAAA', 'Again'))).toBe('ALREADY_IN_ROOM');
    ok(rooms.updateSettings('s-host', { maxPlayers: 2 }));
    ok(rooms.joinRoom('s-2', 'AAAAAA', 'Bo'));
    expect(err(rooms.joinRoom('s-3', 'AAAAAA', 'Cy'))).toBe('ROOM_FULL');
  });

  it('rejects joining a game in progress', () => {
    const { rooms, room } = setup();
    room.status = 'playing';
    expect(err(rooms.joinRoom('s-2', 'AAAAAA', 'Bo'))).toBe('GAME_IN_PROGRESS');
  });

  it('only the host can add and remove bots or change settings', () => {
    const { rooms } = setup();
    ok(rooms.joinRoom('s-2', 'AAAAAA', 'Bo'));
    expect(err(rooms.addBot('s-2'))).toBe('NOT_HOST');
    expect(err(rooms.updateSettings('s-2', { maxPlayers: 3 }))).toBe('NOT_HOST');
    const { bot } = ok(rooms.addBot('s-host'));
    expect(bot.isBot).toBe(true);
    expect(err(rooms.removeBot('s-2', bot.id))).toBe('NOT_HOST');
    ok(rooms.removeBot('s-host', bot.id));
  });

  it('removeBot refuses to remove a human', () => {
    const { rooms } = setup();
    const { player } = ok(rooms.joinRoom('s-2', 'AAAAAA', 'Bo'));
    expect(err(rooms.removeBot('s-host', player.id))).toBe('NOT_A_BOT');
  });

  it('cannot shrink maxPlayers below the current player count', () => {
    const { rooms } = setup();
    ok(rooms.joinRoom('s-2', 'AAAAAA', 'Bo'));
    ok(rooms.joinRoom('s-3', 'AAAAAA', 'Cy'));
    expect(err(rooms.updateSettings('s-host', { maxPlayers: 2 }))).toBe('INVALID_SETTINGS');
  });

  it('passes host to the next human when the host leaves', () => {
    const { rooms } = setup();
    ok(rooms.addBot('s-host'));
    const { player } = ok(rooms.joinRoom('s-2', 'AAAAAA', 'Bo'));
    const left = ok(rooms.leave('s-host'));
    expect(left.closed).toBe(false);
    expect(player.isHost).toBe(true);
    expect(left.room.players).toHaveLength(2);
  });

  it('closes the room when the last human leaves', () => {
    const { rooms } = setup();
    ok(rooms.addBot('s-host'));
    expect(ok(rooms.leave('s-host')).closed).toBe(true);
    expect(rooms.roomCount).toBe(0);
    expect(rooms.getRoom('AAAAAA')).toBeUndefined();
  });

  it('during a game, a leaving player is replaced by a bot', () => {
    const { rooms, room } = setup();
    const { player } = ok(rooms.joinRoom('s-2', 'AAAAAA', 'Bo'));
    room.status = 'playing';
    ok(rooms.leave('s-2'));
    expect(room.players).toHaveLength(2);
    expect(player.isBot).toBe(true);
    expect(player.sessionTokenHash).toBeNull();
  });

  it('keeps the seat on disconnect and restores it with the token', () => {
    const { rooms, room, host, hostToken } = setup();
    rooms.disconnect('s-host');
    expect(host.connected).toBe(false);
    expect(rooms.lookup('s-host')).toBeUndefined();

    expect(err(rooms.rejoinRoom('s-new', 'AAAAAA', 'wrong-token-wrong-token'))).toBe(
      'INVALID_SESSION',
    );
    const back = ok(rooms.rejoinRoom('s-new', 'aaaaaa', hostToken));
    expect(back.player).toBe(host);
    expect(host.connected).toBe(true);
    expect(host.isHost).toBe(true);
    expect(rooms.lookup('s-new')?.room).toBe(room);
  });

  it('a rejoin from a second tab takes the seat from the first', () => {
    const { rooms, hostToken } = setup();
    const back = ok(rooms.rejoinRoom('s-tab2', 'AAAAAA', hostToken));
    expect(back.previousSocketId).toBe('s-host');
    expect(rooms.lookup('s-host')).toBeUndefined();
    expect(rooms.lookup('s-tab2')).toBeDefined();
  });

  it('a player who left cannot rejoin with their old token', () => {
    const { rooms, room } = setup();
    const { sessionToken } = ok(rooms.joinRoom('s-2', 'AAAAAA', 'Bo'));
    room.status = 'playing';
    ok(rooms.leave('s-2'));
    expect(err(rooms.rejoinRoom('s-3', 'AAAAAA', sessionToken))).toBe('INVALID_SESSION');
  });
});

describe('RoomManager games', () => {
  it('only the host can start, and only with 2+ players', () => {
    const { rooms } = setup();
    expect(err(rooms.startGame('s-host'))).toBe('NOT_ENOUGH_PLAYERS');
    ok(rooms.joinRoom('s-2', 'AAAAAA', 'Bo'));
    expect(err(rooms.startGame('s-2'))).toBe('NOT_HOST');
    const started = ok(rooms.startGame('s-host'));
    expect(started.room.status).toBe('playing');
    expect(started.room.game?.players.map((p) => p.id)).toEqual(
      started.room.players.map((p) => p.id),
    );
    expect(started.events[0]).toMatchObject({ type: 'gameStarted' });
    expect(err(rooms.startGame('s-host'))).toBe('GAME_IN_PROGRESS');
  });

  it('runs moves through the engine and rejects illegal ones', () => {
    const { rooms, room } = setup();
    ok(rooms.joinRoom('s-2', 'AAAAAA', 'Bo'));
    expect(err(rooms.act('s-host', { type: 'draw' }))).toBe('GAME_NOT_STARTED');
    ok(rooms.startGame('s-host'));
    const game = room.game!;
    const current = game.currentIndex === 0 ? 's-host' : 's-2';
    const other = current === 's-host' ? 's-2' : 's-host';
    expect(err(rooms.act(other, { type: 'draw' }))).toBe('NOT_YOUR_TURN');
    expect(room.game).toBe(game); // rejected moves change nothing
    ok(rooms.act(current, { type: 'draw' }));
    expect(room.game!.version).toBe(1);
  });

  it('marks the room finished when someone wins, then allows a rematch', () => {
    const { rooms, room } = setup();
    ok(rooms.joinRoom('s-2', 'AAAAAA', 'Bo'));
    expect(err(rooms.rematch('s-host'))).toBe('GAME_NOT_STARTED');
    ok(rooms.startGame('s-host'));
    expect(err(rooms.rematch('s-host'))).toBe('GAME_IN_PROGRESS');

    // Force a winning position: the current player holds a single matching card.
    const game = room.game!;
    const seat = game.currentIndex;
    const winning = { id: 'test-wild', kind: 'wild' as const };
    game.players[seat]!.hand = [winning];
    const socketId = seat === 0 ? 's-host' : 's-2';
    ok(rooms.act(socketId, { type: 'play', cardId: winning.id, chosenColor: 'red' }));
    expect(room.status).toBe('finished');
    expect(room.game!.winnerId).toBe(game.players[seat]!.id);

    expect(err(rooms.rematch('s-2'))).toBe('NOT_HOST');
    ok(rooms.rematch('s-host'));
    expect(room.status).toBe('playing');
    expect(room.game!.version).toBe(0);
  });
});

describe('RoomManager housekeeping (sweep)', () => {
  function setupWithTiming() {
    const rooms = new RoomManager({
      newCode: () => 'AAAAAA',
      lobbyGraceMs: 60_000,
      roomIdleMs: 30 * 60_000,
    });
    const host = ok(rooms.createRoom('s-host', 'Avery'));
    const guest = ok(rooms.joinRoom('s-2', 'AAAAAA', 'Bo'));
    return { rooms, room: host.room, host: host.player, guest: guest.player };
  }

  it('keeps a disconnected lobby player during the grace period', () => {
    const { rooms, room, guest } = setupWithTiming();
    const t0 = Date.now();
    room.markDisconnected(guest, t0);
    expect(rooms.sweep(t0 + 30_000)).toEqual({ changed: [], closed: [] });
    expect(room.players).toHaveLength(2);
  });

  it('removes a lobby player who stayed away too long, passing host on', () => {
    const { rooms, room, host, guest } = setupWithTiming();
    const t0 = Date.now();
    rooms.disconnect('s-host');
    host.disconnectedAt = t0;
    const { changed } = rooms.sweep(t0 + 61_000);
    expect(changed).toEqual([room]);
    expect(room.players.map((p) => p.id)).toEqual([guest.id]);
    expect(guest.isHost).toBe(true);
  });

  it('closes the room when the last human is removed', () => {
    const { rooms, room, host, guest } = setupWithTiming();
    const t0 = Date.now();
    room.markDisconnected(host, t0);
    room.markDisconnected(guest, t0);
    const { closed } = rooms.sweep(t0 + 61_000);
    expect(closed.map((c) => c.room.code)).toEqual(['AAAAAA']);
    expect(rooms.roomCount).toBe(0);
  });

  it('never removes players from a game in progress', () => {
    const { rooms, room, guest } = setupWithTiming();
    ok(rooms.startGame('s-host'));
    const t0 = Date.now();
    room.markDisconnected(guest, t0);
    room.touch(t0);
    rooms.sweep(t0 + 10 * 60_000);
    expect(room.players).toHaveLength(2);
  });

  it('closes idle rooms and reports the sockets still in them', () => {
    const { rooms, room } = setupWithTiming();
    const { closed } = rooms.sweep(room.lastActivityAt + 31 * 60_000);
    expect(closed[0]?.socketIds.sort()).toEqual(['s-2', 's-host']);
    expect(rooms.lookup('s-host')).toBeUndefined();
  });
});
