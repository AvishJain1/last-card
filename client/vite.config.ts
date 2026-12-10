import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const serverUrl = `http://localhost:${process.env.SERVER_PORT ?? 3001}`;

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
    // Same-origin in dev and prod: the client always talks to /socket.io and /health.
    proxy: {
      '/socket.io': { target: serverUrl, ws: true },
      '/health': serverUrl,
    },
  },
});
