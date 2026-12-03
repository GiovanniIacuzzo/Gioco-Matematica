export function axes(angle) {
  const x = Math.cos(angle);
  const y = Math.sin(angle);
  return [[x, y], [-y, x]];
}

export function contains(log, x, y, padding = 0) {
  const [along, across] = axes(log.angle);
  const dx = x - log.x;
  const dy = y - log.y;
  return Math.abs(dx * along[0] + dy * along[1]) <= log.length / 2 + padding &&
    Math.abs(dx * across[0] + dy * across[1]) <= log.width / 2 + padding;
}

function radius(log, basis, [x, y]) {
  return (log.length * Math.abs(x * basis[0][0] + y * basis[0][1]) +
    log.width * Math.abs(x * basis[1][0] + y * basis[1][1])) / 2;
}

export function placementError(level, logs) {
  for (const [i, log] of logs.entries()) {
    if (!log || ![log.x, log.y, log.angle, log.length, log.width].every(Number.isFinite) ||
        log.length <= 0 || log.width <= 0) return "Geometria del tronco non valida.";
    const basis = axes(log.angle);
    const rx = radius(log, basis, [1, 0]);
    const ry = radius(log, basis, [0, 1]);
    if (log.x - rx < 0 || log.x + rx > level.width ||
        log.y - ry < 0 || log.y + ry > level.height) return "Il tronco deve rimanere dentro la mappa.";
    for (const zone of level.forbidden ?? []) {
      const dx = zone.x - log.x;
      const dy = zone.y - log.y;
      const x = Math.max(0, Math.abs(dx * basis[0][0] + dy * basis[0][1]) - log.length / 2);
      const y = Math.max(0, Math.abs(dx * basis[1][0] + dy * basis[1][1]) - log.width / 2);
      if (Math.hypot(x, y) < zone.radius) return `Zona di posa interdetta: ${zone.label ?? "area protetta"}.`;
    }
    for (const other of logs.slice(0, i)) {
      const otherBasis = axes(other.angle);
      const overlaps = [...basis, ...otherBasis].every(([x, y]) =>
        Math.abs((log.x - other.x) * x + (log.y - other.y) * y) <
        radius(log, basis, [x, y]) + radius(other, otherBasis, [x, y]));
      if (overlaps) return "I tronchi non possono sovrapporsi.";
    }
  }
  return "";
}

// Fraction of a cell face covered by the rectangle, via clipping in its local axes.
function clipFace(log, { x, y, dx, dy }) {
  let start = 0;
  let end = 1;
  for (const [[ax, ay], size] of axes(log.angle).map((axis, i) =>
    [axis, i === 0 ? log.length : log.width])) {
    const origin = (x - log.x) * ax + (y - log.y) * ay;
    const delta = dx * ax + dy * ay;
    if (Math.abs(delta) < 1e-12) {
      // A face on the rectangle boundary is covered as well.
      if (Math.abs(origin) > size / 2) return null;
      continue;
    }
    const a = (-size / 2 - origin) / delta;
    const b = (size / 2 - origin) / delta;
    start = Math.max(start, Math.min(a, b));
    end = Math.min(end, Math.max(a, b));
    if (end <= start) return null;
  }
  return [start, end];
}

export function faceOpening(logs, face) {
  const intervals = logs.map((log) => clipFace(log, face)).filter(Boolean)
    .sort(([a], [b]) => a - b);
  let covered = 0;
  let previousEnd = 0;
  for (const [start, end] of intervals) {
    covered += Math.max(0, end - Math.max(start, previousEnd));
    previousEnd = Math.max(previousEnd, end);
  }
  return Math.max(0, 1 - covered);
}
