import { route } from '../fixtures/vertical-routes.mjs';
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
  if (message.method === 'Runtime.consoleAPICalled') {
    const [label, metrics] = message.params.args;
    if (label?.value === 'Ruscello timings (ms)') timings.push(Object.fromEntries(
      metrics.preview.properties.map(item => [item.name, Number(item.value)])));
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
  throw new Error(`Condition timed out: ${expression}`);
}
const planning = "document.querySelector('#open')?.disabled === false";
const hidden = "document.querySelector('#reveal')?.hidden === true";
const revealed = "document.querySelector('#reveal')?.hidden === false";

try {
  await send('Runtime.enable');
  await send('Page.navigate', {url});
  await waitFor(planning);
  assert.ok(await evaluate(hidden));
  await evaluate("document.querySelector('#open').click()");
  await waitFor(revealed);
  assert.match(await evaluate("document.querySelector('#status').textContent"), /incompleti/);

  await evaluate("document.querySelector('#restart').click()");
  await waitFor(planning);
  assert.ok(await evaluate(hidden));
  await evaluate("document.querySelector('canvas').scrollIntoView({block:'center'})");
  const rect = await evaluate("document.querySelector('canvas').getBoundingClientRect().toJSON()");
  assert.ok(Math.abs(rect.width / rect.height - 9 / 16) < .02);
  const pixel = `(() => {
    const canvas = document.querySelector('canvas');
    const x = Math.floor(canvas.width * 24 / 36);
    const y = Math.floor(canvas.height * (1 - 44 / 64));
    return canvas.getContext('2d').getImageData(x, y, 1, 1).data.join(',');
  })()`;
  const soilColour = await evaluate(pixel);
  const point = ([x,y]) => ({x: rect.left + rect.width * x / 36, y: rect.bottom - rect.height * y / 64});
  await send('Input.dispatchMouseEvent', {type: 'mousePressed', button: 'left', buttons: 1, clickCount: 1, ...point(route[0])});
  for (const waypoint of route.slice(1, -1))
    await send('Input.dispatchMouseEvent', {type: 'mouseMoved', buttons: 1, ...point(waypoint)});
  await send('Input.dispatchMouseEvent', {type: 'mouseReleased', button: 'left', buttons: 0, ...point(route.at(-1))});
  await waitFor(`${pixel} !== ${JSON.stringify(soilColour)}`);
  await evaluate("document.querySelector('#open').click()");
  await waitFor(revealed);
  const winStatus = await evaluate("document.querySelector('#status').textContent");
  const measures = await evaluate("document.querySelector('#measurements').textContent");
  assert.match(winStatus, /ha il suo laghetto/, `${winStatus} ${measures}`);
  assert.match(await evaluate("document.querySelector('#areas').textContent"), /marcatori/);
  assert.equal(await evaluate("document.querySelector('#objects').textContent"), 'Oggetti 3 / 3');
  assert.equal(timings.length, 2);
  assert.ok(timings.every(sample => sample.rendering >= 0 && sample.roundTrips > 0 && sample.physics >= 0 && sample.delivery >= 0));
  console.log({timings});
  if (process.env.RUSCELLO_OFFLINE === '1') {
    await waitFor("(async () => !!(await navigator.serviceWorker.getRegistration())?.active)()");
    const oldDocument = await evaluate('performance.timeOrigin');
    await send('Network.enable');
    await send('Network.emulateNetworkConditions', {
      offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0,
    });
    try {
      await send('Page.reload');
      await waitFor(`performance.timeOrigin !== ${oldDocument} && ${planning}`);
      assert.ok(await evaluate(hidden));
      assert.ok(await evaluate('Boolean(navigator.serviceWorker.controller)'));
      console.log('Offline navigation initialized the real WebAssembly engine.');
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
