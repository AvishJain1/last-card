import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { io as connect, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '@last-card/shared';
import { startServer } from '../src/server';

describe('server', () => {
  let server: Awaited<ReturnType<typeof startServer>>;
  let url: string;

  beforeAll(async () => {
    server = await startServer({ port: 0, corsOrigin: '*' });
    url = `http://localhost:${server.port}`;
  });

  afterAll(async () => {
    await server.close();
  });

  it('answers /health', async () => {
    const res = await fetch(`${url}/health`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, game: 'Last Card' });
  });

  it('accepts a socket connection and acks a ping', async () => {
    const socket: Socket<ServerToClientEvents, ClientToServerEvents> = connect(url, {
      transports: ['websocket'],
    });
    try {
      const res = await socket.timeout(2000).emitWithAck('ping');
      expect(res.ok).toBe(true);
      expect(typeof res.serverTime).toBe('number');
    } finally {
      socket.disconnect();
    }
  });
});
