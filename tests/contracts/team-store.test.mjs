import test from 'node:test';
import assert from 'node:assert/strict';
import {newTeamSession} from '../../apps/web/src/game/team-session.ts';
import {TeamStore} from '../../apps/web/src/persistence/team-store.ts';

class MemoryStorage {
  values=new Map();
  get length(){return this.values.size;}
  key(i){return [...this.values.keys()][i]??null;}
  getItem(key){return this.values.get(key)??null;}
  setItem(key,value){this.values.set(key,String(value));}
  removeItem(key){this.values.delete(key);}
}
const levels=[{id:'first-stream',version:'1.2.0'},{id:'stone-switchback',version:'1.2.0'},{id:'sliding-screen',version:'1.2.0'}];

test('team checkpoint survives reload and a pending result retries idempotently',async()=>{
  const storage=new MemoryStorage(),store=new TeamStore(storage);
  const session=newTeamSession('Équipe',levels);
  session.activeAttempt={attemptId:crypto.randomUUID(),levelId:levels[0].id,levelVersion:levels[0].version,
    startedAt:new Date().toISOString(),initialAreaM2:1.21875};
  assert.equal(store.save(session),true);
  const recovered=new TeamStore(storage).loadActive();
  assert.equal(recovered.sessionId,session.sessionId);
  assert.equal(recovered.activeAttempt.attemptId,session.activeAttempt.attemptId);
  const original=globalThis.fetch;
  const nav=Object.getOwnPropertyDescriptor(globalThis,'navigator');
  try {
    Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
    globalThis.fetch=async()=>{throw new Error('service unavailable');};
    assert.equal(await store.sync(session),false);
    assert.ok([...storage.values.keys()].some(k=>k.startsWith('ruscello:outbox:')));
    globalThis.fetch=async(_url,request)=>({ok:true,json:async()=>({saved:true,sessionId:session.sessionId,revision:JSON.parse(request.body).revision})});
    assert.equal(await store.retry(session),true);
    assert.ok(![...storage.values.keys()].some(k=>k.startsWith('ruscello:outbox:')));
    assert.equal(new TeamStore(storage).loadActive().saveState,'saved');
  } finally {globalThis.fetch=original;if(nav)Object.defineProperty(globalThis,'navigator',nav);else delete globalThis.navigator;}
});
