import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { valley } from "../src/content/valley.mjs";
import { solutions } from "./valley-witnesses.mjs";
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? "@playwright/test");
const base = process.env.RUSCELLO_URL ?? "http://127.0.0.1:8000";
const output = process.env.RUSCELLO_ARTIFACTS ?? "/tmp/ruscello-playtest";
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
const viewport = { width: 1280, height: 800 };

async function teacher(page) {
  await page.locator("#tools-menu summary").click();
  await page.locator("#master-button").click();
  await page.locator("#master-pin").fill("2468");
  await page.getByRole("button", { name: "Entra" }).click();
}

async function trial(level, win, size = viewport) {
  const name = `${level.id}-${win ? "vittoria" : "sconfitta"}`;
  const context = await browser.newContext({ viewport: size, recordVideo: { dir: output, size: { width: 900, height: 560 } },
    hasTouch: size.width < 1280, reducedMotion: "reduce" });
  const page = await context.newPage();
  const video = page.video();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  const id = (value) => page.locator("#" + value);
  try {
    await page.goto(base);
    if (level.id === "mill") {
      await id("journey-start").click();
      await page.locator(".world-resume").click();
    } else {
      await teacher(page);
      if (win && solutions[level.id].at > 0) await id("master-lesson").check();
      await id("master-level").selectOption(level.id);
      await id("master-play").click();
    }
    const scene = page.locator("#valley-scene[data-diorama=ready]");
    await scene.waitFor();
    assert.equal(await page.evaluate(() => document.body.scrollWidth), size.width);
    const witness = solutions[level.id];
    const clickAction = () => id({ field: "field-upper", gate: "gate-action", drain: "drain-action" }[witness.kind]).click();
    if (win && witness.kind === "log") await scene.press("Enter");
    if (win && witness.kind === "field") {
      const bounds = await scene.boundingBox();
      await scene.click({ position: { x: bounds.width * .45, y: bounds.height * .49 } });
      await scene.click({ position: { x: bounds.width * .61, y: bounds.height * .53 } });
      await clickAction();
    }
    if (win && witness.at > 0) {
      for (let tick = 1; tick <= Math.round(witness.at / .125); tick += 1) {
        await id("round-step").click();
        await page.waitForFunction(time => Number(document.querySelector("#round-clock").dataset.time) >= time, tick * .125);
      }
      if (level.chapter === 2) {
        await id("lens-action").click();
        await id("ghost-play").click();
        await page.waitForFunction(() => document.querySelector("#trace-info").textContent.startsWith("Fantasma"));
        if (level.teaching.forecast === "recent") {
          const time = await id("round-clock").textContent();
          await id("model-gate").click();
          await page.getByText(/28×14 celle/).waitFor();
          assert.equal(await id("round-clock").textContent(), time);
          await id("ghost-play").click();
          await page.waitForFunction(() => document.querySelector("#trace-info").textContent.includes("quota locale"));
        }
        await page.screenshot({path: `${output}/${level.id}-modello.png`});
        await id("lens-action").click();
      }
      await clickAction();
    }
    await id("round-fast").click();
    await id("round-fast").click();
    await id("round-play").click();
    await id("round-result").waitFor({ timeout: 35000 });
    assert.equal(await id("round-result").getAttribute("data-won"), String(win),
      `${name}: ${await id("result-reason").textContent()}`);
    await page.screenshot({ path: `${output}/${name}.png` });
    if (!win) {
      await id("result-replay").click();
      assert.equal(await id("round-result").isVisible(), false);
      await id("round-result").waitFor();
    }
    assert.deepEqual(errors, [], name);
    console.log(`${name} ✓`);
  } finally {
    await context.close();
    if (video) {
      await video.saveAs(`${output}/${name}.webm`);
      await video.delete();
    }
  }
}

try {
  const quick = process.argv.find((arg) => arg.startsWith("--level="))?.split("=")[1];
  const cards = quick ? valley.filter(({ id }) => id === quick) : valley;
  for (const [index, level] of cards.entries()) {
    await Promise.all([trial(level, true, index === 1 ? { width: 390, height: 844 } : viewport),
      trial(level, false, index === 2 ? { width: 1024, height: 768 } : viewport)]);
  }
} finally {
  await browser.close();
}
