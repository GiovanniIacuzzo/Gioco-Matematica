import { loadHero } from "./hero-diorama.mjs";
import { createJourney } from "./journey.mjs";
import { journey } from "../levels/journey.mjs";
import { createLaboratory } from "./laboratory.mjs";
import { createMaster } from "./master.mjs";
import { levelSettings } from "../core/master.mjs";
import { teacherSolutions } from "../levels/teacher-solutions.mjs";
import { compileLevel } from "../core/level.mjs";
import { contains, placementError } from "../core/geometry.mjs";
import { createSimulation } from "../core/simulation.mjs";
import { forecastFor, parseForecast, actualForecast, compareForecast, explainForecast, eventText } from "../core/forecast.mjs";
import { variantFor } from "../levels/variants.mjs";
import { balanceFigure, celebrate, openBook } from "./reports.mjs";
import { renderTrail } from "./trail.mjs";
import { setupDialogs } from "./dialogs.mjs";
import { bindMapInput, normalizeAngle } from "./input.mjs";
import { createCamera } from "./camera.mjs";
import { launchRunner } from "./runner.mjs";
import { telemetry } from "./telemetry.mjs";
import { createClassroom } from "./classroom.mjs";
import { createSurvey } from "./survey.mjs";
import { groupProblem } from "../core/group-math.mjs";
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
const camera = createCamera(viewport, $("world"));
const titleLevel = compileLevel(firstLevel);
const titleGame = createGame(titleLevel);
let titleMap = createMap($("title-art"), titleLevel, 0, false);
titleMap.draw(titleGame.preview(), [], -1);
const hero = loadHero($, () => {
  titleMap?.destroy();
  titleMap = null;
});
let screen = "home";
const laboratory = createLaboratory($);
const modelJourney = createJourney({ $, progress, save: () => saveProgress(progress), openScreen: () => show("journey"), cue: (kind) => sound.play(kind) });
let card, level, game, map, displayed, dry, baseCard;
let history = [], redo = [], samples = [], attempts = [];
const inputState = { selected: -1, point: null, candidate: null, keyboard: false };
let grid = false, vectors = false, tutorial = 0, chartMode = "flow";
let survey, surveyPoint, surveyEnd = 0, surveyPending = false, surveyArmed = false;
let season, prediction, forecast, groupTask, deadline = 0, lastSecond = null;
let rules = levelSettings();
let lessonMode = false, lessonPaused = false, lessonSlow = false, showSolution = false;
const remaining = () => Math.max(0, rules.days - season.used);
let phase = "planning", simulationTime = 0, lastFrame = 0, speed = 1, seenEvents = 0;
let generator, toastTimer, runner;
const warnedLogs = new Set();

function show(which) {
  if (screen === "laboratory" && which !== screen) laboratory.close();
  if (screen === "journey" && which !== screen) modelJourney.close();
  screen = which;
  for (const id of ["home", "trail", "class", "play", "laboratory", "journey"]) $(id).hidden = id !== which;
  if (which !== "home") hero.stop();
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
function unlocked(index) { return progress.master.all || index === 0 || winOf(campaign[index - 1].id); }
function freeUnlocked() { return winOf(campaign[5].id); }
function starText(stars = []) { return [0, 1, 2].map((i) => stars[i] ? "★" : "☆").join(""); }
function starCount(stars = []) { return stars.filter(Boolean).length; }

const classroom = createClassroom({
  $, progress, save: () => saveProgress(progress),
  play: (config, team) => freeMap(config.seed, config.difficulty, team)
});

createMaster({
  $, progress, campaign: [...campaign, ...journey], save: () => saveProgress(progress), change: () => {
    $("teacher").checked = progress.teacher;
    if (screen === "trail") openTrail();
  },
  play: (item) => item.modelling ? modelJourney.open(item, true) : install(item, null, false, true)
});

function openClass() {
  stopRunner();
  cancelGeneration();
  abandonPreview();
  clearGesture();
  show("class");
  classroom.render();
  $("class-title").focus();
}

function openTrail() {
  stopRunner();
  cancelGeneration();
  abandonPreview();
  clearGesture();
  show("trail");
  $("trail-title").focus();
  renderTrail({ $, progress, play: install, winOf, unlocked, freeUnlocked, starText, starCount });
  $("custom-levels").replaceChildren(...progress.master.custom.map((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.name;
    button.addEventListener("click", () => install(item));
    return button;
  }));
}

function abandonPreview() {
  survey?.cancel();
  surveyPending = false;
  surveyEnd = 0;
  if (phase === "planning") displayed = dry;
}

function requestSurvey() {
  surveyArmed = false;
  if (!rules.aids || phase !== "planning" || surveyPending || !season.probes || !inputState.point || noDays()) return;
  surveyPoint = { ...inputState.point };
  if (!survey?.request(game.placement(), surveyPoint)) {
    $("status").textContent = "Sonda non disponibile.";
    return;
  }
  surveyPending = true;
  season.probes -= 1;
  saveProgress(progress);
  renderControls();
  $("status").textContent = "Misurazione in corso…";
}

function noDays() { return !lessonMode && season && remaining() <= 0; }
function planningExpired() { return deadline > 0 && Date.now() >= deadline; }

function bulletin(item) {
  const risk = item.definition.hazards;
  if (!risk) return "";
  const parts = [];
  if (risk.surge) parts.push(`Piena a ${risk.surge.at} s: Q da ${item.definition.source.rate} a ${number(item.definition.source.rate * risk.surge.factor)} u/s`);
  if (risk.pressure) parts.push(`cedimento a Δh ≥ ${number(risk.pressure.limit, 2)}`);
  if (risk.flood) parts.push(`campo a rischio presso (${risk.flood.x}; ${risk.flood.y})`);
  if (risk.wheel) parts.push(`ruota ferma sotto ${number(risk.wheel.rate, 2)} u/s per ${risk.wheel.duration} s, da ${risk.wheel.from} s`);
  return `Bollettino · ${parts.join(" · ")}`;
}

function goalText(item) {
  if (item.positionTolerance) return `Bersaglio (${item.marker.x}; ${item.marker.y}) · ±${item.positionTolerance} su ogni asse.`;
  if (item.captureLimit !== undefined) return `Al massimo ${item.captureLimit} unità alla presa.`;
  if (item.minimum?.kind === "share") return item.minimum.maximum !== undefined
    ? `Tra il ${item.minimum.value}% e il ${item.minimum.maximum}% delle consegne al mulino lontano.`
    : `Almeno il ${item.minimum.value}% delle consegne al mulino lontano.`;
  if (item.minimum) return `Almeno ${item.minimum.value} unità al mulino lontano.`;
  const mills = item.definition.outlets.filter(({ minimumVolume }) => minimumVolume);
  return mills.length ? `Minimi: ${mills.map(({ label, minimumVolume }) => `${label} ${minimumVolume} u`).join(" · ")}.` : "";
}

function install(item, _initial, fresh = false, teaching = false) {
  stopRunner();
  cancelGeneration();
  clearGesture();
  map?.destroy();
  baseCard = item;
  lessonMode = teaching;
  lessonPaused = false;
  lessonSlow = false;
  showSolution = false;
  rules = levelSettings(item.free ? null : progress.master.levels[item.id]);
  const record = lessonMode ? {} : item.team?.record ?? (item.free ? {} : (progress.levels[item.id] ??= {}));
  const probes = item.chapter === 0 ? 5 : item.chapter === 1 ? 4 : 3;
  if (fresh || !record.season) {
    record.season = { used: 0, probes, variant: fresh ? (season?.variant ?? 0) + 1 : 0 };
  }
  season = record.season;
  season.used = Math.min(season.used, rules.days);
  card = variantFor(item, season.variant);
  item = card;
  forecast = { ...forecastFor(card.id), tolerance: rules.tolerance };
  if (rules.question) forecast.question = rules.question;
  if (rules.timer && !season.deadline && !lessonMode) season.deadline = Date.now() + rules.seconds * 1000;
  deadline = season.deadline ?? 0;
  surveyArmed = false;
  lastSecond = null;
  prediction = null;
  level = compileLevel(item.definition);
  game = createGame(level);
  phase = "planning";
  dry = createSimulation(level).snapshot();
  displayed = dry;
  inputState.selected = -1;
  inputState.point = level.source;
  inputState.keyboard = false;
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
  $("world").style.aspectRatio = `${level.width} / ${level.height}`;
  map = createMap(canvas, level, item.chapter);
  survey?.destroy();
  abandonPreview();
  survey = createSurvey(item.definition, (spatial) => {
    if (screen !== "play" || phase !== "planning") return;
    surveyPending = false;
    displayed = { ...dry, spatial };
    surveyEnd = performance.now() + 5000;
    $("status").textContent = "Sonda attiva per 5 s · direzione e profondità indicative";
    renderControls();
    renderMap();
  }, () => {
    surveyPending = false;
    $("status").textContent = "La sonda non ha risposto.";
    renderControls();
  });
  $("bulletin").textContent = bulletin(item);
  $("status").textContent = "";
  saveProgress(progress);
  $("chapter-name").textContent = item.team ? `Turno · ${item.team.name}` : item.free ? "Sfida libera" : chapters[item.chapter];
  $("level-title").textContent = item.name;
  $("concept").textContent = item.concept;
  $("target").textContent = `${number(item.target)} pt`;
  $("advanced").hidden = !item.free || Boolean(item.team);
  $("seed").value = item.seed ?? "";
  $("free-difficulty").value = item.difficulty ?? "media";
  $("lesson-goal").textContent = goalText(item);
  camera.reset();
  if (card.marker) centerPoint({ x: level.width / 2 });
  renderControls();
  renderMap();
  renderLesson();
  renderChart();
  $("level-title").focus();
}

function centerPoint(target) {
  const x = target.x / level.width * canvas.clientWidth;
  viewport.scrollLeft = x - viewport.clientWidth / 2;
  if (Number.isFinite(target.y)) {
    viewport.scrollTop = target.y / level.height * canvas.clientHeight - viewport.clientHeight / 2;
  }
}

function syncHandle(log) {
  const handle = $("rotate-handle");
  handle.hidden = !log || phase === "running" || Boolean(card.angleTask);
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
  const log = inputState.candidate?.log ?? logs[inputState.selected];
  const marker = null;
  const visibleLogs = logs.map((log, index) => displayed.broken?.includes(index) ? null : log);
  map.draw(displayed, visibleLogs, inputState.selected, inputState.candidate, { grid, vectors, point: inputState.point, keyboard: inputState.keyboard, marker,
    survey: phase === "planning" && surveyEnd ? surveyPoint : null,
    wrecks: (displayed.broken ?? []).map((index) => logs[index]).filter(Boolean),
    solution: showSolution ? (teacherSolutions[card.id] ?? []).map(([x, y, angle]) => ({ ...level.log, x, y, angle })) : [] });
  syncHandle(log);
  $("hint").hidden = !marker;
  if (marker) {
    $("hint").style.left = `${100 * marker.x / level.width}%`;
    $("hint").style.top = `${100 * (marker.y - 27) / level.height}%`;
  }
  const position = log ?? inputState.point;
  let coordinates = position ? `(${number(position.x)}; ${number(position.y)})` : "";
  if (log) coordinates += ` · ${number(log.angle * 180 / Math.PI)}°`;
  if (vectors && inputState.point && phase !== "planning") {
    const flow = vectorAt(displayed.spatial, inputState.point);
    coordinates += ` · q = (${number(flow.x, 2)}; ${number(flow.y, 2)}) u/s`;
  }
  $("position").setAttribute("aria-live", inputState.keyboard ? "polite" : "off");
  $("position").textContent = coordinates;
}

function renderControls() {
  const used = game.placement().length;
  const running = phase === "running";
  $("budget").textContent = `Tronchi rimasti ${level.maxLogs - used} di ${level.maxLogs}`;
  $("days").textContent = lessonMode ? "Modalità lezione" : `Giornate ${"◆".repeat(remaining())}${"◇".repeat(season.used)} · ${remaining()} rimaste`;
  $("lesson-tools").hidden = !lessonMode;
  $("lesson-pause").disabled = !running;
  $("lesson-step").disabled = !running;
  $("lesson-rewind").disabled = !running && phase !== "finished";
  $("lesson-solution").disabled = !teacherSolutions[card.id];
  $("lesson-pause").textContent = lessonPaused ? "Riprendi" : "Pausa";
  $("lesson-slow").setAttribute("aria-pressed", String(lessonSlow));
  $("lesson-solution").setAttribute("aria-pressed", String(showSolution));
  $("lesson-solution").textContent = showSolution ? "Nascondi soluzione" : "Mostra soluzione";
  $("survey").textContent = surveyArmed ? "Annulla sonda" : `Sonda · ${season.probes}`;
  $("survey").setAttribute("aria-pressed", String(surveyArmed));
  $("survey").disabled = !rules.aids || running || surveyPending || !season.probes || noDays();
  if (!deadline) $("plan-clock").textContent = `Sfida ${rules.seconds} s`;
  $("plan-clock").disabled = running || Boolean(deadline) || noDays();
  $("plan-clock").hidden = running || lessonMode;
  $("start").textContent = noDays() && !running ? (card.team ? "Consegna turno" : "Nuova variante") : "Avvia prova";
  $("grid").setAttribute("aria-pressed", String(grid));
  $("vectors").setAttribute("aria-pressed", String(vectors));
  for (const id of ["rotate-left", "rotate-right", "remove"]) $(id).disabled = running || inputState.selected < 0;
  $("rotate-left").hidden = $("rotate-right").hidden = Boolean(card.angleTask);
  $("angle-calculate").hidden = !card.angleTask;
  $("angle-calculate").disabled = running || inputState.selected < 0 || noDays();
  $("undo").disabled = running || !history.length;
  $("redo").disabled = running || !redo.length;
  $("status").setAttribute("aria-live", running ? "off" : "polite");
  $("start").hidden = running;
  $("timer").hidden = !running;
  $("speed").hidden = !running;
  $("speed").setAttribute("aria-pressed", String(speed === 2));
  $("speed").textContent = speed === 2 ? "Velocità ×1" : "Velocità ×2";
  $("mission").textContent = tutorial === 1 ? "Sulla griglia cerca x verso destra e y verso il basso. Tocca per posare."
    : tutorial === 2 ? "Mettilo di traverso con ↻ oppure con i tasti Q ed E."
    : tutorial === 3 ? "Ora avvia la prova e segui l’acqua fino ai mulini." : card.mission;
}

function renderLesson() {
  const log = inputState.candidate?.log ?? game.placement()[inputState.selected];
  const planning = phase === "planning";
  const geometric = ["piano", "angoli"].includes(card.id);
  const sheet = planning && !geometric ? {
    formula: forecast.question, text: forecast.guide
  } : lesson(card, displayed, { point: inputState.point, log, attempts, last: samples });
  $("formula").textContent = sheet.formula;
  $("overlay-formula").textContent = sheet.formula;
  $("explanation").textContent = rules.depth === 3 ? sheet.text.split(/(?<=\.)\s/)[0] : sheet.text;
  $("teacher-note").hidden = rules.depth < 5 || (!progress.teacher && !lessonMode);
  $("teacher-note").textContent = `${card.programme} Domanda per la classe: ${card.question}`;
  $("live-score").textContent = planning ? "" : `Punti ${number(displayed.score, 1)}`;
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
  input.clear();
  inputState.candidate = null;
}

function apply(edit, index, changed = true) {
  if (noDays() || planningExpired()) {
    $("status").textContent = noDays() ? "Giornate esaurite. Apri una nuova variante." : "Tempo scaduto. Prevedi il risultato della disposizione attuale.";
    renderMap();
    return false;
  }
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
  inputState.selected = index;
  phase = "planning";
  if (tutorial === 1 && inputState.selected >= 0) tutorial = 2;
  if (tutorial === 2 && inputState.selected >= 0 && Math.abs(Math.sin(game.placement()[inputState.selected].angle)) > 0.72) tutorial = 3;
  samples = [];
  renderControls();
  renderMap();
  renderLesson();
  renderChart();
  abandonPreview();
  renderMap();
  return true;
}

function timeline(back) {
  const from = back ? history : redo;
  const to = back ? redo : history;
  if (phase === "running" || !from.length) return;
  const before = game.placement();
  const next = from.pop();
  if (apply(() => game.restorePlacement(next), Math.min(inputState.selected, next.length - 1), false)) to.push(before);
  renderControls();
}

function showCandidate(log, index) {
  const logs = game.placement();
  logs[index] = log;
  const invalid = placementError(level, logs);
  inputState.candidate = { log, index, invalid: Boolean(invalid) };
  $("status").textContent = invalid || "Posizione valida";
  abandonPreview();
  renderMap();
  renderLesson();
}

function finishCandidate() {
  const pose = inputState.candidate;
  inputState.candidate = null;
  if (pose) {
    apply(() => game.updateLog(pose.index, pose.log), pose.index);
  } else renderMap();
}

function cancelGesture() {
  clearGesture();
  $("status").textContent = "";
  abandonPreview();
  renderMap();
  renderMap();
}

function pick(location) {
  const logs = game.placement();
  const hit = logs.findIndex((log) => contains(log, location.x, location.y, 4));
  inputState.point = location;
  if (surveyArmed) {
    requestSurvey();
    return -1;
  }
  if (hit >= 0) {
    inputState.selected = hit;
    renderControls();
    renderMap();
    renderLesson();
  } else {
    apply(() => game.addLog(location.x, location.y), logs.length);
  }
  return hit;
}

function rotateBy(delta) {
  if (card.angleTask) return;
  if (phase === "running" || inputState.selected < 0) return;
  const log = game.placement()[inputState.selected];
  apply(() => game.rotateLog(inputState.selected, normalizeAngle(log.angle + delta)), inputState.selected);
}

const input = bindMapInput({
  canvas, handle: $("rotate-handle"), camera, state: inputState,
  read: () => ({ phase, map, game, card, level, screen, grid, vectors, surveyArmed }),
  renderControls, renderMap, renderLesson, showCandidate, finishCandidate, cancelGesture,
  pick, rotateBy, apply, timeline, centerPoint
});

$("zoom-out").addEventListener("click", () => camera.step(0.8));
$("zoom-in").addEventListener("click", () => camera.step(1.25));
$("zoom-fit").addEventListener("click", () => camera.fit());
$("hud-toggle").addEventListener("click", () => {
  const compact = $("stage").classList.toggle("compact");
  $("hud-toggle").setAttribute("aria-expanded", String(!compact));
});
$("grid").addEventListener("click", () => { grid = !grid; renderControls(); renderMap(); });
$("vectors").addEventListener("click", () => { vectors = !vectors; renderControls(); renderMap(); renderLesson(); });
$("rotate-left").addEventListener("click", () => rotateBy(-Math.PI / 12));
$("rotate-right").addEventListener("click", () => rotateBy(Math.PI / 12));
$("remove").addEventListener("click", () => apply(() => game.removeLog(inputState.selected), -1));
$("undo").addEventListener("click", () => timeline(true));
$("redo").addEventListener("click", () => timeline(false));
$("chart-mode").addEventListener("click", () => { chartMode = chartMode === "flow" ? "volume" : "flow"; renderChart(); });

function stopRunner() {
  runner?.stop();
  runner = null;
}

function sample(state) {
  samples.push(telemetry(state));
  displayed = state;
}

function startRound() {
  if (noDays() || phase === "running") return;
  if (!lessonMode) season.used += 1;
  season.deadline = 0;
  saveProgress(progress);
  deadline = 0;
  surveyArmed = false;
  abandonPreview();
  clearGesture();
  lessonPaused = false;
  restartSimulation();
}

function restartSimulation() {
  stopRunner();
  game.reset();
  game.start();
  phase = "running";
  simulationTime = 0;
  seenEvents = 0;
  warnedLogs.clear();
  lastFrame = performance.now();
  samples = [];
  speed = 1;
  sample(game.result());
  runner = launchRunner(card.definition, game.placement(), ({ state, samples: trace }) => {
    if (screen !== "play" || phase !== "running") return;
    const previous = samples.length;
    samples.push(...trace);
    displayed = state;
    presentFrame(previous);
  }, () => {
    runner = null;
    samples = [];
    sample(game.result());
  });
  $("timer").value = 0;
  $("status").textContent = "0,0 / 12 s";
  renderControls();
  renderMap();
  renderChart();
}
const dialogs = setupDialogs($, {
  angleContext: () => ({ log: game.placement()[inputState.selected], span: card.angleTask?.span }),
  rotate: (angle) => apply(() => game.rotateLog(inputState.selected, angle), inputState.selected),
  currentForecast: () => forecast,
  commit: (value) => { prediction = value; startRound(); }
});

$("survey").addEventListener("click", () => {
  surveyArmed = !surveyArmed;
  $("status").textContent = surveyArmed ? "Tocca una zona da sondare. Con la tastiera usa le frecce e Invio." : "";
  renderControls();
  if (surveyArmed) canvas.focus({ preventScroll: true });
});
$("plan-clock").addEventListener("click", () => {
  deadline = Date.now() + rules.seconds * 1000;
  season.deadline = deadline;
  saveProgress(progress);
  renderControls();
});
$("start").addEventListener("click", () => {
  if (noDays()) {
    if (card.team) { card.team.done = true; saveProgress(progress); openClass(); }
    else install(baseCard, null, true);
    return;
  }
  dialogs.forecast(card.free);
});
$("speed").addEventListener("click", () => { speed = speed === 1 ? 2 : 1; renderControls(); });

$("lesson-pause").addEventListener("click", () => {
  if (phase !== "running" || !lessonMode) return;
  lessonPaused = !lessonPaused;
  renderControls();
});
$("lesson-step").addEventListener("click", () => {
  if (phase !== "running" || !lessonMode) return;
  lessonPaused = true;
  simulationTime = (samples.length - 1 + 1.01) * level.step * 1000;
  renderControls();
});
$("lesson-slow").addEventListener("click", () => {
  lessonSlow = !lessonSlow;
  renderControls();
});
$("lesson-rewind").addEventListener("click", () => {
  if (!lessonMode || !["running", "finished"].includes(phase)) return;
  lessonPaused = true;
  restartSimulation();
});
$("lesson-solution").addEventListener("click", () => {
  if (!lessonMode) return;
  showSolution = !showSolution;
  renderControls();
  renderMap();
});

function finishRound() {
  stopRunner();
  phase = "finished";
  const state = displayed;
  const original = baseCard;
  const logs = game.placement();
  const measured = actualForecast(forecast.kind, state, samples);
  const reference = rules.answer ?? measured;
  const error = compareForecast(forecast, prediction, reference);
  const stars = award(card, state, logs, error?.good);
  const won = stars[0];
  const current = measures(state);
  const defeat = !won && noDays();
  attempts.push(state.score);
  if (card.team) {
    card.team.trials.push({ score: state.score, predicted: prediction, actual: measured, error: error?.absolute ?? null, won });
    saveProgress(progress);
  }
  const sheet = lesson(card, state, {
    point: logs[0] ?? inputState.point, log: logs[inputState.selected] ?? logs[0], attempts, last: samples
  });
  if (!card.free && !lessonMode) {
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
  $("result-title").textContent = won ? "Ce l’hai fatta!" : defeat ? (rules.days === 3 ? "Tre giornate esaurite" : "Giornate esaurite") : "Giornata persa";
  $("result-stars").textContent = starText(stars);
  $("result-stars").setAttribute("aria-label", `${starCount(stars)} stelle su 3`);
  $("result-score").textContent = `${number(state.score)} / ${number(card.target)} punti`;
  const share = current.share;
  const clause = card.free ? "Confronta le consegne pesate con i prelievi della presa." : share === null ? "Nessuno dei due mulini ha ricevuto acqua."
    : `Il mulino lontano ha ricevuto il ${number(share)}% dell’acqua consegnata ai mulini.`;
  const goalHint = !won && state.score >= card.target ? ` Ricontrolla il traguardo: ${goalText(card)}` : "";
  $("result-summary").textContent = `${clause}${goalHint} Stella d’oro a ${number(card.high)} punti.`;
  $("forecast-result").textContent = rules.answer === null ? explainForecast(forecast, prediction, measured, error)
    : `Misurato dal modello: ${number(measured, 2)} ${forecast.unit}. Riferimento del docente: ${number(reference, 2)}. ${explainForecast(forecast, prediction, reference, error).replace("misurato", "riferimento")}`;
  const incident = state.failure ?? state.events.find(({ kind }) => kind === "break");
  const reason = incident ? eventText(incident) : won ? "" :
    `Esito deciso a ${number(state.time, 2)} s. ${state.score < card.target ? `Scarto dall’obiettivo: ${number(card.target - state.score)} punti.` : "Punteggio raggiunto, manca il vincolo della missione."} ${card.question}`;
  $("incident-result").textContent = reason;
  $("incident-chart").hidden = won && !incident;
  $("retry").hidden = Boolean(card.team && noDays());
  $("retry").textContent = noDays() ? "Nuova variante" : "Giornata successiva";
  groupTask = rules.aids && (progress.teacher || lessonMode) && !noDays() && !season.help ? groupProblem(state) : null;
  $("group-help").hidden = !groupTask;
  $("group-question").textContent = groupTask?.text ?? "";
  $("group-answer").value = "";
  $("group-feedback").textContent = "";
  $("group-answer").disabled = false;
  $("balance").replaceChildren(balanceFigure(state));
  $("result-formula").textContent = sheet.formula;
  $("lesson-result-rewind").hidden = !lessonMode;
  $("result-book").hidden = card.free || !progress.levels[card.id]?.sheet;
  $("next").hidden = !won && !card.team;
  $("next").textContent = card.custom ? "Torna al sentiero" : card.team ? "Consegna turno" : campaign.at(-1) === original ? "Torna al sentiero" : card.free ? "Nuova sfida" : "Prossimo livello →";
  renderControls();
  renderLesson();
  renderChart();
  $("result-dialog").showModal();
  if (reason) drawChart($("incident-chart"), samples, "volume", [], incident?.time ?? state.time);
  if (!won) sound.play("loss");
  if (won) {
    sound.play("win");
    celebrate($("result-dialog"), reduced);
  }
}

$("group-help").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!groupTask || season.help) return;
  const answer = parseForecast($("group-answer").value, "score");
  if (answer === null || Math.abs(answer - groupTask.answer) > 0.11) {
    $("group-feedback").textContent = "Riprova: sottrai tutte e tre le destinazioni dall’acqua immessa.";
    return;
  }
  season.help = true;
  season.probes += 1;
  saveProgress(progress);
  $("group-feedback").textContent = `${groupTask.calculation}. Avete guadagnato una sonda.`;
  $("group-answer").disabled = true;
  renderControls();
});

function presentFrame(previous) {
  if (samples.length === previous) return;
  $("timer").value = displayed.time;
  for (const event of displayed.events.slice(seenEvents)) {
    if (event.kind === "break") sound.play("collapse");
    if (event.kind === "surge") sound.play("storm");
  }
  seenEvents = displayed.events.length;
  for (const [index, stress] of displayed.stress.entries()) {
    if (stress < 0.75 || stress >= 1 || warnedLogs.has(index)) continue;
    warnedLogs.add(index);
    sound.play("creak");
  }
  const event = displayed.events.at(-1);
  $("status").textContent = `${number(displayed.time)} / 12 s${event ? " · " + eventText(event) : ""}`;
  renderMap();
  if (displayed.done) finishRound();
  else if (Math.floor((samples.length - 1) / 3) !== Math.floor((previous - 1) / 3)) {
    renderLesson();
    renderChart();
  }
}

function frame(now) {
  if (screen === "home") titleMap?.animate(now);
  if (screen === "play") {
    if (phase === "running") {
      if (!lessonPaused) simulationTime += Math.max(0, Math.min(120, now - lastFrame)) * speed * (lessonSlow ? 0.25 : 1);
      const expected = Math.min(level.steps, Math.floor(simulationTime / (level.step * 1000)));
      if (runner) runner.advance(expected);
      else {
        const previous = samples.length;
        while (!displayed.done && samples.length - 1 < expected) {
          game.advance();
          sample(game.result());
        }
        presentFrame(previous);
      }
      lastFrame = now;
    }
    if (phase === "planning" && surveyEnd && now >= surveyEnd) {
      abandonPreview();
      $("status").textContent = "Sondaggio terminato.";
      renderMap();
    }
    if (phase === "planning" && deadline) {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      if (seconds !== lastSecond) {
        $("plan-clock").textContent = seconds ? `⏱ ${seconds} s` : "Tempo scaduto";
        if (seconds > 0 && seconds <= 5) sound.play("tick");
        lastSecond = seconds;
      }
    }
    map?.animate(now);
  }
  requestAnimationFrame(frame);
}

function retry() {
  if (phase !== "finished" || screen !== "play") return;
  game.reset();
  phase = "planning";
  $("status").textContent = noDays() ? "Giornate esaurite. Inizia una nuova variante." : "Pianifica la giornata successiva.";
  if (rules.timer && !lessonMode && !noDays()) {
    deadline = Date.now() + rules.seconds * 1000;
    season.deadline = deadline;
    saveProgress(progress);
  }
  renderControls();
  abandonPreview();
  renderMap();
}

$("lesson-result-rewind").addEventListener("click", () => {
  if (!lessonMode || phase !== "finished") return;
  $("result-dialog").close();
  lessonPaused = true;
  restartSimulation();
});
$("result-dialog").addEventListener("close", retry);
$("retry").addEventListener("click", () => {
  const restart = noDays();
  $("result-dialog").close();
  if (restart) install(baseCard, null, true);
  canvas.focus();
});
$("next").addEventListener("click", () => {
  $("result-dialog").close();
  const index = campaign.indexOf(baseCard);
  if (card.team) { card.team.done = true; saveProgress(progress); openClass(); }
  else if (card.free) freeMap(undefined, card.difficulty);
  else if (!card.custom && index + 1 < campaign.length) install(campaign[index + 1], null, false, lessonMode);
  else openTrail();
});

function cancelGeneration() {
  if (!generator) return;
  generator.terminate();
  generator = null;
  $("announcement").hidden = true;
}

function freeMap(seed, difficulty = "media", team) {
  if (!team && !freeUnlocked()) return;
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
      if (team) classroom.adoptedSeed(data.seed, data.difficulty);
      install({
        team,
        free: true, id: "ottimo", chapter: 2, name: team ? "Sfida di classe" : "Sfida libera", concept: "Ottimizzazione con vincoli", tool: "attempts",
        mission: "Esplora il nuovo ruscello e confronta i tuoi tentativi.",
        definition: data.definition, target: data.target, high: data.high,
        par: data.definition.maxLogs - 1, seed: data.seed, difficulty: data.difficulty,
        programme: campaign.at(-1).programme, question: campaign.at(-1).question
      });
    });
    generator.addEventListener("error", () => {
      if (generator !== owner) return;
      done();
      announce("La sfida non è disponibile. Riprova.");
    });
    generator.postMessage({ seed, difficulty });
  } catch {
    generator = null;
    announce("La sfida non è disponibile. Riprova.");
  }
}

$("laboratory-button").addEventListener("click", () => {
  stopRunner();
  abandonPreview();
  clearGesture();
  show("laboratory");
  laboratory.open();
  $("laboratory-title").focus();
});
function openJourney() {
  stopRunner();
  cancelGeneration();
  abandonPreview();
  clearGesture();
  modelJourney.entry();
}

$("journey-start").addEventListener("click", openJourney);
$("play-button").addEventListener("click", openTrail);
$("trail-button").addEventListener("click", openJourney);
$("class-button").addEventListener("click", openClass);
$("tools-menu").addEventListener("click", (event) => {
  if (event.target.closest("button")) $("tools-menu").open = false;
});
$("tools-menu").addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    $("tools-menu").open = false;
    $("tools-menu").querySelector("summary").focus();
  }
});
$("notebook-button").addEventListener("click", () => openBook($, progress, [...campaign, ...progress.master.custom]));
$("close-book").addEventListener("click", () => $("book").close());
$("result-book").addEventListener("click", () => { $("result-dialog").close(); openBook($, progress, [...campaign, ...progress.master.custom]); });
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
  freeMap($("seed").value.trim(), $("free-difficulty").value);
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
    renderChart();
  }
}).observe(viewport);
requestAnimationFrame(frame);
