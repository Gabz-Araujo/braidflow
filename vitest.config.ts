import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@braidflow/core': new URL('./packages/core/src/index.ts', import.meta.url).pathname,
      '@braidflow/canvas': new URL('./packages/canvas/src/index.ts', import.meta.url).pathname,
    },
  },
  test: {
    include: ['packages/**/src/**/*.test.ts'],
  },
});
