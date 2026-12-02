import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  // Le site est servi sur https://alexislpz.github.io/prenoms/
  base: '/prenoms/',
  build: {
    rollupOptions: {
      input: {
        home: resolve(import.meta.dirname, 'index.html'),
        evolution: resolve(import.meta.dirname, 'evolution/index.html'),
        top: resolve(import.meta.dirname, 'top/index.html'),
      },
    },
  },
});
