import { createServer } from 'node:http';
import { createApp, type AppOptions } from './app';
import { createIo } from './io';

export interface StartOptions extends AppOptions {
  port: number;
  corsOrigin: string;
}

/** Builds the HTTP + Socket.IO server and starts listening. Port 0 picks a free port (tests). */
export async function startServer({ port, corsOrigin, clientDist }: StartOptions) {
  const httpServer = createServer(createApp({ clientDist }));
  const io = createIo(httpServer, corsOrigin);

  await new Promise<void>((resolve) => httpServer.listen(port, resolve));
  const address = httpServer.address();
  const actualPort = typeof address === 'object' && address ? address.port : port;

  return {
    port: actualPort,
    io,
    close: () => new Promise<void>((resolve) => io.close(() => resolve())),
  };
}
