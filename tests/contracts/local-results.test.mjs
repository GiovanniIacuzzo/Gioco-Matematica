import test from 'node:test';
import assert from 'node:assert/strict';
import { ResultArchive, scoringRules } from '../../apps/web/src/persistence/results.ts';
import { loadPreferences, normalizeNickname, savePreferences } from '../../apps/web/src/persistence/preferences.ts';
import { ExcavationQueue } from '../../apps/web/src/input/commands.ts';
import { Attempt, dt } from '../../apps/web/src/game/session.ts';
import { readFileSync } from 'node:fs';

class MemoryStorage {
  items = new Map();
  get length() { return this.items.size; }
  key(i) { return [...this.items.keys()][i] ?? null; }
  getItem(key) { return this.items.get(key) ?? null; }
  setItem(key,value) { this.items.set(key,value); }
  removeItem(key) { this.items.delete(key); }
}

const level = JSON.parse(readFileSync('content/levels/01-first-stream.json','utf8'));
const valid = {version:1,id:'a',nickname:'Èlo <b>',level:'first',rules:scoringRules,water:70,objects:30,
  total:100,collected:3,outcome:'won',reason:'manual',date:'2026-12-08T10:00:00Z'};

test('nickname trims and supports accents, and preferences survive storage reload', () => {
  const storage = new MemoryStorage();
  assert.equal(normalizeNickname('  E\u0300lo  '),'Èlo');
  assert.equal(normalizeNickname('    '),undefined);
  assert.equal(normalizeNickname('à'.repeat(25)),undefined);
  const preference = {volume:.35, muted:true, radius:.22, nickname:'Èlo'};
  assert.ok(savePreferences(storage,preference));
  assert.deepEqual(loadPreferences(storage),preference);
  storage.setItem('ruscello:preferences:v1','{corrupt');
  assert.equal(loadPreferences(storage).radius,.32);
  assert.equal(savePreferences(undefined,preference),false);
});

test('one immutable entry per attempt, stable ties, and partitions by rules and level', () => {
  const storage = new MemoryStorage();
  const archive = new ResultArchive(storage);
  assert.ok(archive.save(valid));
  assert.ok(new ResultArchive(storage).save({...valid,nickname:'Different'}));
  assert.equal(storage.length,1);
  assert.equal(archive.best('first').nickname,valid.nickname);
  archive.save({...valid,id:'b',date:'2026-12-08T11:00:00Z'});
  archive.save({...valid,id:'c',rules:'older',nickname:'Old'});
  archive.save({...valid,id:'d',level:'other',nickname:'Other'});
  archive.save({...valid,id:'e',level:'failed',outcome:'error',reason:'engine'});
  archive.save({...valid,id:'f',level:'failed',outcome:'abandoned',reason:'navigation'});
  storage.setItem('ruscello:result:v1:corrupt','{}');
  storage.setItem('ruscello:result:v0:old','old shape');
  assert.equal(archive.best('first').id,'a');
  assert.equal(archive.best('first','older').id,'c');
  assert.equal(archive.best('other').id,'d');
  assert.equal(archive.best('failed'),undefined);
  assert.ok(archive.clear());
  assert.equal(archive.best('first'),undefined);
  assert.equal(storage.getItem('ruscello:result:v0:old'),null);
  assert.equal(new ResultArchive(undefined).save(valid),false);
  assert.equal(new ResultArchive({setItem(){throw Error('quota');},getItem(){return null;}}).save(valid),false);
});

test('dense input remains bounded and reset discards the old terrain queue', () => {
  const queue = new ExcavationQueue();
  const start = performance.now();
  for (let i=0;i<10000;i++)
    queue.add(level,[[25 + (i%2),25],[26 - (i%2),26]],.32);
  assert.ok(queue.size > 0 && queue.size < 100);
  const cells = queue.take();
  assert.equal(new Set(cells).size,cells.length);
  assert.equal(queue.size,0);
  queue.add(level,[[25,25],[26,26]],.32);
  assert.equal(queue.size,0);
  queue.reset();
  queue.add(level,[[25,25],[26,26]],.32);
  assert.ok(queue.size > 0);
  console.log('10,000 overlapping strokes (ms)',Math.round(performance.now()-start));
});

test('excavation invalidates the quiet candidate and defers the final decision', () => {
  const attempt = new Attempt();
  attempt.open();
  for (let i=0;i<160;i++) attempt.observe(2+i*dt,0,[],0,0,level,true);
  assert.equal(attempt.quietReady,true);
  assert.equal(attempt.phase,'running');
  attempt.terrainChanged(4);
  for (let i=0;i<216;i++) attempt.observe(4+i*dt,0,[],0,0,level,true);
  assert.equal(attempt.quietReady,false);
  for (let i=216;i<240;i++) attempt.observe(4+i*dt,0,[],0,0,level,true);
  assert.equal(attempt.quietReady,true);
  attempt.finish(level,'quiet');
  assert.equal(attempt.phase,'lost');
});
