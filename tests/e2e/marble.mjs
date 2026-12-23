import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';

const cdp=process.env.RUSCELLO_CDP??'http://127.0.0.1:9222',url=process.env.RUSCELLO_URL??'http://127.0.0.1:5173/';
const response=await fetch(`${cdp}/json/new?about:blank`,{method:'PUT'});assert.ok(response.ok);const target=await response.json();const ws=new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true});});
let id=0;const pending=new Map();ws.addEventListener('message',({data})=>{const message=JSON.parse(data);if(message.method==='Page.javascriptDialogOpening')void send('Page.handleJavaScriptDialog',{accept:true});const done=pending.get(message.id);if(done){pending.delete(message.id);done(message);}});
function send(method,params={}){const n=++id;return new Promise((resolve,reject)=>{const timeout=setTimeout(()=>{pending.delete(n);reject(Error(`CDP timeout: ${method}`));},6000);pending.set(n,m=>{clearTimeout(timeout);m.error?reject(Error(m.error.message)):resolve(m.result);});ws.send(JSON.stringify({id:n,method,params}));});}
async function evaluate(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});assert.ok(!r.exceptionDetails,expression);return r.result.value;}
async function waitFor(expression,timeout=30000){const stop=Date.now()+timeout;while(Date.now()<stop){try{if(await evaluate(expression))return;}catch(e){if(!/Execution context was destroyed|Cannot find context|target navigated/.test(e.message))throw e;}await delay(60);}throw Error(`Timed out: ${expression}`);}
await send('Runtime.enable');await send('Page.enable');await send('Page.navigate',{url});
await waitFor("document.querySelector('.game-card')");
const practice = process.argv.includes('--practice');
const storageKey = practice ? 'marble:practice:v1' : 'ruscello:collection:v1';
if (practice) assert.equal(await evaluate("document.querySelectorAll('.game-card').length"), 1);
if(await evaluate("!localStorage.getItem('" + storageKey + "')")){
 await evaluate("document.querySelector('#team-name').value='Classe di prova';document.querySelector('#team-form').requestSubmit()");await waitFor("document.querySelector('.game-card button')");
}
await evaluate("document.querySelector('.game-card.marble button').click()");await waitFor("document.querySelector('#launch')");
const visualFixture=[
 {star:[3.6,5.7],preview:[5,5]},
 {star:[2.8,6.484],preview:[6,6.1]},
 {star:[2.6,6.5],preview:[5,5.3]},
];
async function assertBoardContent(index){
 const fixture=JSON.stringify(visualFixture[index]);
 const pixels=await evaluate(`(()=>{const c=document.querySelector('#marble-board'),g=c.getContext('2d'),r=c.getBoundingClientRect(),size=Math.min(r.width,r.height),ox=(r.width-size)/2,oy=r.height-size,sx=c.width/r.width,sy=c.height/r.height;const point=(x,y)=>[Math.round((ox+size*x/10)*sx),Math.round((oy+size-size*y/10)*sy)];function any(x,y,rx,ry,predicate){const [cx,cy]=point(x,y),dx=Math.max(2,Math.ceil(size*rx/10*sx)),dy=Math.max(2,Math.ceil(size*ry/10*sy)),x0=Math.max(0,cx-dx),y0=Math.max(0,cy-dy),x1=Math.min(c.width,cx+dx+1),y1=Math.min(c.height,cy+dy+1),data=g.getImageData(x0,y0,x1-x0,y1-y0).data;for(let i=0;i<data.length;i+=4)if(predicate(data[i],data[i+1],data[i+2],data[i+3]))return true;return false;}const screenAny=(x,y,rad,predicate)=>{const cx=Math.round(x*sx),cy=Math.round(y*sy),d=Math.ceil(rad*Math.max(sx,sy)),x0=Math.max(0,cx-d),y0=Math.max(0,cy-d),x1=Math.min(c.width,cx+d+1),y1=Math.min(c.height,cy+d+1),data=g.getImageData(x0,y0,x1-x0,y1-y0).data;for(let i=0;i<data.length;i+=4)if(predicate(data[i],data[i+1],data[i+2],data[i+3]))return true;return false;};const f=${fixture},[bx,by]=[Number(c.dataset.ballX),Number(c.dataset.ballY)];return{ratioX:sx,ratioY:sy,whiteBackground:any(.5,.5,.04,.04,(r,g,b,a)=>a>0&&r>248&&g>248&&b>248),grid:any(2,2,.035,.035,(r,g,b,a)=>a>0&&r>180&&r<247&&g>195&&b>210),star:any(f.star[0],f.star[1],.13,.13,(r,g,b,a)=>a>0&&r>210&&g>140&&g<230&&b<130),uprightStarTip:any(f.star[0],f.star[1]+.07,.025,.025,(r,g,b,a)=>a>0&&r<110&&g<125&&b<145),ball:any(bx,by,.09,.09,(r,g,b,a)=>a>0&&r<110&&g>80&&b>150),preview:any(f.preview[0],f.preview[1],.12,.12,(r,g,b,a)=>a>0&&r>70&&r<185&&g>90&&b>105),xLabel:screenAny(ox+size-10,oy+size-7,5,(r,g,b,a)=>a>0&&r>55&&r<145&&g>70&&b>85),yLabel:screenAny(ox+10,oy+7,5,(r,g,b,a)=>a>0&&r>55&&r<145&&g>70&&b>85)}})()`);
 assert.ok(Math.abs(pixels.ratioX-2)<.02&&Math.abs(pixels.ratioY-2)<.02,`Retina canvas backing scale: ${JSON.stringify(pixels)}`);
 for(const part of ['whiteBackground','grid','star','uprightStarTip','ball','preview','xLabel','yLabel'])assert.ok(pixels[part],`Missing ${part} in Marble level ${index+1} at DPR 2: ${JSON.stringify(pixels)}`);
}
await send('Emulation.setDeviceMetricsOverride',{width:1280,height:950,deviceScaleFactor:2,mobile:false});
await waitFor("Math.abs(document.querySelector('#marble-board').width/document.querySelector('#marble-board').getBoundingClientRect().width-2)<.02");
await assertBoardContent(0);
await send('Emulation.setDeviceMetricsOverride',{width:1000,height:850,deviceScaleFactor:2,mobile:false});
await waitFor("Math.abs(document.querySelector('#marble-board').width/document.querySelector('#marble-board').getBoundingClientRect().width-2)<.02");
await assertBoardContent(0);
await evaluate("(()=>{const c=document.querySelector('#marble-board');c.style.width='640px';c.style.height='720px';window.dispatchEvent(new Event('resize'))})()");
await waitFor("document.querySelector('#marble-board').height===1440");
await evaluate("(()=>{for(const [key,value] of [['m',0],['q',11]]){const el=document.querySelector('[data-param=\"'+key+'\"]');el.value=String(value);el.dispatchEvent(new Event('input',{bubbles:true}))}})()");
const clippedCurve=await evaluate("(()=>{const c=document.querySelector('#marble-board'),g=c.getContext('2d'),r=c.getBoundingClientRect(),dpr=c.width/r.width,size=Math.min(r.width,r.height),oy=r.height-size,cx=Math.round((r.width-size)/2+size*.5*dpr),cy=Math.round(16*dpr),rad=Math.ceil(4*dpr),data=g.getImageData(cx-rad,cy-rad,rad*2+1,rad*2+1).data;for(let i=0;i<data.length;i+=4)if(data[i]<250||data[i+1]<250||data[i+2]<250)return false;return oy===80})()");
assert.ok(clippedCurve,'Non-square plot margin is not preserved or an out-of-domain preview escaped the plot clip');
await evaluate("(()=>{const c=document.querySelector('#marble-board');c.style.width='';c.style.height='';window.dispatchEvent(new Event('resize'))})()");
await waitFor("document.querySelector('#marble-board').height===document.querySelector('#marble-board').width");
await evaluate("(()=>{for(const [key,value] of [['m',-.5],['q',7.5]]){const el=document.querySelector('[data-param=\"'+key+'\"]');el.value=String(value);el.dispatchEvent(new Event('input',{bubbles:true}))}})()");
await send('Emulation.setDeviceMetricsOverride',{width:1280,height:950,deviceScaleFactor:2,mobile:false});
await waitFor("Math.abs(document.querySelector('#marble-board').width/document.querySelector('#marble-board').getBoundingClientRect().width-2)<.02");
await evaluate("(()=>{document.querySelector('#add-curve').click();const q=document.querySelector('[data-param=\"q\"]');q.value='6.5';q.dispatchEvent(new Event('input',{bubbles:true}))})()");
const solidCurve=await evaluate("(()=>{const c=document.querySelector('#marble-board'),g=c.getContext('2d'),r=c.getBoundingClientRect(),size=Math.min(r.width,r.height),dpr=c.width/r.width,cx=Math.round(size*5/10*dpr),cy=Math.round((size-size*5/10)*dpr),rad=Math.ceil(size*.11/10*dpr),d=g.getImageData(cx-rad,cy-rad,rad*2+1,rad*2+1).data;for(let i=0;i<d.length;i+=4)if(d[i]>170&&d[i]<245&&d[i+1]>80&&d[i+1]<170&&d[i+2]<100)return true;return false})()");
assert.ok(solidCurve,'Added line is not rendered at its physical graph location');
await evaluate("(()=>{document.querySelector('#clear-curves').click();const q=document.querySelector('[data-param=\"q\"]');q.value='7.5';q.dispatchEvent(new Event('input',{bubbles:true}))})()");
async function applyCurve({m,q,from,to}){await evaluate(`(()=>{const set=(key,value)=>{const el=document.querySelector('[data-param="'+key+'"]');el.value=String(value);el.dispatchEvent(new Event('input',{bubbles:true}));};set('m',${m});set('q',${q});const a=document.querySelector('#from'),b=document.querySelector('#to');a.value=${from};b.value=${to};a.dispatchEvent(new Event('input',{bubbles:true}));b.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#add-curve').click();})()`);}
async function completeLevel(curves,testPause=false){for(const c of curves)await applyCurve(c);assert.match(await evaluate("document.querySelector('#curve-count').textContent"),new RegExp(`${curves.length} /`));await evaluate("document.querySelector('#launch').click()");if(testPause){await waitFor("!document.querySelector('#pause').disabled");await evaluate("document.querySelector('#pause').click()");const frozen=await evaluate("document.querySelector('#marble-board').dataset.simTime");await delay(180);assert.equal(await evaluate("document.querySelector('#marble-board').dataset.simTime"),frozen);await evaluate("document.querySelector('#pause').click()");}await waitFor("!document.querySelector('#marble-math').hidden",45000);assert.match(await evaluate("document.querySelector('#score-line').textContent"),/Punteggio 100\/100/);assert.match(await evaluate("document.querySelector('#marble-status').textContent"),/tutte le stelle/);}
await completeLevel([{m:-.5,q:7.5,from:1,to:9}],true);
assert.match(await evaluate("document.querySelector('#math-title').textContent"),/Pendenza/);
await evaluate("document.querySelector('#continue').click()");await waitFor("document.querySelector('#level-label').textContent==='2 / 3'");
await assertBoardContent(1);
await evaluate("document.querySelector('#family').value='parabola';document.querySelector('#family').dispatchEvent(new Event('change',{bubbles:true}))");
await evaluate("(()=>{for(const [e,v] of [[document.querySelector('[data-param=\"a\"]'),.1],[document.querySelector('[data-param=\"h\"]'),5],[document.querySelector('[data-param=\"k\"]'),6]]){e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));}})()");
await completeLevel([{m:-.5,q:7.5,from:1,to:9}]);
assert.match(await evaluate("document.querySelector('#math-title').textContent"),/Tangente/);
await evaluate("document.querySelector('#continue').click()");await waitFor("document.querySelector('#level-label').textContent==='3 / 3'");
await assertBoardContent(2);
await completeLevel([{m:-.5,q:7.8,from:1,to:3.5},{m:-.45,q:7.625,from:3.5,to:6.5},{m:-.55,q:8.275,from:6.5,to:9.5}]);
assert.ok(await evaluate("!document.querySelector('#marble-game-finale').hidden"));
assert.equal(await evaluate("JSON.parse(localStorage.getItem('" + storageKey + "')).games['marble-star-challenge'].total"),300);
assert.match(await evaluate("document.querySelector('#marble-game-summary').textContent"),/300\/300/);
await evaluate("document.querySelector('#back-menu').click()");await waitFor("document.querySelector('#finish-session')");
await evaluate("document.querySelector('.game-card.marble button').click()");
await waitFor("document.querySelectorAll('[data-level]').length===30");
await evaluate("document.querySelector('#close').click();document.querySelector('#back-menu').click()");
await waitFor("document.querySelector('#finish-session')");
await evaluate("document.querySelector('#finish-session').click();document.querySelector('#station-confirm').click()");await waitFor("JSON.parse(localStorage.getItem('" + storageKey + "')).state==='completed'");
await waitFor("document.querySelector('#session-save').textContent.includes('results/')",15000);
assert.equal(await evaluate("JSON.parse(localStorage.getItem('" + storageKey + "')).total"),practice ? 300 : 600);
await evaluate("document.querySelector('#change-team').click();document.querySelector('#station-confirm').click()");
await waitFor("document.querySelector('#welcome') && !document.querySelector('#welcome').hidden");
await evaluate("document.querySelector('#team-name').value='Seconda squadra';document.querySelector('#team-form').requestSubmit()");
await waitFor("document.querySelector('#lobby-team').textContent==='Seconda squadra'");
assert.equal(await evaluate("JSON.parse(localStorage.getItem('"+storageKey+"')).total"),0);
await evaluate("document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyR',altKey:true,shiftKey:true}))");
await waitFor("document.querySelector('#station-panel').open");
await evaluate("document.querySelector('#station-cancel').click()");
assert.equal(await evaluate("document.querySelector('#lobby-team').textContent"),'Seconda squadra');
console.log('Marble browser E2E: three Wasm levels completed at 100/100; session finalized and confirmed by results service.');ws.close();
