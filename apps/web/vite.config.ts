import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { precache } from './service-worker.mjs';

export default defineConfig({
  root: 'apps/web',
  base: './',
  build: { target: 'es2022', outDir: 'dist', emptyOutDir: true },
  plugins: [{
    name: 'ruscello-offline',
    apply: 'build',
    closeBundle() {
      const directory = resolve('apps/web/dist');
      const wasm = ['wasm/ruscello.js', 'wasm/ruscello.wasm'];
      if (!wasm.every(path => existsSync(resolve(directory, path)))) return;
      const assets = readdirSync(resolve(directory, 'assets')).sort()
        .map(name => `assets/${name}`);
      const files = ['index.html', 'manifest.webmanifest', 'icons/stream-192.png',
        'icons/stream-512.png', ...wasm, ...assets];
      const hash = createHash('sha256').update(precache.toString());
      for (const path of files) hash.update(path).update(readFileSync(resolve(directory, path)));
      const revision = hash.digest('hex').slice(0, 20);
      writeFileSync(resolve(directory, 'sw.js'),
        `(${precache.toString()})(self,caches,${JSON.stringify(revision)},${JSON.stringify(files)});\n`);
    },
  }],
});
