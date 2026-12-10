import type {
  ClientGameView,
  ClientToServerEvents,
  GameEvent,
  GameOverPayload,
  ServerToClientEvents,
} from '@last-card/shared';
import { io as connect, type Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { RoomManager } from '../src/rooms/RoomManager';
import { startServer } from '../src/server';

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;

/** A connected test player that remembers everything the server sent it. */
interface Player {
  socket: Client;
  id: string;
  sessionToken: string;
  views: ClientGameView[];
  events: GameEvent[];
  over: GameOverPayload | null;
}

describe('gameplay over Socket.IO', () => {
  let server: Awaited<ReturnType<typeof startServer>>;
  let url: string;
  const sockets: Client[] = [];

  beforeAll(async () => {
    // A fixed seed makes every run deal the same cards.
    server = await startServer({
      port: 0,
      corsOrigin: '*',
      rooms: new RoomManager({ newSeed: () => 12345 }),
    });
    url = `http://localhost:${server.port}`;
  });
  afterEach(() => {
    while (sockets.length) sockets.pop()?.disconnect();
  });
  afterAll(() => server.close());

  async function connectPlayer(): Promise<Client> {
    const socket: Client = connect(url, { transports: ['websocket'], forceNew: true });
    sockets.push(socket);
    await new Promise<void>((resolve) => socket.once('connect', () => resolve()));
    return socket;
  }

  function track(socket: Client, id: string, sessionToken: string): Player {
    const player: Player = { socket, id, sessionToken, views: [], events: [], over: null };
    socket.on('game:state', (v) => player.views.push(v));
    socket.on('game:events', (e) => player.events.push(...e));
    socket.on('game:over', (o) => (player.over = o));
    return player;
  }

  async function setupRoom(count: number) {
    const hostSocket = await connectPlayer();
    const created = await hostSocket.emitWithAck('room:create', { name: 'Host' });
    if (!created.ok) throw new Error(created.error);
    const players = [track(hostSocket, created.playerId, created.sessionToken)];
    for (let i = 1; i < count; i++) {
      const socket = await connectPlayer();
      const joined = await socket.emitWithAck('room:join', { code: created.code, name: `P${i}` });
      if (!joined.ok) throw new Error(joined.error);
      players.push(track(socket, joined.playerId, joined.sessionToken));
    }
    return { code: created.code, players };
  }

  /** Waits until a player has received a view at least this new. */
  async function viewAt(player: Player, version: number): Promise<ClientGameView> {
    for (let i = 0; i < 200; i++) {
      const latest = player.views.at(-1);
      if (latest && latest.version >= version) return latest;
      await new Promise((r) => setTimeout(r, 5));
    }
    throw new Error(`No view with version ${version}`);
  }

  /** Every card id in a view must be the player's own card or the face-up top card. */
  function expectNoLeaks(view: ClientGameView) {
    const allowed = new Set([...view.you.hand.map((c) => c.id), view.topCard.id]);
    const json = JSON.stringify(view);
    const ids = [...json.matchAll(/"(?:id|drawnCardId)":"([^"]+)"/g)].map((m) => m[1]!);
    const cardIds = ids.filter((id) => !view.seatOrder.includes(id));
    for (const id of [...cardIds, ...view.you.playableCardIds]) expect(allowed.has(id)).toBe(true);
    expect(json).not.toContain('drawPile"');
    expect(json).not.toContain('rngState');
  }

  it('plays a whole game to the end without leaking any hand', async () => {
    const { players } = await setupRoom(3);
    const host = players[0]!;
    expect(await host.socket.emitWithAck('game:start')).toEqual({ ok: true });

    let version = 0;
    for (let turn = 0; turn < 2000; turn++) {
      const views = await Promise.all(players.map((p) => viewAt(p, version)));
      views.forEach(expectNoLeaks);
      // Everyone agrees on whose turn it is and on the public counts.
      expect(new Set(views.map((v) => v.currentPlayerId)).size).toBe(1);
      const view = views[0]!;
      if (view.phase === 'finished') break;

      const actor = players.find((p) => p.id === view.currentPlayerId)!;
      const mine = views[players.indexOf(actor)]!;
      const cardId = mine.you.playableCardIds[0];
      const result = cardId
        ? await actor.socket.emitWithAck('game:play', {
            cardId,
            chosenColor: 'blue',
            callLastCard: true,
          })
        : mine.turn.hasDrawn
          ? await actor.socket.emitWithAck('game:pass')
          : await actor.socket.emitWithAck('game:draw');
      expect(result).toEqual({ ok: true });
      version = mine.version + 1;
    }

    const final = await viewAt(host, version);
    expect(final.phase).toBe('finished');
    await new Promise((r) => setTimeout(r, 20));
    for (const p of players) {
      expect(p.over?.winnerId).toBe(final.winnerId);
      expect(p.over?.finalHandCounts[final.winnerId!]).toBe(0);
    }
    expect(host.events.some((e) => e.type === 'gameOver')).toBe(true);

    // The host can deal again with the same seats.
    expect(await host.socket.emitWithAck('game:rematch')).toEqual({ ok: true });
    const fresh = await viewAt(host, 0);
    expect(fresh.phase).toBe('playing');
  });

  it('rejects out-of-turn and malformed moves without broadcasting', async () => {
    const { players } = await setupRoom(2);
    const [host, guest] = players as [Player, Player];
    expect(await guest.socket.emitWithAck('game:start')).toEqual({
      ok: false,
      error: 'NOT_HOST',
    });
    await host.socket.emitWithAck('game:start');
    const view = await viewAt(host, 0);
    const waiting = view.currentPlayerId === host.id ? guest : host;
    await viewAt(waiting, 0);
    const before = waiting.views.length;

    expect(await waiting.socket.emitWithAck('game:draw')).toEqual({
      ok: false,
      error: 'NOT_YOUR_TURN',
    });
    // @ts-expect-error deliberately wrong payload
    expect(await waiting.socket.emitWithAck('game:play', { cardId: 5 })).toMatchObject({
      error: 'BAD_PAYLOAD',
    });
    await new Promise((r) => setTimeout(r, 20));
    expect(waiting.views.length).toBe(before);
  });

  it('a player who refreshes mid-game gets their hand back', async () => {
    const { code, players } = await setupRoom(2);
    const [host, guest] = players as [Player, Player];
    await host.socket.emitWithAck('game:start');
    const before = await viewAt(guest, 0);

    guest.socket.disconnect();
    const socket = await connectPlayer();
    const back = track(socket, guest.id, guest.sessionToken);
    const rejoined = await socket.emitWithAck('room:rejoin', {
      code,
      sessionToken: guest.sessionToken,
    });
    expect(rejoined).toEqual({ ok: true, playerId: guest.id });
    const after = await viewAt(back, 0);
    expect(after.you.hand).toEqual(before.you.hand);
  });
});
