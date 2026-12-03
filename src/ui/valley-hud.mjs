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
      r.height > level.limit ? "Allagato" : r.height / level.limit > .88 ? "Acqua vicino alla riva" : "Sotto la riva", r.height > level.limit ? "danger" : ""));
    if (level.structures.log && r.water[0] >= level.target) labels[0].querySelector("small").textContent = "Sacco pieno";
    if (level.flour) labels.push(badge("⚙ Ruota e farina", r.water[0], level.flour, r.water[0] >= level.flour ? "Sacco pieno" : "In carica"));
    if (level.reserve) labels.push(badge("◫ Riserva", r.reserve, level.reserve, r.reserve >= level.reserve ? "Riserva pronta" : "In carica"));
    $("valley-goals").replaceChildren(...labels);
    $("round-clock").dataset.time = String(r.time);
    $("round-clock").textContent = `${fmt(r.time,1)} s`;
    $("gate-action").textContent = frame.gate ? "Chiudi la paratoia" : "Apri la paratoia";
    $("drain-action").textContent = frame.release ? "Chiudi lo scarico" : "Apri lo scarico";
    $("field-upper").setAttribute("aria-pressed", String(frame.irrigation === 0));
    $("field-lower").setAttribute("aria-pressed", String(frame.irrigation === 1));
    $("trace-box").hidden = !((level.structures.fields && frame.stakes.length) || frame.stakes.length || level.chapter === 2 || frame.result);
    if (!$("trace-box").hidden) {
      drawTrace($("trace"), level, frame.history, prediction, null);
      if (!model) $("trace-info").textContent = level.structures.fields ? "Menta · asta 1   /   Oro · asta 2"
        : level.limit ? `Riva a ${fmt(level.limit,3)} m` : "";
    }
  }
