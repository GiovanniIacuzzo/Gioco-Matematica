import test from 'node:test';
import assert from 'node:assert/strict';
import {compileFormula,evaluate,joinNearbyCurveEndpoints,sampleCurve} from '../../games/marble/web/functions.ts';
import {scoreStars} from '../../games/marble/web/rules.ts';

test('limited function parser evaluates families without dynamic JavaScript',()=>{
  const line=compileFormula('m*x + q',{m:2,q:1});
  assert.equal(evaluate(line.ast,3,line.parameters),7);
  const parabola=compileFormula('a*(x-h)^2 + k',{a:.5,h:2,k:1});
  assert.equal(evaluate(parabola.ast,4,parabola.parameters),3);
  const sine=compileFormula('A*sin(w*x + p) + k',{A:2,w:1,p:0,k:3});
  assert.equal(evaluate(sine.ast,0,sine.parameters),3);
  assert.throws(()=>compileFormula('globalThis.process.exit()'),/non consentito|Usa numeri/);
  assert.throws(()=>compileFormula('x + q',{}),/Parametro q non definito/);
  assert.throws(()=>compileFormula('x**2'));
});

test('sampled geometry is finite, bounded in error, and cuts singularities',()=>{
  const curve=sampleCurve('c',compileFormula('0.2*(x-3)^2+2'),0,8);
  assert.ok(curve.segments.length>=200&&curve.segments.length<4096);
  for(const [x1,y1,x2,y2] of curve.segments){
    const mid=(x1+x2)/2,exact=.2*(mid-3)**2+2;
    assert.ok(Math.abs(exact-(y1+y2)/2)<=.0021);
  }
  const discontinuous=sampleCurve('d',compileFormula('1/x'),-2,2);
  assert.ok(discontinuous.segments.every(([x1,,x2])=>!(x1<0&&x2>0)));
  assert.throws(()=>sampleCurve('bad',compileFormula('x'),4,4),/Intervallo/);
});

test('nearby function endpoints become one shared physical/rendered junction',()=>{
  const first=sampleCurve('first',compileFormula('x+2'),1,3);
  const second=sampleCurve('second',compileFormula('-x+8.08'),3.05,5);
  const [a,b]=joinNearbyCurveEndpoints([first,second]);
  const end=a.segments.at(-1),start=b.segments[0];
  assert.deepEqual([end[2],end[3]],[start[0],start[1]]);
  assert.notDeepEqual([end[2],end[3]],[3,5]);
  const distant=sampleCurve('distant',compileFormula('x+5'),3.05,5);
  const [unchanged,other]=joinNearbyCurveEndpoints([first,distant]);
  assert.deepEqual(unchanged.segments,first.segments);
  assert.deepEqual(other.segments,distant.segments);
});

test('star scoring is exact at maximum and proportional for partial attempts',()=>{
  assert.deepEqual([0,1,2,3].map(n=>scoreStars(n,3)),[0,33,66,100]);
  assert.throws(()=>scoreStars(4,3),/Conteggio/);
});
