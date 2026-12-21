import { defineConfig } from 'vite';

export default defineConfig({
  resolve: {
    alias: {
      '@braidflow/core': new URL('../packages/core/src/index.ts', import.meta.url).pathname,
      '@braidflow/canvas': new URL('../packages/canvas/src/index.ts', import.meta.url).pathname,
    },
  },
});
