import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { compileLevel } from "../src/core/level.mjs";
import { award } from "../src/core/learning.mjs";
import { runSimulation } from "../src/core/simulation.mjs";
import { campaign } from "../src/levels/campaign.mjs";
import { witnesses } from "./witnesses.mjs";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");
const base = process.env.RUSCELLO_URL ?? "http://127.0.0.1:8000";
const output = process.env.RUSCELLO_SCREENSHOTS ?? "/tmp/ruscello-screenshots";
await mkdir(output, { recursive: true });

async function sourceRegression(browser) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  try {
    await page.goto(base);
    await page.locator("#tools-menu summary").click();
    await page.locator("#play-button").click();
    await page.getByRole("button", { name: /Un punto sul fiume/ }).click();
    const map = page.locator("#map");
    const frame = () => page.evaluate(() => new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const count = () => map.evaluate((canvas) => {
      const sx = canvas.width / 900;
      const sy = canvas.height / 460;
      const { data } = canvas.getContext("2d").getImageData(65 * sx, 165 * sy, 92 * sx, 19 * sy);
      let total = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] === 255 && data[i + 1] === 240 && data[i + 2] === 206) total += 1;
      }
      return total;
    });
    const clickAt = async (x, y) => {
      const bounds = await map.boundingBox();
      await page.mouse.click(bounds.x + bounds.width * x / 900, bounds.y + bounds.height * y / 460);
    };
    await frame();
    const original = await count();
    assert.ok(original > 100, "Etichetta della sorgente presente all’avvio");
    await clickAt(100, 179);
    await frame();
    assert.ok(await count() >= original * 0.8, "Sorgente leggibile con un tronco dietro al nome");
    await page.getByRole("button", { name: /Sonda ·/ }).click();
    await clickAt(65, 232);
    await page.getByText(/Sonda attiva per 5 s/).waitFor();
    await page.getByText("Sondaggio terminato.").waitFor();
    await frame();
    assert.ok(await count() >= original * 0.8, "Sorgente leggibile dopo lo spegnimento della sonda");
    await page.locator("#undo").click();
    assert.match(await page.locator("#budget").textContent(), /1 di 1/);
    await page.locator("#redo").click();
    assert.match(await page.locator("#budget").textContent(), /0 di 1/);
    await page.locator("#start").click();
    await page.locator("#forecast-value").fill("5");
    await page.getByRole("button", { name: "Conferma e prova" }).click();
    await page.getByRole("button", { name: "Apri la mappa del viaggio" }).click();
    await page.locator("#tools-menu summary").click();
    await page.locator("#play-button").click();
    await page.getByRole("button", { name: /Un punto sul fiume/ }).click();
    assert.match(await page.locator("#days").textContent(), /2 rimaste/);
    assert.ok(!await page.locator("#result-dialog").isVisible(), "La prova interrotta non riapre il dialogo");
  } finally {
    await page.close();
  }
}

const browser = await chromium.launch();
const errors = [];
try {
  await sourceRegression(browser);
  for (const [label, width, height] of [["desktop", 1280, 800], ["lim", 1920, 1080], ["ipad", 1024, 768], ["telefono", 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: label === "telefono" || label === "ipad" });
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
    await page.goto(base);
    await page.screenshot({ path: `${output}/${label}-titolo.png` });
    await page.locator("#tools-menu summary").click();
    await page.locator("#play-button").click();
    await page.getByRole("button", { name: /Un punto sul fiume/ }).click();
    await page.screenshot({ path: `${output}/${label}-mappa.png` });
    if (label !== "desktop") {
      const contentWidth = await page.locator("body").evaluate((body) => body.scrollWidth);
      assert.ok(contentWidth <= width, `Overflow della pagina su ${label}`);
      await page.getByRole("button", { name: /Sonda ·/ }).click();
      if (label === "telefono" || label === "ipad") {
        const view = page.locator("#viewport");
        await view.scrollIntoViewIfNeeded();
        const bounds = await view.boundingBox();
        await page.touchscreen.tap(bounds.x + bounds.width * 0.62, bounds.y + bounds.height * 0.49);
      } else await page.locator("#map").press("Enter");
      await page.getByText(/Sonda attiva per 5 s/).waitFor();
      if (label === "telefono") {
        await page.setViewportSize({ width: 844, height: 390 });
        await page.getByRole("button", { name: "Comandi" }).click();
        await page.screenshot({ path: `${output}/telefono-orizzontale.png` });
      }
      await page.close();
      continue;
    }

    async function place(log, level, angleTask) {
      const map = page.locator("#map");
      await map.scrollIntoViewIfNeeded();
      await page.locator("#viewport").evaluate((viewport, { x, y, width, height }) => {
        const canvas = viewport.querySelector("canvas");
        viewport.scrollLeft = x / width * canvas.clientWidth - viewport.clientWidth / 2;
        viewport.scrollTop = y / height * canvas.clientHeight - viewport.clientHeight / 2;
      }, { x: log.x, y: log.y, width: level.width, height: level.height });
      const bounds = await map.boundingBox();
      const sx = bounds.width / level.width;
      const sy = bounds.height / level.height;
      const x = bounds.x + log.x * sx;
      const y = bounds.y + log.y * sy;
      await page.mouse.click(x, y);
      if (angleTask) {
        await page.getByRole("button", { name: "Calcola angolo" }).click();
        await page.locator("#angle-value").fill(String(log.angle * 180 / Math.PI));
        await page.getByRole("button", { name: "Applica angolo" }).click();
        return;
      }
      const handle = page.locator("#rotate-handle");
      const anchor = await handle.boundingBox();
      assert.ok(anchor);
      const hx = anchor.x + anchor.width / 2;
      const hy = anchor.y + anchor.height / 2;
      const initial = Math.atan2((hy - y) / sy, (hx - x) / sx);
      const desired = initial + log.angle - level.log.angle;
      await page.mouse.move(hx, hy);
      await page.mouse.down();
      await page.mouse.move(x + sx * 57 * Math.cos(desired), y + sy * 57 * Math.sin(desired), { steps: 6 });
      await page.mouse.up();
    }

    for (const [index, item] of campaign.entries()) {
      const level = compileLevel(item.definition);
      const winning = witnesses(item).findLast((logs) => award(item, runSimulation(level, logs), logs)[0]);
      for (const log of winning) await place(log, level, item.angleTask);
      await page.getByRole("button", { name: "Avvia prova" }).click();
      await page.getByRole("dialog", { name: "La previsione del gruppo" }).waitFor();
      await page.locator("#forecast-value").fill("impossibile");
      await page.getByRole("button", { name: "Conferma e prova" }).click();
      assert.match(await page.locator("#forecast-error").textContent(), /valido/);
      await page.locator("#forecast-value").fill("10");
      await page.getByRole("button", { name: "Conferma e prova" }).click();
      await page.getByRole("button", { name: "Velocità ×2" }).click();
      await page.getByRole("heading", { name: "Ce l’hai fatta!" }).waitFor();
      if (index === 0) await page.screenshot({ path: `${output}/desktop-risultato.png` });
      await page.locator("#next").click();
    }
    await page.getByRole("button", { name: "Quaderno" }).click();
    assert.equal(await page.locator("#book-entries article").count(), campaign.length);
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
