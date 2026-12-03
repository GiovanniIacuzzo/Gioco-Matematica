import { makeDay, sampleSeconds } from "../game/seven-days.mjs";

let model, timer, start=0, credit=0, rate=60;
function publish(){
  const {state,series,stakes,alarmAt,closeAt,result}=model.view();
  const current=series.at(-1), buffers={};
  for(const key of ["bed","depth","momentumX","momentumY"])buffers[key]=Float32Array.from(state[key]);
  self.postMessage({...buffers,current,series,stakes,alarmAt,closeAt,result},Object.values(buffers).map(v=>v.buffer));
  if(result){clearInterval(timer);timer=null;}
}
function pause(){
  clearInterval(timer);timer=null;
}
function tick(){
  const now=performance.now();
  credit+=Math.min(.5,(now-start)/1000)*rate;start=now;
  let changed=false;
  while(credit>=sampleSeconds && !model.view().result){
    const t=model.view().state.time;
    model.advance(t+sampleSeconds);credit-=sampleSeconds;changed=true;
  }
  if(changed)publish();
}
self.onmessage=({data})=>{
  try{
    if(data.kind==="open"){pause();credit=0;model=makeDay(data.day,data.storm);publish();}
    if(data.kind==="rate" && [30,60,90].includes(data.value))rate=data.value;
    if(data.kind==="pause")pause();
    if(data.kind==="run"&&!timer&&!model.view().result){start=performance.now();timer=setInterval(tick,75);}
    if(data.kind==="action"){model.action(data.action,data.value);publish();}
  }catch(error){pause();self.postMessage({error:error.message});}
};
