import test from 'node:test';
import assert from 'node:assert/strict';
import {newSharedSession,recordSharedAttempt,finalizeSharedSession} from '../../apps/web/src/app/session.ts';
import {validateSession} from '../../tools/results/service.mjs';
const uuid=()=>crypto.randomUUID();
function attempt(game,level,score,time='2026-01-01T00:00:00.000Z'){const details=game==='ruscello'?{peakPondM2:score/70,targetAreaM2:1,collected:[false,false,false]}:{collectedStars:Math.round(score*3/100),maximumStars:3};return {attemptId:uuid(),levelId:game==='ruscello'?['first-stream','stone-switchback','sliding-screen'][level]:`marble-0${level+1}`,levelVersion:game==='ruscello'?'1.2.0':'1.0.0',score,maximum:100,state:'concluded',startedAt:time,concludedAt:time,details};}
test('shared session separates games, selects a stable best per level, and preserves not-played versus zero',()=>{
  const s=newSharedSession('Classe 2A');
  assert.equal(s.total,0);assert.equal(s.games.ruscello.levelScores[0],null);
  recordSharedAttempt(s,'ruscello',0,attempt('ruscello',0,0));
  recordSharedAttempt(s,'ruscello',0,attempt('ruscello',0,60,'2026-01-02T00:00:00.000Z'));
  recordSharedAttempt(s,'ruscello',1,attempt('ruscello',1,50));
  assert.equal(s.games.ruscello.levelScores[0],60);assert.equal(s.games.ruscello.levelScores[2],null);
  assert.equal(s.total,110);assert.equal(s.games['marble-star-challenge'].status,'not-started');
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
