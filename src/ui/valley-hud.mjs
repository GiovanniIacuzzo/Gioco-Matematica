import { drawTrace, fmt } from "./valley-trace.mjs";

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

export function renderHUD($, level, frame, prediction, model) {
    const r = frame.reading;
    const labels = [];
    if (level.structures.log) labels.push(badge("⚙ Ruota e farina", r.water[0], level.target, r.flow > .006 ? "La ruota gira" : "Ruota lenta"));
    else if (level.structures.fields) ["Campo alto", "Campo basso"].forEach((label, index) => {
      labels.push(badge(`♧ ${label}`, r.water[index], level.target, frame.irrigation === index ? "Presa aperta" : "Presa chiusa"));
    });
    else labels.push(badge(level.structures.drain?.openPerS ? "⌂ Villaggio" : "◒ Bacino", r.height, level.limit,
      r.height > level.limit ? "Allagato" : `Riva a ${fmt((level.limit-r.height)*100,1)} cm`, r.height > level.limit ? "danger" : ""));
    if (level.structures.log && r.water[0] >= level.target) labels[0].querySelector("small").textContent = "Sacco pieno";
    if (level.flour) labels.push(badge("⚙ Ruota e farina", r.water[0], level.flour, r.water[0] >= level.flour ? "Sacco pieno" : "In carica"));
    if (level.reserve) labels.push(badge("◫ Riserva", r.reserve, level.reserve, r.reserve >= level.reserve ? "Riserva pronta" : "In carica"));
    $("valley-goals").replaceChildren(...labels);
    $("round-clock").dataset.time = String(r.time);
    $("round-clock").textContent = `${fmt(r.time,1)} s`;
    $("gate-action").textContent = frame.pending?.gate != null ? `Paratoia in movimento · ${fmt(frame.pending.gate)} s` : frame.gate ? "Chiudi la paratoia" : "Apri la paratoia";
    $("drain-action").textContent = frame.pending?.drain != null ? `Scarico tra ${fmt(frame.pending.drain)} s` : frame.release ? "Chiudi lo scarico" : "Apri lo scarico";
    for (const [id, tool] of [["gate-action", "gate"], ["drain-action", "drain"], ["field-upper", "field"], ["field-lower", "field"]]) {
      $(id).disabled = frame.availability?.[tool] === false;
    }
    $("field-upper").setAttribute("aria-pressed", String(frame.irrigation === 0));
    $("field-lower").setAttribute("aria-pressed", String(frame.irrigation === 1));
    $("trace-box").hidden = !((level.structures.fields && frame.stakes.length) || frame.stakes.length || level.limit != null || frame.result);
    if (!$("trace-box").hidden) {
      drawTrace($("trace"), level, frame.history, prediction, null);
      if (!model) $("trace-info").textContent = level.structures.fields ? "Menta · asta 1   /   Oro · asta 2"
        : level.limit ? `Riva a ${fmt(level.limit,3)} m` : "";
    }
  }

export function summarizeRun(level, state, prediction, actions, intervention) {
    const actual = prediction && state.history.find((reading) => reading.time >= prediction.until - .001);
    const error = actual ? Math.abs(actual.height - prediction.target) : null;
    const comparison = actual ? `A ${fmt(actual.time)} s il Modello dava ${fmt(prediction.target,3)} m. Misura ${fmt(actual.height,3)} m, scarto ${fmt(error,3)} m.`
      : prediction ? "Il turno è finito prima dell’istante previsto."
        : level.target ? `Raccolti ${fmt(Math.max(...state.reading.water) * 1000,1)} L su ${fmt(level.target * 1000)} L richiesti.`
          : `Al momento decisivo: livello ${fmt(state.reading.height,3)} m.`;
    const won = state.result.won;
    const economy = actions <= 2;
    const stars = won ? 1 + Number(economy) + Number(level.chapter === 2 ? error !== null && error <= .075
      : level.structures.fields ? state.stakes.length > 0 : level.structures.log ? state.reading.water[0] > level.target * 2 : true) : 0;
    return { ...state.result, comparison, stars, reading: state.reading, prediction, history: state.history, intervention };
  }

export function renderTools($, level, lesson) {
  const { structures } = level;
  for (const [id, shown] of Object.entries({
    "view-log": structures.log, "rotate-log": structures.log,
    "view-stake": structures.stakes, "field-upper": structures.fields, "field-lower": structures.fields,
    "gate-action": structures.inletGate, "drain-action": structures.drain?.openPerS,
    "lens-action": level.chapter === 2, "round-step": lesson
  })) $(id).hidden = !shown;
}

export function createDiagnostics($) {
  const debug = $("simulation-debug");
  debug.hidden = !new URLSearchParams(location.search).has("debug");
  return (state, scene) => {
    if (!debug.hidden && state.stepMs != null) {
      const stats = scene?.stats();
      debug.textContent = `${fmt(stats?.fps ?? 0,1)} fps · ${fmt(stats?.maxFrameMs ?? 0,1)} ms picco · ${fmt(state.stepMs,2)} ms/campione · ${state.field.cols * state.field.rows} celle`;
    }
  };
}
