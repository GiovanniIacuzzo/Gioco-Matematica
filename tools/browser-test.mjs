import { chromium } from 'playwright';
import { hosting } from './google/policy.mjs';
import { preview } from 'vite';
import assert from 'node:assert/strict';
const headers = Object.fromEntries(
  hosting('test', true).hosting.headers[0].headers.map(({ key, value }) => [key, value]),
);
const server = await preview({
  configFile: false,
  root: 'apps/web',
  preview: { headers, host: '127.0.0.1', port: 4182, strictPort: true },
});
let browser;
try {
  browser = await chromium.launch();
  const page = await browser.newPage({ hasTouch: true, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (message) => {
    if (message.text().startsWith('CSP-TEST ')) errors.push(message.text());
  });
  await page.addInitScript(() =>
    document.addEventListener('securitypolicyviolation', (e) =>
      console.error('CSP-TEST ' + e.effectiveDirective),
    ),
  );
  const url = 'http://127.0.0.1:4182/';
  for (const [width, height] of [
    [1366, 800],
    [844, 390],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto(url);
    await page.waitForSelector('#team-name');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await page.fill('#team-name', 'Prova locale');
  await page.click('#team-form .cta');
  await page.click('#home');
  await page.waitForSelector('#game-cards');
  for (const [game, title] of [
    ['marble-star-challenge', 'La prima rampa'],
    ['curve-architect', 'Prima discesa'],
    ['chess', 'Cattura la donna'],
  ]) {
    await page.goto(url + '?game=' + game + '&mode=classic');
    await page.locator('body').getByText(title, { exact: true }).filter({ visible: true }).first().waitFor();
    for (const [width, height] of [
      [390, 844],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
      );
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), game + width);
    }
    await page.setViewportSize({ width: 390, height: 844 });
  }
  assert.deepEqual(errors, []);
  console.log('Home, squadra e tre tutorial verificati');
} finally {
  await browser?.close();
  server.httpServer.close();
}
