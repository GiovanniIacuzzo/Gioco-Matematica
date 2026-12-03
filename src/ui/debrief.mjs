import { projectReading } from "../game/forecast.mjs";
import { math } from "./math-display.mjs";
import { drawTrace, fmt } from "./valley-trace.mjs";

export function describeRun(level, history, decisiveTime) {
  const cutoff = history.findIndex((reading) => reading.time >= decisiveTime);
  const observed = history[cutoff < 0 ? history.length - 1 : cutoff];
  const prefix = history.filter((reading) => reading.time <= observed.time);
  if (level.limit != null) {
    const projection = projectReading(prefix, 2, 1);
    const remaining = level.limit - observed.height;
    const lag = level.structures.inletGate?.delayS ?? level.structures.drain?.delayS ?? 0;
    const rate = projection?.slope ?? 0;
    const time = remaining > 0 && rate > 0 ? remaining / rate : null;
    const margin = time == null ? "" : time >= lag
      ? ` Margine stimato ${fmt(time-lag,2)} s.`
      : ` Ritardo stimato ${fmt(lag-time,2)} s.`;
    const peak = level.objectives.some(({ kind }) => kind === "timedDrain");
    const calculation = time != null && !peak
      ? `A ${fmt(observed.time)} s mancavano ${fmt(remaining*100,1)} cm alla riva. Alla salita misurata di ${fmt(rate*100,1)} cm/s erano circa ${fmt(time,2)} s. L’attuatore ne richiede ${fmt(lag,2)}.${margin}`
      : `A ${fmt(observed.time)} s il livello era ${fmt(observed.height,3)} m e cambiava di ${fmt(rate*100,1)} cm/s.`;
    return { formula: time != null && !peak ? String.raw`t_{\rm riva}\approx\frac{\eta_{\rm riva}-\eta_*}{\widehat s}`
      : String.raw`\widehat s=\frac{\Delta\eta}{\Delta t}`,
      calculation, application: peak ? "Una cassa di espansione trattiene acqua vicino al picco di una piena."
        : "Le mappe del rischio alluvioni confrontano il livello previsto con le quote delle rive.",
      chart: { annotation: observed.time }, projection };
  }
  const last = history.at(-1), delivered = Math.max(...last.water);
  if (level.structures.fields && last.stakes.length) {
    const readings = observed.stakes.map((height, i) => `asta ${i+1}: ${fmt(height*100,1)} cm`).join(", ");
    return { formula: String.raw`h=h(t)`, calculation: `A ${fmt(observed.time)} s, ${readings || "le aste non registravano ancora"}. Il campo ha ricevuto ${fmt(delivered*1000,1)} L.`,
      application: "Le reti irrigue usano misure di livello per distribuire acqua tra i rami.",
      chart: { annotation: observed.time } };
  }
  return { formula: String.raw`V=\sum_i q_i\,\Delta t_i`,
    calculation: `Sommando l’acqua arrivata a ogni intervallo, in ${fmt(last.time)} s si ottengono ${fmt(delivered*1000,1)} L.`,
    application: "I contatori d’acqua accumulano la portata nel tempo.",
    chart: { annotation: observed.time, metric: "flow" } };
}

export function showDebrief($, level, history, notes, open = false) {
  $("result-math").open = open;
  math($("result-equation"), notes.formula);
  $("result-math-text").textContent = notes.calculation;
  $("result-application").textContent = `Lo sapevi? ${notes.application}`;
  drawTrace($("result-graph"), level, history, notes.projection, null, notes.chart);
}
