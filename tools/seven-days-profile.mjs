import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

const base=process.env.RUSCELLO_URL??"http://127.0.0.1:8000";
const output=process.env.RUSCELLO_ARTIFACTS??"/tmp/ruscello-seven-profile";
const browser=await chromium.launch();
await mkdir(output,{recursive:true});
try{
  for(const [name,width,height] of [["desktop",1280,800],["ipad-emulato",1024,768]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:name!=="desktop"});
    const session=await page.context().newCDPSession(page);
    const events=[];
    session.on("Tracing.dataCollected",e=>events.push(...e.value));
    await page.goto(base);
    await page.getByText(/Villaggio .* gialla/).waitFor();
    await page.locator('[data-station="bridge"]').click();
    await page.locator("#seven-run").click();
    await page.waitForFunction(()=>Number(document.querySelector("#seven-time").dataset.seconds)>=120);
    await session.send("Tracing.start",{categories:"devtools.timeline,blink.user_timing,v8",transferMode:"ReportEvents"});
    const stats=await page.evaluate(async()=>{
      const reading=document.querySelector("#seven-time"),samples=[];
      const sim=Number(reading.dataset.seconds);
      await new Promise(resolve=>{
        let start=0,previous=0;
        function measure(now){
          if(!start)start=now;
          if(previous)samples.push(now-previous);
          previous=now;
          if(now-start<7000)requestAnimationFrame(measure);else resolve();
        }
        requestAnimationFrame(measure);
      });
      const sum=samples.reduce((a,b)=>a+b,0), ordered=samples.toSorted((a,b)=>a-b);
      return {fps:samples.length*1000/sum,p95:ordered[Math.floor(ordered.length*.95)],max:ordered.at(-1),
        simulated:Number(reading.dataset.seconds)-sim,seconds:sum/1000};
    });
    const trace=new Promise(resolve=>session.once("Tracing.tracingComplete",resolve));
    await session.send("Tracing.end");await trace;
    await writeFile(`${output}/${name}.json`,JSON.stringify({traceEvents:events}));
    console.log(name,JSON.stringify(stats),events.filter(e=>e.ph==="X"&&e.dur>12000).sort((a,b)=>b.dur-a.dur).slice(0,5).map(e=>[e.name,e.dur/1000]));
    await page.close();
  }
}finally{await browser.close();}
