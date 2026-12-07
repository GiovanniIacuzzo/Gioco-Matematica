import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
process.chdir(root);
const mode = process.argv[2];
const requiredNode = readFileSync('.nvmrc', 'utf8').trim();
const supportedNode = Number(process.versions.node.split('.')[0]) === 24;
const sdkHelp = 'Attiva Emscripten 4.0.10 con: source "$HOME/emsdk/emsdk_env.sh"';

function run(command, args, env = process.env) {
  const result = spawnSync(command, args, { stdio: 'inherit', env });
  if (result.error) throw new Error(`${command}: ${result.error.message}`);
  if (result.status !== 0) throw new Error(`${command} si è interrotto (${result.status ?? result.signal}).`);
}

function doctor() {
  console.log(`Sistema ${process.platform} ${process.arch}`);
  console.log(`Node ${process.versions.node} • riferimento ${requiredNode}${supportedNode ? '' : ' • usa nvm install && nvm use'}`);
  let ready = supportedNode;
  for (const [command, args] of [
    ['npm', ['--version']], ['cmake', ['--version']], ['python3', ['--version']],
    [process.env.CXX || 'c++', ['--version']], ['emcc', ['--version']], ['emcmake', ['cmake', '--version']],
  ]) {
    const result = spawnSync(command, args, {encoding: 'utf8'});
    const found = result.status === 0;
    ready &&= found;
    console.log(`${command}: ${found ? result.stdout.trim().split('\n')[0] : 'assente o non eseguibile'}`);
    if (!found && command === 'emcmake') console.log(sdkHelp);
  }
  for (const path of ['CMakeLists.txt', 'package-lock.json', 'tools/build/copy_wasm.py',
    'content/levels/01-first-stream.json', 'node_modules/vite/bin/vite.js']) {
    const found = existsSync(path);
    ready &&= found;
    console.log(`${path}: ${found ? 'presente' : 'manca'}`);
  }
  for (const file of ['ruscello.js', 'ruscello.wasm'])
    console.log(`${file}: ${existsSync(`apps/web/public/wasm/${file}`) ? 'presente' : 'da generare'}`);
  return ready;
}

function buildWasm() {
  if (spawnSync('emcmake', ['cmake', '--version'], {stdio: 'ignore'}).status !== 0)
    throw new Error(sdkHelp);
  run('emcmake', ['cmake', '-S', '.', '-B', 'build/wasm', '-DCMAKE_BUILD_TYPE=Release', '-DRUSCELLO_BUILD_TESTS=OFF']);
  run('cmake', ['--build', 'build/wasm', '--parallel']);
  run('python3', ['tools/build/copy_wasm.py']);
}

try {
  if (mode === 'doctor') process.exitCode = doctor() ? 0 : 1;
  else {
    if (!supportedNode) throw new Error(`Serve Node 24. Esegui nvm install && nvm use (${requiredNode}).`);
    if (mode === 'wasm' || mode === 'game') buildWasm();
    if (mode === 'game' || mode === 'ui') {
      run(process.execPath, ['node_modules/vite/bin/vite.js', '--config', 'apps/web/vite.config.ts',
        '--host', '127.0.0.1', ...process.argv.slice(3)],
        {...process.env, VITE_RUSCELLO_UI_ONLY: mode === 'ui' ? '1' : '0'});
    } else if (mode !== 'wasm') throw new Error('Usa doctor, wasm o game.');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
