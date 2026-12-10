import { createServer } from 'node:http';
import { createApp, type AppOptions } from './app';
import type { BotRunnerOptions } from './bots/BotRunner';
import { broadcastRoom } from './handlers/broadcast';
import { createIo } from './io';
import { RoomManager } from './rooms/RoomManager';

export interface StartOptions extends AppOptions {
  port: number;
  corsOrigin: string;
  rooms?: RoomManager;
  /** How often to run room housekeeping (default 5 s). */
  sweepIntervalMs?: number;
  /** Bot timing (tests use short delays). */
  bots?: BotRunnerOptions;
}

/** Builds the HTTP + Socket.IO server and starts listening. Port 0 picks a free port (tests). */
export async function startServer({
  port,
  corsOrigin,
  clientDist,
  rooms,
  sweepIntervalMs = 5_000,
  bots: botOptions,
}: StartOptions) {
  const roomManager = rooms ?? new RoomManager();
  const httpServer = createServer(createApp({ clientDist }));
  const { io, bots } = createIo(httpServer, corsOrigin, roomManager, botOptions);

  // Housekeeping: drop absent lobby players and close idle rooms, then tell whoever is left.
  const sweeper = setInterval(() => {
    const { changed, closed } = roomManager.sweep();
    for (const room of changed) broadcastRoom(io, room);
    for (const { room, socketIds } of closed) {
      bots.cancel(room.code);
      for (const id of socketIds) {
        io.to(id).emit('room:closed', { reason: 'This room was closed because it was inactive.' });
      }
    }
  }, sweepIntervalMs);
  sweeper.unref();

  await new Promise<void>((resolve) => httpServer.listen(port, resolve));
  const address = httpServer.address();
  const actualPort = typeof address === 'object' && address ? address.port : port;

  return {
    port: actualPort,
    io,
    bots,
    rooms: roomManager,
    close: () => {
      clearInterval(sweeper);
      bots.stop();
      return new Promise<void>((resolve) => io.close(() => resolve()));
    },
  };
}
