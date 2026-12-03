import { number } from "../core/learning.mjs";

const colors = ["#f1bc72", "#8ce1d7", "#d4a9eb"];

function canvasContext(canvas) {
  const width = Math.max(10, Math.round(canvas.clientWidth));
  const height = Math.max(10, Math.round(canvas.clientHeight));
  const ratio = devicePixelRatio || 1;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const c = canvas.getContext("2d");
  c.scale(ratio, ratio);
  c.fillStyle = "#132b27";
  c.fillRect(0, 0, width, height);
  return { c, width, height };
}

export function linePlot(canvas, plot) {
  const { c, width, height } = canvasContext(canvas);
  const x = (n) => 38 + (n - plot.x[0]) / (plot.x.at(-1) - plot.x[0] || 1) * (width - 63);
  const values = plot.lines.flatMap(({ y }) => [...y]);
  const top = Math.max(0.1, ...values);
  const bottom = Math.min(0, ...values);
  const y = (n) => height - 33 - (n - bottom) / (top - bottom) * (height - 75);
  c.font = "12px system-ui";
  c.fillStyle = "#dce9d5";
  c.fillText(number(top, 2), 8, 41);
  c.fillText(number(bottom, 2), 8, height - 31);
  c.fillText(`${plot.domain ?? "Tempo (s)"} · ${number(plot.x[0])} → ${number(plot.x.at(-1))}`, 38, height - 10);
  c.strokeStyle = "#547466";
  c.beginPath(); c.moveTo(38, 42); c.lineTo(38, height - 33); c.lineTo(width - 25, height - 33); c.stroke();
  if (bottom < 0) {
    c.setLineDash([3, 5]);
    c.beginPath(); c.moveTo(38, y(0)); c.lineTo(width - 25, y(0)); c.stroke();
    c.setLineDash([]);
  }
  for (const rect of plot.rectangles ?? []) {
    const left = x(rect.from), right = x(rect.to), top = y(rect.height);
    c.fillStyle = "#efbd6554";
    c.strokeStyle = "#efbd65";
    c.fillRect(left, top, right - left, y(0) - top);
    c.strokeRect(left, top, right - left, y(0) - top);
  }
  plot.lines.forEach(({ name, y: line, abscissae = plot.x }, group) => {
    c.fillStyle = colors[group % colors.length];
    c.strokeStyle = c.fillStyle;
    c.lineWidth = 2;
    c.fillText(name, 39 + Math.min(group * 125, width - 95), 20);
    c.beginPath();
    for (const [i, value] of line.entries()) {
      if (i) c.lineTo(x(abscissae[i]), y(value));
      else c.moveTo(x(abscissae[i]), y(value));
    }
    c.stroke();
    if (line.length < 20) {
      for (const [i, value] of line.entries()) c.fillRect(x(abscissae[i]) - 2, y(value) - 2, 4, 4);
    }
  });
  canvas.setAttribute("aria-label", `Grafico: ${plot.lines.map(({ name }) => name).join(" e ")}. ${plot.domain ?? "Tempo in secondi"}.`);
}

export function projectPlot(canvas, obstacle, field, village = true) {
  const { c, width, height } = canvasContext(canvas);
  const scaleX = (width - 32) / 4, scaleY = (height - 38) / 2;
  const x = (p) => 16 + p * scaleX, y = (p) => 14 + p * scaleY;
  c.fillStyle = "#2a604e";
  c.fillRect(16, 14, width - 32, height - 38);
  if (field) {
    const max = Math.max(0.45, ...field.depth);
    for (const [i, value] of field.depth.entries()) {
      const px = i % field.cols, py = Math.floor(i / field.cols);
      const n = Math.min(1, value / max);
      c.fillStyle = `rgb(${28 + 80 * n} ${70 + 100 * n} ${85 + 95 * n})`;
      c.fillRect(x(px * 4 / field.cols), y(py * 2 / field.rows), scaleX * 4 / field.cols + 0.35, scaleY * 2 / field.rows + 0.35);
    }
  }
  if (village) {
    c.strokeStyle = "#ffcf7e";
    c.fillStyle = "#ffcf7e";
    c.lineWidth = 2;
    c.setLineDash([6, 4]);
    c.strokeRect(x(2.85), y(0.95), scaleX * 1.05, scaleY * 0.90);
    c.setLineDash([]);
    c.font = "bold 12px system-ui";
    c.fillText("Villaggio", x(2.87), Math.min(y(0.95) - 5, height - 15));
  }
  if (obstacle) {
    const { angle, length } = obstacle;
    const dx = Math.cos(angle) * length / 2, dy = Math.sin(angle) * length / 2;
    c.strokeStyle = "#f3b77f";
    c.lineWidth = 5;
    c.beginPath(); c.moveTo(x(obstacle.x - dx), y(obstacle.y - dy)); c.lineTo(x(obstacle.x + dx), y(obstacle.y + dy)); c.stroke();
  }
  c.fillStyle = "#dbebd6";
  c.font = "11px system-ui";
  c.fillText("0 m", 16, height - 7);
  c.fillText("4 m", width - 35, height - 7);
  canvas.setAttribute("aria-label", "Mappa del villaggio e della posizione del tronco.");
}

export function meshPlot(canvas, mesh) {
  const { c, width, height } = canvasContext(canvas);
  for (const ids of mesh.triangles) {
    const shade = Math.max(0, Math.min(100, Math.round(ids.reduce((sum, i) => sum + mesh.values[i] / 3, 0) * 100)));
    c.fillStyle = `rgb(${35 + shade} ${60 + shade} ${70 + shade})`;
    c.strokeStyle = "#28483b";
    c.lineWidth = 0.6;
    c.beginPath();
    ids.forEach((id, i) => {
      const [x, y] = mesh.nodes[id];
      c[i ? "lineTo" : "moveTo"](16 + x / mesh.width * (width - 32), 14 + y / mesh.height * (height - 28));
    });
    c.closePath(); c.fill(); c.stroke();
  }
  canvas.setAttribute("aria-label", "Mesh triangolare P1 adattata al contorno del tronco.");
}

export function tankDiagram(canvas, introductory) {
  const { c, width, height } = canvasContext(canvas);
  const x = width * 0.21, y = height * 0.25, w = width * 0.58, h = height * 0.58;
  c.fillStyle = "#397d82";
  c.fillRect(x, y + h * 0.35, w, h * 0.65);
  c.fillStyle = "#87d1c5";
  c.fillRect(x, y + h * 0.35, w, 4);
  c.strokeStyle = "#c8d6b7";
  c.lineWidth = 3;
  c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + h); c.lineTo(x + w, y + h); c.lineTo(x + w, y); c.stroke();
  c.strokeStyle = "#ffcf7e";
  c.beginPath(); c.moveTo(x + w * 0.33, y - 25); c.lineTo(x + w * 0.33, y + 22);
  c.lineTo(x + w * 0.33 - 6, y + 14); c.moveTo(x + w * 0.33, y + 22);
  c.lineTo(x + w * 0.33 + 6, y + 14); c.stroke();
  c.fillStyle = "#eee6cb";
  c.font = "bold 13px system-ui";
  c.fillText(introductory ? "4 m³/s" : "Q in", x + w * 0.33 + 9, y - 10);
  c.fillText("h", x + w * 0.7, y + h * 0.56);
  c.font = "12px system-ui";
  c.fillText(introductory ? "Finestra di osservazione: 30 s" : "Schema del bacino", x, height - 14);
  canvas.setAttribute("aria-label", introductory
    ? "Bacino con ingresso di quattro metri cubi al secondo, osservato per trenta secondi."
    : "Schema di un bacino con la portata in ingresso e il livello dell’acqua.");
}
