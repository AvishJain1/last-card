import type {
  ClientGameView,
  ClientToServerEvents,
  GameOverPayload,
  ServerToClientEvents,
} from '@last-card/shared';
import { io as connect, type Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { startServer } from '../src/server';

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;

interface Player {
  socket: Client;
  id: string;
  views: ClientGameView[];
  over: GameOverPayload | null;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('bots over Socket.IO', () => {
  let server: Awaited<ReturnType<typeof startServer>>;
  let url: string;
  const sockets: Client[] = [];

  beforeAll(async () => {
    // Fast bots so whole games finish in a moment.
    server = await startServer({
      port: 0,
      corsOrigin: '*',
      bots: { minDelayMs: 2, maxDelayMs: 6, takeoverMs: 150 },
    });
    url = `http://localhost:${server.port}`;
  });
  afterEach(() => {
    while (sockets.length) sockets.pop()?.disconnect();
  });
  afterAll(() => server.close());

  async function connectClient(): Promise<Client> {
    const socket: Client = connect(url, { transports: ['websocket'], forceNew: true });
    sockets.push(socket);
    await new Promise<void>((resolve) => socket.once('connect', () => resolve()));
    return socket;
  }

  function track(socket: Client, id: string): Player {
    const player: Player = { socket, id, views: [], over: null };
    socket.on('game:state', (v) => player.views.push(v));
    socket.on('game:over', (o) => (player.over = o));
    return player;
  }

  async function host(name = 'Host') {
    const socket = await connectClient();
    const created = await socket.emitWithAck('room:create', { name });
    if (!created.ok) throw new Error(created.error);
    return { code: created.code, player: track(socket, created.playerId) };
  }

  /** Plays like a simple human: first playable card, else draw, else pass. */
  async function takeTurn(player: Player, view: ClientGameView) {
    const cardId = view.you.playableCardIds[0];
    const result = cardId
      ? await player.socket.emitWithAck('game:play', {
          cardId,
          chosenColor: 'green',
          callLastCard: true,
        })
      : view.turn.hasDrawn
        ? await player.socket.emitWithAck('game:pass')
        : await player.socket.emitWithAck('game:draw');
    // A bot may have changed the state at the same moment; that is fine.
    if (!result.ok) expect(['NOT_YOUR_TURN', 'MUST_PLAY_DRAWN_CARD']).toContain(result.error);
  }

  it('a human can play a whole game against bots', async () => {
    const { player } = await host();
    expect(await player.socket.emitWithAck('room:addBot')).toMatchObject({ ok: true });
    expect(await player.socket.emitWithAck('room:addBot')).toMatchObject({ ok: true });
    await player.socket.emitWithAck('game:start');

    let lastActed = -1;
    for (let i = 0; i < 4000 && !player.over; i++) {
      const view = player.views.at(-1);
      if (
        view &&
        view.phase === 'playing' &&
        view.currentPlayerId === player.id &&
        view.version !== lastActed
      ) {
        lastActed = view.version;
        await takeTurn(player, view);
      }
      await sleep(3);
    }

    expect(player.over).not.toBeNull();
    const final = player.views.at(-1)!;
    expect(final.phase).toBe('finished');
    // Bots really played: the game went well past the opening deal.
    expect(final.version).toBeGreaterThan(5);
  });

  it("plays a disconnected player's turn for them after the takeover delay", async () => {
    const { code, player: hostPlayer } = await host();
    const guestSocket = await connectClient();
    const joined = await guestSocket.emitWithAck('room:join', { code, name: 'Guest' });
    if (!joined.ok) throw new Error(joined.error);
    await hostPlayer.socket.emitWithAck('game:start');
    const room = server.rooms.getRoom(code)!;
    const guestTurn = () => room.game!.players[room.game!.currentIndex]!.id === joined.playerId;

    // The host plays until it is the guest's turn (both still connected, so no bot acts).
    for (let i = 0; i < 100 && !guestTurn(); i++) {
      await sleep(10);
      const view = hostPlayer.views.at(-1)!;
      if (view.currentPlayerId === hostPlayer.id && view.version === room.game!.version) {
        await takeTurn(hostPlayer, view);
      }
    }
    expect(guestTurn()).toBe(true);

    // Now the guest drops on their own turn.
    const before = room.game!.version;
    guestSocket.disconnect();
    await sleep(60);
    expect(room.game!.version).toBe(before); // still within the takeover delay
    await sleep(300);
    expect(room.game!.version).toBeGreaterThan(before); // the stand-in moved
  });

  it('bots pause while no human is connected', async () => {
    const { code, player } = await host();
    await player.socket.emitWithAck('room:addBot');
    await player.socket.emitWithAck('game:start');
    await sleep(20);
    player.socket.disconnect();
    await sleep(30);
    const room = server.rooms.getRoom(code)!;
    const before = room.game!.version;
    await sleep(400);
    expect(room.game!.version).toBe(before);
    expect(room.game!.phase).toBe('playing');
  });
});
