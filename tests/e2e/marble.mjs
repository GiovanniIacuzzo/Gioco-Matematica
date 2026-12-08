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
if(await evaluate("!localStorage.getItem('ruscello:collection:v1')")){
 await evaluate("document.querySelector('#team-name').value='Classe di prova';document.querySelector('#team-form').requestSubmit()");await waitFor("document.querySelector('.game-card button')");
}
await evaluate("document.querySelector('.game-card.marble button').click()");await waitFor("document.querySelector('#launch')");
async function applyCurve({m,q,from,to}){await evaluate(`(()=>{const set=(key,value)=>{const el=document.querySelector('[data-param="'+key+'"]');el.value=String(value);el.dispatchEvent(new Event('input',{bubbles:true}));};set('m',${m});set('q',${q});const a=document.querySelector('#from'),b=document.querySelector('#to');a.value=${from};b.value=${to};a.dispatchEvent(new Event('input',{bubbles:true}));b.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('#add-curve').click();})()`);}
async function completeLevel(curves,testPause=false){for(const c of curves)await applyCurve(c);assert.match(await evaluate("document.querySelector('#curve-count').textContent"),new RegExp(`${curves.length} /`));await evaluate("document.querySelector('#launch').click()");if(testPause){await waitFor("!document.querySelector('#pause').disabled");await evaluate("document.querySelector('#pause').click()");const frozen=await evaluate("document.querySelector('#marble-board').dataset.simTime");await delay(180);assert.equal(await evaluate("document.querySelector('#marble-board').dataset.simTime"),frozen);await evaluate("document.querySelector('#pause').click()");}await waitFor("!document.querySelector('#marble-math').hidden",45000);assert.match(await evaluate("document.querySelector('#score-line').textContent"),/Punteggio 100\/100/);assert.match(await evaluate("document.querySelector('#marble-status').textContent"),/tutte le stelle/);}
await completeLevel([{m:-.5,q:7.5,from:1,to:9}],true);
assert.match(await evaluate("document.querySelector('#math-title').textContent"),/Pendenza/);
await evaluate("document.querySelector('#continue').click()");await waitFor("document.querySelector('#level-label').textContent==='2 / 3'");
await evaluate("document.querySelector('#family').value='parabola';document.querySelector('#family').dispatchEvent(new Event('change',{bubbles:true}))");
await evaluate("(()=>{for(const [e,v] of [[document.querySelector('[data-param=\"a\"]'),.1],[document.querySelector('[data-param=\"h\"]'),5],[document.querySelector('[data-param=\"k\"]'),6]]){e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));}})()");
await completeLevel([{m:-.5,q:7.5,from:1,to:9}]);
assert.match(await evaluate("document.querySelector('#math-title').textContent"),/Tangente/);
await evaluate("document.querySelector('#continue').click()");await waitFor("document.querySelector('#level-label').textContent==='3 / 3'");
await completeLevel([{m:-.5,q:7.8,from:1,to:3.5},{m:-.45,q:7.625,from:3.5,to:6.5},{m:-.55,q:8.275,from:6.5,to:9.5}]);
assert.ok(await evaluate("!document.querySelector('#marble-game-finale').hidden"));
assert.equal(await evaluate("JSON.parse(localStorage.getItem('ruscello:collection:v1')).games['marble-star-challenge'].total"),300);
assert.match(await evaluate("document.querySelector('#marble-game-summary').textContent"),/300\/300/);
await evaluate("document.querySelector('#back-menu').click()");await waitFor("document.querySelector('#finish-session')");
await evaluate("document.querySelector('#finish-session').click()");await waitFor("JSON.parse(localStorage.getItem('ruscello:collection:v1')).state==='completed'");
await waitFor("document.querySelector('#session-save').textContent.includes('results/')",15000);
assert.equal(await evaluate("JSON.parse(localStorage.getItem('ruscello:collection:v1')).total"),600);
console.log('Marble browser E2E: three Wasm levels completed at 100/100; shared session finalized at 600/600 and confirmed by results service.');ws.close();
