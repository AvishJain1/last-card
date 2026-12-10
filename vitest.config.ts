import { defineConfig } from 'vitest/config';

// Each package has its own vitest.config.ts; this runs them all from the root.
export default defineConfig({
  test: {
    projects: ['shared', 'server', 'client'],
  },
});
