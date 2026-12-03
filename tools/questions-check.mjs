import assert from "node:assert/strict";
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");
const browser = await chromium.launch();
const base = process.env.RUSCELLO_URL ?? "http://127.0.0.1:8000";
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
const id = (v) => page.locator("#" + v);
try {
  await page.goto(base);
  await id("journey-start").click();
  await page.getByRole("button", { name: "Cosa tenere", exact: true }).click();
  const confirm = page.locator("#journey-verify");
  await confirm.click();
  assert.match(await id("journey-days").textContent(), /3 di 3/);
  assert.match(await id("journey-feedback").textContent(), /formato/);
  for (let i = 0; i < 3; i += 1) await id("journey-hint").click();
  assert.equal(await id("journey-hints").locator("li").count(), 3);
  assert.ok(await id("journey-hint").isDisabled());
  await id("journey-options").locator("input").nth(1).check();
  await confirm.click();
  assert.match(await id("journey-days").textContent(), /2 di 3/);
  assert.match(await id("journey-solution").textContent(), /0,01 < 0,1 < 4/);
  assert.ok(await id("journey-solution").isVisible());
  await id("journey-retry").click();
  assert.match(await id("journey-days").textContent(), /2 di 3/);
  await id("journey-options").locator("input").nth(0).check();
  await confirm.click();
  await page.getByText(/Risposta corretta/).waitFor();
  assert.match(await id("journey-days").textContent(), /2 di 3/);
  assert.equal(await id("journey-feedback").getAttribute("data-tone"), "correct");
  assert.equal(await page.evaluate(() => document.body.scrollWidth), 390);
} finally {
  await browser.close();
}
