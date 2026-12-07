import { defineConfig } from 'vite';
export default defineConfig({
  root: 'apps/web',
  base: './',
  build: { target: 'es2022', outDir: 'dist', emptyOutDir: true },
});
