import { math, sampleText } from "./math-display.mjs";

export function loadHero($, onReady) {
  let worker, replica, closing = false;
  const canvas = $("title-diorama");
  const button = $("title-lens");
  function setLens(active) {
    replica?.lens(active);
    $("title-sample").hidden = !active;
    $("title-sample").textContent = "Tocca una cella o premi Invio per misurarla.";
    button.setAttribute("aria-pressed", String(active));
    math($("title-equation"), active
      ? String.raw`\mathbf u\cdot\mathbf n=0\quad\text{al tronco}`
      : String.raw`\eta(x,y,t)=z(x,y)+h(x,y,t)`);
  }
  async function start() {
    try {
      const { createDiorama } = await import("../render/diorama.mjs");
      if (closing) return;
      replica = createDiorama(canvas);
      if (!replica) return;
      worker = new Worker(new URL("../sim/worker.ts", import.meta.url), { type: "module" });
      worker.addEventListener("message", ({ data }) => {
        worker?.terminate();
        worker = null;
        if (closing || !data.result) return;
        $("hero-model").hidden = false;
        $("home").classList.add("has-diorama");
        replica.use(data.result);
        setLens(false);
        onReady();
      });
      worker.postMessage({ id: 1, kind: "hero" });
    } catch {
      replica?.destroy();
    }
  }
  canvas.addEventListener("model-sample", ({ detail }) => { $("title-sample").textContent = sampleText(detail); });
  button.addEventListener("click", () => setLens(button.getAttribute("aria-pressed") !== "true"));
  start();
  return {
    stop() {
      closing = true;
      worker?.terminate();
      replica?.destroy();
      worker = null;
      replica = null;
    }
  };
}
