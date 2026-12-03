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
const sizes = [
  ["desktop", viewport],
  ["lim", { width: 1920, height: 1080 }],
  ["ipad", { width: 1024, height: 768 }],
  ["telefono", { width: 390, height: 844 }]
];

async function teacher(page) {
  await page.locator("#tools-menu summary").click();
  await page.locator("#master-button").click();
  await page.locator("#master-pin").fill("2468");
  await page.getByRole("button", { name: "Entra" }).click();
}

async function trial(level, win, size = viewport, label = "") {
  const name = `${label ? label + "-" : ""}${level.id}-${win ? "vittoria" : "sconfitta"}`;
  const touch = size.width < 1280;
  const recordVideo = !label || label === "desktop" ? { dir: output, size: { width: 900, height: 560 } } : undefined;
  const context = await browser.newContext({ viewport: size, recordVideo, hasTouch: touch, reducedMotion: "reduce" });
  const page = await context.newPage();
  const video = page.video();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  const id = (value) => page.locator("#" + value);
  const command = (node) => touch ? node.tap() : node.click();
  try {
    await page.goto(base);
    if (level.id === "mill") {
      await command(id("journey-start"));
      await command(page.locator(".world-resume"));
    } else {
      await teacher(page);
      if (win && solutions[level.id].at > 0) await id("master-lesson").check();
      await id("master-level").selectOption(level.id);
      await command(id("master-play"));
    }
    const scene = page.locator("#valley-scene[data-diorama=ready]");
    await scene.waitFor();
    assert.equal(await page.evaluate(() => document.body.scrollWidth), size.width);
    const witness = solutions[level.id];
    const clickAction = () => command(id({ field: "field-upper", gate: "gate-action", drain: "drain-action" }[witness.kind]));
    if (win && witness.kind === "log") await scene.press("Enter");
    if (win && witness.kind === "field") {
      const bounds = await scene.boundingBox();
      await scene.click({ position: { x: bounds.width * .45, y: bounds.height * .49 } });
      await scene.click({ position: { x: bounds.width * .61, y: bounds.height * .53 } });
    }
    if (win && witness.at > 0) {
      for (let tick = 1; tick <= Math.round(witness.at / .125); tick += 1) {
        await command(id("round-step"));
        await page.waitForFunction(time => Number(document.querySelector("#round-clock").dataset.time) >= time, tick * .125);
      }
      if (level.chapter === 2) {
        await command(id("lens-action"));
        await command(id("ghost-play"));
        await page.waitForFunction(() => document.querySelector("#trace-info").textContent.startsWith("Fantasma"));
        if (level.teaching.forecast === "recent") {
          const time = await id("round-clock").textContent();
          await command(id("model-gate"));
          await page.getByText(/28×14 celle/).waitFor();
          assert.equal(await id("round-clock").textContent(), time);
          await command(id("ghost-play"));
          await page.waitForFunction(() => document.querySelector("#trace-info").textContent.includes("quota locale"));
        }
        await page.screenshot({path: `${output}/${label ? label + "-" : ""}${level.id}-modello.png`});
        await command(id("lens-action"));
      }
      await clickAction();
    }
    await command(id("round-fast"));
    await command(id("round-fast"));
    await command(id("round-play"));
    await id("round-result").waitFor({ timeout: 35000 });
    assert.equal(await id("round-result").getAttribute("data-won"), String(win),
      `${name}: ${await id("result-reason").textContent()}`);
    await page.screenshot({ path: `${output}/${name}.png` });
    if (!win) {
      await command(id("result-replay"));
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
  if (process.argv.includes("--all-sizes")) {
    for (const [label, size] of sizes) {
      for (const level of cards) await Promise.all([trial(level, true, size, label), trial(level, false, size, label)]);
    }
  } else {
    for (const [index, level] of cards.entries()) {
      await Promise.all([trial(level, true, index === 1 ? sizes[3][1] : viewport),
        trial(level, false, index === 2 ? sizes[2][1] : viewport)]);
    }
  }
} finally {
  await browser.close();
}
