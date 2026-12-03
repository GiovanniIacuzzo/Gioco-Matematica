export function paintPlanimetry(canvas, field, log, projected) {
  const { cols, rows, depth } = field;
  const cellPx = 12;
  canvas.width = cols * cellPx;
  canvas.height = rows * cellPx;
  const ctx = canvas.getContext("2d");
  for (let i = 0; i < depth.length; i += 1) {
    ctx.fillStyle = depth[i] > .01 ? `hsl(${projected ? 208 : 174} 44% ${Math.max(28,66 - depth[i] * 100)}%)` : "#91a47b";
    ctx.fillRect(i % cols * cellPx, Math.floor(i / cols) * cellPx, cellPx, cellPx);
  }
  if (log) {
    ctx.save();
    ctx.translate(log.x / 4 * canvas.width, log.y / 2 * canvas.height);
    ctx.rotate(log.angle);
    const pixelsPerMetre = canvas.width / 4;
    const w = log.width * pixelsPerMetre, length = log.length * pixelsPerMetre;
    ctx.fillStyle = "#91482e";
    ctx.fillRect(-length / 2, -w / 2, length, w);
    ctx.restore();
  }
}
