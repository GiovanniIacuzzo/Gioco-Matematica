import { number } from "../core/learning.mjs";

export function drawChart(canvas, samples, mode, attempts, eventTime) {
  const ratio = window.devicePixelRatio || 1;
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const context = canvas.getContext("2d");
  context.scale(ratio, ratio);
  const x = 33;
  const y = height - 19;
  const distance = width - x - 12;
  const chartHeight = y - 10;
  context.font = "11px system-ui";
  context.fillStyle = "#d1e4c9";
  context.strokeStyle = "#7b9b84";
  context.beginPath();
  context.moveTo(x, 8);
  context.lineTo(x, y);
  context.lineTo(width - 8, y);
  context.stroke();

  if (mode === "attempts") {
    const recent = attempts.slice(-12);
    const low = Math.min(0, ...recent);
    const high = Math.max(1, ...recent);
    const row = (value) => y - chartHeight * (value - low) / (high - low);
    context.fillText(number(high, 0), 0, 14);
    context.fillText(number(low, 0), 0, y);
    const stride = distance / Math.max(1, recent.length);
    for (const [i, score] of recent.entries()) {
      context.fillStyle = "#f7c875";
      context.fillRect(x + i * stride + 4, Math.min(row(score), row(0)), Math.max(2, stride - 8), Math.max(2, Math.abs(row(score) - row(0))));
    }
    context.fillText("Tentativi", x, height - 4);
    canvas.setAttribute("aria-label", recent.length ? `Punteggi per tentativo: ${recent.map((v) => number(v)).join(", ")}` : "Punteggi dei tentativi");
    return;
  }

  const series = mode === "volume" ? ["near", "far"] : ["nearRate", "farRate"];
  const maximum = Math.max(1, Math.ceil(Math.max(0, ...samples.flatMap((sample) => series.map((key) => sample[key])))));
  context.fillText(number(maximum, 0), 0, 14);
  context.fillText("0", 8, y);
  context.fillText("0 s", x, height - 4);
  context.fillText("12 s", width - 34, height - 4);
  for (const [i, key] of series.entries()) {
    if (!samples.length) continue;
    context.beginPath();
    if (mode === "flow") context.moveTo(x, y);
    for (const [index, sample] of samples.entries()) {
      const px = x + sample.time / 12 * distance;
      const py = y - chartHeight * sample[key] / maximum;
      if (mode === "flow" && index > 0) {
        const previous = x + samples[index - 1].time / 12 * distance;
        context.lineTo(previous, py);
      }
      if (!index && mode !== "flow") context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    if (mode === "flow") {
      context.lineTo(x + samples.at(-1).time / 12 * distance, y);
      context.closePath();
      context.fillStyle = i ? "#f7c87545" : "#71d9ca40";
      context.fill();
    }
    context.strokeStyle = i ? "#f7c875" : "#71d9ca";
    context.lineWidth = 2;
    context.setLineDash(i ? [5, 3] : []);
    context.stroke();
  }
  if (Number.isFinite(eventTime)) {
    const marker = x + eventTime / 12 * distance;
    context.setLineDash([3, 3]);
    context.strokeStyle = "#ffb5a2";
    context.beginPath();
    context.moveTo(marker, 8);
    context.lineTo(marker, y);
    context.stroke();
    context.setLineDash([]);
  }
  const last = samples.at(-1);
  canvas.setAttribute("aria-label", last
    ? `A ${number(last.time)} secondi: vicino ${number(last[series[0]])}, lontano ${number(last[series[1]])} ${mode === "volume" ? "unità" : "unità al secondo"}${Number.isFinite(eventTime) ? `. Evento a ${number(eventTime, 2)} secondi` : ""}`
    : "Grafico dei mulini. Avvia la prova per misurare portata e volume.");
}
