import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
const dir = resolve('Google-Locale/Hosting-Sicurezza');
const { hosting } = JSON.parse(readFileSync(join(dir, 'firebase.json'), 'utf8'));
const root = join(dir, 'public');
const files = new Set(
  readdirSync(root, { recursive: true }).filter((x) => !x.split('/').some((s) => s.startsWith('.'))),
);
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};
createServer((req, res) => {
  if (
    !['localhost:5178', '127.0.0.1:5178'].includes(req.headers.host) ||
    !['GET', 'HEAD'].includes(req.method)
  ) {
    res.writeHead(403).end();
    return;
  }
  const path = req.url.split('?')[0];
  const file = path === '/' ? 'index.html' : path.slice(1);
  if (!files.has(file) || !mime[extname(file)]) {
    res.writeHead(404).end();
    return;
  }
  for (const { source, headers } of hosting.headers) {
    if (
      source === '**' ||
      source === path ||
      (source.endsWith('/**') && path.startsWith(source.slice(0, -2)))
    )
      for (const { key, value } of headers) res.setHeader(key, value);
  }
  res.setHeader('Content-Type', mime[extname(file)]);
  res.end(readFileSync(join(root, file)));
}).listen(5178, '127.0.0.1', () => console.log('Apri http://localhost:5178 · Ctrl+C per chiudere'));
