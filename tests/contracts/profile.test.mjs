import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  bindProfile,
  gameStore,
  scopedKey,
  availableStores,
  clearProfile,
} from '../../shared/session/profile.ts';
import { hosting, policy } from '../../tools/google/policy.mjs';
function memory() {
  const store = new Map();
  return {
    get length() {
      return store.size;
    },
    key: (i) => [...store.keys()][i],
    setItem: (k, v) => store.set(k, v),
    getItem: (k) => store.get(k) ?? null,
    removeItem: (k) => store.delete(k),
  };
}
globalThis.window = { sessionStorage: memory(), localStorage: memory() };
const a = 'a'.repeat(64),
  b = 'b'.repeat(64);
test('Profiles require a nonempty identifier', () => assert.throws(() => bindProfile('', false)));
test('Temporary sessions avoid localStorage and preserve unrelated data on logout', () => {
  bindProfile(a, false);
  const t = gameStore();
  assert.equal(t, window.sessionStorage);
  t.setItem('other', 'keep');
  t.setItem(scopedKey('cup'), 'A');
  bindProfile(b, false);
  assert.equal(t.getItem(scopedKey('cup')), null);
  t.setItem(scopedKey('cup'), 'B');
  clearProfile(t);
  assert.equal(t.getItem(scopedKey('cup')), null);
  bindProfile(a, false);
  assert.equal(t.getItem(scopedKey('cup')), 'A');
  assert.equal(t.getItem('other'), 'keep');
  clearProfile(t);
});
test('A personal account sees only its archives. No import of legacy data.', async () => {
  bindProfile(a, true);
  const t = gameStore();
  assert.equal(t, window.localStorage);
  t.setItem('matematica:cup:v4', 'legacy');
  t.setItem(scopedKey('matematica:cup:v4:archive:1'), 'A');
  bindProfile(b, true);
  const { backupData } = await import('../../shared/session/storage.ts');
  assert.deepEqual(backupData(), [{}]);
  t.setItem(scopedKey('matematica:cup:v4:archive:2'), 'B');
  assert.deepEqual(Object.values(backupData()[0]), ['B']);
  clearProfile(t);
  assert.equal(t.getItem('matematica:cup:v4'), 'legacy');
  assert.equal(t.length, 2);
});
test('Unavailable storage never causes fallback across modes', () => {
  const old = window.localStorage;
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    get() {
      throw Error();
    },
  });
  assert.equal(availableStores('x').length, 0);
  Object.defineProperty(window, 'localStorage', { value: old });
});
test('Production policy protects framing and leaves Google script restrictions in observation', () => {
  assert.match(policy['Content-Security-Policy'], /frame-ancestors 'none'/);
  assert.match(policy['Content-Security-Policy-Report-Only'], /wasm-unsafe-eval/);
  assert.equal(policy['X-Frame-Options'], 'DENY');
  assert.ok(
    hosting('test').hosting.headers.some(
      (h) => h.source === '/index.html' && h.headers[0].value === 'no-cache',
    ),
  );
});

test('Strict CSP is opt-in and does not change the default policy',()=>{
 const headers=strict=>Object.fromEntries(hosting('test',strict).hosting.headers[0].headers.map(({key,value})=>[key,value]));
 const strict=headers(true);
 const csp=strict['Content-Security-Policy'];
 assert.match(csp,/frame-ancestors 'none'/);
 assert.match(csp,/script-src 'self' 'wasm-unsafe-eval' https:\/\/accounts.google.com\/gsi\/client/);
 assert.ok(!csp.includes("'unsafe-eval'"));
 assert.ok(!strict['Content-Security-Policy-Report-Only']);
 assert.ok(headers(false)['Content-Security-Policy-Report-Only']);
});
