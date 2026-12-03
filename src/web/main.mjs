import { compileLevel } from "../core/level.mjs";
import { contains, placementError } from "../core/geometry.mjs";
import { createGame } from "../core/game.mjs";
import { award, lesson, measures, number, vectorAt } from "../core/learning.mjs";
import { campaign, chapters } from "../levels/campaign.mjs";
import { firstLevel } from "../levels/first.mjs";
import { createMap } from "./map.mjs";
import { drawChart } from "./charts.mjs";
import { createSound } from "./sound.mjs";
import { loadProgress, saveProgress } from "./progress.mjs";

const $ = (id) => document.getElementById(id);
const progress = loadProgress();
const sound = createSound();
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const canvas = $("map");
const viewport = $("viewport");
const titleLevel = compileLevel(firstLevel);
const titleGame = createGame(titleLevel);
let titleMap = createMap($("title-art"), titleLevel);
titleMap.draw(titleGame.preview(), [], -1);
let screen = "home";
let card, level, game, map, displayed, baseline;
let history = [], redo = [], samples = [], attempts = [];
let selected = -1;
let point, candidate, interaction, keyboard = false;
let grid = false, vectors = false, tutorial = 0, chartMode = "flow";
let previewWorker, pendingPreview, previewBusy = false, previewId = 0, previewFloor = 0;
let phase = "planning", simulationTime = 0, lastFrame = 0, speed = 1;
let generator, toastTimer;
const pointers = new Map();

function show(which) {
  screen = which;
  for (const id of ["home", "trail", "play"]) $(id).hidden = id !== which;
  if (which !== "home" && titleMap) {
    titleMap.destroy();
    titleMap = null;
  }
}

function announce(text) {
  clearTimeout(toastTimer);
  $("announcement").textContent = text;
  $("announcement").hidden = false;
  toastTimer = setTimeout(() => { $("announcement").hidden = true; }, 3500);
}

function winOf(id) { return Boolean(progress.levels[id]?.stars?.[0]); }
function unlocked(index) { return index === 0 || winOf(campaign[index - 1].id); }
function freeUnlocked() { return winOf(campaign[5].id); }
function starText(stars = []) { return [0, 1, 2].map((i) => stars[i] ? "★" : "☆").join(""); }
function starCount(stars = []) { return stars.filter(Boolean).length; }

function openTrail() {
  cancelGeneration();
  abandonPreview();
  clearGesture();
  show("trail");
  $("trail-title").focus();
  $("trail-summary").textContent = `${campaign.filter(({ id }) => winOf(id)).length} di ${campaign.length} livelli conclusi · ${campaign.reduce((sum, { id }) => sum + starCount(progress.levels[id]?.stars), 0)} stelle`;
  $("chapters").replaceChildren(...chapters.map((name, chapter) => {
    const section = document.createElement("section");
    section.className = "chapter";
    const title = document.createElement("h2");
    title.textContent = name;
    const list = document.createElement("ol");
    section.append(title, list);
    for (const [index, item] of campaign.entries()) {
      if (item.chapter !== chapter) continue;
      const li = document.createElement("li");
      const button = document.createElement("button");
      button.className = "level-node";
      const indexLabel = document.createElement("span");
      indexLabel.className = "level-index";
      indexLabel.textContent = String(index + 1).padStart(2, "0");
      const label = document.createElement("span");
      label.textContent = item.name;
      const detail = document.createElement("small");
      detail.textContent = progress.teacher ? item.programme : item.concept;
      label.append(detail);
      const stars = document.createElement("span");
      stars.className = "stars";
      const earned = progress.levels[item.id]?.stars;
      stars.textContent = unlocked(index) ? starText(earned) : "Bloccato";
      if (unlocked(index)) stars.setAttribute("aria-label", `${starCount(earned)} stelle su 3`);
      button.append(indexLabel, label, stars);
      button.disabled = !unlocked(index);
      button.addEventListener("click", () => install(item));
      li.append(button);
      list.append(li);
    }
    return section;
  }));
  $("free-button").disabled = !freeUnlocked();
  $("free-note").textContent = freeUnlocked() ? "Un ruscello diverso ogni volta." : "Si apre completando il secondo capitolo.";
}

function resetPreviewWorker() {
  abandonPreview();
  previewBusy = false;
  if (previewWorker) {
    previewWorker.terminate();
    previewWorker = null;
  }
  try {
    previewWorker = new Worker(new URL("./preview-worker.mjs", import.meta.url), { type: "module" });
    previewWorker.addEventListener("message", ({ data }) => {
      previewBusy = false;
      const live = interaction && candidate && !candidate.invalid && data.id >= previewFloor;
      if (screen === "play" && phase === "planning" && data.result && (data.id === previewId || live)) showPreview(data.result);
      if (pendingPreview) sendPreview();
    });
    previewWorker.addEventListener("error", () => {
      previewWorker?.terminate();
      previewWorker = null;
      previewBusy = false;
      if (pendingPreview) sendPreview();
    });
    previewWorker.postMessage({ definition: card.definition });
  } catch {
    previewWorker = null;
  }
}

function abandonPreview() {
  pendingPreview = null;
  previewFloor = ++previewId;
}

function sendPreview() {
  if (!pendingPreview || previewBusy) return;
  const job = pendingPreview;
  pendingPreview = null;
  if (previewWorker) {
    previewBusy = true;
    previewWorker.postMessage(job);
  } else if (!interaction && phase === "planning" && job.id === previewId) {
    showPreview(game.preview());
  }
}

function schedulePreview(logs) {
  const id = ++previewId;
  // Throttle a moving pointer without waiting for it to come to a stop.
  if (!previewBusy) {
    pendingPreview = { id, logs };
    sendPreview();
  } else {
    pendingPreview = { id, logs };
  }
}

function showPreview(value) {
  displayed = value;
  renderMap();
  renderLesson();
}

function goalText(item) {
  if (item.positionTolerance) return `Bersaglio (${item.marker.x}; ${item.marker.y}) · ±${item.positionTolerance} su ogni asse.`;
  if (item.captureLimit !== undefined) return `Al massimo ${item.captureLimit} unità alla presa.`;
  if (item.minimum?.kind === "share") return `Almeno il ${item.minimum.value}% dell’acqua consegnata al mulino lontano.`;
  if (item.minimum) return `Almeno ${item.minimum.value} unità al mulino lontano.`;
  return "";
}

function install(item, initial) {
  cancelGeneration();
  clearGesture();
  map?.destroy();
  card = item;
  level = compileLevel(item.definition);
  game = createGame(level);
  phase = "planning";
  baseline = initial ?? game.preview();
  displayed = baseline;
  selected = -1;
  point = card.marker ?? level.source;
  keyboard = false;
  history = [];
  redo = [];
  samples = [];
  attempts = item.free ? [] : [...(progress.levels[item.id]?.attempts ?? [])];
  tutorial = item.id === "piano" && !winOf(item.id) ? 1 : 0;
  grid = item.tool === "grid";
  vectors = item.tool === "vectors";
  chartMode = item.tool === "attempts" ? "attempts" : item.id === "portata" ? "volume" : "flow";
  speed = 1;
  show("play");
  $("stage").dataset.chapter = String(item.chapter);
  map = createMap(canvas, level, item.chapter);
  resetPreviewWorker();
  $("chapter-name").textContent = item.free ? "Sfida libera" : chapters[item.chapter];
  $("level-title").textContent = item.name;
  $("concept").textContent = item.concept;
  $("target").textContent = `${number(item.target)} pt`;
  $("advanced").hidden = !item.free;
  $("seed").value = item.seed ?? "";
  $("lesson-goal").textContent = goalText(item);
  viewport.scrollLeft = 0;
  if (card.marker) centerPoint(card.marker);
  renderControls();
  renderMap();
  renderLesson();
  renderChart();
  $("level-title").focus();
}

function centerPoint(target) {
  const x = target.x / level.width * canvas.clientWidth;
  viewport.scrollLeft = x - viewport.clientWidth / 2;
  updatePan();
}

function updatePan() {
  const total = viewport.scrollWidth - viewport.clientWidth;
  $("pan").value = total ? viewport.scrollLeft * 100 / total : 0;
}

function syncHandle(log) {
  const handle = $("rotate-handle");
  handle.hidden = !log || phase === "running";
  if (handle.hidden) return;
  const distance = log.length / 2 + 25;
  const end = (sign) => ({
    x: log.x + sign * distance * Math.cos(log.angle),
    y: log.y + sign * distance * Math.sin(log.angle)
  });
  const a = end(1);
  const position = a.x < 22 || a.y < 24 || a.x > level.width - 22 || a.y > level.height - 24 ? end(-1) : a;
  handle.style.left = `${100 * position.x / level.width}%`;
  handle.style.top = `${100 * position.y / level.height}%`;
}

function renderMap() {
  const logs = game.placement();
  const log = candidate?.log ?? logs[selected];
  const marker = tutorial === 1 ? card.marker : null;
  map.draw(displayed, logs, selected, candidate, { grid, vectors, point, keyboard, marker });
  syncHandle(log);
  $("hint").hidden = !marker;
  if (marker) {
    $("hint").style.left = `${100 * marker.x / level.width}%`;
    $("hint").style.top = `${100 * (marker.y - 27) / level.height}%`;
  }
  const position = log ?? point;
  let coordinates = position ? `(${number(position.x)}; ${number(position.y)})` : "";
  if (log) coordinates += ` · ${number(log.angle * 180 / Math.PI)}°`;
  if (vectors && point) {
    const flow = vectorAt(displayed.spatial, point);
    coordinates += ` · q = (${number(flow.x, 2)}; ${number(flow.y, 2)}) u/s`;
  }
  $("position").setAttribute("aria-live", keyboard ? "polite" : "off");
  $("position").textContent = coordinates;
}

function renderControls() {
  const used = game.placement().length;
  const running = phase === "running";
  $("budget").textContent = `Tronchi ${level.maxLogs - used}/${level.maxLogs}`;
  $("grid").setAttribute("aria-pressed", String(grid));
  $("vectors").setAttribute("aria-pressed", String(vectors));
  for (const id of ["rotate-left", "rotate-right", "remove"]) $(id).disabled = running || selected < 0;
  $("undo").disabled = running || !history.length;
  $("redo").disabled = running || !redo.length;
  $("status").setAttribute("aria-live", running ? "off" : "polite");
  $("start").hidden = running;
  $("timer").hidden = !running;
  $("speed").hidden = !running;
  $("speed").setAttribute("aria-pressed", String(speed === 2));
  $("speed").textContent = speed === 2 ? "Velocità ×1" : "Velocità ×2";
  $("mission").textContent = tutorial === 1 ? "Tocca la croce per posare il primo tronco."
    : tutorial === 2 ? "Mettilo di traverso con ↻ oppure con i tasti Q ed E."
    : tutorial === 3 ? "Ora avvia la prova e segui l’acqua fino ai mulini." : card.mission;
}

function renderLesson() {
  const log = candidate?.log ?? game.placement()[selected];
  const sheet = lesson(card, displayed, { point, log, attempts, last: samples });
  $("formula").textContent = sheet.formula;
  $("overlay-formula").textContent = sheet.formula;
  $("explanation").textContent = sheet.text;
  $("teacher-note").hidden = !progress.teacher;
  $("teacher-note").textContent = `${card.programme} Domanda per la classe: ${card.question}`;
  $("live-score").textContent = `${phase === "planning" ? "Stima" : "Punti"} ${number(displayed.score, 1)}`;
}

function renderChart() {
  const next = chartMode === "flow" ? "Mostra volume" : chartMode === "volume" ? "Mostra portata" : "Tentativi";
  $("chart-mode").textContent = next;
  $("chart-mode").disabled = chartMode === "attempts";
  const quantity = chartMode === "flow" ? "Portata in unità al secondo" : "Volume accumulato in unità";
  $("chart-caption").textContent = chartMode === "attempts" ? "Punteggio per tentativo · Ultime 12 prove"
    : `${quantity} · Vicino ━ · Lontano ┄${samples.length ? "" : " · Avvia una prova"}`;
  drawChart($("chart"), samples, chartMode, attempts);
}

function clearGesture() {
  interaction = null;
  candidate = null;
  pointers.clear();
}

function apply(edit, index, changed = true) {
  const before = game.placement();
  const error = edit();
  $("status").textContent = error;
  if (error) {
    renderMap();
    return false;
  }
  if (changed) {
    history.push(before);
    redo = [];
    sound.play("wood");
  }
  selected = index;
  phase = "planning";
  if (tutorial === 1 && selected >= 0) tutorial = 2;
  if (tutorial === 2 && selected >= 0 && Math.abs(Math.sin(game.placement()[selected].angle)) > 0.72) tutorial = 3;
  samples = [];
  renderControls();
  renderMap();
  renderLesson();
  renderChart();
  schedulePreview(game.placement());
  return true;
}

function timeline(back) {
  const from = back ? history : redo;
  const to = back ? redo : history;
  if (phase === "running" || !from.length) return;
  const before = game.placement();
  const next = from.pop();
  if (apply(() => game.restorePlacement(next), Math.min(selected, next.length - 1), false)) to.push(before);
  renderControls();
}

function showCandidate(log, index) {
  const logs = game.placement();
  logs[index] = log;
  const invalid = placementError(level, logs);
  candidate = { log, index, invalid: Boolean(invalid) };
  $("status").textContent = invalid || "Posizione valida";
  if (!invalid) schedulePreview(logs);
  else abandonPreview();
  renderMap();
  renderLesson();
}

function finishCandidate() {
  const pose = candidate;
  candidate = null;
  if (pose) {
    if (!apply(() => game.updateLog(pose.index, pose.log), pose.index)) schedulePreview(game.placement());
  } else renderMap();
}

function cancelGesture() {
  clearGesture();
  $("status").textContent = "";
  schedulePreview(game.placement());
  renderMap();
}

function pick(location) {
  const logs = game.placement();
  const hit = logs.findIndex((log) => contains(log, location.x, location.y, 4));
  point = location;
  if (hit >= 0) {
    selected = hit;
    renderControls();
    renderMap();
    renderLesson();
  } else {
    apply(() => game.addLog(location.x, location.y), logs.length);
  }
  return hit;
}

function rotateBy(delta) {
  if (phase === "running" || selected < 0) return;
  const log = game.placement()[selected];
  apply(() => game.rotateLog(selected, normalizeAngle(log.angle + delta)), selected);
}

function normalizeAngle(angle) {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

canvas.addEventListener("pointerdown", (event) => {
  if (phase === "running" || event.button !== 0) return;
  keyboard = false;
  point = map.point(event);
  pointers.set(event.pointerId, point);
  canvas.setPointerCapture(event.pointerId);
  if (pointers.size === 2) {
    if (selected < 0) return;
    const log = candidate?.log ?? game.placement()[selected];
    const [a, b] = pointers.values();
    interaction = { kind: "twist", log, angle: Math.atan2(b.y - a.y, b.x - a.x) };
    return;
  }
  if (pointers.size > 2) return;
  const hit = game.placement().findIndex((log) => contains(log, point.x, point.y, 4));
  if (hit >= 0) {
    selected = hit;
    renderControls();
  }
  interaction = { kind: hit < 0 ? "tap" : "move", id: event.pointerId, point,
    log: game.placement()[hit], clientX: event.clientX, clientY: event.clientY };
  renderMap();
  renderLesson();
});

canvas.addEventListener("pointermove", (event) => {
  if (!map || screen !== "play") return;
  point = map.point(event);
  if (pointers.has(event.pointerId)) pointers.set(event.pointerId, point);
  if (interaction?.kind === "twist" && pointers.size === 2) {
    const [a, b] = pointers.values();
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    showCandidate({ ...interaction.log, angle: normalizeAngle(interaction.log.angle + angle - interaction.angle) }, selected);
  } else if (interaction?.kind === "move" && interaction.id === event.pointerId &&
      (candidate || Math.hypot(event.clientX - interaction.clientX, event.clientY - interaction.clientY) >= 3)) {
    const { log, point: start } = interaction;
    showCandidate({ ...log, x: log.x + point.x - start.x, y: log.y + point.y - start.y }, selected);
  } else if (grid || vectors) {
    renderMap();
    renderLesson();
  }
});

canvas.addEventListener("pointerup", (event) => {
  if (!pointers.has(event.pointerId)) return;
  pointers.delete(event.pointerId);
  const prior = interaction;
  interaction = null;
  if (!prior) return;
  if (prior.kind === "tap") pick(map.point(event));
  else finishCandidate();
});
canvas.addEventListener("pointercancel", cancelGesture);
canvas.addEventListener("wheel", (event) => {
  if (selected < 0 || phase === "running" || !event.deltaY) return;
  event.preventDefault();
  if (candidate) return;
  rotateBy(Math.sign(event.deltaY) * Math.PI / (event.shiftKey ? 72 : 12));
}, { passive: false });

const handle = $("rotate-handle");
handle.addEventListener("pointerdown", (event) => {
  if (selected < 0 || phase === "running" || event.button !== 0) return;
  const log = game.placement()[selected];
  const start = map.point(event);
  interaction = { kind: "handle", id: event.pointerId, log, angle: Math.atan2(start.y - log.y, start.x - log.x) };
  handle.setPointerCapture(event.pointerId);
});
handle.addEventListener("pointermove", (event) => {
  if (interaction?.kind !== "handle" || interaction.id !== event.pointerId) return;
  const { angle, log } = interaction;
  const position = map.point(event);
  const delta = Math.atan2(position.y - log.y, position.x - log.x) - angle;
  showCandidate({ ...log, angle: normalizeAngle(log.angle + delta) }, selected);
});
handle.addEventListener("pointerup", (event) => {
  if (interaction?.kind !== "handle" || interaction.id !== event.pointerId) return;
  interaction = null;
  if (candidate) finishCandidate();
  else rotateBy(Math.PI / 12);
});
handle.addEventListener("pointercancel", cancelGesture);
handle.addEventListener("click", (event) => { if (!event.detail) rotateBy(Math.PI / 12); });

canvas.addEventListener("keydown", (event) => {
  if (phase === "running") return;
  const step = event.shiftKey ? 1 : 10;
  const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
  if (moves[event.key]) {
    event.preventDefault();
    keyboard = true;
    const [dx, dy] = moves[event.key];
    point = { x: Math.max(0, Math.min(level.width, point.x + dx)), y: Math.max(0, Math.min(level.height, point.y + dy)) };
    if (event.altKey && selected >= 0) {
      const log = game.placement()[selected];
      apply(() => game.moveLog(selected, log.x + dx, log.y + dy), selected);
    } else {
      centerPoint(point);
      renderMap();
      renderLesson();
    }
  } else if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    keyboard = true;
    pick(point);
  }
});
document.addEventListener("keydown", (event) => {
  if (screen !== "play" || document.querySelector("dialog[open]") || event.target.matches("input, textarea")) return;
  const key = event.key.toLowerCase();
  if ((event.ctrlKey || event.metaKey) && (key === "z" || key === "y")) {
    event.preventDefault();
    timeline(key === "z" && !event.shiftKey);
  } else if (["q", "e", "r"].includes(key)) {
    event.preventDefault();
    rotateBy((key === "q" ? -1 : 1) * Math.PI / (event.shiftKey ? 72 : 12));
  } else if (key === "delete" && selected >= 0 && phase !== "running") {
    event.preventDefault();
    apply(() => game.removeLog(selected), -1);
  }
});

$("pan").addEventListener("input", () => {
  viewport.scrollLeft = $("pan").valueAsNumber / 100 * (viewport.scrollWidth - viewport.clientWidth);
});
viewport.addEventListener("scroll", updatePan);
$("grid").addEventListener("click", () => { grid = !grid; renderControls(); renderMap(); });
$("vectors").addEventListener("click", () => { vectors = !vectors; renderControls(); renderMap(); renderLesson(); });
$("rotate-left").addEventListener("click", () => rotateBy(-Math.PI / 12));
$("rotate-right").addEventListener("click", () => rotateBy(Math.PI / 12));
$("remove").addEventListener("click", () => apply(() => game.removeLog(selected), -1));
$("undo").addEventListener("click", () => timeline(true));
$("redo").addEventListener("click", () => timeline(false));
$("chart-mode").addEventListener("click", () => { chartMode = chartMode === "flow" ? "volume" : "flow"; renderChart(); });

function sample(state) {
  const [near, far] = state.mills;
  samples.push({ time: state.time, near: near.volume, far: far.volume, nearRate: near.rate, farRate: far.rate });
  displayed = state;
}

function startRound() {
  abandonPreview();
  clearGesture();
  game.start();
  phase = "running";
  simulationTime = 0;
  lastFrame = performance.now();
  samples = [];
  speed = 1;
  sample(game.result());
  $("timer").value = 0;
  $("status").textContent = "0,0 / 12 s";
  renderControls();
  renderMap();
  renderChart();
}
$("start").addEventListener("click", startRound);
$("speed").addEventListener("click", () => { speed = speed === 1 ? 2 : 1; renderControls(); });

const balanceColors = ["#71d9ca", "#f7c875", "#f39986", "#8e9abb"];
const balanceLabels = ["Mulino vicino", "Mulino lontano", "Presa", "Nel ruscello"];
function balanceFigure(result) {
  const { near, far, captured } = measures(result);
  const items = [near, far, captured, result.remaining];
  const figure = document.createElement("div");
  const bar = document.createElement("div");
  bar.className = "balance-track";
  bar.setAttribute("aria-hidden", "true");
  const key = document.createElement("div");
  key.className = "balance-key";
  items.forEach((value, i) => {
    const span = document.createElement("span");
    span.style.flex = String(value);
    span.style.backgroundColor = balanceColors[i];
    bar.append(span);
    const label = document.createElement("span");
    label.style.color = balanceColors[i];
    label.textContent = `${balanceLabels[i]} ${number(value)} u`;
    key.append(label);
  });
  figure.append(bar, key);
  return figure;
}

function celebrate() {
  if (reduced.matches) return;
  const panel = $("result-dialog");
  for (let i = 0; i < 22; i += 1) {
    const spark = document.createElement("span");
    spark.className = "spark";
    spark.setAttribute("aria-hidden", "true");
    const angle = i * Math.PI * 2 / 22;
    spark.style.setProperty("--dx", `${Math.cos(angle) * (75 + i % 5 * 16)}px`);
    spark.style.setProperty("--dy", `${Math.sin(angle) * (60 + i % 5 * 13)}px`);
    spark.style.backgroundColor = balanceColors[i % balanceColors.length];
    spark.addEventListener("animationend", () => spark.remove(), { once: true });
    panel.append(spark);
    setTimeout(() => spark.remove(), 1000);
  }
}

function finishRound() {
  phase = "finished";
  const state = displayed;
  const logs = game.placement();
  const stars = award(card, state, logs);
  const won = stars[0];
  const current = measures(state);
  const before = measures(baseline);
  const change = current.far - before.far;
  attempts.push(state.score);
  const sheet = lesson(card, state, {
    point: logs[0] ?? point, log: logs[selected] ?? logs[0], attempts, last: samples
  });
  if (!card.free) {
    const record = progress.levels[card.id] ?? {};
    const previousStars = record.stars ?? [];
    record.stars = stars.map((star, i) => star || Boolean(previousStars[i]));
    record.attempts = attempts.slice(-12);
    if (won) {
      record.sheet = sheet;
      record.values = [current.near, current.far, current.captured, state.remaining];
      record.graph = (card.tool === "chart" ? samples : []).map(({ time, near, far, nearRate, farRate }) =>
        [time, near, far, nearRate, farRate]);
      if (starCount(record.stars) > starCount(previousStars)) sound.play("star");
    }
    progress.levels[card.id] = record;
    saveProgress(progress);
  }
  $("status").textContent = won ? "Obiettivo raggiunto" : "Prova conclusa";
  $("result-kicker").textContent = card.name;
  $("result-title").textContent = won ? "Ce l’hai fatta!" : "La corrente può dare di più";
  $("result-stars").textContent = starText(stars);
  $("result-stars").setAttribute("aria-label", `${starCount(stars)} stelle su 3`);
  $("result-score").textContent = `${number(state.score)} / ${number(card.target)} punti`;
  const share = current.share;
  const clause = share === null ? "Nessuno dei due mulini ha ricevuto acqua."
    : `Il mulino lontano ha ricevuto il ${number(share)}% dell’acqua arrivata ai mulini, ${number(Math.abs(change))} unità ${change >= 0 ? "in più" : "in meno"} rispetto alla mappa vuota.`;
  const goalHint = !won && state.score >= card.target ? ` Ricontrolla il traguardo: ${goalText(card)}` : "";
  $("result-summary").textContent = `${clause}${goalHint} Stella d’oro a ${number(card.high)} punti · Stella risparmio con massimo ${card.par} ${card.par === 1 ? "tronco" : "tronchi"}.`;
  $("balance").replaceChildren(balanceFigure(state));
  $("result-formula").textContent = sheet.formula;
  $("result-book").hidden = card.free || !progress.levels[card.id]?.sheet;
  $("next").hidden = !won;
  $("next").textContent = campaign.at(-1) === card ? "Torna al sentiero" : card.free ? "Nuova sfida" : "Prossimo livello →";
  renderControls();
  renderLesson();
  renderChart();
  $("result-dialog").showModal();
  if (won) {
    sound.play("win");
    celebrate();
  }
}

function frame(now) {
  if (screen === "home") titleMap?.animate(now);
  if (screen === "play") {
    if (phase === "running") {
      simulationTime += Math.max(0, Math.min(120, now - lastFrame)) * speed;
      const expected = Math.min(level.steps, Math.floor(simulationTime / (level.step * 1000)));
      const previous = samples.length;
      while (samples.length - 1 < expected) {
        game.advance();
        sample(game.result());
      }
      if (samples.length !== previous) {
        $("timer").value = displayed.time;
        $("status").textContent = `${number(displayed.time)} / 12 s`;
        renderMap();
        if (displayed.done) finishRound();
        else if (Math.floor((samples.length - 1) / 3) !== Math.floor((previous - 1) / 3)) {
          renderLesson();
          renderChart();
        }
      }
      lastFrame = now;
    }
    map?.animate(now);
  }
  requestAnimationFrame(frame);
}

function retry() {
  if (phase !== "finished") return;
  game.reset();
  phase = "planning";
  $("status").textContent = "Anteprima";
  renderControls();
  schedulePreview(game.placement());
}

$("result-dialog").addEventListener("close", retry);
$("retry").addEventListener("click", () => { $("result-dialog").close(); canvas.focus(); });
$("next").addEventListener("click", () => {
  $("result-dialog").close();
  const index = campaign.indexOf(card);
  if (card.free) freeMap();
  else if (index + 1 < campaign.length) install(campaign[index + 1]);
  else openTrail();
});

function openBook() {
  const entries = campaign.filter(({ id }) => progress.levels[id]?.sheet);
  const empty = document.createElement("p");
  empty.textContent = "Le schede si sbloccano quando raggiungi l’obiettivo di un livello.";
  $("book-entries").replaceChildren(...(entries.length ? entries.map(makeCard) : [empty]));
  $("book").showModal();
}

function makeCard(item) {
  const record = progress.levels[item.id];
  const section = document.createElement("article");
  section.className = "card";
  const heading = document.createElement("h3");
  heading.textContent = `${item.concept} · ${item.name}`;
  const formula = document.createElement("p");
  formula.className = "formula";
  formula.textContent = record.sheet.formula;
  const explanation = document.createElement("p");
  explanation.textContent = record.sheet.text;
  section.append(heading, formula, explanation);
  const figure = document.createElement("figure");
  if (item.tool === "chart" || item.tool === "attempts") {
    const chart = document.createElement("canvas");
    chart.style.cssText = "width:100%;height:100px";
    figure.append(chart);
    const mode = item.tool === "attempts" ? "attempts" : item.id === "portata" ? "volume" : "flow";
    requestAnimationFrame(() => drawChart(chart, record.graph.map(([time, near, far, nearRate, farRate]) =>
      ({ time, near, far, nearRate, farRate })), mode, record.attempts));
  } else if (item.tool === "water") {
    const [near, far, captured, remaining] = record.values;
    figure.append(balanceFigure({ mills: [{ volume: near }, { volume: far }], enemies: [{ volume: captured }], remaining }));
  } else {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 180 64");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "3");
    path.setAttribute("d", item.id === "piano" ? "M14 54V8H168M85 8V43H14M79 43H91M85 37V49"
      : "M14 12H154V54H14M14 12L142 49M142 49L127 34M142 49L121 51");
    svg.append(path);
    figure.append(svg);
  }
  const caption = document.createElement("figcaption");
  caption.textContent = item.tool === "grid" || item.tool === "vectors" ? "Schema degli assi e delle proiezioni" : "Dati della prova";
  figure.append(caption);
  section.append(figure);
  if (progress.teacher) {
    const note = document.createElement("p");
    note.className = "teacher-note";
    note.textContent = `${item.programme} Domanda: ${item.question}`;
    section.append(note);
  }
  return section;
}

function cancelGeneration() {
  if (!generator) return;
  generator.terminate();
  generator = null;
  $("announcement").hidden = true;
}

function freeMap(seed) {
  if (!freeUnlocked()) return;
  if (phase === "running" && screen === "play") return;
  if (!seed) seed = crypto.getRandomValues(new Uint32Array(2)).join("-");
  if (generator) return;
  announce("Sto preparando una nuova sfida…");
  try {
    generator = new Worker(new URL("./generate-worker.mjs", import.meta.url), { type: "module" });
    const owner = generator;
    function done() { owner.terminate(); generator = null; }
    generator.addEventListener("message", ({ data }) => {
      if (generator !== owner) return;
      done();
      if (data.error) { announce(data.error); return; }
      $("announcement").hidden = true;
      install({
        free: true, id: "ottimo", chapter: 2, name: "Sfida libera", concept: "Ottimizzazione con vincoli", tool: "attempts",
        mission: "Esplora il nuovo ruscello e confronta i tuoi tentativi.",
        definition: data.definition, target: data.target, high: data.target + 3,
        par: data.definition.maxLogs - 1, seed: data.seed,
        programme: campaign.at(-1).programme, question: campaign.at(-1).question
      }, data.baseline);
    });
    generator.addEventListener("error", () => {
      if (generator !== owner) return;
      done();
      announce("La sfida non è disponibile. Riprova.");
    });
    generator.postMessage(seed);
  } catch {
    generator = null;
    announce("La sfida non è disponibile. Riprova.");
  }
}

$("play-button").addEventListener("click", openTrail);
$("trail-button").addEventListener("click", openTrail);
$("notebook-button").addEventListener("click", openBook);
$("close-book").addEventListener("click", () => $("book").close());
$("result-book").addEventListener("click", () => { $("result-dialog").close(); openBook(); });
$("teacher").checked = progress.teacher;
$("teacher").addEventListener("change", () => {
  progress.teacher = $("teacher").checked;
  saveProgress(progress);
  openTrail();
  $("teacher").focus();
});
$("free-button").addEventListener("click", () => freeMap());
$("seed-form").addEventListener("submit", (event) => {
  event.preventDefault();
  freeMap($("seed").value.trim());
});
$("audio-button").addEventListener("click", () => {
  const on = $("audio-button").getAttribute("aria-pressed") !== "true";
  $("audio-button").setAttribute("aria-pressed", String(on));
  $("audio-button").textContent = on ? "Audio attivo" : "Audio spento";
  sound.toggle(on);
});
$("fullscreen").hidden = !document.fullscreenEnabled;
$("fullscreen").addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    announce("Schermo intero non disponibile.");
  }
});
new ResizeObserver(() => {
  if (screen === "play") {
    updatePan();
    renderChart();
  }
}).observe(viewport);
requestAnimationFrame(frame);
