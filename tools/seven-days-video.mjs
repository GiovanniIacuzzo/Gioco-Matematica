import assert from "node:assert/strict";
import { copyFile, mkdir, stat } from "node:fs/promises";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import { chromium } from "@playwright/test";

const exec=promisify(execFile), base=process.env.RUSCELLO_URL??"http://127.0.0.1:8020";
const output=process.env.RUSCELLO_VIDEO_DIR??"docs/video", scratch="/tmp/ruscello-seven-videos";
await mkdir(output,{recursive:true});await mkdir(scratch,{recursive:true});
const browser=await chromium.launch();
const sleep=(ms)=>new Promise(resolve=>setTimeout(resolve,ms));

async function play(day,won,storm=false){
  const suffix=storm?"-temporale":"";
  const name=`giorno-${day}-${won?"vinto":"perso"}${suffix}`;
  const context=await browser.newContext({viewport:{width:1080,height:720},reducedMotion:"reduce",recordVideo:{dir:scratch,size:{width:900,height:600}}});
  if(day===2)await context.addInitScript(()=>localStorage.setItem("ruscello-sette-giorni","1"));
  const page=await context.newPage(),video=page.video(),errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.on("console",message=>{if(message.type()==="error")errors.push(message.text());});
  const waitTime=s=>page.waitForFunction(time=>Number(document.querySelector("#seven-time").dataset.seconds)>=time,s,{timeout:210000});
  let previous=0;
  async function act(locator){
    const remaining=3100-(Date.now()-previous);
    if(remaining>0)await sleep(remaining);
    await locator.click();previous=Date.now();
  }
  try{
    await page.goto(base);
    if(day===2)await act(page.locator("#day-2"));
    if(day===1){
      await act(page.locator('[data-station="bridge"]'));
      await act(page.locator('[data-station="village"]'));
    }
    await act(page.locator("#seven-run"));
    if(day===1){
      await waitTime(won?4680:620);
      await sleep(2200);
      await act(page.locator("#seven-alarm"));
    }else{
      await waitTime(won?2700:4360);
      await sleep(2200);
      await act(page.locator("#seven-run"));
      await act(page.locator("#seven-tangent"));
      await page.getByText(/Tra 20 min:/).waitFor();
      await sleep(2200);
      await act(page.locator("#seven-gate"));
      await act(page.locator("#seven-run"));
    }
    await page.locator("#seven-result").waitFor({timeout:220000});
    assert.equal(await page.locator("#seven-result").getAttribute("data-won"),String(won),await page.locator("#seven-outcome").textContent());
    assert.deepEqual(errors,[]);
    await sleep(3200);
    console.log(name,"OK");
  }finally{await context.close();}
  const raw=`${scratch}/${name}.webm`;
  await copyFile(await video.path(),raw);
  await exec(process.env.RUSCELLO_FFMPEG ?? "ffmpeg",["-hide_banner","-loglevel","error","-y","-i",raw,"-vf","setpts=PTS/3,fps=24,scale=900:-2","-c:v","libx264","-preset","fast","-b:v","520k","-maxrate","620k","-bufsize","900k","-pix_fmt","yuv420p","-movflags","+faststart",`${output}/${name}.mp4`]);
  assert.ok((await stat(`${output}/${name}.mp4`)).size<5_000_000);
}
try{
  const selected=Number(process.argv[2]);
  const cases=[1,2].filter(day=>!selected||day===selected);
  const runs=await Promise.allSettled(cases.flatMap(day=>[play(day,true),play(day,false)]));
  for(const run of runs)if(run.status==="rejected")throw run.reason;
}finally{await browser.close();}
