import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { PerspectiveCamera, Vector3 } from "../src/ui/vendor/three.module.min.js";

const browser = await chromium.launch();
const url = process.env.RUSCELLO_URL ?? "http://127.0.0.1:8000";
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const id = (key) => page.locator("#" + key);

async function unlock(pin) {
  await page.locator("#tools-menu summary").tap();
  await id("master-button").tap();
  await id("master-pin").fill(pin);
  await page.getByRole("button", { name: "Entra" }).tap();
}

async function scenePosition(scene, x, y, z) {
  const box = await scene.boundingBox();
  const mobile = await page.evaluate(() => innerWidth < 650);
  const tilt = mobile ? 1.15 : .72, heading = -.52, orbit = 6.05;
  const camera = new PerspectiveCamera(35, box.width / box.height, .1, 35);
  camera.position.set(Math.sin(heading) * orbit * Math.cos(tilt), orbit * Math.sin(tilt),
    Math.cos(heading) * orbit * Math.cos(tilt));
  camera.lookAt(0, .07, 0);
  camera.updateMatrixWorld(true);
  const p = new Vector3(x, y, z).project(camera);
  return { x: box.x + (p.x + 1) * box.width / 2, y: box.y + (1 - p.y) * box.height / 2 };
}

try {
  await page.goto(url);
  await id("journey-start").tap();
  await page.locator(".world-resume").tap();
  let scene = page.locator("#valley-scene[data-diorama=ready]");
  await scene.waitFor();
  await scene.press("Enter");
  await id("round-fast").tap();
  await id("round-fast").tap();
  await id("round-play").tap();
  await page.locator("#round-result[data-won=true]").waitFor();
  await id("result-next").tap();
  await id("notebook-button").tap();
  await page.getByText("Cosa è successo, matematicamente", { exact: true }).filter({ visible: true }).waitFor();
  const saved = await id("book-entries").textContent();
  assert.match(saved, /litri raccolti/);
  await id("book").getByRole("button", { name: "Chiudi", exact: true }).tap();
  await page.reload();
  await id("notebook-button").tap();
  assert.equal(await id("book-entries").textContent(), saved);
  await id("book").getByRole("button", { name: "Chiudi", exact: true }).tap();

  await unlock("0000");
  assert.match(await id("master-status").textContent(), /PIN errato/);
  await id("master-pin").fill("2468");
  await page.getByRole("button", { name: "Entra" }).tap();
  await id("master-lesson").check();
  await id("master-all").check();
  await id("master-level").selectOption("slope");
  await id("master-play").tap();
  scene = page.locator("#valley-scene[data-diorama=ready]");
  await scene.waitFor();
  await id("round-step").tap();
  await page.waitForFunction(() => Number(document.querySelector("#round-clock").dataset.time) === .125);
  await page.waitForTimeout(300);
  const gate = await scenePosition(scene, -1.5, .41, 0);
  await page.touchscreen.tap(gate.x, gate.y);
  await page.getByText(/Paratoia in movimento/).waitFor();
  await id("round-play").tap();
  await page.waitForFunction(() => Number(document.querySelector("#round-clock").dataset.time) > .3);
  await id("trail-button").tap();
  await page.waitForTimeout(500);
  assert.equal(await id("round-result").isVisible(), false);
  assert.equal(await id("valley-map").isVisible(), true);
  await page.setViewportSize({ width: 844, height: 390 });
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 844);
  await page.locator("#tools-menu summary").tap();
  await id("master-button").tap();
  await id("master-level").selectOption("mill");
  page.once("dialog", dialog => dialog.accept());
  await id("master-reset-one").tap();
  await id("master").getByRole("button", { name: "Chiudi", exact: true }).tap();
  await id("notebook-button").tap();
  assert.match(await id("book-entries").textContent(), /prime misure/);
  assert.deepEqual(errors, []);
  console.log("Touch, paratoia 3D, Quaderno, PIN, passo, uscita e rotazione schermo verificati.");
} finally {
  await browser.close();
}
