import test from 'node:test';
import assert from 'node:assert/strict';
import {addAttempt,finalizeSession,newTeamSession,parseTeamSession} from '../../apps/web/src/game/team-session.ts';

const versions=[{id:'first-stream',version:'1.1.0'},{id:'stone-switchback',version:'1.1.0'},{id:'sliding-screen',version:'1.1.0'}];
function result(levelId,score,id,day=1){
  const objectPoints=30,waterPoints=score-30;
  const collected=[true,true,true];
  return {attemptId:id,levelId,levelVersion:'1.1.0',scoringVersion:'peak-retention-v1',state:'concluded',outcome:score===100?'victory':'incomplete',score,
    waterPoints,objectPoints,collected,initialAreaM2:1.21875,peakPondM2:Math.min(1,(waterPoints+.1)/70),targetAreaM2:1,
    conclusionReason:'manual',startedAt:`2026-01-0${day}T10:00:00.000Z`,concludedAt:`2026-01-0${day}T10:01:00.000Z`,
    simulatedSeconds:6,realSeconds:20,digLog:[],obstacleConfig:{seed:0,trajectoryVersion:'barriers-v1',obstacles:[]}};
}

test('team sessions are distinct from nickname and select the best result only once',()=>{
  const first=newTeamSession('La Ghianda',versions),second=newTeamSession('La Ghianda',versions);
  assert.notEqual(first.sessionId,second.sessionId);
  assert.equal(addAttempt(first,result('first-stream',80,crypto.randomUUID())),true);
  assert.equal(addAttempt(first,result('first-stream',50,crypto.randomUUID(),2)),true);
  assert.equal(addAttempt(first,result('stone-switchback',70,crypto.randomUUID())),true);
  assert.equal(addAttempt(first,result('sliding-screen',90,crypto.randomUUID())),true);
  assert.deepEqual(first.levelScores,[80,70,90]);
  assert.equal(first.total,240);
  assert.equal(first.attempts.length,4);
  assert.equal(finalizeSession(first),true);
  const frozen=JSON.stringify(first);
  assert.equal(finalizeSession(first),true);
  assert.equal(addAttempt(first,result('first-stream',100,crypto.randomUUID())),false);
  assert.equal(JSON.stringify(first),frozen);
  assert.deepEqual(parseTeamSession(JSON.stringify(first)),first);
});

test('attempt idempotency, invalid scores and incomplete finalization are enforced',()=>{
  const session=newTeamSession('Team',versions);
  const valid=result('first-stream',70,crypto.randomUUID());
  assert.equal(addAttempt(session,valid),true);
  assert.equal(addAttempt(session,valid),false);
  assert.equal(addAttempt(session,{...valid,attemptId:crypto.randomUUID(),score:71}),false);
  assert.equal(finalizeSession(session),false);
  assert.equal(parseTeamSession(JSON.stringify({...session,total:15})),undefined);
});
