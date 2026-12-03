import { mkdir } from "node:fs/promises";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");
const base = process.env.RUSCELLO_URL ?? "http://127.0.0.1:8000";
const output = process.argv[2];
if (!output) throw new Error("Indica la cartella di destinazione degli screenshot.");
await mkdir(output, { recursive: true });

const browser = await chromium.launch();
try {
  for (const [label, width, height] of [["lim", 1920, 1080], ["desktop", 1280, 800],
    ["ipad", 1024, 768], ["telefono", 390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: "reduce",
      hasTouch: ["telefono", "ipad"].includes(label) });
    await page.goto(base);
    if (process.argv.includes("--diorama")) await page.locator("#title-diorama[data-diorama=ready]").waitFor();
    if (process.argv.includes("--title")) {
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await page.screenshot({path: `${output}/${label}-titolo.png`});
    }
    if (process.argv.includes("--diorama")) {
      await page.locator("#title-lens").click();
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await page.screenshot({path: `${output}/${label}-lente.png`});
    }
    if (process.argv.includes("--journey")) {
      await page.locator("#journey-start").click();
      if (process.argv.includes("--world")) {
        await page.locator(".world-stage canvas[data-diorama=ready]").waitFor();
        await page.screenshot({path: `${output}/${label}-mappa.png`});
      }
      await page.getByRole("button", { name: "Cosa tenere", exact: true }).click();
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await page.screenshot({ path: `${output}/${label}-viaggio.png` });
      await page.locator("#tools-menu summary").click();
      await page.locator("#play-button").click();
    } else {
      await page.locator("#tools-menu summary").click();
      await page.locator("#play-button").click();
    }
    if (process.argv.includes("--master")) {
      await page.locator("#tools-menu summary").click();
      await page.getByRole("button", { name: "Pannello insegnante" }).click();
      await page.locator("#master-pin").fill("2468");
      await page.getByRole("button", { name: "Entra" }).click();
      await page.locator("#master-body").waitFor();
      await page.screenshot({ path: `${output}/${label}-insegnante.png` });
      await page.locator("#master-close").click();
    }
    if (process.argv.includes("--laboratory")) {
      await page.locator("#tools-menu summary").click();
      await page.getByRole("button", { name: "Apri il Laboratorio" }).click();
      await page.locator("#lab-kind").selectOption("fem");
      await page.getByText(/residuo P1/).waitFor();
      await page.screenshot({ path: `${output}/${label}-laboratorio.png` });
      await page.locator("#tools-menu summary").click();
      await page.locator("#play-button").click();
    }
    await page.getByRole("button", { name: /Un punto sul fiume/ }).click();
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.screenshot({ path: `${output}/${label}.png` });
    if (process.argv.includes("--project")) {
      await page.locator("#tools-menu summary").click();
      await page.locator("#master-button").click();
      await page.locator("#master-pin").fill("2468");
      await page.getByRole("button", { name: "Entra" }).click();
      await page.locator("#master-level").selectOption("mod-villaggio");
      await page.locator("#master-play").click();
      await page.locator("#project-diorama[data-diorama=ready]").waitFor();
      await page.locator("#project-place").click();
      await page.locator("#journey-title").evaluate((heading) => heading.scrollIntoView());
      await page.screenshot({path: `${output}/${label}-villaggio.png`});
    }
    await page.close();
  }
} finally {
  await browser.close();
}
