import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,readdir,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createResultsServer,validateSession,writeSessionAtomically} from '../../tools/results/service.mjs';

const origin='http://127.0.0.1:5173';
async function setup(t){
  const dir=await mkdtemp(join(tmpdir(),'ruscello-results-'));
  const app=createResultsServer({resultsDirectory:dir});
  try { await new Promise((resolve,reject)=>{app.once('error',reject);app.listen(0,'127.0.0.1',resolve);}); }
  catch(error) { await rm(dir,{recursive:true,force:true}); if(error.code==='EPERM') t.skip('Sandbox does not permit loopback listeners; CI executes the HTTP integration test.'); throw error; }
  const address=app.address();
  t.after(async()=>{await new Promise(resolve=>app.close(resolve));await rm(dir,{recursive:true,force:true});});
  return {dir,url:`http://127.0.0.1:${address.port}/api/results`};
}
const fixture=()=>JSON.parse(JSON.stringify(requireFixture));
import requireFixture from '../fixtures/session-v1.json' with {type:'json'};

test('session contract validates totals and atomic source-file naming',async()=>{
  const data=fixture();
  assert.equal(validateSession(data),data);
  assert.throws(()=>validateSession({...data,total:1}),/inconsistent/);
  const dir=await mkdtemp(join(tmpdir(),'ruscello-atomic-'));
  try {
    await writeSessionAtomically(dir,data.sessionId,data);
    const saved=JSON.parse(await readFile(join(dir,`${data.sessionId}.json`),'utf8'));
    assert.equal(saved.sessionId,data.sessionId);
    assert.deepEqual((await readdir(dir)),[`${data.sessionId}.json`]);
  } finally {await rm(dir,{recursive:true,force:true});}
});

async function post(url,body,headers={}){
  return fetch(url,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
}

test('local service writes atomically, is idempotent and rejects a conflicting revision',async t=>{
  const {dir,url}=await setup(t),data=fixture();
  const first=await post(url,data);assert.equal(first.status,200);assert.deepEqual(await first.json(),{saved:true,sessionId:data.sessionId,revision:1});
  const repeated=await post(url,data);assert.equal(repeated.status,200);
  const file=join(dir,`${data.sessionId}.json`),saved=JSON.parse(await readFile(file,'utf8'));
  assert.equal(saved.sessionId,data.sessionId);assert.ok(saved.savedAt);
  assert.deepEqual((await readdir(dir)).sort(),[`${data.sessionId}.json`]);
  const conflict={...data,teamName:'Other'};assert.equal((await post(url,conflict)).status,409);
});

test('local service enforces origin and structural validation',async t=>{
  const {url}=await setup(t),data=fixture();
  assert.equal((await post(url,data,{Origin:'https://example.com'})).status,403);
  assert.equal((await post(url,{...data,total:20})).status,400);
  assert.equal((await post(url,data,{'Content-Type':'text/plain'})).status,415);
});

test('local service refuses an altered finalized result',async t=>{
  const {url}=await setup(t),data=fixture();
  assert.equal((await post(url,data)).status,200);
  const completed={...data,state:'completed',revision:2,finalizedAt:'2026-01-01T10:30:00.000Z',
    selectedAttemptIds:['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','cccccccc-cccc-4ccc-8ccc-cccccccccccc'],levelScores:[10,20,30],total:60,
    attempts:['first-stream','stone-switchback','sliding-screen'].map((levelId,i)=>({
      attemptId:['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','cccccccc-cccc-4ccc-8ccc-cccccccccccc'][i],levelId,levelVersion:'1.1.0',scoringVersion:'peak-retention-v1',state:'concluded',outcome:'incomplete',
      score:[10,20,30][i],waterPoints:0,objectPoints:[10,20,30][i],collected:[[true,false,false],[true,true,false],[true,true,true]][i],
      initialAreaM2:1,peakPondM2:0,targetAreaM2:1,conclusionReason:'manual',startedAt:'2026-01-01T10:01:00Z',
      concludedAt:'2026-01-01T10:02:00Z',simulatedSeconds:1,realSeconds:2,digLog:[],obstacleConfig:{seed:0,trajectoryVersion:'fixture',obstacles:[]}}))};
  assert.equal(validateSession(completed),completed);
  assert.equal((await post(url,completed)).status,200);
  assert.equal((await post(url,{...completed,total:61,revision:3})).status,400);
  assert.equal((await post(url,{...completed,teamName:'modified',revision:3})).status,409);
});

test('a failed atomic write leaves no result file',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'ruscello-results-fail-'));
  const app=createResultsServer({resultsDirectory:dir,write:async()=>{throw new Error('injected disk failure');}});
  try { await new Promise((resolve,reject)=>{app.once('error',reject);app.listen(0,'127.0.0.1',resolve);}); }
  catch(error) { await rm(dir,{recursive:true,force:true}); if(error.code==='EPERM') t.skip('Sandbox does not permit loopback listeners; CI executes the HTTP integration test.'); throw error; }
  t.after(async()=>{await new Promise(resolve=>app.close(resolve));await rm(dir,{recursive:true,force:true});});
  const address=app.address(),data=fixture();
  assert.equal((await post(`http://127.0.0.1:${address.port}/api/results`,data)).status,500);
  assert.deepEqual(await readdir(dir),[]);
});
