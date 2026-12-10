import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export const config = {
  port: Number(process.env.PORT ?? 3001),
  // Dev: the Vite dev server (5173) talks to us through its proxy, so CORS is only a fallback.
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  // In production the server also serves the built client.
  clientDist: process.env.CLIENT_DIST ?? path.resolve(here, '../../client/dist'),
  isProduction: process.env.NODE_ENV === 'production',
};
