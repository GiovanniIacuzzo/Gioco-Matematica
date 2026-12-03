import assert from "node:assert/strict";
import { journey } from "../src/levels/journey.mjs";
import { calibration, project } from "../src/core/project.mjs";
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");
const browser = await chromium.launch();
const base = process.env.RUSCELLO_URL ?? "http://127.0.0.1:8000";
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
const id = (value) => page.locator("#" + value);
try {
  await page.goto(base);
  await id("journey-start").click();
  await page.getByRole("button", { name: "Cosa tenere" }).click();
  await id("journey-hint").click();
  assert.equal(await id("journey-hints").locator("li").count(), 1);
  for (const [index, card] of journey.entries()) {
    await page.getByRole("heading", { name: card.name, exact: true }).waitFor();
    assert.equal(await id("journey-cycle").locator("[aria-current=step]").count(), 1);
    const task = card.describe(0);
    if (task.experiment === "calibration") {
      await id("journey-calibration").locator("table").waitFor();
      const data = calibration();
      await id("journey-options").locator("input").nth(data.models.indexOf(data.best)).check();
    } else if (task.experiment === "project") {
      await id("journey-wall-angle").evaluate((element) => { element.value = 90; element.dispatchEvent(new Event("input")); });
      const estimate = project({ x: 2, y: 1, angle: Math.PI / 2 }).estimate;
      await id("journey-number").fill(String(estimate));
    } else if (task.response.options) {
      await id("journey-options").locator("input").nth(task.response.answer).check();
    } else {
      await id("journey-number").fill(String(task.response.answer));
    }
    await page.getByRole("button", { name: "Verifica la previsione" }).click();
    await page.getByText(/Previsione verificata/).waitFor();
    if (index + 1 < journey.length) await id("journey-next").click();
  }
  await id("notebook-button").click();
  assert.equal(await id("book-entries").locator("article").count(), journey.length);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
