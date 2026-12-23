import test from 'node:test';
import assert from 'node:assert/strict';
import {
  archiveTeam,
  beginTeam,
  storageKey,
  readSharedSession,
  persistSharedSession,
  saveSharedSession,
  syncArchived,
} from '../../shared/session.ts';

class Store extends Map {
  get length() {
    return this.size;
  }
  key(i) {
    return [...this.keys()][i];
  }
  getItem(key) {
    return this.get(key) ?? null;
  }
  setItem(key, value) {
    this.set(key, value);
  }
  removeItem(key) {
    this.delete(key);
  }
}
function station(t) {
  const localStorage = new Store(),
    sessionStorage = new Store();
  const old = globalThis.fetch;
  globalThis.window = { localStorage, sessionStorage };
  t.after(() => {
    delete globalThis.window;
    globalThis.fetch = old;
  });
  return localStorage;
}
test('Changing teams archives a final result without clearing other modes or rankings', (t) => {
  const store = station(t);
  store.setItem('marble:arena:2', 'rankings');
  store.setItem('marble:practice:v1', 'separate');
  const a = beginTeam('Gauss');
  archiveTeam();
  assert.equal(readSharedSession(), undefined);
  assert.equal(JSON.parse(store.getItem(storageKey + ':archive:' + a.sessionId)).state, 'completed');
  assert.equal(store.getItem('marble:arena:2'), 'rankings');
  assert.equal(store.getItem('marble:practice:v1'), 'separate');
  const b = beginTeam('Gauss');
  assert.notEqual(a.sessionId, b.sessionId);
  assert.equal(saveSharedSession(a), false);
});
test('A delayed result and an archive retry cannot overwrite the next team', async (t) => {
  const store = station(t);
  let release;
  globalThis.fetch = () =>
    new Promise((resolve) => {
      release = resolve;
    });
  const a = beginTeam('A'),
    pending = persistSharedSession(a);
  archiveTeam();
  const b = beginTeam('B');
  release(Response.json({ saved: true, sessionId: a.sessionId, revision: 1 }));
  assert.equal(await pending, false);
  globalThis.fetch = async () => Response.json({ saved: true, sessionId: a.sessionId, revision: 2 });
  await syncArchived();
  assert.deepEqual(readSharedSession(), b);
  assert.equal(JSON.parse(store.getItem(storageKey + ':archive:' + a.sessionId)).saveState, 'saved');
});
test('Unreadable data is preserved, and quota errors do not erase the active record', (t) => {
  const store = station(t);
  store.setItem(storageKey, '{broken');
  archiveTeam();
  assert.ok([...store.values()].includes('{broken'));
  const s = beginTeam('C');
  store.setItem = () => {
    throw Error('quota');
  };
  assert.throws(archiveTeam, /Spazio/);
  assert.equal(readSharedSession().sessionId, s.sessionId);
});
test('Concurrent edits and unrelated acknowledgements never replace a saved revision', async (t) => {
  station(t);
  const s = beginTeam('Newton');
  const other = structuredClone(s);
  other.teamName = 'Altro';
  assert.equal(saveSharedSession(other), false);
  globalThis.fetch = async () =>
    Response.json({ saved: true, sessionId: crypto.randomUUID(), revision: s.revision });
  assert.equal(await persistSharedSession(s), false);
  assert.equal(readSharedSession().saveState, 'pending');
  globalThis.fetch = async () => Response.json({ saved: true, sessionId: s.sessionId, revision: s.revision });
  assert.equal(await persistSharedSession(s), true);
  assert.equal(readSharedSession().saveState, 'saved');
});
