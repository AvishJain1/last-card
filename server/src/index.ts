import { GAME_NAME } from '@last-card/shared';
import { config } from './config';
import { startServer } from './server';

const server = await startServer({
  port: config.port,
  corsOrigin: config.corsOrigin,
  clientDist: config.isProduction ? config.clientDist : undefined,
});

console.log(`${GAME_NAME} server listening on http://localhost:${server.port}`);

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    void server.close().then(() => process.exit(0));
  });
}
