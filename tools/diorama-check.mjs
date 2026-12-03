import assert from "node:assert/strict";
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");
const browser = await chromium.launch();
const base = process.env.RUSCELLO_URL ?? "http://127.0.0.1:8000";
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  await page.goto(base);
  const surface = page.locator("#title-diorama[data-diorama=ready]");
  await surface.waitFor();
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const before = await surface.screenshot();
  await page.locator("#title-lens").click();
  assert.equal(await page.locator("#title-lens").getAttribute("aria-pressed"), "true");
  assert.match(await page.locator("#title-equation annotation").textContent(), /al tronco/);
  await surface.press("Enter");
  assert.match(await page.locator("#title-sample").textContent(), /Cella.*η/);
  await surface.press("ArrowRight");
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.notDeepEqual(await surface.screenshot(), before);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 390);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.getByRole("button", { name: "Gioca" }).click();
  await page.locator("#tools-menu summary").click();
  await page.locator("#master-button").click();
  await page.locator("#master-pin").fill("2468");
  await page.getByRole("button", { name: "Entra" }).click();
  await page.locator("#master-level").selectOption("mod-villaggio");
  await page.locator("#master-play").click();
  await page.locator("#project-diorama[data-diorama=ready]").waitFor();
  await page.locator("#project-lens").click();
  await page.locator("#project-diorama").press("Enter");
  assert.match(await page.locator("#project-sample").textContent(), /Cella.*η/);
  const x = page.locator("#journey-wall-x");
  const original = await x.inputValue();
  await page.locator("#project-place").click();
  assert.equal(await page.locator("#project-lens").getAttribute("aria-pressed"), "false");
  const target = page.locator("#project-diorama");
  const bounds = await target.boundingBox();
  await target.click({ position: { x: bounds.width * .60, y: bounds.height * .50 } });
  assert.notEqual(await x.inputValue(), original);
  await page.getByText(/Area del riquadro.*profondità media/).waitFor();
  await page.close();

  const fallback = await browser.newPage();
  await fallback.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...rest) {
      return type === "webgl2" ? null : original.call(this, type, ...rest);
    };
  });
  await fallback.goto(base);
  await fallback.locator("#journey-start").click();
  await fallback.getByRole("button", { name: "Cosa tenere", exact: true }).click();
  await fallback.getByRole("heading", { name: "Cosa tenere", exact: true }).waitFor();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
