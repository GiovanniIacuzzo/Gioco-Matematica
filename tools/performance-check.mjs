import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

const url = new URL(process.env.RUSCELLO_URL ?? "http://127.0.0.1:8000");
url.searchParams.set("debug", "1");
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(url.href);
  await page.locator("#journey-start").click();
  await page.locator(".world-resume").click();
  await page.locator("#valley-scene[data-diorama=ready]").press("Enter");
  await page.locator("#round-play").click();
  const result = await page.evaluate(async () => {
    const clock = document.querySelector("#round-clock");
    const start = performance.now(), clockStart = Number(clock.dataset.time);
    let elapsed = 0, frames = 0, worst = 0, last = start;
    await new Promise((resolve) => {
      function sample(now) {
        const gap = now - last;
        worst = Math.max(worst, gap);
        last = now;
        frames += 1;
        elapsed = now - start;
        if (elapsed < 2500) requestAnimationFrame(sample);
        else resolve();
      }
      requestAnimationFrame(sample);
    });
    const simS = Number(clock.dataset.time) - clockStart;
    return { wallS: elapsed / 1000, simS, factor: simS / (elapsed / 1000),
      fps: frames * 1000 / elapsed, maxFrameMs: worst,
      hud: document.querySelector("#simulation-debug").textContent };
  });
  assert.ok(result.factor > .86 && result.factor < 1.15, JSON.stringify(result));
  if (process.env.RUSCELLO_REFERENCE_PERF === "1") assert.ok(result.maxFrameMs <= 33, JSON.stringify(result));
  await page.locator("#round-play").click();
  await page.waitForTimeout(100);
  const paused = await page.locator("#round-clock").getAttribute("data-time");
  await page.waitForTimeout(300);
  assert.equal(await page.locator("#round-clock").getAttribute("data-time"), paused);
  for (const [speed, duration] of [[2, 500], [4, 420]]) {
    await page.locator("#round-fast").click();
    assert.equal(await page.locator("#round-fast").textContent(), `×${speed}`);
    const observed = await page.evaluate(async (duration) => {
      const clock = document.querySelector("#round-clock");
      const before = Number(clock.dataset.time), started = performance.now();
      document.querySelector("#round-play").click();
      await new Promise(resolve => setTimeout(resolve, duration));
      const after = Number(clock.dataset.time), elapsed = (performance.now() - started) / 1000;
      document.querySelector("#round-play").click();
      return (after - before) / elapsed;
    }, duration);
    const tolerance = speed === 2 ? .5 : .85;
    assert.ok(Math.abs(observed - speed) < tolerance, `Velocità ×${speed}: misurata ${observed}`);
  }
  assert.deepEqual(errors, []);
  console.log(JSON.stringify(result));
} finally {
  await browser.close();
}
