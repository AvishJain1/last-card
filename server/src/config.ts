import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

const isProduction = process.env.NODE_ENV === 'production';

export const config = {
  // Hosting services set PORT in production. In development PORT often belongs to
  // another tool (e.g. the Vite page), so dev uses SERVER_PORT or 3001, which the
  // Vite proxy expects.
  port: Number((isProduction ? process.env.PORT : process.env.SERVER_PORT) ?? 3001),
  // Dev: the Vite dev server (5173) talks to us through its proxy, so CORS is only a fallback.
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  // In production the server also serves the built client.
  clientDist: process.env.CLIENT_DIST ?? path.resolve(here, '../../client/dist'),
  isProduction,
};
