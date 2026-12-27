import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { precache } from './service-worker.mjs';

export default defineConfig(({command}) => {
  const wasmNames = ['marble.js', 'marble.wasm'];
  const publicWasm = resolve('apps/web/public/wasm');
  const productionEngine = command === 'build' && wasmNames.every(name => existsSync(resolve(publicWasm, name)));
  const hash = createHash('sha256');
  if (productionEngine)
    for (const name of wasmNames) hash.update(createHash('sha256').update(readFileSync(resolve(publicWasm, name))).digest());
  const enginePath = productionEngine ? `wasm/${hash.digest('hex').slice(0, 20)}` : 'wasm';
  const revision = process.env.GITHUB_SHA ?? (existsSync('.git')
    ? execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim()
    : 'working');
  return {
    root: 'apps/web',
    base: './',
    define: { __MARBLE_ENGINE_PATH__: JSON.stringify(enginePath), 'import.meta.env.VITE_GAME_REVISION': JSON.stringify(revision) },
    server: { proxy: {'/api/results': {target:'http://127.0.0.1:4174',changeOrigin:false}} },
    preview: { proxy: {'/api/results': {target:'http://127.0.0.1:4174',changeOrigin:false}} },
    build: { target: 'es2022', outDir: 'dist', emptyOutDir: true },
    plugins: [{
      name: 'matematica-offline',
      apply: 'build',
      closeBundle() {
        for (const ext of ['js', 'wasm'])
          rmSync(resolve('apps/web/dist/wasm/ruscello.' + ext), {force:true});
        if (!productionEngine) return;
        const directory = resolve('apps/web/dist');
        for (const file of ['LICENSE', 'THIRD_PARTY_NOTICES.md'])
          copyFileSync(resolve(file), resolve(directory, file));
        mkdirSync(resolve(directory, enginePath), {recursive: true});
        for (const name of wasmNames)
          renameSync(resolve(directory, 'wasm', name), resolve(directory, enginePath, name));
        const assets = readdirSync(resolve(directory, 'assets')).sort()
          .map(name => `assets/${name}`);
        const files = ['index.html', 'manifest.webmanifest', 'icons/cup-192.png',
          'icons/cup-512.png', ...wasmNames.map(name => `${enginePath}/${name}`), ...assets];
        const integrity = Object.fromEntries(files.map(path => [
          path, 'sha256-' + createHash('sha256').update(readFileSync(resolve(directory, path))).digest('base64'),
        ]));
        const revision = createHash('sha256').update(precache.toString())
          .update(JSON.stringify(integrity)).digest('hex').slice(0, 20);
        writeFileSync(resolve(directory, 'sw.js'),
          `(${precache.toString()})(self,caches,${JSON.stringify(revision)},${JSON.stringify(files)},${JSON.stringify(integrity)});\n`);
      },
    }],
  };
});
