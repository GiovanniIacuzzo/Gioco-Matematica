import { chapterArt } from "./model-icons.mjs";
import { math, sampleText } from "./math-display.mjs";

const hints = [
  "Tocca il plastico e trascina per guardare il ruscello da un altro lato. Con la tastiera usa le frecce.",
  "Apri la lente e tocca l’acqua per leggere una misura. Con la tastiera premi Invio sul plastico.",
  "Inizia alla sorgente. In ogni luogo esplori un’idea, la provi e raccogli le misure nel Quaderno."
];

export function renderWorld(container, chapters, cards, records, unlocked, open, tutorial, finishTutorial) {
  const section = document.createElement("div");
  section.className = "world-map";
  section.innerHTML = `
    <div class="world-stage">
      <canvas tabindex="0" aria-label="Plastico del percorso dalla sorgente al villaggio"></canvas>
      <div class="world-stage-tools">
        <button type="button" aria-pressed="false">Lente del modellista</button>
        <output></output>
      </div>
    </div>
    <div class="world-guide">
      <img src="./src/web/nilo.svg" alt="" width="58" height="58">
      <div><strong>Nilo</strong><p aria-live="polite"></p></div>
      <button type="button">Avanti</button>
    </div>
    <nav class="world-stops" aria-label="Luoghi del ruscello"></nav>
    <section class="world-activities" aria-label="Tappe del capitolo"></section>`;
  const canvas = section.querySelector("canvas");
  const lens = section.querySelector(".world-stage button");
  const sample = section.querySelector("output");
  const guide = section.querySelector(".world-guide p");
  const advance = section.querySelector(".world-guide button");
  const navigation = section.querySelector("nav");
  const activities = section.querySelector(".world-activities");
  let step = tutorial ? 0 : hints.length;
  let alive = true, scene, worker;
  const intro = () => {
    guide.textContent = hints[Math.min(step, hints.length - 1)];
    advance.hidden = step >= hints.length;
    advance.textContent = step === hints.length - 1 ? "Ho capito" : "Avanti";
  };
  advance.addEventListener("click", () => {
    step += 1;
    if (step === hints.length) finishTutorial();
    intro();
  });
  intro();

  const active = cards.find((card) => unlocked(card) && !records[card.id]?.won) ?? cards.at(-1);
  const resume = document.createElement("button");
  resume.type = "button";
  resume.className = "primary world-resume";
  resume.textContent = records[active.id]?.won ? `Rivedi: ${active.name}` : `Inizia: ${active.name}`;
  resume.addEventListener("click", () => open(active));
  section.prepend(resume);
  const buttons = chapters.map((chapter, i) => {
    const group = cards.filter((card) => card.chapter === i);
    const done = group.filter((card) => records[card.id]?.won).length;
    const button = document.createElement("button");
    button.type = "button";
    button.disabled = !group.some(unlocked);
    button.append(chapterArt(i));
    const label = document.createElement("strong");
    label.textContent = `${i + 1}. ${chapter}`;
    const status = document.createElement("small");
    status.textContent = button.disabled ? "Bloccato" : `★ ${done} / ${group.length}`;
    button.append(label, status);
    button.addEventListener("click", () => select(i));
    return button;
  });
  navigation.append(...buttons);
  function select(index) {
    for (const [i, button] of buttons.entries()) button.setAttribute("aria-pressed", String(i === index));
    const title = document.createElement("h2");
    title.textContent = chapters[index];
    const list = document.createElement("div");
    for (const card of cards.filter((item) => item.chapter === index)) {
      const button = document.createElement("button");
      button.type = "button";
      button.disabled = !unlocked(card);
      button.textContent = `${records[card.id]?.won ? "✓ " : ""}${card.name}`;
      button.addEventListener("click", () => open(card));
      list.append(button);
    }
    activities.replaceChildren(title, list);
  }
  select(active.chapter);
  container.replaceChildren(section);

  lens.disabled = true;
  lens.addEventListener("click", () => {
    const on = lens.getAttribute("aria-pressed") !== "true";
    lens.setAttribute("aria-pressed", String(on));
    scene?.lens(on);
    if (on) math(sample, String.raw`\eta=z+h`);
    else sample.textContent = "";
  });
  canvas.addEventListener("model-sample", ({ detail }) => { sample.textContent = sampleText(detail); });
  import("./diorama.mjs").then(({ createDiorama }) => {
    if (!alive) return;
    const waypoints = chapters.map((_, i) => ({
      x: -1.67 + i * .65,
      y: i % 2 ? .54 : -.46,
      state: i === active.chapter ? "current" : buttons[i].disabled ? "locked" : "won"
    }));
    scene = createDiorama(canvas, { compact: true, waypoints });
    if (!scene) return;
    worker = new Worker(new URL("./journey-worker.mjs", import.meta.url), { type: "module" });
    worker.addEventListener("message", ({ data }) => {
      worker.terminate();
      if (!alive || !data.result) return;
      scene.use(data.result);
      lens.disabled = false;
    });
    worker.postMessage({ id: 1, kind: "hero" });
  }).catch(() => { canvas.hidden = true; });
  return () => {
    alive = false;
    worker?.terminate();
    scene?.destroy();
  };
}
