import test from 'node:test';
import assert from 'node:assert/strict';
import {newSharedSession,recordSharedAttempt,finalizeSharedSession} from '../../shared/session.ts';
import {validateSession} from '../../tools/results/service.mjs';
const uuid=()=>crypto.randomUUID();
function attempt(game,level,score,time='2026-01-01T00:00:00.000Z'){
  return {attemptId:uuid(),levelId:'marble-0'+(level+1),levelVersion:'1.0.0',score,maximum:100,state:'concluded',
    startedAt:time,concludedAt:time,details:{collectedStars:Math.round(score*3/100),maximumStars:3}};
}
test('shared session separates games, selects a stable best per level, and preserves not-played versus zero',()=>{
  const s=newSharedSession('Classe 2A');
  assert.equal(s.total,0);assert.equal(s.games['marble-star-challenge'].levelScores[0],null);
  recordSharedAttempt(s,'marble-star-challenge',0,attempt('marble-star-challenge',0,0));
  recordSharedAttempt(s,'marble-star-challenge',0,attempt('marble-star-challenge',0,66,'2026-01-02T00:00:00.000Z'));
  recordSharedAttempt(s,'marble-star-challenge',1,attempt('marble-star-challenge',1,33));
  assert.equal(s.games['marble-star-challenge'].levelScores[0],66);assert.equal(s.games['marble-star-challenge'].levelScores[2],null);
  assert.equal(s.total,99);assert.equal(s.games.chess.status,'not-started');
  assert.equal(finalizeSharedSession(s),true);assert.equal(s.state,'completed');
  assert.equal(s.saveState,'pending','finalization must be retried until the local service confirms it');
  assert.equal(finalizeSharedSession(s),true);
});
test('versioned collection results validate only when selected totals recalculate',()=>{
  const s=newSharedSession('Classe');
  for(let i=0;i<3;i++)recordSharedAttempt(s,'marble-star-challenge',i,attempt('marble-star-challenge',i,100));
  assert.equal(validateSession(s).total,300);
  s.total=301;assert.throws(()=>validateSession(s),/inconsistent/);
});
