import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {MarbleEngine} from '../../games/marble/web/engine.ts';
import {compileFormula,sampleCurve} from '../../games/marble/web/functions.ts';
import {marbleLevels} from '../../games/marble/web/levels.ts';

const nativePath=process.argv[2]??'build/native-release/games/marble/tests/marble-numerical-tests';
const native=spawnSync(resolve(nativePath),[],{encoding:'utf8'});assert.equal(native.status,0,native.stderr);
const refs=Object.fromEntries(native.stdout.split('\n').filter(x=>x.startsWith('SCENARIO ')).map(line=>{const [id,x,y,time,stars]=line.split(' ').slice(1);return [id,{x:Number(x),y:Number(y),time:Number(time),stars}];}));
assert.equal(Object.keys(refs).length,3,'native scenarios did not report all levels');
const formulas=[
 [sampleCurve('ramp',compileFormula('m*x + q',{m:-.5,q:7.5}),1,9)],
 [sampleCurve('bowl',compileFormula('a*(x-h)^2 + k',{a:.1,h:5,k:6}),1,9)],
 [sampleCurve('one',compileFormula('m*x + q',{m:-.5,q:7.8}),1,3.5),sampleCurve('two',compileFormula('m*x + q',{m:-.45,q:7.625}),3.5,6.5),sampleCurve('three',compileFormula('m*x + q',{m:-.55,q:8.275}),6.5,9.5)],
];
const moduleUrl=pathToFileURL(resolve('apps/web/public/wasm/marble.js')).href;
for(let i=0;i<marbleLevels.length;i++){
 const level=marbleLevels[i],engine=await MarbleEngine.create(level,formulas[i],moduleUrl);let state=engine.state(),steps=0;
 while(state.running&&steps<30000){state=engine.step(1);steps++;}
 assert.ok(!state.running,`${level.id} failed to settle within the test horizon`);
 assert.ok(state.stars.every(Boolean),`${level.id}: Wasm did not collect every reference star: ${state.stars}`);
 const ref=refs[level.id];assert.equal(state.stars.map(Number).join(''),ref.stars);
 assert.ok(Math.hypot(state.x-ref.x,state.y-ref.y)<.06,`${level.id} native/Wasm position differs`);
 assert.ok(Math.abs(state.time-ref.time)<.08,`${level.id} native/Wasm time differs`);
 console.log(`${level.id}: stars ${state.stars.map(Number).join('')} · Δpos ${Math.hypot(state.x-ref.x,state.y-ref.y).toExponential(2)} · Δt ${Math.abs(state.time-ref.time).toExponential(2)} s`);
 engine.dispose();
}
