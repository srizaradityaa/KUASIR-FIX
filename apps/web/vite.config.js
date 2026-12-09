import { defineConfig } from 'vite';

// Kuasir frontend (doc/Tech_stack_dan_arsitektur.md §8: Vite -> Cloudflare Pages).
// root tetap apps/web; src/*.js mengimpor ../../../packages/shared/*.mjs (monorepo) --
// Vite membundel file itu ke output, jadi path-nya tak perlu ikut ter-deploy terpisah.
export default defineConfig({
  server: { fs: { allow: ['..'] } }, // izinkan baca packages/shared saat dev (di luar root apps/web)
  build: { outDir: 'dist', emptyOutDir: true },
});
