import {
  realpathSync,
  existsSync,
  readFileSync,
  mkdtempSync,
  rmSync,
  cpSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { firebaseConfig as f, clientId } from '../../Google-Locale/config.mjs';
import { hosting } from './policy.mjs';
const home = fileURLToPath(new URL('.', import.meta.url));
const src = process.cwd();
function check(ok, msg) {
  if (!ok) {
    console.error(msg);
    process.exit(1);
  }
}
check(process.versions.node.split('.')[0] === '24', 'Usa Node 24 (nvm use).');
for (const file of [
  'apps/web/index.html',
  'node_modules/vite/dist/node/index.js',
  'node_modules/firebase/package.json',
])
  check(
    existsSync(resolve(file)),
    'Manca ' + file + '. Avvia dalla radice del gioco dopo npm install firebase.',
  );
check(
  f.apiKey &&
    f.authDomain &&
    f.appId &&
    f.projectId &&
    /^\d+-[\w-]+\.apps\.googleusercontent\.com$/.test(clientId),
  'Completa config.mjs con i valori pubblici della tua app Web e il client ID Web.',
);
check(
  f.appId.split(':')[1] === clientId.split('-')[0],
  'Controlla che appId e clientId siano dello stesso progetto.',
);
const read = (name) => readFileSync(join(home, name), 'utf8');
const { build } = await import(resolve('node_modules/vite/dist/node/index.js'));
// macOS exposes the same temporary folder via /var and /private/var. Match Vite's canonical paths.
const dir = realpathSync(mkdtempSync(join(tmpdir(), 'matematica-login-')));
process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
for (const path of ['apps/web', 'shared', 'games', 'assets', 'package.json', 'tsconfig.json']) {
  cpSync(resolve(path), join(dir, path), {
    recursive: true,
    filter: (p) => !/(^|\/)(public|dist|node_modules|\.git|\.env[^/]*|build)(\/|$)/.test(p),
  });
}
symlinkSync(join(src, 'node_modules'), join(dir, 'node_modules'), 'dir');
process.chdir(dir);
const root = join(dir, 'apps/web');
const index = join(root, 'index.html');
writeFileSync(
  index,
  '<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><link rel="icon" href="/icons/cup-192.png"><meta name="theme-color" content="#213667"><title>Matematica in gioco</title></head><body style="margin:0"><div id="app">Caricamento…</div><script type="module" src="/accesso.js"></script></body></html>',
);
const { apiKey, authDomain, projectId, appId } = f;
check(authDomain === projectId + '.firebaseapp.com', 'Controlla authDomain.');
cpSync(join(home,'diagnostics.js'),join(root,'diagnostics.js'));
cpSync(join(home, 'login.css'), join(root, 'login.css'));
writeFileSync(
  join(root, 'accesso.js'),
  'const config=' +
    JSON.stringify({ apiKey, authDomain, projectId, appId }) +
    ';const clientId=' +
    JSON.stringify(clientId) +
    ';\n' +
    read('accesso.js'),
);
check(projectId === 'matematica-in-gioco-v1', 'Progetto inatteso. Controlla config.mjs.');
check(!/client_secret|PRIVATE KEY/.test(read('accesso.js')), 'Controlla accesso.js');
check(
  read('accesso.js').includes('onAuthStateChanged') &&
    read('accesso.js').includes("import('/src/app/bootstrap.ts')"),
  'Installa prima la versione con accesso obbligatorio.',
);
const bundle = join(src, 'Google-Locale', 'Hosting-Sicurezza');
const out = join(bundle, 'public');
const marker = join(bundle, '.generato-da-matematica');
check(
  !existsSync(bundle) || existsSync(marker),
  'Cartella Hosting-Sicurezza già presente e non riconosciuta.',
);
const pub = join(root, 'public');
for (const name of [
  'wasm/marble.js',
  'wasm/marble.wasm',
  'icons/cup-192.png',
  'icons/cup-512.png',
  'manifest.webmanifest',
]) {
  const source = join(src, 'apps/web/public', name);
  check(
    existsSync(source),
    'Manca ' + name + '. Per i file WebAssembly esegui npm run build:wasm con Emscripten attivo.',
  );
  cpSync(source, join(pub, name));
}
cpSync(join(home,'privacy.html'),join(pub,'privacy.html'));
for (const name of ['LICENSE', 'THIRD_PARTY_NOTICES.md']) cpSync(join(src, name), join(pub, name));
await build({
  configFile: false,
  root,
  base: '/',
  envFile: false,
  cacheDir: join(dir, '.vite'),
  define: {
    __MARBLE_ENGINE_PATH__: JSON.stringify('wasm'),
    'import.meta.env.VITE_STATIC_DEMO': '"1"',
    'import.meta.env.VITE_GAME_REVISION': '"preview-google"',
  },
  build: { target: 'es2022', outDir: join(root, 'dist'), sourcemap: false },
});
process.chdir(src);
if (existsSync(marker)) rmSync(out, { force: true, recursive: true });
cpSync(join(root, 'dist'), out, { recursive: true });
writeFileSync(marker, 'Cartella generata. Non aggiungere file personali.');
writeFileSync(join(bundle, 'firebase.json'), JSON.stringify(hosting(projectId,process.argv.includes('--strict-csp')), null, 2));
console.log('Anteprima pronta in ' + bundle + '. Nessuna pubblicazione effettuata.');

console.log(process.argv.includes('--strict-csp')?'CSP estesa attiva. Collaudare prima in anteprima.':'CSP estesa in osservazione.');
