import { renderWorld } from "./world-route.mjs";
import { journeyEquations, math, sampleText } from "./math-display.mjs";
import { placementError } from "../core/geometry.mjs";
import { number } from "../core/learning.mjs";
import { parseForecast } from "../core/forecast.mjs";
import { levelSettings } from "../core/master.mjs";
import { journey, journeyChapters, modelCycle } from "../levels/journey.mjs";
import { linePlot, meshPlot, projectPlot, tankDiagram } from "./journey-plots.mjs";

const knobs = {
  secant: ["Semilarghezza dell’intervallo (s)", 0.1, 2, 0.1, 1.5],
  riemann: ["Numero di rettangoli", 2, 24, 1, 2],
  euler: ["Passo Δt (s)", 0.05, 0.5, 0.05, 0.5],
  stability: ["Passo Δt (s)", 0.25, 1.75, 0.25, 0.75],
  chain: ["Numero di celle", 12, 96, 12, 24],
  boundary: ["Angolo della parete (°)", 0, 180, 5, 70],
  mesh: ["Angolo del tronco (°)", 0, 180, 5, 35]
};
const f = number;
const exp = (n) => n.toExponential(3).replace(".", ",");
const points = (end, size = 41) => Array.from({ length: size }, (_, i) => end * i / (size - 1));
const graph = (x, lines, domain) => ({ x, lines: Object.entries(lines).map(([name, y]) => ({ name, y })), domain });

export function answerMatches(response, answer, overrideTolerance) {
  if (!Number.isFinite(answer)) return false;
  return response.options ? answer === response.answer :
    Math.abs(answer - response.answer) <= (overrideTolerance ?? response.tolerance) + 1e-10;
}

export function createJourney({ $, progress, save, openScreen, cue }) {
  let worker, pending, sequence = 0;
  let active, record, task, settings, latest, response, hints = 0, busy = false, practice = false;
  let volatile, clock;
  let diorama, dioramaModel, dioramaToken = 0, lens = false;
  let disposeWorld, placing = false;
  const state = () => progress.journey ??= {};
  const records = () => state().records ??= {};
  const visible = () => journey.filter((card) => card.depth <= levelSettings(progress.master.levels[card.id]).depth);
  const placement = () => ({
    x: $("journey-wall-x").valueAsNumber, y: $("journey-wall-y").valueAsNumber,
    angle: Math.PI / 180 * $("journey-wall-angle").valueAsNumber
  });

  function setPlacement(active) {
    placing = active;
    $("project-place").setAttribute("aria-pressed", String(active));
    $("project-place").textContent = active ? "Torna alla camera" : "Sposta il tronco";
    diorama?.place(active);
  }

  function canPlace() {
    return task?.experiment === "project" && !busy && !record.won && !record.awaiting && record.used < settings.days;
  }

  function moveWall(x, y) {
    if (!canPlace()) return;
    for (const [id, value] of [["journey-wall-x", x], ["journey-wall-y", y]]) {
      const field = $(id);
      field.valueAsNumber = Math.max(Number(field.min), Math.min(Number(field.max), value));
    }
    send("estimate", 0);
  }

  function setLens(active) {
    if (active) setPlacement(false);
    lens = active;
    $("project-lens").setAttribute("aria-pressed", String(lens));
    diorama?.lens(lens);
    $("project-sample").hidden = !lens;
    $("project-sample").textContent = "Tocca una cella o premi Invio per misurarla.";
    math($("project-equation"), lens
      ? String.raw`\boxed{\mathbf u\cdot\mathbf n=0}\quad\text{al tronco}`
      : String.raw`\eta=z+h`);
  }

  function discardDiorama() {
    dioramaToken += 1;
    diorama?.destroy();
    diorama = null;
    dioramaModel = null;
    setPlacement(false);
    $("project-diorama-shell").hidden = true;
  }

  async function loadDiorama() {
    const token = ++dioramaToken;
    try {
      const { createDiorama } = await import("./diorama.mjs");
      if (token !== dioramaToken || !active) return;
      diorama = createDiorama($("project-diorama"), { compact: true });
      if (diorama) {
        setLens(false);
        paint();
      }
    } catch {
      $("project-diorama-shell").hidden = true;
    }
  }

  $("project-diorama").addEventListener("model-sample", ({ detail }) => { $("project-sample").textContent = sampleText(detail); });
  $("project-lens").addEventListener("click", () => setLens(!lens));
  $("project-place").addEventListener("click", () => {
    if (!canPlace()) return;
    setLens(false);
    setPlacement(!placing);
    if (placing) $("journey-observation").textContent = "Tocca il letto per spostare il tronco. Regola l’inclinazione sotto il plastico.";
  });
  $("project-diorama").addEventListener("model-place", ({ detail }) => moveWall(detail.x, detail.y));

  function setup() {
    if (worker) return;
    worker = new Worker(new URL("./journey-worker.mjs", import.meta.url), { type: "module" });
    worker.addEventListener("message", ({ data }) => {
      if (data.id !== sequence || !active) return;
      $("journey-observation").textContent = "";
      if (data.error || !data.result) {
        $("journey-observation").textContent = data.error ?? "Calcolo non disponibile.";
        if (data.kind === "project") { busy = false; updateDays(); }
        return;
      }
      latest = data.result;
      if (data.kind === "calibration") setCalibration(latest);
      if (data.kind === "estimate") {
        $("journey-observation").textContent = `Area del riquadro ${f(latest.villageArea, 3)} m² · profondità media nel modello ${f(latest.meanDepth, 3)} m · limite ${f(latest.limit, 3)} m³.`;
      }
      if (data.kind === "chain") $("journey-observation").textContent =
        `Errore contro la gaussiana ${exp(latest.error)}. La griglia usa ${latest.cells} celle.`;
      if (data.kind === "project") {
        $("journey-observation").textContent = `Saint-Venant misura ${f(latest.actual, 3)} m³. Bilancio ${exp(latest.massError)} m³.`;
        const difference = Math.abs(volatile.answer - latest.actual);
        const allowed = progress.master.levels[active.id]
        ? Math.max(.001, settings.tolerance / 100 * Math.abs(latest.actual)) : response.tolerance;
        finish(latest.actual <= latest.limit && difference <= allowed + 1e-10,
          `|${f(volatile.answer, 3)} − ${f(latest.actual, 3)}| ≈ ${f(difference, 3)} m³; limite ${f(latest.limit, 3)} m³.`);
      }
      paint();
    });
    worker.addEventListener("error", () => { $("journey-observation").textContent = "Il Worker non risponde."; });
  }

  function send(kind, value, immediate = false) {
    clearTimeout(pending);
    const id = ++sequence;
    const message = { id, kind, value, variant: record.variant, placement: placement(),
      conductivity: Number($("journey-project-k").value) };
    $("journey-observation").textContent = "Calcolo in corso…";
    if (immediate) worker.postMessage(message);
    else pending = setTimeout(() => worker?.postMessage(message), 60);
  }

  function persist() { if (!practice) save(); }

  function setCalibration(data) {
    const table = document.createElement("table");
    const header = table.createTHead().insertRow();
    for (const label of ["K (m²/s)", "Sonda A (m)", "Sonda B (m)", "(Errore A)²", "(Errore B)²"]) {
      const cell = document.createElement("th");
      cell.scope = "col";
      cell.textContent = label;
      header.append(cell);
    }
    const body = table.createTBody();
    for (const model of data.models) {
      const row = body.insertRow();
      const squares = model.predictions.map((value, i) => f((value - data.observations[i]) ** 2, 6));
      for (const value of [f(model.conductivity, 2), ...model.predictions.map((v) => f(v, 3)), ...squares]) row.insertCell().textContent = value;
    }
    $("journey-data").textContent = `Misure: sonda A ${f(data.observations[0], 3)} m; sonda B ${f(data.observations[1], 3)} m. Somma i due errori al quadrato di ogni riga.`;
    $("journey-calibration").replaceChildren(table);
    const measured = { options: data.models.map((model) => `${f(model.conductivity, 2)} m²/s`),
      answer: data.models.indexOf(data.best) };
    setResponse(measured);
  }

  function setResponse(raw) {
    if (!raw) return;
    response = { ...raw };
    if (settings.answer !== null) response.answer = settings.answer;
    const selected = $("journey-options");
    selected.replaceChildren(...(response.options ?? []).map((name, i) => {
      const label = document.createElement("label");
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "journey-choice";
      radio.value = String(i);
      label.append(radio, document.createTextNode(name));
      return label;
    }));
    $("journey-unit").textContent = response.unit ?? "";
    $("journey-number-label").hidden = Boolean(response.options);
    $("journey-format").textContent = response.options ? "Scegli una risposta."
      : `Scrivi un numero. ${task.experiment === "project" && progress.master.levels[active.id] ? `Margine ammesso: ±${f(settings.tolerance, 2)}% della misura.` : `Margine ammesso: ±${f(tolerance(), 4)} ${response.unit}.`}`;
  }

  function tolerance() {
    return progress.master.levels[active.id] && task.experiment !== "project"
      ? Math.max(0.001, Math.abs(response.answer) * settings.tolerance / 100) : response.tolerance;
  }

  function paint() {
    if (!active || $("journey-room").hidden) return;
    const canvas = $("journey-plot");
    const value = $("journey-knob").valueAsNumber;
    let plot = task.plot;
    const experiment = task.experiment;
    const secondary = $("journey-secondary");
    secondary.hidden = experiment !== "stability" && (experiment !== "fundamental" || !(record.won || record.used >= settings.days));
    if (experiment === "secant") {
      const x = points(4);
      const h = (t) => 0.8 + 0.6 * t - 0.08 * t ** 2 + 0.015 * (t - 2) ** 3;
      const left = 2 - value, right = 2 + value;
      plot = graph(x, { "h (m)": x.map(h) });
      plot.lines.push({ name: "Secante", y: [h(left), h(right)], abscissae: [left, right] });
      $("journey-observation").textContent = `t₁=${f(left)} s, h₁=${f(h(left), 3)} m · t₂=${f(right)} s, h₂=${f(h(right), 3)} m · Δh/Δt ≈ ${f((h(right) - h(left)) / (right - left), 3)} m/s.`;
    } else if (experiment === "riemann" || experiment === "fundamental") {
      const x = points(4);
      const q = experiment === "riemann" ? (t) => 1 + t : (t) => 1 + 0.5 * t;
      plot = graph(x, { "Portata (m³/s)": x.map(q) });
      if (experiment === "riemann") {
        const base = 4 / value;
        plot.rectangles = Array.from({ length: value }, (_, i) => ({ from: i * base, to: (i + 1) * base, height: q(i * base) }));
        $("journey-observation").textContent = record.won ? `Somma inferiore ${f(12 - 8 / value, 2)} m³ · superiore ${f(12 + 8 / value, 2)} m³.`
          : `Base di ciascun rettangolo ${f(base, 2)} s.`;
      } else if (!secondary.hidden) linePlot(secondary, graph(x, { "Volume (m³)": x.map((t) => t + 0.25 * t ** 2) }));
    } else if (experiment === "euler" || experiment === "stability") {
      const stable = experiment === "stability";
      const initial = stable ? 1 : 1 + record.variant % 3 * 0.5;
      const q = stable ? 0 : initial + 0.4;
      const k = stable ? 2 : 1;
      const x = Array.from({ length: 9 }, (_, i) => i * value);
      const numerical = x.map((_, i) => q / k + (initial - q / k) * (1 - k * value) ** i);
      const exact = x.map((t) => q / k + (initial - q / k) * Math.exp(-k * t));
      plot = graph(x, stable ? { Eulero: numerical } : { Eulero: numerical, Esatta: exact });
      if (stable) linePlot(secondary, graph(x, { "Soluzione esatta · scala propria": exact }));
      $("journey-observation").textContent = `Fattore di aggiornamento ${f(1 - k * value, 3)}.`;
    } else if (experiment === "cascade") {
      const x = points(4);
      const equilibrium = (6 + record.variant % 3 * 2) / 2;
      plot = graph(x, { "Primo (m)": x.map((t) => equilibrium * (1 - Math.exp(-2 * t))),
        "Secondo (m)": x.map((t) => equilibrium * (1 - (1 + 2 * t) * Math.exp(-2 * t))) });
    } else if (experiment === "torricelli") {
      const x = points(5);
      plot = graph(x, { "Lineare (m³/s)": x, "Torricelli (m³/s)": x.map(Math.sqrt) }, "Livello (m)");
    } else if (experiment === "chain" && latest) {
      plot = graph(latest.x, { "Celle": latest.values, Gaussiana: latest.reference }, "Posizione (m)");
    } else if (experiment === "boundary" && latest) {
      projectPlot(canvas, latest.log, latest, false);
      $("journey-observation").textContent = record.won ? "Parete attiva: u·n = 0 sulle frazioni chiuse." : "Ruota il tronco e osserva le frecce vicino alla parete.";
      return;
    } else if (experiment === "mesh" && latest) { meshPlot(canvas, latest); return; }
    else if (experiment === "project") {
      if (diorama && latest?.depth) {
        if (dioramaModel !== latest) {
          $("project-diorama-shell").hidden = false;
          canvas.hidden = true;
          diorama.use(latest, latest.obstacle);
          dioramaModel = latest;
        }
      } else {
        projectPlot(canvas, latest?.obstacle ?? { ...placement(), length: 1.87 }, latest?.depth ? latest : null);
      }
      return;
    }
    canvas.hidden = experiment === "calibration";
    if (plot) linePlot(canvas, plot);
    else if (!experiment) tankDiagram(canvas, active.id === "mod-ipotesi");
  }

  function updateDays() {
    $("journey-days").textContent = practice ? "Modo dimostrazione" : `Tentativi rimasti ${Math.max(0, settings.days - record.used)} di ${settings.days}`;
    $("journey-answer").hidden = record.won || Boolean(record.awaiting) || record.used >= settings.days;
    $("journey-next").hidden = !record.won;
    $("journey-retry").hidden = record.won || (!record.awaiting && record.used < settings.days);
    $("journey-retry").textContent = record.used >= settings.days ? "Nuova variante" : "Prova ancora";
    $("project-place").disabled = !canPlace();
    for (const id of ["journey-wall-x", "journey-wall-y", "journey-wall-angle", "journey-project-k"]) $(id).disabled = !canPlace();
    if (record.won || record.awaiting || record.used >= settings.days) stopClock();
  }

  function finish(ok, details = "") {
    busy = false;
    if (!ok) record.used += 1;
    record.awaiting = !ok;
    const success = task.experiment === "project" ? "Previsione verificata." : "Risposta corretta.";
    const message = ok ? `${success} ${details}`.trim()
      : `${record.used >= settings.days ? "Tentativi esauriti." : "Risposta da rivedere."} ${details}`.trim();
    const reference = settings.answer === null ? "" : ` Riferimento assegnato dal docente: ${f(settings.answer, 4)}.`;
    const explanation = task.solution + reference;
    record.feedback = { message, explanation, tone: ok ? "correct" : "incorrect" };
    delete record.deadline;
    if (ok) {
      record.won = true;
      cue?.("star");
      record.sheet = { formula: explanation, tex: journeyEquations[task.experiment] ?? journeyEquations[active.id], text: `${task.question} ${details}`.trim() };
      if (task.experiment === "calibration" && latest?.best && !practice) state().conductivity = latest.best.conductivity;
    }
    if (!ok) cue?.("loss");
    if (active.id === "mod-neumann") $("journey-equation").hidden = false;
    $("journey-solution").textContent = explanation;
    $("journey-solution").hidden = false;
    $("journey-feedback").dataset.tone = record.feedback.tone;
    $("journey-feedback").textContent = message;
    persist();
    updateDays();
    paint();
  }

  function stopClock() {
    clearInterval(clock);
    $("journey-clock").hidden = true;
  }

  function startClock() {
    stopClock();
    if (practice || !settings.timer || record.won || record.awaiting || record.used >= settings.days) return;
    record.deadline ??= Date.now() + settings.seconds * 1000;
    $("journey-clock").hidden = false;
    const update = () => {
      if (busy) return;
      const seconds = Math.max(0, Math.ceil((record.deadline - Date.now()) / 1000));
      $("journey-clock").textContent = `${seconds} s per rispondere`;
      if (seconds === 0) {
        finish(false, "Tempo scaduto.");
      }
    };
    update();
    if (!record.awaiting) clock = setInterval(update, 250);
    persist();
  }

  function route() {
    discardDiorama();
    stopClock();
    sequence += 1;
    clearTimeout(pending);
    active = null;
    $("journey-title").textContent = "Mappa del viaggio";
    $("journey-room").hidden = true;
    $("journey-route").hidden = false;
    $("journey-cycle").hidden = true;
    $("journey-route-button").hidden = true;
    const all = visible();
    const unlocked = (card) => {
      const index = all.indexOf(card);
      return progress.master.all || records()[card.id]?.won || index === 0 || records()[all[index - 1].id]?.won;
    };
    disposeWorld?.();
    disposeWorld = renderWorld($("journey-route"), journeyChapters, all, records(), unlocked, open,
      !state().tutorial, () => { state().tutorial = true; save(); });
    $("journey-title").focus();
  }

  function open(card, demonstration = false) {
    disposeWorld?.();
    disposeWorld = null;
    $("journey-cycle").hidden = false;
    $("journey-route-button").hidden = false;
    discardDiorama();
    sequence += 1;
    clearTimeout(pending);
    openScreen();
    setup();
    active = card;
    practice = demonstration;
    record = practice ? { used: 0, variant: 0 } : (records()[card.id] ??= { used: 0, variant: 0 });
    settings = levelSettings(progress.master.levels[card.id]);
    latest = null;
    response = null;
    busy = false;
    hints = 0;
    task = card.describe(record.variant);
    if (settings.question) task.question = settings.question;
    $("journey-cycle").replaceChildren(...modelCycle.map((name, i) => {
      const li = document.createElement("li");
      li.textContent = name;
      if (i === card.stage) li.setAttribute("aria-current", "step");
      return li;
    }));
    $("journey-title").textContent = card.name;
    $("journey-route").hidden = true;
    $("journey-room").hidden = false;
    $("journey-context").textContent = task.context;
    $("journey-data").textContent = task.data;
    $("journey-question").textContent = task.question;
    $("journey-number").value = "";
    $("journey-feedback").dataset.tone = record.feedback?.tone ?? (record.won ? "correct" : "");
    $("journey-feedback").textContent = record.feedback?.message ?? "";
    $("journey-observation").textContent = "";
    $("journey-format").textContent = "";
    $("journey-options").replaceChildren();
    $("journey-calibration").replaceChildren();
    $("journey-hints").replaceChildren();
    $("journey-hint-guide").hidden = true;
    $("journey-hint").hidden = !settings.aids;
    $("journey-teacher-solution").hidden = !practice;
    $("journey-teacher-solution").setAttribute("aria-pressed", "false");
    $("journey-teacher-solution").textContent = "Mostra soluzione in lezione";
    $("journey-hint").disabled = false;
    $("journey-solution").textContent = record.feedback?.explanation ?? task.solution;
    $("journey-solution").hidden = !record.won && !record.awaiting && record.used < settings.days;
    $("journey-plot").hidden = false;
    $("journey-project-controls").hidden = task.experiment !== "project";
    const equation = journeyEquations[task.experiment] ?? journeyEquations[card.id];
    $("journey-equation").hidden = !equation || (active.id === "mod-neumann" && !record.feedback);
    if (equation) math($("journey-equation"), equation);
    $("journey-number-label").hidden = !task.response;
    $("journey-figure-caption").textContent = task.experiment === "project" ? "Planimetria del tratto a valle"
      : task.experiment === "calibration" ? "Misure e modelli candidati" : "Osserva il modello";
    const knob = knobs[task.experiment];
    $("journey-knob-label").hidden = !knob;
    if (knob) {
      const [label, min, max, step, value] = knob;
      $("journey-knob-text").textContent = label;
      Object.assign($("journey-knob"), { min, max, step, value });
      $("journey-knob-value").textContent = f(value);
    }
    if (task.experiment === "project") {
      $("journey-wall-x").value = 2 + (record.variant % 3) * 0.05;
      $("journey-wall-y").value = 1;
      $("journey-wall-angle").value = 0;
      $("journey-project-k").value = String(state().conductivity ?? 0.8);
      send("estimate", 0);
      loadDiorama();
    }
    $("journey-verify").textContent = task.experiment === "project" ? "Verifica la previsione" : "Controlla il risultato";
    if (task.response) setResponse(task.response);
    if (["calibration", "chain", "boundary", "mesh"].includes(task.experiment)) send(task.experiment, $("journey-knob").valueAsNumber);
    updateDays();
    paint();
    startClock();
    $("journey-title").focus();
  }

  $("journey-route-button").addEventListener("click", route);
  $("journey-next").addEventListener("click", () => {
    const cards = visible();
    const next = cards[cards.indexOf(active) + 1];
    if (next) open(next, practice);
    else route();
  });
  $("journey-retry").addEventListener("click", () => {
    if (practice) { open(active, true); return; }
    records()[active.id] = { used: record.used >= settings.days ? 0 : record.used, variant: record.variant + 1 };
    persist();
    open(active);
  });
  $("journey-teacher-solution").addEventListener("click", () => {
    if (!practice || !task) return;
    const button = $("journey-teacher-solution");
    const show = button.getAttribute("aria-pressed") !== "true";
    button.setAttribute("aria-pressed", String(show));
    button.textContent = show ? "Nascondi soluzione" : "Mostra soluzione in lezione";
    $("journey-solution").hidden = !show;
    $("journey-solution").textContent = task.solution + (task.experiment === "project"
      ? " Disposizione verificata: x = 2 m, y = 1 m, angolo 90°." : "");
  });
  $("journey-hint").addEventListener("click", () => {
    if (!task || !settings.aids || hints >= task.hints.length) return;
    const element = document.createElement("li");
    element.textContent = task.hints[hints++];
    $("journey-hints").append(element);
    $("journey-hint-guide").hidden = false;
    cue?.("wood");
    $("journey-hint").disabled = hints >= task.hints.length;
  });
  $("journey-knob").addEventListener("input", () => {
    const value = $("journey-knob").valueAsNumber;
    $("journey-knob-value").textContent = f(value);
    if (["chain", "boundary", "mesh"].includes(task.experiment)) send(task.experiment, value);
    else paint();
  });
  for (const id of ["journey-wall-x", "journey-wall-y", "journey-wall-angle", "journey-project-k"]) {
    $(id).addEventListener("input", () => {
      if (canPlace()) send("estimate", 0);
    });
  }
  $("journey-plot").addEventListener("pointerup", (event) => {
    if (!canPlace()) return;
    const bounds = $("journey-plot").getBoundingClientRect();
    moveWall((event.clientX - bounds.left - 16) / (bounds.width - 32) * 4,
      (event.clientY - bounds.top - 14) / (bounds.height - 38) * 2);
  });
  $("journey-answer").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!active || !response || record.won || record.awaiting || busy || record.used >= settings.days) return;
    const selected = $("journey-options").querySelector("input:checked");
    const answer = response.options ? (selected ? Number(selected.value) : null)
      : parseForecast($("journey-number").value, "score");
    if (answer === null || !Number.isFinite(answer)) {
      $("journey-feedback").textContent = "Prima dai una risposta nel formato richiesto.";
      return;
    }
    if (task.experiment === "project") {
      const validation = placementError({ width: 4, height: 2 }, [{ ...placement(), length: 1.87, width: 0.17 }]);
      if (validation) {
        $("journey-feedback").textContent = validation;
        return;
      }
    }
    if (task.experiment === "project") {
      busy = true;
      setPlacement(false);
      updateDays();
      volatile = { answer };
      send("project", 0, true);
    } else {
      const right = answerMatches(response, answer, tolerance());
      const explanation = task.experiment === "calibration" && latest?.best
        ? `K = ${f(latest.best.conductivity)} m²/s; somma minima ${f(latest.best.error, 6)}.`
        : !response.options
          ? `Risposta ${f(answer, 4)} ${response.unit}; scarto ${f(Math.abs(answer - response.answer), 4)} ${response.unit}.`
          : "";
      finish(right, explanation);
    }
  });

  new ResizeObserver(paint).observe($("journey-room"));
  return {
    entry() { openScreen(); setup(); route(); },
    open,
    close() {
      disposeWorld?.();
      disposeWorld = null;
      discardDiorama();
      stopClock();
      sequence += 1;
      clearTimeout(pending);
      busy = false;
      latest = null;
      active = null;
      worker?.terminate();
      worker = null;
    }
  };
}
