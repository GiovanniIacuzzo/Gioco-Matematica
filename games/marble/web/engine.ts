import type {Curve} from './functions.ts';
import type {MarbleLevel} from './levels.ts';
interface WasmModule {HEAPF64:Float64Array;HEAPU8:Uint8Array;_malloc(n:number):number;_free(p:number):void;_marble_create(...a:number[]):number;_marble_step(h:number,n:number):number;_marble_state(h:number,...a:number[]):number;_marble_destroy(h:number):void;}
type Factory=(options:{locateFile:(name:string)=>string})=>Promise<WasmModule>;
export interface MarbleState {x:number;y:number;vx:number;vy:number;time:number;running:boolean;lost:boolean;stars:boolean[];}
export class MarbleEngine {
 private module:WasmModule;private handle:number;private readonly pointers:number[]=[];private readonly starCount:number;
 static async create(level:MarbleLevel,curves:Curve[],url:string){
  const file=await import(/* @vite-ignore */ url);const factory=(file.default??file) as Factory;
  const mod=await factory({locateFile:name=>new URL(name,url).href});
  return new MarbleEngine(mod,level,curves);
 }
 private alloc(bytes:number){const p=this.module._malloc(bytes);if(!p)throw new Error('Memoria del motore Marble esaurita.');this.pointers.push(p);return p;}
 private constructor(mod:WasmModule,level:MarbleLevel,curves:Curve[]){
  this.module=mod;this.starCount=level.stars.length;
  const rows=curves.flatMap(c=>c.segments),obs=level.hazards;
  const cp=this.alloc(Math.max(8,rows.length*4*8)),sp=this.alloc(level.stars.length*2*8),hp=this.alloc(Math.max(8,obs.length*4*8));
  let d=cp/8;for(const row of rows)for(const x of row)this.module.HEAPF64[d++]=x;
  d=sp/8;for(const star of level.stars){this.module.HEAPF64[d++]=star[0];this.module.HEAPF64[d++]=star[1];}
  d=hp/8;for(const o of obs)for(const x of o)this.module.HEAPF64[d++]=x;
  this.handle=this.module._marble_create(10,10,.16,0,-9.81,.5,.04,1/240,level.start[0],level.start[1],cp,rows.length,sp,level.stars.length,hp,obs.length);
  if(!this.handle)throw new Error('Il core Marble non ha accettato la configurazione.');
 }
 step(count:number){const result=this.module._marble_step(this.handle,count);if(result<0)throw new Error('Errore numerico nel core Marble.');return this.state();}
 state():MarbleState{
  const p=Array.from({length:7},()=>this.alloc(8));const stars=this.alloc(this.starCount);
  const count=this.module._marble_state(this.handle,p[0]!,p[1]!,p[2]!,p[3]!,p[4]!,p[5]!,p[6]!,stars,this.starCount);
  const get=(i:number)=>this.module.HEAPF64[p[i]!>>3]!;
  const state={x:get(0),y:get(1),vx:get(2),vy:get(3),time:get(4),running:this.module.HEAPU8[p[5]!]!==0,lost:this.module.HEAPU8[p[6]!]!==0,stars:Array.from(this.module.HEAPU8.slice(stars,stars+this.starCount),x=>x!==0)};
  for(const x of [...p,stars])this.module._free(x);this.pointers.length=3;return count<0?{...state,running:false,lost:true}:state;
 }
 dispose(){this.module._marble_destroy(this.handle);for(const p of this.pointers)this.module._free(p);this.pointers.length=0;}
}
