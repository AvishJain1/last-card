import { createServer } from 'node:http';
import { createApp, type AppOptions } from './app';
import { createIo } from './io';
import { RoomManager } from './rooms/RoomManager';

export interface StartOptions extends AppOptions {
  port: number;
  corsOrigin: string;
  rooms?: RoomManager;
}

/** Builds the HTTP + Socket.IO server and starts listening. Port 0 picks a free port (tests). */
export async function startServer({ port, corsOrigin, clientDist, rooms }: StartOptions) {
  const roomManager = rooms ?? new RoomManager();
  const httpServer = createServer(createApp({ clientDist }));
  const io = createIo(httpServer, corsOrigin, roomManager);

  await new Promise<void>((resolve) => httpServer.listen(port, resolve));
  const address = httpServer.address();
  const actualPort = typeof address === 'object' && address ? address.port : port;

  return {
    port: actualPort,
    io,
    rooms: roomManager,
    close: () => new Promise<void>((resolve) => io.close(() => resolve())),
  };
}
