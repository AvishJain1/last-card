import { existsSync } from 'node:fs';
import path from 'node:path';
import express from 'express';
import { GAME_NAME } from '@last-card/shared';

export interface AppOptions {
  /** Folder with the built client to serve, if any. */
  clientDist?: string;
}

export function createApp({ clientDist }: AppOptions = {}) {
  const app = express();
  app.disable('x-powered-by');

  app.get('/health', (_req, res) => {
    res.json({ ok: true, game: GAME_NAME });
  });

  if (clientDist && existsSync(clientDist)) {
    app.use(express.static(clientDist));
    // Single-page app: any other GET falls back to index.html (e.g. /room/ABCDEF).
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  return app;
}
