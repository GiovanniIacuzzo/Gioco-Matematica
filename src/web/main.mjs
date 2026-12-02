import { compileLevel } from "../core/level.mjs";
import { contains, placementError } from "../core/geometry.mjs";
import { createGame } from "../core/game.mjs";
import { createMap } from "./map.mjs";

let level;
let game;
let map;
let objective;
let currentSeed;
let seedRequested;
let needsDifferentMap = false;
const number = new Intl.NumberFormat("it-IT", { maximumFractionDigits: 2 });
const $ = (id) => document.getElementById(id);
let preview;
let displayed;
let hover = null;
let selected = -1;
let gesture = null;
let startedAt = 0;
let stepsRendered = 0;
let lastDisplayedStep = -1;

let worker;

function generationDone(message) {
  $("generation-status").textContent = message;
  $("new-map").disabled = false;
  $("load-map").disabled = false;
  $("seed").readOnly = false;
}

function requestMap(seed, different = false) {
  if ($("new-map").disabled) return;
  $("new-map").disabled = true;
  $("load-map").disabled = true;
  $("seed").readOnly = true;
  $("generation-status").textContent = "Verifica della mappa in corso…";
  needsDifferentMap = different;
  try {
    if (!worker) {
      worker = new Worker(new URL("./generate-worker.mjs", import.meta.url), { type: "module" });
      worker.addEventListener("error", () => {
        worker.terminate();
        worker = null;
        generationDone("Impossibile avviare la generazione della mappa.");
      });
      worker.addEventListener("message", ({ data }) => {
        if (data.error) {
          generationDone(data.error);
          return;
        }
        if (needsDifferentMap && data.seed === currentSeed) {
          // A random seed can exhaust its attempts and return the reserve already on screen.
          needsDifferentMap = false;
          worker.postMessage("ansa");
          return;
        }
        installMap(data);
        generationDone(data.seed === seedRequested ? "" : `Mappa di riserva caricata · Seed ${data.seed}`);
      });
    }
    seedRequested = seed;
    worker.postMessage(seed);
  } catch (error) {
    generationDone(error.message);
  }
}

function installMap({ definition, baseline, target, seed }) {
  level = compileLevel(definition);
  game = createGame(level);
  if (gesture && $("map").hasPointerCapture(gesture.id)) $("map").releasePointerCapture(gesture.id);
  gesture = null;
  hover = null;
  selected = -1;
  map?.destroy();
  map = createMap($("map"), level);
  preview = baseline;
  objective = target;
  currentSeed = seed;
  $("seed").value = seed;
  const url = new URL(location.href);
  url.searchParams.set("seed", seed);
  history.replaceState(null, "", url);
  $("map-title").textContent = level.title;
  $("objective").textContent = `Obiettivo ${number.format(target)} punti · Senza tronchi ${number.format(baseline.score)}`;
  $("play").inert = false;
  renderControls();
  renderResult(null);
  draw(preview);
}

function randomSeed() {
  let seed;
  do {
    seed = crypto.getRandomValues(new Uint32Array(2)).join("-");
  } while (seed === currentSeed);
  return seed;
}

$("new-map").addEventListener("click", () => requestMap(randomSeed(), true));
$("seed-form").addEventListener("submit", (event) => {
  event.preventDefault();
  requestMap($("seed").value.trim());
});

function draw(state = displayed, pose = gesture?.candidate ?? hover) {
  displayed = state;
  const logs = game.placement();
  if (!pose) {
    map.draw(state, logs, selected);
    return;
  }
  const { log, index } = pose;
  const next = [...logs];
  next[index] = log;
  const error = placementError(level, next);
  const status = error || "Posizione valida";
  if ($("status").textContent !== status) $("status").textContent = status;
  map.draw(state, logs, selected, { log, index, invalid: Boolean(error) });
}

function formPose() {
  return {
    x: $("log-x").valueAsNumber,
    y: $("log-y").valueAsNumber,
    angle: ($("log-angle").valueAsNumber % 360) * Math.PI / 180
  };
}

function renderPlacement() {
  const logs = game.placement();
  const running = game.phase() === "running";
  $("selection").replaceChildren(new Option("Nuovo tronco", "-1"), ...logs.map((_, i) =>
    new Option(`Tronco ${i + 1}`, String(i))));
  $("selection").value = String(selected);
  const log = logs[selected] ?? { x: level.width / 2, y: level.height / 2, angle: level.log.angle };
  $("log-x").value = log.x;
  $("log-y").value = log.y;
  $("log-angle").value = log.angle * 180 / Math.PI;
  $("apply").textContent = selected >= 0 ? "Applica" : "Posa tronco";
  const canEdit = !running && (selected >= 0 || logs.length < level.maxLogs);
  for (const id of ["log-x", "log-y", "log-angle", "apply"]) $(id).disabled = !canEdit;
  $("selection").disabled = running;
  $("remove").disabled = running || selected < 0;
}

function finishEdit(error, index) {
  if (error) {
    $("status").textContent = error;
    draw();
    return;
  }
  selected = index;
  preview = game.preview();
  renderControls();
  renderResult(null);
  draw(preview);
}

$("selection").addEventListener("change", (event) => {
  gesture = null;
  hover = null;
  selected = Number(event.target.value);
  renderControls();
  draw();
});

$("placement").addEventListener("submit", (event) => {
  event.preventDefault();
  gesture = null;
  hover = null;
  const { x, y, angle } = formPose();
  const index = selected < 0 ? game.placement().length : selected;
  const error = selected < 0 ? game.addLog(x, y, angle) : game.updateLog(index, { x, y, angle });
  finishEdit(error, index);
});

for (const id of ["log-x", "log-y", "log-angle"]) {
  $(id).addEventListener("input", () => {
    if (game.phase() === "running") return;
    const pose = formPose();
    const logs = game.placement();
    const index = selected < 0 ? logs.length : selected;
    hover = Object.values(pose).every(Number.isFinite) ? { log: { ...level.log, ...pose }, index } : null;
    if (!hover) renderStatus();
    draw();
  });
}

$("remove").addEventListener("click", () => {
  gesture = null;
  hover = null;
  finishEdit(game.removeLog(selected), -1);
});

$("map").addEventListener("pointerdown", (event) => {
  if (gesture || !event.isPrimary || event.button !== 0 || game.phase() === "running") return;
  hover = null;
  const point = map.point(event);
  const logs = game.placement();
  const hit = logs.findIndex((log) => contains(log, point.x, point.y));
  const log = logs[hit];
  if (log) {
    selected = hit;
    renderControls();
    draw();
  }
  gesture = { id: event.pointerId, point, log, index: hit, clientX: event.clientX, clientY: event.clientY };
  if (!log && logs.length < level.maxLogs) {
    gesture.candidate = { log: { ...level.log, ...point }, index: logs.length };
    draw();
  }
  $("map").setPointerCapture(event.pointerId);
});

function dragCandidate(event) {
  const { log, index, point, clientX, clientY, candidate } = gesture;
  if (!log || (!candidate && Math.hypot(event.clientX - clientX, event.clientY - clientY) < 3)) return;
  const position = map.point(event);
  return { index, log: { ...log, x: log.x + position.x - point.x, y: log.y + position.y - point.y } };
}

$("map").addEventListener("pointermove", (event) => {
  if (gesture) {
    if (event.pointerId === gesture.id && gesture.log) {
      gesture.candidate = dragCandidate(event);
      if (gesture.candidate) draw();
    }
    return;
  }
  if (!event.isPrimary || game.phase() === "running" || event.pointerType === "touch") return;
  const point = map.point(event);
  const logs = game.placement();
  hover = logs.length < level.maxLogs && !logs.some((log) => contains(log, point.x, point.y))
    ? { log: { ...level.log, ...point }, index: logs.length } : null;
  if (!hover) renderStatus();
  draw();
});

$("map").addEventListener("pointerleave", () => {
  if (!hover) return;
  hover = null;
  renderStatus();
  draw();
});

$("map").addEventListener("pointerup", (event) => {
  if (event.pointerId !== gesture?.id) return;
  const candidate = dragCandidate(event);
  const { log, point } = gesture;
  gesture = null;
  if (candidate) finishEdit(game.moveLog(candidate.index, candidate.log.x, candidate.log.y), candidate.index);
  else if (!log) finishEdit(game.addLog(point.x, point.y), game.placement().length - 1);
});

for (const type of ["pointercancel", "lostpointercapture"]) {
  $("map").addEventListener(type, (event) => {
    if (event.pointerId !== gesture?.id) return;
    gesture = null;
    renderStatus();
    draw();
  });
}

function renderStatus() {
  $("status").textContent = {
    planning: "Anteprima del flusso",
    running: "Prova in corso",
    finished: displayed?.score >= objective ? "Obiettivo raggiunto!" : "Obiettivo da raggiungere"
  }[game.phase()];
}

function renderControls() {
  const phase = game.phase();
  $("budget").textContent = `Tronchi rimasti ${level.maxLogs - game.placement().length}/${level.maxLogs}`;
  renderStatus();
  $("start").disabled = phase === "running";
  $("start").textContent = phase === "finished" ? "Ripeti prova" : "Avvia prova";
  $("reset").disabled = phase === "planning";
  renderPlacement();
}

function renderResult(result) {
  const items = result ? [...result.mills, ...result.enemies] : [...level.outlets];
  items.push({ label: "Rimasta nel ruscello", volume: result?.remaining, points: 0 });

  $("results").replaceChildren(...items.map((item) => {
    const row = document.createElement("tr");
    const label = document.createElement("th");
    label.scope = "row";
    label.textContent = item.label ?? item.id;
    row.append(label);
    row.insertCell().textContent = result ? number.format(item.volume) : "—";
    row.insertCell().textContent = result ? number.format(item.points) : "—";
    return row;
  }));

  $("time").textContent = result ?
    `${number.format(result.time)} / ${number.format(level.steps * level.step)} s` : "—";
  $("score").textContent = result ? number.format(result.score) : "—";
  $("injected").textContent = result ? number.format(result.injected) : "—";
}

$("start").addEventListener("click", () => {
  gesture = null;
  hover = null;
  game.start();
  startedAt = performance.now();
  stepsRendered = 0;
  lastDisplayedStep = 0;
  renderControls();
  const state = game.result();
  renderResult(state);
  draw(state);
});

$("reset").addEventListener("click", () => {
  gesture = null;
  hover = null;
  game.reset();
  renderControls();
  renderResult(null);
  draw(preview);
});

function frame(now) {
  if (game?.phase() === "running") {
    const target = Math.min(level.steps, Math.floor((now - startedAt) / (1000 * level.step)));
    const changed = stepsRendered !== target;
    while (stepsRendered < target) {
      game.advance();
      stepsRendered += 1;
    }
    const state = changed ? game.result() : null;
    if (state) draw(state);
    if (game.phase() === "finished") renderControls();
    if (state && (stepsRendered - lastDisplayedStep >= 4 || game.phase() === "finished")) {
      renderResult(state);
      lastDisplayedStep = stepsRendered;
    }
  }
  map?.animate(now);
  requestAnimationFrame(frame);
}

requestMap(new URL(location.href).searchParams.get("seed") || randomSeed());
requestAnimationFrame(frame);
