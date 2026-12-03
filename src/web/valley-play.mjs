import { village, mill, peakMill, upper, lower, projectReading } from "../core/valley.mjs";
import { createDiorama } from "./diorama.mjs";
import { math, sampleText } from "./math-display.mjs";
import { drawTrace, fmt } from "./valley-trace.mjs";

export function createPlay($, { onEnd, lesson, cue }) {
  const canvas = $("valley-scene"), fallback = $("valley-flat");
  const toolIds = ["view-camera", "view-log", "view-stake"];
  let worker, scene, level, state, timer, replay, epoch = 0, pending = false;
  let running = false, rapid = false, model = false, tool, angle, actions, prediction, ghost, history;
  let rotationTimer;
  let stakes = [], stage = 0, virtualGate = false;
  const isDrain = () => ["flood", "peak"].includes(level?.id);
  const isGate = () => level?.chapter === 2 && !isDrain();
  const isFields = () => level?.id === "fields";
  const isMill = () => level?.id === "mill";
  const narrate = (text) => { $("nilo-cue").textContent = text; };

  function showControls() {
    for (const [id, shown] of Object.entries({
      "view-log": isMill(), "rotate-log": isMill(), "view-stake": isFields(),
      "field-upper": isFields(), "field-lower": isFields(), "gate-action": isGate(),
      "drain-action": isDrain(), "lens-action": level?.chapter === 2, "round-step": lesson()
    })) $(id).hidden = !shown;
  }

  function clock() {
    clearTimeout(timer);
    $("round-play").textContent = state?.result ? "Risultato" : running ? "Pausa" : state?.reading.time ? "Riprendi" : "Avvia";
    if (running && !pending && !model && !state?.result) {
      timer = setTimeout(() => send("tick"), rapid ? 155 : 1400);
    }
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
    const window = level.id === "slope" ? 1 : $("model-window").valueAsNumber;
    const sample = $("model-time").valueAsNumber;
    const readings = state.history.slice(0, sample + 1);
    prediction = projectReading(readings, window, $("model-horizon").valueAsNumber * .125);
    if (prediction && virtualGate) {
      prediction.bend = Math.min(prediction.until, prediction.time + .75);
      prediction.target = prediction.start + prediction.slope * (prediction.bend - prediction.time);
    }
    if (!prediction) {
      narrate("Fai scorrere un po’ d’acqua. Servono due misure.");
      return;
    }
    const slope = $("model-window").valueAsNumber;
    $("trace-info").textContent = `Salita ${fmt(prediction.slope,3)} m/s · fra ${fmt(prediction.until-prediction.time)} s: ${fmt(prediction.target,3)} m`;
    if (level.id !== "slope") $("model-window").setAttribute("aria-valuetext", `${fmt(slope * .125)} secondi`);
    drawTrace($("trace"), level, state.history, prediction,
      level.id === "window" ? projectReading(readings,14,prediction.until-prediction.time) : null);
  }

  function toggleModel(force = !model) {
    if (!state || state.result || level.chapter !== 2) return;
    model = force;
    if (model) {
      running = false;
      useTool("view-camera");
      narrate(level.cue);
      const time = $("model-time");
      time.max = Math.max(1, state.history.length - 1);
      time.value = time.max;
      virtualGate = false;
      $("model-gate").hidden = !isGate();
      $("model-gate").setAttribute("aria-pressed", "false");
      $("model-gate").textContent = "Prova la chiusura nel Modello";
    }
    clearInterval(ghost);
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
    clearInterval(ghost);
    const original = state.field, start = prediction;
    let frame = 0;
    ghost = setInterval(() => {
      const ratio = ++frame / 12;
      const time = ratio * (start.until - start.time);
      const change = start.slope * Math.min(time, (start.bend ?? start.until) - start.time);
      const depth = original.depth.map((h, i) => {
        const x = (i % original.cols + .5) * 4 / original.cols;
        const y = (Math.floor(i / original.cols) + .5) * 2 / original.rows;
        return Math.max(0, h + change * Math.exp(-((x - village[0]) ** 2 + (y - village[1]) ** 2) / .32));
      });
      paintField({ ...state, field: { ...original, depth } }, true);
      $("trace-info").textContent = `Fantasma · +${fmt(ratio * (start.until - start.time))} s · ${fmt(start.start + change,3)} m`;
      if (frame === 12) clearInterval(ghost);
    }, 64);
  }

  function paintField(frame, projected = false) {
    scene?.use(frame.field, frame.log);
    scene?.effects({ stakes: frame.stakes.length ? frame.stakes : level.limit ? [village] : [],
      flow: frame.reading.flow, ghost: projected, limit: level.limit, gateOpen: isDrain() ? frame.release : frame.gate });
    if (scene) return;
    const { cols, rows, depth, bed } = frame.field;
    const ctx = fallback.getContext("2d");
    fallback.width = cols * 12; fallback.height = rows * 12;
    for (let i = 0; i < bed.length; i += 1) {
      ctx.fillStyle = depth[i] > .01 ? `hsl(${projected ? 208 : 174} 44% ${Math.max(28,66 - depth[i] * 100)}%)` : "#91a47b";
      ctx.fillRect(i % cols * 12, Math.floor(i / cols) * 12, 12, 12);
    }
    if (frame.log) {
      ctx.save();
      ctx.translate(frame.log.x / 4 * fallback.width, frame.log.y / 2 * fallback.height);
      ctx.rotate(frame.log.angle);
      ctx.fillStyle = "#91482e"; ctx.fillRect(-65,-10,130,20); ctx.restore();
    }
  }

  function badge(name, value, limit, label, style) {
    const badge = document.createElement("div");
    badge.className = `valley-badge ${style ?? ""}`;
    const strong = document.createElement("strong"), meter = document.createElement("progress"), small = document.createElement("small");
    strong.textContent = name;
    meter.max = 1; meter.value = Math.max(0, Math.min(value / limit, 1));
    meter.setAttribute("aria-label", name);
    small.textContent = label;
    badge.append(strong, meter, small);
    return badge;
  }

  function render(frame) {
    paintField(frame);
    const r = frame.reading;
    const labels = [];
    if (isMill()) labels.push(badge("⚙ Ruota e farina", r.water[0], level.target, r.flow > .006 ? "La ruota gira" : "Ruota lenta"));
    else if (isFields()) ["Campo alto", "Campo basso"].forEach((label, index) => {
      labels.push(badge(`♧ ${label}`, r.water[index], level.target, frame.irrigation === index ? "Presa aperta" : "Presa chiusa"));
    });
    else labels.push(badge(isDrain() ? "⌂ Villaggio" : "◒ Bacino", r.height, level.limit,
      r.height > level.limit ? "Allagato" : r.height / level.limit > .88 ? "Acqua vicino alla riva" : "Sotto la riva", r.height > level.limit ? "danger" : ""));
    if (isMill() && r.water[0] >= level.target) labels[0].querySelector("small").textContent = "Sacco pieno";
    if (level.flour) labels.push(badge("⚙ Ruota e farina", r.water[0], level.flour, r.water[0] >= level.flour ? "Sacco pieno" : "In carica"));
    if (level.reserve) labels.push(badge("◫ Riserva", r.reserve, level.reserve, r.reserve >= level.reserve ? "Riserva pronta" : "In carica"));
    $("valley-goals").replaceChildren(...labels);
    $("round-clock").textContent = `${fmt(r.time,1)} s`;
    $("gate-action").textContent = frame.gate ? "Chiudi la paratoia" : "Apri la paratoia";
    $("drain-action").textContent = frame.release ? "Chiudi lo scarico" : "Apri lo scarico";
    $("field-upper").setAttribute("aria-pressed", String(frame.irrigation === 0));
    $("field-lower").setAttribute("aria-pressed", String(frame.irrigation === 1));
    $("trace-box").hidden = !((isFields() && frame.stakes.length) || frame.stakes.length || level.chapter === 2 || frame.result);
    if (!$("trace-box").hidden) {
      drawTrace($("trace"), level, frame.history, prediction, null);
      if (!model) $("trace-info").textContent = isFields() ? "Menta · asta 1   /   Oro · asta 2"
        : level.limit ? `Riva a ${fmt(level.limit,3)} m` : "";
    }
  }

  function receive({ data }) {
    if (data.id !== epoch) return;
    if (data.kind === "tick") pending = false;
    if (data.error) { running = false; narrate("La valle si è fermata. Riapri il luogo."); clock(); return; }
    state = data.result;
    if (data.kind === "start" || data.kind === "tick") history.push(state);
    render(state);
    if (model) updateProjection();
    if (state.result) {
      running = false;
      clock();
      finish();
      return;
    }
    if (level.id === "flood" && state.reading.time >= 2 && stage === 0) {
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
  for (const id of ["model-window", "model-horizon", "model-time"]) $(id).addEventListener("input", () => {
    clearInterval(ghost);
    paintField(state);
    updateProjection();
  });
  $("model-gate").addEventListener("click", () => {
    virtualGate = !virtualGate;
    $("model-gate").setAttribute("aria-pressed", String(virtualGate));
    $("model-gate").textContent = virtualGate ? "Nel Modello: chiusura, inerzia 0,75 s" : "Prova la chiusura nel Modello";
    updateProjection();
    animateGhost();
  });
  $("ghost-play").addEventListener("click", animateGhost);
  $("round-play").addEventListener("click", () => {
    if (!state) return;
    if (state.result) { if (!$("round-result").open) $("round-result").showModal(); return; }
    toggleModel(false); running = !running; clock();
  });
  $("round-step").addEventListener("click", () => { if (!pending) { toggleModel(false); running = false; clock(); send("tick"); } });
  $("round-fast").addEventListener("click", () => {
    rapid = !rapid; $("round-fast").setAttribute("aria-pressed", String(rapid)); clock();
  });

  function close() {
    epoch += 1;
    clearTimeout(timer); clearTimeout(rotationTimer); rotationTimer = null; clearInterval(ghost); clearInterval(replay);
    worker?.terminate(); worker = null;
    scene?.destroy(); scene = null;
    state = null; running = false;
  }
  return {
    close,
    open(next) {
      close();
      level = next; pending = rapid = model = false; stage = actions = 0; angle = Math.PI / 2; stakes = [];
      prediction = null; history = [];
      $("game-title").textContent = level.name;
      $("game-chapter").textContent = level.chapter === 1 ? "01 · Guardare l’acqua" : "02 · La pendenza";
      $("game-goal").textContent = level.goal;
      $("simulation-mode").textContent = "Realtà";
      $("valley-play").classList.remove("model-on");
      $("model-controls").hidden = $("trace-box").hidden = $("cell-reading").hidden = true;
      $("window-box").hidden = level.id === "slope";
      $("model-window").value = 8; $("model-horizon").value = 12;
      $("lens-action").textContent = "◈ Modello";
      $("lens-action").setAttribute("aria-pressed", "false");
      $("round-fast").setAttribute("aria-pressed", "false");
      $("valley-goals").replaceChildren();
      $("round-clock").textContent = "0 s";
      math($("model-equation"), String.raw`\eta_\text{futuro}\approx\eta_\text{ora}+\text{salita}\cdot\Delta t`);
      showControls();
      scene = createDiorama(canvas, { compact: true, live: true, wheelAt: isMill() ? mill : level.flour ? peakMill : null,
        fieldPads: isFields() ? [upper, lower] : [], sluice: isDrain() ? [3.58, 1] : isGate() ? [.50,1] : null });
      canvas.hidden = !scene; fallback.hidden = Boolean(scene);
      useTool(isMill() ? "view-log" : isFields() ? "view-stake" : "view-camera");
      narrate(level.cue);
      worker = new Worker(new URL("./valley-worker.mjs", import.meta.url), { type: "module" });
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
