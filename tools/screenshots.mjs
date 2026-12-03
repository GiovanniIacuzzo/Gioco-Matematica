import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const base = process.env.RUSCELLO_URL ?? "http://127.0.0.1:8000";
const output = process.env.RUSCELLO_ARTIFACTS ?? "/tmp/ruscello-schermate";
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
const sizes = [["lim", 1920, 1080], ["desktop", 1280, 800], ["ipad", 1024, 768], ["telefono", 390, 844]];
try {
  for (const [label, width, height] of sizes) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 1280, reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(base);
    await page.locator("#title-diorama[data-diorama=ready]").waitFor();
    await page.screenshot({ path: `${output}/${label}-titolo.png` });
    await page.locator("#journey-start").click();
    await page.locator(".world-map canvas[data-diorama=ready]").waitFor();
    await page.screenshot({ path: `${output}/${label}-mappa.png` });
    await page.locator(".world-resume").click();
    await page.locator("#valley-scene[data-diorama=ready]").waitFor();
    await page.screenshot({ path: `${output}/${label}-mulino.png` });
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
    assert.deepEqual(errors, [], label);
    await page.close();
  }
} finally {
  await browser.close();
}
