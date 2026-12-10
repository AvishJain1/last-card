import type { Server as HttpServer } from 'node:http';
import { Server, type Socket } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '@last-card/shared';
import { registerGameHandlers } from './handlers/gameHandlers';
import { registerRoomHandlers } from './handlers/roomHandlers';
import { RoomManager } from './rooms/RoomManager';

export type GameServer = Server<ClientToServerEvents, ServerToClientEvents>;
export type GameSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

export function createIo(
  httpServer: HttpServer,
  corsOrigin: string,
  rooms: RoomManager = new RoomManager(),
): GameServer {
  const io: GameServer = new Server(httpServer, {
    cors: { origin: corsOrigin },
    // Small payloads only: nothing in this game needs more than a few KB.
    maxHttpBufferSize: 16 * 1024,
  });

  io.on('connection', (socket) => {
    socket.on('ping', (ack) => {
      if (typeof ack === 'function') ack({ ok: true, serverTime: Date.now() });
    });
    registerRoomHandlers(io, socket, rooms);
    registerGameHandlers(io, socket, rooms);
  });

  return io;
}
