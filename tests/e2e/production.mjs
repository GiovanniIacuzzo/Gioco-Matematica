import { route, touchPoints } from '../fixtures/vertical-routes.mjs';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { join, resolve, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const playwright = await import(pathToFileURL(process.env.RUSCELLO_PLAYWRIGHT).href);
const [engine, first, second] = process.argv.slice(2);
const builds = [first, second].map(path => resolve(path));
const oldPair = (await readdir(join(builds[0], 'wasm'), {withFileTypes: true}))
  .find(item => item.isDirectory()).name;
const newPair = (await readdir(join(builds[1], 'wasm'), {withFileTypes: true}))
  .find(item => item.isDirectory()).name;
assert.notEqual(oldPair, newPair);
let version = 0;
let mixed = false;
let mixedRequests = 0;
const mime = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css',
  '.png': 'image/png', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const relative = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
  try {
    let path = join(builds[version], relative);
    if (mixed && relative === `wasm/${newPair}/ruscello.wasm`) {
      mixedRequests++;
      path = join(builds[0], 'wasm', oldPair, 'ruscello.wasm');
    }
    res.setHeader('content-type', mime[extname(path)] ?? 'application/octet-stream');
    res.setHeader('cache-control', 'no-store');
    res.end(await readFile(path));
  } catch {
    res.statusCode = 404;
    res.end();
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await playwright[engine].launch({headless: true});
console.log(engine, browser.version());
const context = await browser.newContext({hasTouch: true, viewport: {width: 1280, height: 900}});
await context.addInitScript(() => {
  // Observe real Web Audio nodes without replacing the graph or its output.
  const log = window.audioLog = {runs: 0, stops: 0, targets: [], textures: [], resumed: false, masterValue: null};
  const source = AudioBufferSourceNode.prototype;
  const start = source.start;
  const stop = source.stop;
  source.start = function (...args) { start.apply(this, args); log.runs++; log.textures.push(this.buffer?.duration); };
  source.stop = function (...args) { stop.apply(this, args); log.stops++; };
  const gain = AudioParam.prototype;
  const target = gain.setTargetAtTime;
  let master;
  gain.setTargetAtTime = function (value, ...args) {
    target.call(this, value, ...args);
    log.targets.push(value);
    if (value === .8) master = this;
    if (master === this) log.masterValue = value;
  };
  const resume = AudioContext.prototype.resume;
  AudioContext.prototype.resume = function (...args) {
    return resume.apply(this, args).then(() => { log.resumed = this.state === 'running'; });
  };
});

async function ready(page) {
  await page.waitForFunction(() => document.querySelector('#open')?.disabled === false);
}
async function enterRuscello(page){
  if(await page.locator('#team-name').isVisible()){
    await page.locator('#team-name').fill('Nicolò');
    await page.getByRole('button',{name:'Inizia la sessione'}).click();
  }
  await page.locator('.game-card.stream button').click();
  await ready(page);
}
async function phase(page, text) {
  await page.waitForFunction(value => document.querySelector('#status')?.textContent?.includes(value), text);
}
async function active(page) {
  await page.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration())?.active);
}
async function marblePixels(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('#marble-board');
    const context = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const size = Math.min(rect.width, rect.height);
    const ox = (rect.width - size) / 2;
    const oy = rect.height - size;
    const sx = canvas.width / rect.width;
    const sy = canvas.height / rect.height;
    const point = (x, y) => [Math.round((ox + size * x / 10) * sx), Math.round((oy + size - size * y / 10) * sy)];
    const has = (x, y, worldRadius, predicate) => {
      const [cx, cy] = point(x, y);
      const radius = Math.max(2, Math.ceil(size * worldRadius / 10 * Math.max(sx, sy)));
      const x0 = Math.max(0, cx - radius), y0 = Math.max(0, cy - radius);
      const x1 = Math.min(canvas.width, cx + radius + 1), y1 = Math.min(canvas.height, cy + radius + 1);
      const pixels = context.getImageData(x0, y0, x1 - x0, y1 - y0).data;
      for (let i = 0; i < pixels.length; i += 4)
        if (predicate(pixels[i], pixels[i + 1], pixels[i + 2], pixels[i + 3])) return true;
      return false;
    };
    const ballX = Number(canvas.dataset.ballX), ballY = Number(canvas.dataset.ballY);
    return {
      whiteBackground: has(.5, .5, .04, (r, g, b, a) => a > 0 && r > 248 && g > 248 && b > 248),
      grid: has(2, 2, .035, (r, g, b, a) => a > 0 && r > 180 && r < 247 && g > 195 && b > 210),
      star: has(3.6, 5.7, .13, (r, g, b, a) => a > 0 && r > 210 && g > 140 && g < 230 && b < 130),
      preview: has(5, 5, .12, (r, g, b, a) => a > 0 && r > 70 && r < 185 && g > 90 && b > 105),
      ball: has(ballX, ballY, .09, (r, g, b, a) => a > 0 && r < 110 && g > 80 && b > 150),
      scaleX: sx, scaleY: sy, ballX, ballY
    };
  });
}
function monitor(page) {
  page.on('console', message => { if (message.text().includes('Ruscello timings')) console.log(message.text()); });
  page.on('pageerror', error => console.log('Page error:', error.message));
}
async function touchTrench(page) {
  const board = page.locator('canvas');
  await board.scrollIntoViewIfNeeded();
  const box = await board.boundingBox();
  for (const [x, y] of touchPoints(route))
    await board.tap({position: {x: box.width * x / 36, y: box.height * (1-y/64)}});
}

try {
  let page = await context.newPage();
  monitor(page);
  await page.goto(url);
  await enterRuscello(page);
  assert.ok(await page.locator('#reveal').isHidden());
  assert.equal(await page.evaluate(() => audioLog.runs), 0);
  await active(page);
  // A normal new navigation avoids a hard reload bypassing WebKit's controller.
  await page.close();
  page = await context.newPage();
  monitor(page);
  await page.goto(url);
  await enterRuscello(page);
  // WebKit can finish installing a worker without taking control of a newly
  // opened page until its next navigation. Reload only in that case; this
  // keeps the following offline checks against a genuinely controlled page.
  if (!await page.evaluate(() => Boolean(navigator.serviceWorker.controller))) {
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await page.reload();
    await ready(page);
  }
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.locator('#open').click();
  await page.waitForFunction(() => audioLog.resumed && audioLog.runs === 2);
  assert.deepEqual(await page.evaluate(() => audioLog.textures), [19,13]);
  await page.locator('#volume').fill('80');
  await page.waitForFunction(() => audioLog.targets.includes(.8));
  await page.locator('#mute').click();
  await page.waitForFunction(() => audioLog.masterValue === 0);
  await phase(page, 'incompleti');
  assert.ok(await page.evaluate(() => audioLog.targets.includes(0)));
  assert.equal(await page.evaluate(() => audioLog.stops), 2);
  await page.locator('#restart').click();
  await ready(page);
  assert.ok(await page.locator('#reveal').isHidden());
  assert.equal(await page.locator('#mute').getAttribute('aria-pressed'), 'true');

  await context.setOffline(true);
  await page.close();
  page = await context.newPage();
  monitor(page);
  await page.goto(url);
  await enterRuscello(page);
  assert.equal(await page.locator('#player-name').textContent(), 'Nicolò');
  assert.equal(await page.locator('#mute').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#volume').inputValue(), '80');
  await page.setViewportSize({width: 530, height: 740});
  const board = page.locator('canvas');
  await board.focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Space');
  await touchTrench(page);
  await page.locator('#open').click();
  await page.waitForFunction(() => document.querySelector('#score')?.textContent === '100 / 100');
  assert.ok(await page.locator('#reveal').isHidden());
  await page.locator('#finish').click();
  await phase(page, 'ha il suo laghetto');
  assert.equal(await page.locator('#objects').textContent(), 'Oggetti 3 / 3');
  assert.ok(await page.locator('#reveal').isVisible());
  assert.equal(await page.evaluate(() => audioLog.runs), 2);
  assert.ok(await page.evaluate(() => audioLog.targets.some(value => value > .02 && value <= .42)));
  await page.locator('#restart').tap();
  await ready(page);
  assert.ok(await page.locator('#reveal').isHidden());
  await page.close();
  page = await context.newPage();
  monitor(page);
  await page.goto(url);
  await page.locator('.game-card.marble button').waitFor();
  await page.locator('.game-card.marble button').click();
  await page.locator('#launch').waitFor();
  let boardPixels = await marblePixels(page);
  for (const part of ['grid', 'star', 'preview', 'ball']) assert.ok(boardPixels[part], `Missing Marble ${part} in ${engine}: ${JSON.stringify(boardPixels)}`);
  await page.locator('#add-curve').click();
  await page.locator('[data-param="q"]').fill('6.5');
  const solidCurve = await page.evaluate(() => {
    const canvas = document.querySelector('#marble-board'), ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect(), size = Math.min(rect.width, rect.height);
    const scale = canvas.width / rect.width;
    const cx = Math.round(size * .5 * scale), cy = Math.round(size * .5 * scale);
    const radius = Math.ceil(size * .11 / 10 * scale);
    const data = ctx.getImageData(cx - radius, cy - radius, radius * 2 + 1, radius * 2 + 1).data;
    for (let i = 0; i < data.length; i += 4)
      if (data[i] > 170 && data[i] < 245 && data[i + 1] > 80 && data[i + 1] < 170 && data[i + 2] < 100) return true;
    return false;
  });
  assert.ok(solidCurve, `Added Marble curve is not visible in ${engine}`);
  await page.locator('#launch').click();
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#marble-board');
    return Number(canvas?.dataset.simTime) > .08 && Math.abs(Number(canvas?.dataset.ballY) - 9) > .01;
  });
  boardPixels = await marblePixels(page);
  assert.ok(boardPixels.ball, `Moving Marble ball is not visible in ${engine}: ${JSON.stringify(boardPixels)}`);
  await page.waitForFunction(() => document.querySelector('#score-line')?.textContent?.includes('Punteggio 100/100'));
  await page.locator('#marble-math').waitFor({state:'visible',timeout:45000});
  assert.ok(await page.locator('#marble-math').isVisible());
  await page.close();
  page = await context.newPage();
  monitor(page);
  await page.goto(url);
  await enterRuscello(page);
  await ready(page);
  console.log('Offline reopen restored the shared menu and launched Marble Wasm; Ruscello audio and touch checks passed.');

  await context.setOffline(false);
  const cachesBefore = await page.evaluate(() => caches.keys());
  assert.equal(cachesBefore.length, 1);
  version = 1;
  mixed = true;
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Invalid update did not become redundant')), 10000);
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'redundant') { clearTimeout(timeout); resolve(); }
        });
      }, {once: true});
      reg.update().catch(reject);
    });
  });
  assert.ok(mixedRequests > 0);
  await page.waitForFunction(() => document.querySelector('#offline-notice')?.textContent?.includes('incompleto'));
  assert.deepEqual(await page.evaluate(() => caches.keys()), cachesBefore);
  assert.ok(await page.evaluate(async () => !(await navigator.serviceWorker.getRegistration()).waiting));

  mixed = false;
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
  await page.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting);
  const oldCache = await page.evaluate(async name => (await (await caches.open(name)).keys()).map(request => request.url), cachesBefore[0]);
  for(const name of ['ruscello.js','ruscello.wasm','marble.js','marble.wasm'])
    assert.ok(oldCache.some(path => path.includes(`/wasm/${oldPair}/${name}`)),`missing cached module ${name}`);
  assert.ok(oldCache.every(path => !path.includes(`/wasm/${newPair}/`)));

  await page.close();
  page = await context.newPage();
  monitor(page);
  await page.goto(url);
  await enterRuscello(page);
  await page.waitForFunction(async name => {
    const keys = await caches.keys();
    return keys.length === 1 && !keys.includes(name);
  }, cachesBefore[0]);
  await page.reload();
  await ready(page);
  await context.setOffline(true);
  await page.setViewportSize({width: 390, height: 700});
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await touchTrench(page);
  await page.locator('#open').click();
  await page.waitForFunction(() => document.querySelector('#score')?.textContent === '100 / 100');
  assert.ok(await page.locator('#reveal').isHidden());
  await page.locator('#finish').click();
  await phase(page, 'ha il suo laghetto');
  await page.locator('#return-to-menu').click();
  await page.locator('.game-card.marble button').click();
  await page.locator('#launch').waitFor();
  await page.locator('#add-curve').click();
  await page.locator('#launch').click();
  await page.waitForFunction(() => document.querySelector('#score-line')?.textContent?.includes('Punteggio 100/100'));
  await page.locator('#marble-math').waitFor({state:'visible',timeout:45000});
  assert.ok(await page.locator('#marble-math').isVisible());
  console.log('A mixed production update was rejected, then a complete update activated and won offline with touch at 390 px.');
  await delay(50);
} finally {
  await browser.close();
  server.close();
}
