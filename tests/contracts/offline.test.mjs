import assert from 'node:assert/strict';
import test from 'node:test';
import { precache } from '../../apps/web/service-worker.mjs';

const root = 'https://school.example/games/ruscello/';
const files = ['index.html', 'assets/physics.worker-123.js', 'wasm/ruscello.js', 'wasm/ruscello.wasm'];
const prefix = 'ruscello:' + root + ':';

function environment() {
  const versions = new Map([['unrelated', new Map()]]);
  const storage = {
    async open(name) {
      if (!versions.has(name)) versions.set(name, new Map());
      const values = versions.get(name);
      return {
        async addAll(requests) {
          for (const request of requests) {
            assert.equal(request.cache, 'reload');
            const value = storage.network.get(request.url);
            if (!value) throw new Error('Missing ' + request.url);
            values.set(request.url, value);
          }
        },
        async match(url) { return values.get(url); },
      };
    },
    async keys() { return [...versions.keys()]; },
    async delete(name) { return versions.delete(name); },
    network: new Map(),
  };
  return storage;
}

function lifecycle(storage, version) {
  const handlers = new Map();
  precache({registration: {scope: root}, clients: {claim: async () => {}}, addEventListener: (name, handler) => handlers.set(name, handler)},
    storage, version, files);
  function stage(name) {
    let promise;
    handlers.get(name)({waitUntil(value) { promise = value; }});
    return promise;
  }
  function load(path, mode = 'same-origin') {
    let promise;
    handlers.get('fetch')({request: {url: new URL(path, root).href, mode, method: 'GET'},
      respondWith(value) { promise = value; }});
    return promise;
  }
  return {stage, load};
}

test('cached navigation, worker JS and Wasm work offline across a complete update', async () => {
  const storage = environment();
  for (const file of files) storage.network.set(root + file, 'first:' + file);
  const old = lifecycle(storage, 'first');
  await old.stage('install');
  await old.stage('activate');
  storage.network.clear();
  assert.equal(await old.load('./', 'navigate'), 'first:index.html');
  for (const file of files.slice(1)) assert.equal(await old.load(file), 'first:' + file);
  assert.equal(old.load('https://elsewhere.example/wasm'), undefined);

  const update = lifecycle(storage, 'next');
  for (const file of files) storage.network.set(root + file, 'next:' + file);
  storage.network.delete(root + 'wasm/ruscello.wasm');
  await assert.rejects(update.stage('install'), /Missing/);
  assert.deepEqual(await storage.keys(), ['unrelated', prefix + 'first']);
  assert.equal(await old.load('wasm/ruscello.wasm'), 'first:wasm/ruscello.wasm');

  storage.network.set(root + 'wasm/ruscello.wasm', 'next:wasm/ruscello.wasm');
  await update.stage('install');
  assert.equal(await old.load('wasm/ruscello.wasm'), 'first:wasm/ruscello.wasm');
  await update.stage('activate');
  storage.network.clear();
  assert.deepEqual(await storage.keys(), ['unrelated', prefix + 'next']);
  for (const file of files) assert.equal(await update.load(file), 'next:' + file);
});
