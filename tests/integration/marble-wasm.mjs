import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {MarbleEngine} from '../../games/marble/web/engine.ts';
import {compileFormula,sampleCurve} from '../../games/marble/web/functions.ts';
import {marbleLevels} from '../../games/marble/web/levels.ts';

const nativePath=process.argv[2]??'build/native-release/games/marble/tests/marble-numerical-tests';
const native=spawnSync(resolve(nativePath),[],{encoding:'utf8'});assert.equal(native.status,0,native.stderr);
const refs=Object.fromEntries(native.stdout.split('\n').filter(x=>x.startsWith('SCENARIO ')).map(line=>{const [id,x,y,time,stars,lost]=line.split(' ').slice(1);return [id,{x:Number(x),y:Number(y),time:Number(time),stars,lost:lost==='1'}];}));
const checkpoints=Object.fromEntries(native.stdout.split('\n').filter(x=>x.startsWith('CHECKPOINT ')).map(line=>{const [id,x,y,vx,vy]=line.split(' ').slice(1);return [id,{x:Number(x),y:Number(y),vx:Number(vx),vy:Number(vy)}];}));
assert.equal(Object.keys(refs).length,3,'native scenarios did not report all levels');
assert.equal(Object.keys(checkpoints).length,3,'native scenarios did not report all checkpoints');
const formulas=[
 [sampleCurve('ramp',compileFormula('m*x + q',{m:-.5,q:7.5}),1,9)],
 [sampleCurve('bowl',compileFormula('a*(x-h)^2 + k',{a:.1,h:5,k:6}),1,9)],
 [sampleCurve('one',compileFormula('m*x + q',{m:-.5,q:7.8}),1,3.5),sampleCurve('two',compileFormula('m*x + q',{m:-.45,q:7.625}),3.5,6.5),sampleCurve('three',compileFormula('m*x + q',{m:-.55,q:8.275}),6.5,9.5)],
];
const moduleUrl=pathToFileURL(resolve('apps/web/public/wasm/marble.js')).href;
for(let i=0;i<marbleLevels.length;i++){
 const level=marbleLevels[i],checkpointEngine=await MarbleEngine.create(level,formulas[i],moduleUrl);const checkpoint=checkpointEngine.step(60),nativeCheckpoint=checkpoints[level.id];
 const checkpointError=Math.hypot(checkpoint.x-nativeCheckpoint.x,checkpoint.y-nativeCheckpoint.y,checkpoint.vx-nativeCheckpoint.vx,checkpoint.vy-nativeCheckpoint.vy);
 assert.ok(checkpointError<1e-10,`${level.id}: early native/Wasm state differs by ${checkpointError}`);checkpointEngine.dispose();
 const engine=await MarbleEngine.create(level,formulas[i],moduleUrl);let state=engine.state(),steps=0;
 while(state.running&&steps<30000){state=engine.step(1);steps++;}
 assert.ok(!state.running,`${level.id} failed to settle within the test horizon`);
 assert.ok(state.stars.every(Boolean),`${level.id}: Wasm did not collect every reference star: ${state.stars}`);
 const ref=refs[level.id];assert.equal(state.stars.map(Number).join(''),ref.stars);
 assert.equal(state.lost,ref.lost,`${level.id}: native/Wasm terminal outcome differs`);
 console.log(`${level.id}: stars ${state.stars.map(Number).join('')} · lost ${state.lost} · early Δstate ${checkpointError.toExponential(2)} · final Δpos ${Math.hypot(state.x-ref.x,state.y-ref.y).toExponential(2)} · Δt ${Math.abs(state.time-ref.time).toExponential(2)} s`);
 engine.dispose();
}
