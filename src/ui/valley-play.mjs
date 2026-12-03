import { paintPlanimetry } from "../render/planimetry.mjs";
import { renderHUD } from "./valley-hud.mjs";
import { village } from "../game/structures.mjs";
import { forecastAt, projectReading } from "../game/forecast.mjs";
import { math, sampleText } from "./math-display.mjs";
import { drawTrace, fmt } from "./valley-trace.mjs";

export function createPlay($, { onEnd, lesson, cue }) {
  const canvas = $("valley-scene"), fallback = $("valley-flat");
  const toolIds = ["view-camera", "view-log", "view-stake"];
  let worker, scene, level, state, replay, epoch = 0, pending = false;
  let running = false, speed = 1, model = false, tool, angle, actions, prediction, ghost, history;
  let rotationTimer;
  let stakes = [], stage = 0, coarseWorker, coarseId = 0;
  const debug = $("simulation-debug");
  debug.hidden = !new URLSearchParams(location.search).has("debug");
  const isDrain = () => Boolean(level?.structures.drain?.openPerS);
  const isGate = () => Boolean(level?.structures.inletGate);
  const isFields = () => Boolean(level?.structures.fields);
  const isMill = () => Boolean(level?.structures.log);
  const narrate = (text) => { $("nilo-cue").textContent = text; };

  function showControls() {
    for (const [id, shown] of Object.entries({
      "view-log": isMill(), "rotate-log": isMill(), "view-stake": isFields(),
      "field-upper": isFields(), "field-lower": isFields(), "gate-action": isGate(),
      "drain-action": isDrain(), "lens-action": level?.chapter === 2, "round-step": lesson()
    })) $(id).hidden = !shown;
  }

  function clock() {
    $("round-play").textContent = state?.result ? "Risultato" : running ? "Pausa" : state?.reading.time ? "Riprendi" : "Avvia";
  }

  function run(enabled) {
    running = enabled;
    worker?.postMessage({ id: epoch, kind: running ? "run" : "pause", speed });
    clock();
  }

  function send(kind, action, value) {
    if (!worker) return;
    if (kind === "tick") pending = true;
    worker.postMessage({ id: epoch, kind, action, value });
  }

  function useTool(next) {
    tool = next;
    for (const id of toolIds) $(id).setAttribute("aria-pressed", String(id === next));
    scene?.place(next !== "view-camera", next === "view-log");
    if (next === "view-log") narrate("Tocca il letto per posare o spostare il tronco.");
    if (next === "view-stake") narrate("Tocca l’acqua per piantare un’asta di misura.");
  }

  function place(x, y) {
    if (!state || model || state.result) return;
    if (tool === "view-log") {
      const wall = { x: Math.max(.46, Math.min(3.54, x)), y: Math.max(.46, Math.min(1.54, y)), angle, length: .78, width: .12 };
      act("log", wall);
      narrate("Guarda la ruota. Se resta ferma, sposta il tronco.");
    } else if (tool === "view-stake") {
      const placement = [...stakes, [x, y]];
      stakes = placement.slice(-2);
      send("action", "stakes", placement);
      cue("wood");
      narrate("L’asta lascia una traccia mentre l’acqua cambia.");
    }
  }

  function act(kind, value) {
    if (!state || state.result || model) return;
    actions += 1;
    cue("wood");
    send("action", kind, value);
  }

  function updateProjection() {
    if (!state || !model) return;
    const window = level.teaching.forecast === "recent" ? 1 : $("model-window").valueAsNumber;
    const sample = $("model-time").valueAsNumber;
    const readings = state.history.slice(0, sample + 1);
    prediction = projectReading(readings, window, $("model-horizon").valueAsNumber * .125);
    if (!prediction) {
      narrate("Fai scorrere un po’ d’acqua. Servono due misure.");
      return;
    }
    const slope = $("model-window").valueAsNumber;
    $("trace-info").textContent = `Salita ${fmt(prediction.slope,3)} m/s · fra ${fmt(prediction.until-prediction.time)} s: ${fmt(prediction.target,3)} m`;
    if (level.id !== "slope") $("model-window").setAttribute("aria-valuetext", `${fmt(slope * .125)} secondi`);
    drawTrace($("trace"), level, state.history, prediction,
      level.teaching.forecast === "compare" ? projectReading(readings,14,prediction.until-prediction.time) : null);
  }

  function toggleModel(force = !model) {
    if (!state || state.result || level.chapter !== 2) return;
    model = force;
    if (model) {
      run(false);
      useTool("view-camera");
      narrate(level.cue);
      const time = $("model-time");
      time.max = Math.max(1, state.history.length - 1);
      time.value = time.max;
      $("model-gate").hidden = !isGate();
      $("model-gate").textContent = "Prova la chiusura su griglia grossa";
    }
    stopProjection();
    $("model-controls").hidden = !model;
    $("cell-reading").hidden = !model;
    $("lens-action").setAttribute("aria-pressed", String(model));
    $("lens-action").textContent = model ? "↶ Realtà" : "◈ Modello";
    $("simulation-mode").textContent = model ? "Modello" : "Realtà";
    $("valley-play").classList.toggle("model-on", model);
    scene?.lens(model);
    render(state);
    updateProjection();
    clock();
  }

  function animateGhost() {
    if (!model || !prediction) return;
    stopProjection();
    paintField(state);
    const start = prediction;
    let frame = 0;
    ghost = setInterval(() => {
      const time = start.time + (++frame / 12) * (start.until - start.time);
      const height = forecastAt(start, time);
      scene?.forecast(height, village);
      $("trace-info").textContent = `Fantasma · +${fmt(time - start.time)} s · quota locale ${fmt(height,3)} m`;
      if (frame === 12) clearInterval(ghost);
    }, 64);
  }

  function paintField(frame, projected = false) {
    scene?.use(frame.field, frame.log);
    scene?.effects({ stakes: frame.stakes.length ? frame.stakes : level.limit ? [village] : [],
      flow: frame.reading.flow, ghost: projected, limit: level.limit, gateOpen: isDrain() ? frame.release : frame.gate });
    if (!scene) paintPlanimetry(fallback, frame.field, frame.log, projected);
  }

  function render(frame) {
    paintField(frame);
    renderHUD($, level, frame, prediction, model);
  }

  function receive({ data }) {
    if (data.id !== epoch) return;
    if (data.kind === "tick") pending = false;
    if (data.error) { running = false; narrate("La valle si è fermata. Riapri il luogo."); clock(); return; }
    state = data.result;
    if (!debug.hidden && state.stepMs != null) {
      const stats = scene?.stats();
      debug.textContent = `${fmt(stats?.fps ?? 0,1)} fps · ${fmt(stats?.maxFrameMs ?? 0,1)} ms picco · ${fmt(state.stepMs,2)} ms/campione · ${state.field.cols * state.field.rows} celle`;
    }
    if (data.kind === "start" || data.kind === "tick") history.push(state);
    render(state);
    if (model) updateProjection();
    if (state.result) {
      running = false;
      clock();
      finish();
      return;
    }
    if (level.teaching.alertAtS != null && state.reading.time >= level.teaching.alertAtS && stage === 0) {
      stage = 1;
      narrate("Guarda la schiuma! Sta arrivando una piena.");
      cue("storm");
    }
    clock();
  }

  function finish() {
    const actual = prediction && state.history.find((reading) => reading.time >= prediction.until - .001);
    const error = actual ? Math.abs(actual.height - prediction.target) : null;
    const comparison = actual ? `A ${fmt(actual.time)} s il Modello dava ${fmt(prediction.target,3)} m. Misura ${fmt(actual.height,3)} m, scarto ${fmt(error,3)} m.`
      : prediction ? "Il turno è finito prima dell’istante previsto."
        : level.target ? `Raccolti ${fmt(Math.max(...state.reading.water) * 1000,1)} L su ${fmt(level.target * 1000)} L richiesti.`
          : `Al momento decisivo: livello ${fmt(state.reading.height,3)} m.`;
    const won = state.result.won;
    const economy = actions <= 2;
    const stars = won ? 1 + Number(economy) + Number(level.chapter === 2 ? error !== null && error <= .075
      : isFields() ? state.stakes.length > 0 : isMill() ? state.reading.water[0] > level.target * 2 : true) : 0;
    cue(won ? "win" : "loss");
    onEnd({ ...state.result, comparison, stars, reading: state.reading, prediction });
  }

  for (const id of toolIds) $(id).addEventListener("click", () => useTool(id));
  $("rotate-log").addEventListener("click", () => {
    angle += Math.PI / 12;
    if (state?.log) act("log", { ...state.log, angle });
  });
  const point = ({ detail }) => place(detail.x, detail.y);
  canvas.addEventListener("model-place", point);
  canvas.addEventListener("model-rotate", ({ detail }) => {
    if (!state?.log || state.result || model || tool !== "view-log") return;
    angle += detail;
    send("action", "log", { ...state.log, angle });
    if (!rotationTimer) actions += 1;
    clearTimeout(rotationTimer);
    rotationTimer = setTimeout(() => { rotationTimer = null; }, 250);
  });
  canvas.addEventListener("model-sample", ({ detail }) => { $("cell-reading").textContent = sampleText(detail); });
  fallback.addEventListener("pointerup", (event) => {
    const r = fallback.getBoundingClientRect();
    place(4 * (event.clientX - r.left) / r.width, 2 * (event.clientY - r.top) / r.height);
  });
  for (const surface of [canvas, fallback]) surface.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && tool !== "view-camera" && !model) { event.preventDefault(); place(2.55,.88); }
    if (event.key.toLowerCase() === "e" && isMill()) $("rotate-log").click();
  });
  $("field-upper").addEventListener("click", () => act("field", 0));
  $("field-lower").addEventListener("click", () => act("field", 1));
  $("gate-action").addEventListener("click", () => act("gate"));
  $("drain-action").addEventListener("click", () => act("drain"));
  $("lens-action").addEventListener("click", () => toggleModel());
  function stopProjection() {
    clearInterval(ghost);
    coarseWorker?.terminate();
    coarseWorker = null;
    coarseId += 1;
    scene?.forecast(null, village);
  }
  for (const id of ["model-window", "model-horizon", "model-time"]) $(id).addEventListener("input", () => {
    stopProjection();
    paintField(state);
    updateProjection();
  });
  $("model-gate").addEventListener("click", () => {
    if (!model || !state) return;
    stopProjection();
    const id = coarseId;
    coarseWorker = new Worker(new URL("../sim/coarse-worker.ts", import.meta.url), { type: "module" });
    $("trace-info").textContent = "Calcolo la chiusura su una griglia grossa…";
    coarseWorker.addEventListener("message", ({ data }) => {
      if (!model || data.id !== coarseId) return;
      coarseWorker.terminate();
      coarseWorker = null;
      if (data.error) { $("trace-info").textContent = data.error; return; }
      paintField({ ...state, field: data.field }, true);
      $("trace-info").textContent = `Paratoia chiusa nel Modello · ${data.field.cols}×${data.field.rows} celle · quota ${fmt(data.etaM,3)} m a ${fmt(data.field.time)} s`;
    });
    coarseWorker.postMessage({ id, levelId: level.id, field: state.field,
      horizonS: $("model-horizon").valueAsNumber * .125,
      controls: { gate: false, release: state.release, irrigation: state.irrigation, log: state.log } });
  });
  $("ghost-play").addEventListener("click", animateGhost);
  $("round-play").addEventListener("click", () => {
    if (!state) return;
    if (state.result) { if (!$("round-result").open) $("round-result").showModal(); return; }
    toggleModel(false); run(!running);
  });
  $("round-step").addEventListener("click", () => { if (!pending) { toggleModel(false); run(false); send("tick"); } });
  $("round-fast").addEventListener("click", () => {
    speed = speed === 1 ? 2 : speed === 2 ? 4 : 1;
    $("round-fast").textContent = `×${speed}`;
    $("round-fast").setAttribute("aria-label", `Velocità ${speed} per uno. Premi per cambiare`);
    $("round-fast").setAttribute("aria-pressed", String(speed > 1));
    if (running) run(true);
  });

  function close() {
    epoch += 1;
    clearTimeout(rotationTimer); rotationTimer = null; stopProjection(); clearInterval(replay);
    worker?.terminate(); worker = null;
    scene?.destroy(); scene = null;
    state = null; running = false;
  }
  return {
    close,
    async open(next) {
      close();
      const opening = epoch;
      level = next; pending = model = false; speed = 1; stage = actions = 0; angle = Math.PI / 2; stakes = [];
      prediction = null; history = [];
      $("game-title").textContent = level.name;
      $("game-chapter").textContent = level.chapter === 1 ? "01 · Guardare l’acqua" : "02 · La pendenza";
      $("game-goal").textContent = level.goal;
      $("simulation-mode").textContent = "Realtà";
      $("valley-play").classList.remove("model-on");
      $("model-controls").hidden = $("trace-box").hidden = $("cell-reading").hidden = true;
      $("window-box").hidden = level.teaching.forecast === "recent";
      $("model-window").value = 8; $("model-horizon").value = 12;
      $("lens-action").textContent = "◈ Modello";
      $("lens-action").setAttribute("aria-pressed", "false");
      $("round-fast").textContent = "×1";
      $("round-fast").setAttribute("aria-label", "Velocità normale. Premi per cambiare");
      $("round-fast").setAttribute("aria-pressed", "false");
      $("valley-goals").replaceChildren();
      $("round-clock").textContent = "0 s";
      $("round-clock").dataset.time = "0";
      math($("model-equation"), String.raw`\eta_\text{futuro}\approx\eta_\text{ora}+\text{salita}\cdot\Delta t`);
      showControls();
      const { createDiorama } = await import("../render/diorama.mjs");
      if (opening !== epoch) return;
      scene = createDiorama(canvas, { compact: true, live: true, wheelAt: level.structures.mill?.at,
        fieldPads: level.structures.fields?.at, sluice: isDrain() ? [3.58, 1] : isGate() ? [.50,1] : null });
      canvas.hidden = !scene; fallback.hidden = Boolean(scene);
      useTool(isMill() ? "view-log" : isFields() ? "view-stake" : "view-camera");
      narrate(level.cue);
      worker = new Worker(new URL("../sim/worker.ts", import.meta.url), { type: "module" });
      worker.addEventListener("message", receive);
      worker.addEventListener("error", () => { running = false; clock(); narrate("La valle si è fermata. Riapri il luogo."); });
      send("start", null, level.id);
      clock();
      $("game-title").focus();
    },
    replay(end) {
      clearInterval(replay);
      const frames = history.slice(-14);
      let i = 0;
      replay = setInterval(() => {
        if (i < frames.length) render(frames[i++]);
        else { clearInterval(replay); end(); }
      }, 135);
    }
  };
}
