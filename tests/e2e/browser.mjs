import { route, alternate } from '../fixtures/vertical-routes.mjs';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

const devtools = process.env.RUSCELLO_CDP ?? 'http://localhost:9222';
const url = process.env.RUSCELLO_URL ?? 'http://localhost:5173';
const response = await fetch(`${devtools}/json/new?about:blank`, {method: 'PUT'});
assert.ok(response.ok, 'Chrome DevTools HTTP endpoint unavailable');
const target = await response.json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener('open', resolve, {once: true});
  ws.addEventListener('error', reject, {once: true});
});
let sequence = 0;
const pending = new Map();
const timings = [];
ws.addEventListener('message', ({data}) => {
  const message = JSON.parse(data);
  if (message.method === 'Page.javascriptDialogOpening')
    void send('Page.handleJavaScriptDialog', {accept:true});
  if (message.method === 'Runtime.consoleAPICalled') {
    const [label, metrics] = message.params.args;
    if (label?.value === 'Ruscello timings (ms)') timings.push(JSON.parse(metrics.value));
  }
  const callback = pending.get(message.id);
  if (callback) {
    pending.delete(message.id);
    callback(message);
  }
});
function send(method, params = {}) {
  const id = ++sequence;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`DevTools timeout: ${method}`));
    }, 5000);
    pending.set(id, message => {
      clearTimeout(timeout);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
    });
    ws.send(JSON.stringify({id, method, params}));
  });
}
async function evaluate(expression) {
  const result = await send('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true});
  assert.ok(!result.exceptionDetails, expression);
  return result.result.value;
}
async function waitFor(expression) {
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    try {
      if (await evaluate(expression)) return;
    } catch (error) {
      if (!/Cannot find context|Execution context was destroyed|target navigated/i.test(error.message)) throw error;
    }
    await delay(50);
  }
  const details = await evaluate(`['#status','#score','#objects'].map(selector =>
    document.querySelector(selector)?.textContent).join(' · ')`);
  throw new Error(`Condition timed out: ${expression} | ${details}`);
}
const planning = "document.querySelector('#open')?.disabled === false";
const hidden = "document.querySelector('#reveal')?.hidden === true";
const revealed = "document.querySelector('#reveal')?.hidden === false";

try {
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.navigate', {url});
  await waitFor("document.querySelector('#player-dialog')?.open");
  await evaluate("document.querySelector('#nickname').value = '  Élo <b>  '; document.querySelector('#player-form').requestSubmit()");
  await waitFor(planning);
  assert.ok(await evaluate(hidden));
  await evaluate("(() => { const s = document.querySelector('#shovel-size'); s.value='.20'; s.dispatchEvent(new Event('input')); })()");
  assert.match(await evaluate("document.querySelector('#shovel-value').textContent"), /20 cm/);
  await evaluate("document.querySelector('#open').click()");
  await waitFor(revealed);
  assert.match(await evaluate("document.querySelector('#status').textContent"), /incompleti/);

  await evaluate("document.querySelector('#restart').click()");
  await waitFor(planning);
  assert.ok(await evaluate(hidden));
  assert.equal(await evaluate("document.querySelector('#shovel-size').valueAsNumber"), .2);
  await evaluate("(() => { const s = document.querySelector('#shovel-size'); s.value='.32'; s.dispatchEvent(new Event('input')); })()");
  await evaluate("document.querySelector('canvas').scrollIntoView({block:'center'})");
  const rect = await evaluate("document.querySelector('canvas').getBoundingClientRect().toJSON()");
  assert.ok(Math.abs(rect.width / rect.height - 9 / 16) < .02);
  const pixel = `(() => {
    const canvas = document.querySelector('canvas');
    // Sample the centre of a cell traversed by the route. Sampling on the
    // cell edge can hit the neighbouring, untouched soil after rasterization.
    const x = Math.floor(canvas.width * 24.5 / 36);
    const y = Math.floor(canvas.height * (1 - 44.5 / 64));
    return canvas.getContext('2d').getImageData(x, y, 1, 1).data.join(',');
  })()`;
  const soilColour = await evaluate(pixel);
  async function dig(path, hold = false) {
    await evaluate("document.querySelector('canvas').scrollIntoView({block:'center'})");
    await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
    const box = await evaluate("document.querySelector('canvas').getBoundingClientRect().toJSON()");
    const at = ([x,y]) => ({x: box.left + box.width * x / 36, y: box.bottom - box.height * y / 64});
    const first = at(path[0]);
    assert.equal(await evaluate(`document.elementFromPoint(${first.x}, ${first.y})?.tagName`), 'CANVAS');
    await send('Input.dispatchMouseEvent', {type: 'mousePressed', button: 'left', buttons: 1, clickCount: 1, ...at(path[0])});
    for (const waypoint of path.slice(1, -1)) {
      await send('Input.dispatchMouseEvent', {type: 'mouseMoved', buttons: 1, ...at(waypoint)});
      // Each sparse waypoint represents a browser input sample on a separate frame.
      await evaluate('new Promise(resolve => requestAnimationFrame(() => resolve(true)))');
    }
    if (hold) {
      const [x,y] = path.at(-1);
      for (let i=0; i<75; i++) {
        await send('Input.dispatchMouseEvent', {type:'mouseMoved',buttons:1,...at([x + (i%2)*.24,y])});
        await evaluate('new Promise(resolve => requestAnimationFrame(() => resolve(true)))');
      }
    }
    await send('Input.dispatchMouseEvent', {type: 'mouseReleased', button: 'left', buttons: 0, ...at(path.at(-1))});
  }
  async function finishWin() {
    await waitFor("document.querySelector('#score').textContent === '100 / 100'");
    assert.ok(await evaluate(hidden));
    await evaluate("document.querySelector('#finish').click()");
    await waitFor(revealed);
    assert.match(await evaluate("document.querySelector('#status').textContent"), /ha il suo laghetto/);
    assert.match(await evaluate("document.querySelector('#finish-summary').textContent"), /manuale/);
  }
  await dig(route);
  await waitFor(`${pixel} !== ${JSON.stringify(soilColour)}`);
  await evaluate("document.querySelector('#open').click()");
  await waitFor("!document.querySelector('#finish').hidden");
  // Exercise actual live excavation in a side pocket; the winning path is planned
  // separately so timing jitter does not change the hydraulic solution under test.
  const sidePixel = `(() => {
    const canvas = document.querySelector('canvas');
    const x = Math.floor(canvas.width * 6.5 / 36);
    const y = Math.floor(canvas.height * (1 - 31.5 / 64));
    return canvas.getContext('2d').getImageData(x, y, 1, 1).data.join(',');
  })()`;
  const drySoil = await evaluate(sidePixel);
  await dig([[5,34],[6.5,31.5],[7,29]], true);
  await waitFor(`${sidePixel} !== ${JSON.stringify(drySoil)}`);
  await finishWin();
  assert.match(await evaluate("document.querySelector('#areas').textContent"), /marcatori/);
  const after = await evaluate("document.querySelector('canvas').getBoundingClientRect().toJSON()");
  assert.ok(Math.abs(rect.width - after.width) < 1 && Math.abs(rect.height - after.height) < 1);
  for (const [i, path] of [alternate, route].entries()) {
    await evaluate("document.querySelector('#next').click()");
    await waitFor(planning);
    assert.match(await evaluate("document.querySelector('#level-name').textContent"), new RegExp(`Livello ${i+2}`));
    assert.equal(await evaluate("document.querySelector('#score').textContent"), '0 / 100');
    assert.ok(await evaluate(hidden));
    await dig(path);
    await evaluate("document.querySelector('#open').click()");
    await finishWin();
  }
  assert.ok(await evaluate("!document.querySelector('#screen-note').hidden"));
  assert.match(await evaluate("document.querySelector('#reveal-title').textContent"),/Quando anche l’ambiente si muove/);
  assert.match(await evaluate("document.querySelector('#curiosity').textContent"),/Tre paratie/);
  assert.ok(await evaluate("!document.querySelector('#team-finale').hidden"));
  assert.match(await evaluate("document.querySelector('#team-summary').textContent"),/300\/300/);
  assert.equal(timings.length, 4);
  assert.ok(timings[1].edits > 0 && timings[1].dragTicks > 10);
  assert.equal(await evaluate("document.querySelector('#player-name').textContent"), 'Élo <b>');
  assert.ok(await evaluate("!document.querySelector('#player-name b')"));
  const resultsCount = "Object.keys(localStorage).filter(k => k.startsWith('ruscello:result:v1:')).length";
  assert.equal(await evaluate(resultsCount), 4);
  assert.ok(await evaluate("document.querySelector('#previous').disabled"));
  assert.ok(timings.every(sample => sample.rendering >= 0 && sample.roundTrips > 0 && sample.physics >= 0 && sample.delivery >= 0 &&
    sample.frames > 0 && sample.bytes === sample.ticks * (4800 + (sample === timings[3] ? 48 : 0))));
  console.log({timings});
  if (process.env.RUSCELLO_OFFLINE === '1') {
    await waitFor("(async () => !!(await navigator.serviceWorker.getRegistration())?.active)()");
    await waitFor('Boolean(navigator.serviceWorker.controller)');
    const oldDocument = await evaluate('performance.timeOrigin');
    await send('Network.enable');
    await send('Network.emulateNetworkConditions', {
      offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0,
    });
    try {
      await send('Page.reload');
      await waitFor(`performance.timeOrigin !== ${oldDocument} && !document.querySelector('#team-finale').hidden`);
      assert.match(await evaluate("document.querySelector('#team-summary').textContent"),/300\/300/);
      assert.ok(await evaluate("document.querySelector('#curiosity').hidden"));
      assert.ok(await evaluate('Boolean(navigator.serviceWorker.controller)'));
      assert.equal(await evaluate(resultsCount), 4);
      assert.equal(await evaluate("document.querySelector('#player-name').textContent"), 'Élo <b>');
      await evaluate("document.querySelector('#new-team').click()");
      await waitFor("document.querySelector('#player-dialog').open");
      await evaluate("document.querySelector('#nickname').value = 'Ada'; document.querySelector('#player-form').requestSubmit()");
      await waitFor(planning);
      assert.equal(await evaluate("document.querySelector('#player-name').textContent"), 'Ada');
      assert.equal(await evaluate(resultsCount), 4);
      await evaluate("document.querySelector('#clear-results').click()");
      await waitFor(`${resultsCount} === 0`);
      console.log('Offline restored the engine, nickname, and results; player change and explicit deletion passed.');
    } finally {
      await send('Network.emulateNetworkConditions', {
        offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1,
      });
    }
  }
} finally {
  ws.close();
  await fetch(`${devtools}/json/close/${target.id}`).catch(() => undefined);
}
