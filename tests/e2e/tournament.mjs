import { chromium } from '../../build/browser/node_modules/playwright-core/index.mjs';
import assert from 'node:assert/strict';
import { puzzle } from '../../games/chess/web/puzzles.ts';
import { slot } from '../../shared/chessSlots.ts';
import { stages } from '../../shared/cup.ts';

// Run only against the static demo in a fresh browser context.
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
p.setDefaultTimeout(15000);
p.on('pageerror', (e) => {
  console.error(e);
  process.exitCode = 1;
});
p.on('dialog', (d) => d.accept());
const click = (s) => p.click(s);
const play = async (m) => {
  await click('[data-sq="' + m.slice(0, 2) + '"]');
  await click('[data-sq="' + m.slice(2, 4) + '"]');
  if (m[4])
    await click(
      '#promotion button:nth-child(' + ('qrbn'.indexOf(m[4]) + 1) + ')',
    );
};
try {
  await p.goto('http://127.0.0.1:8137/');
  await p.fill('#team-name', 'I Cavalieri');
  await click('#team-form button');
  await click('#enter');
  await p.waitForSelector('.game-card');
  assert.equal(await p.locator('.slots span').count(), 15);
  for (const [i, t] of ['#begin', '#start-race', '#start'].entries()) {
    await p.locator('.game-card .actions .cta').nth(0).click();
    await click(t);
    if (i < 2) {
      await p.waitForSelector('#next-level');
      for (let j = 1; j <= 5; j++) {
        console.log(
          i,
          j,
          await p.innerText('#level-label'),
          await p.innerText('#level-title'),
        );
        assert.match(
          await p.innerText('#level-label'),
          new RegExp(j + ' *\\/ *5'),
        );
        if (j < 5) await click('#next-level');
      }
      await click('#results');
      assert.equal(
        await p.locator(i ? '#stages button' : '#jump button').count(),
        5,
      );
      await click(i ? '#finish' : '#submit-round');
      await p.waitForSelector('.game-card');
    } else {
      await p.waitForSelector('#board');
      const ids = stages('SFIDA', 'chess', 8).map(slot);
      await p.setViewportSize({ width: 390, height: 844 });
      for (const [i, id] of ids.entries()) {
        await click('#tabs button:nth-child(' + (i + 1) + ')');
        for (const [j, m] of puzzle(id).moves.entries()) {
          if (i !== 4 && j % 2) {
            await p.waitForTimeout(900);
            continue;
          }
          await play(m);
          if (i === 4 && j === 0) {
            await p.reload();
            await p.waitForSelector('#board');
          }
        }
        if (i === 4) await click('#run');
        await p.waitForSelector('#feedback.win');
        console.log(id, await p.innerText('#feedback'));
      }
      await click('#deliver');
      await click('#yes');
      assert.match(await p.innerText('.brief h1'), /500 \/ 500/);
      await click('#return');
      await p.waitForSelector('#session-total');
      console.log('end', await p.innerText('#session-total'));
      assert.match(await p.innerText('#session-total'), /33,3/);
    }
  }
} catch (e) {
  console.error(e);
  console.log((await p.innerText('body')).slice(-500));
  process.exitCode = 1;
} finally {
  await browser.close();
}
