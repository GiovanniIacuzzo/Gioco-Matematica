import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const base=process.env.RUSCELLO_URL??"http://127.0.0.1:8000/";
const output=process.env.RUSCELLO_ARTIFACTS??"/tmp/ruscello-seven-shots";
await mkdir(output,{recursive:true});
const browser=await chromium.launch();
try{
  for(const [name,width,height] of [["desktop",1360,840],["ipad",1024,768],["telefono",390,844]]){
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<600});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("console",m=>{if(m.type()==="error")errors.push(m.text());});
    await page.goto(base);
    await page.getByText(/Villaggio .* gialla/).waitFor();
    assert.equal(await page.evaluate(()=>document.body.scrollWidth),width);
    assert.ok(await page.locator("#seven-canvas").evaluate(canvas=>canvas.getContext("webgl2")!==null));
    await page.screenshot({path:`${output}/sette-giorni-${name}.png`,fullPage:true});
    await page.locator('[data-station="bridge"]').click();
    await page.locator('[data-stake="0"]').waitFor();
    await page.locator("#seven-run").click();
    await page.waitForFunction(()=>Number(document.querySelector("#seven-time").dataset.seconds)>=80);
    await page.locator("#seven-run").click();
    await page.waitForTimeout(200);
    const paused=await page.locator("#seven-time").getAttribute("data-seconds");
    await page.locator('[data-station="village"]').click();
    await page.locator('[data-stake="1"]').waitFor();
    await page.waitForTimeout(350);
    assert.equal(await page.locator("#seven-time").getAttribute("data-seconds"),paused);
    assert.deepEqual(errors,[]);
    await page.close();
  }
}finally{await browser.close();}
