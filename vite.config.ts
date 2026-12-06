import { defineConfig } from 'vite';

export default defineConfig({
  base: '/Lilith/', // GitHub Pages project site: https://shifuguru.github.io/Lilith/
  server: { host: true },
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: { manualChunks: { phaser: ['phaser'] } },
    },
  },
});
