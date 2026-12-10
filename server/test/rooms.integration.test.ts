import type { ClientToServerEvents, RoomView, ServerToClientEvents } from '@last-card/shared';
import { io as connect, type Socket } from 'socket.io-client';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { RoomManager } from '../src/rooms/RoomManager';
import { startServer } from '../src/server';

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;

describe('rooms over Socket.IO', () => {
  let server: Awaited<ReturnType<typeof startServer>>;
  let url: string;
  const clients: Client[] = [];

  beforeAll(async () => {
    // Short housekeeping times so the "left the lobby" test runs fast.
    server = await startServer({
      port: 0,
      corsOrigin: '*',
      rooms: new RoomManager({ lobbyGraceMs: 1000 }),
      sweepIntervalMs: 50,
    });
    url = `http://localhost:${server.port}`;
  });
  afterEach(() => {
    while (clients.length) clients.pop()?.disconnect();
  });
  afterAll(() => server.close());

  async function newClient(): Promise<Client> {
    const socket: Client = connect(url, { transports: ['websocket'], forceNew: true });
    clients.push(socket);
    await new Promise<void>((resolve) => socket.once('connect', () => resolve()));
    return socket;
  }

  /** Resolves with the next room:state that matches. */
  function nextRoomState(socket: Client, match: (v: RoomView) => boolean = () => true) {
    return new Promise<RoomView>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('No matching room:state')), 2000);
      const handler = (view: RoomView) => {
        if (!match(view)) return;
        clearTimeout(timer);
        socket.off('room:state', handler);
        resolve(view);
      };
      socket.on('room:state', handler);
    });
  }

  it('create → join → everyone gets their own room:state', async () => {
    const host = await newClient();
    const hostState = nextRoomState(host);
    const created = await host.emitWithAck('room:create', { name: 'Avery' });
    if (!created.ok) throw new Error(created.error);
    expect(created.code).toMatch(/^[A-Z]{6}$/);
    expect((await hostState).youId).toBe(created.playerId);

    const guest = await newClient();
    const hostSeesTwo = nextRoomState(host, (v) => v.players.length === 2);
    const guestState = nextRoomState(guest);
    const joined = await guest.emitWithAck('room:join', {
      code: created.code.toLowerCase(),
      name: 'Bo',
    });
    if (!joined.ok) throw new Error(joined.error);

    const [hostView, guestView] = await Promise.all([hostSeesTwo, guestState]);
    expect(hostView.youId).toBe(created.playerId);
    expect(guestView.youId).toBe(joined.playerId);
    expect(guestView.players.map((p) => p.name)).toEqual(['Avery', 'Bo']);
    // Session tokens are never broadcast.
    expect(JSON.stringify(hostView)).not.toContain(joined.sessionToken);
  });

  it('rejects bad payloads and non-host actions', async () => {
    const host = await newClient();
    expect(await host.emitWithAck('room:create', { name: '' })).toEqual({
      ok: false,
      error: 'BAD_PAYLOAD',
    });
    // @ts-expect-error deliberately wrong payload shape
    expect(await host.emitWithAck('room:create', { name: 'A', extra: 1 })).toMatchObject({
      error: 'BAD_PAYLOAD',
    });
    const created = await host.emitWithAck('room:create', { name: 'Avery' });
    if (!created.ok) throw new Error(created.error);

    const guest = await newClient();
    await guest.emitWithAck('room:join', { code: created.code, name: 'Bo' });
    expect(await guest.emitWithAck('room:addBot')).toEqual({ ok: false, error: 'NOT_HOST' });
    expect(await host.emitWithAck('room:addBot')).toMatchObject({ ok: true });
  });

  it('marks a dropped player offline and restores them on rejoin', async () => {
    const host = await newClient();
    const created = await host.emitWithAck('room:create', { name: 'Avery' });
    if (!created.ok) throw new Error(created.error);
    const guest = await newClient();
    const joined = await guest.emitWithAck('room:join', { code: created.code, name: 'Bo' });
    if (!joined.ok) throw new Error(joined.error);

    // Simulate a page refresh: the guest's socket drops.
    const offline = nextRoomState(
      host,
      (v) => v.players.find((p) => p.id === joined.playerId)?.connected === false,
    );
    guest.disconnect();
    await offline;

    const refreshed = await newClient();
    const online = nextRoomState(
      host,
      (v) => v.players.find((p) => p.id === joined.playerId)?.connected === true,
    );
    const rejoined = await refreshed.emitWithAck('room:rejoin', {
      code: created.code,
      sessionToken: joined.sessionToken,
    });
    expect(rejoined).toEqual({ ok: true, playerId: joined.playerId });
    await online;
  });

  it('removes a lobby player who never comes back', async () => {
    const host = await newClient();
    const created = await host.emitWithAck('room:create', { name: 'Avery' });
    if (!created.ok) throw new Error(created.error);
    const guest = await newClient();
    const joined = await guest.emitWithAck('room:join', { code: created.code, name: 'Bo' });
    if (!joined.ok) throw new Error(joined.error);

    const gone = nextRoomState(host, (v) => v.players.length === 1);
    guest.disconnect();
    const view = await gone;
    expect(view.players.map((p) => p.name)).toEqual(['Avery']);
  });
});
