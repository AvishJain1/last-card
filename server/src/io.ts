import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '@last-card/shared';

export type GameServer = Server<ClientToServerEvents, ServerToClientEvents>;

export function createIo(httpServer: HttpServer, corsOrigin: string): GameServer {
  const io: GameServer = new Server(httpServer, {
    cors: { origin: corsOrigin },
  });

  io.on('connection', (socket) => {
    socket.on('ping', (ack) => {
      if (typeof ack === 'function') ack({ ok: true, serverTime: Date.now() });
    });
  });

  return io;
}
