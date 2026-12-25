import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCup, ids, stages, startHeat, deadlineOf, closeHeat, recordHeat,
  official, validOfficial } from '../../shared/cup.ts';
import { newSharedSession, finalizeSharedSession } from '../../shared/session.ts';
import { cupReport } from '../../shared/score.ts';
import { durations, pace, defaultMinutes, formatTime, deliveryPrompt, progressLine, updateClock } from '../../shared/sprint.ts';
import { tournament } from '../../games/marble/web/competition.ts';
import { matches, merge } from '../../shared/track/contest.ts';
import { levels } from '../../games/ruscello/web/hydro/levels.ts';
import { empty, points } from '../../games/ruscello/web/hydro/model.ts';
import { levels as curves } from '../../games/interpolation/web/levels.ts';
import { atlas } from '../../games/marble/web/atlas.ts';
import { sample } from '../../games/interpolation/web/math.ts';

test('Three timed rounds per game, including imports and deadline boundaries', () => {
  assert.deepEqual(durations, [5,8,10]);
  assert.equal(defaultMinutes, 8);
  for (const minutes of [...durations, 6, 12, 18]) {
    const s = newSharedSession('Classe quinta');
    const cup = s.cup = createCup('sfida', minutes);
    let start = Date.parse(s.startedAt);
    for (const id of ids(cup)) {
      const h = startHeat(cup,id,start);
      const end = deadlineOf(cup,h);
      assert.equal(end-start,minutes*60000);
      assert.ok(recordHeat(cup,id,0,100,start));
      assert.ok(recordHeat(cup,id,1,80,start+1));
      assert.ok(!recordHeat(cup,id,1,30,start+2));
      assert.ok(recordHeat(cup,id,2,60,end-1));
      assert.ok(!recordHeat(cup,id,2,100,end));
      closeHeat(cup,id,end+1000);
      assert.equal(h.end,end);
      start = end + 1;
    }
    finalizeSharedSession(s);
    assert.ok(validOfficial(JSON.parse(JSON.stringify(official(s)))));
    assert.equal(cupReport(cup).score100,80);
    const entry = {id:'1',name:'A',code:'SFIDA',minutes,points:240,used:5};
    assert.deepEqual(merge([], [entry]),[entry]);
  }
  for(const n of [0,4,7,9,11,45]) assert.throws(()=>createCup('A',n));
});

test('Stage selection is reproducible and references real challenge boards', () => {
  const routes = JSON.parse(readFileSync(new URL('../../games/interpolation/tests/routes.json',import.meta.url)));
  const tested = new Set();
  for (const minutes of [...durations, 6, 12, 18]) {
    for(let i=0;i<250;i++) {
      const code = 'GARA-'+i;
      for(const id of ids(createCup(code,minutes))) {
        const list = stages(code,id,minutes);
        assert.equal(new Set(list).size,3);
        assert.deepEqual(list,stages(' '+code.toLowerCase(),id,minutes));
        if (minutes % 6 === 0) assert.deepEqual(list,stages(code,id));
        if(id === 'marble-star-challenge') {
          assert.deepEqual(tournament('A',code,minutes).stages,list);
          assert.ok(list.every(n=>atlas[n]));
        } else if(id==='curve-architect') {
          assert.deepEqual(matches(code,minutes),list);
          for(const n of list) {
            assert.ok(curves[n].chapter>0);
            if(tested.has(n)) continue;
            tested.add(n);
            const {nodes, method}=routes[n];
            assert.ok(sample(curves[n].fixed.concat(nodes),method).length>1);
          }
        } else assert.ok(list.every(n=>levels[n].chapter>0));
      }
    }
  }
});

test('Hydro rewards precision progressively across the threshold and keeps legacy scores',()=>{
  const l = levels[8], s = empty(l);
  s.stars.fill(true);
  s.litres[0]=59;
  assert.equal(points(l,s,l.par,true).total,100);
  s.litres[0]=58.75;
  assert.equal(points(l,s,l.par).total,69);
  assert.equal(points(l,s,l.par,true).total,98);
  for(const level of levels) {
    const reading=empty(level);
    reading.stars.fill(true);
    reading.litres=[...level.targets];
    assert.equal(points(level,reading,level.par,true).total,100);
    let last = 100;
    for(let i=1;i<=level.targets[0]*4;i++) {
      reading.litres[0]-=0.25;
      const score=points(level,reading,level.par,true).total;
      assert.ok(score>=0 && score<=last && last-score<=3);
      last=score;
    }
  }
});

test('Pacing and delivery distinguish zero from an unplayed stage',()=>{
  for(const m of durations) assert.equal(pace(m).reduce((a,b)=>a+b),m*60);
  assert.deepEqual(pace(8).map(formatTime),['2:00','2:40','3:20']);
  assert.match(deliveryPrompt([null,0,null]),/1, 3/);
  assert.match(progressLine([0,24.5,null],0),/Record 0 · 24.5/);
  assert.match(progressLine([0,24.5,null],2),/Record —/);
  const el={dataset:{},setAttribute(){},parentElement:null};
  for(const [seconds,phase] of [[61,'active'],[60,'warning'],[30,'final']]) {
    updateClock(el,seconds,8);
    assert.equal(el.dataset.phase,phase);
    assert.equal(el.textContent,formatTime(seconds));
  }
});
