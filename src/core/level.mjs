const positive = (value) => Number.isFinite(value) && value > 0;
const nonnegative = (value) => Number.isFinite(value) && value >= 0;
const positiveInteger = (value) => Number.isInteger(value) && value > 0;

function require(condition, message) {
  if (!condition) throw new RangeError(message);
}

function bedTexture(x, y, { seed, scale, amplitude, flipX, flipY, width, height, shift = 0 }) {
  const gx = (flipX ? width - (x - shift) : x - shift) / scale;
  const gy = (flipY ? height - y : y) / scale;
  const left = Math.floor(gx);
  const top = Math.floor(gy);
  const smooth = (fraction) => fraction * fraction * (3 - 2 * fraction);
  const u = smooth(gx - left);
  const v = smooth(gy - top);
  const value = (xi, yi) => {
    const n = Math.imul(xi ^ seed, 374761393) ^ Math.imul(yi, 668265263);
    return (Math.imul(n ^ (n >>> 13), 1274126177) >>> 0) / 4294967296 - 0.5;
  };
  return amplitude * ((1 - v) * ((1 - u) * value(left, top) + u * value(left + 1, top)) +
    v * ((1 - u) * value(left, top + 1) + u * value(left + 1, top + 1)));
}

export function compileLevel(definition) {
  const level = structuredClone(definition);
  const { width, height, cellSize, step, steps, maxLogs, log, terrain, source, outlets, hydraulics } = level;
  require(positive(cellSize) && positiveInteger(width / cellSize) &&
    positiveInteger(height / cellSize), "Dimensioni della mappa non valide");
  require(positive(step) && positiveInteger(steps), "Durata non valida");
  require(Number.isInteger(maxLogs) && maxLogs >= 0 && positive(log.length) &&
    positive(log.width) && Number.isFinite(log.angle), "Specifiche dei tronchi non valide");
  require(positive(hydraulics.cellArea) && positive(hydraulics.conductance), "Parametri idraulici non validi");
  require(hydraulics.inertia === undefined || nonnegative(hydraulics.inertia) && hydraulics.inertia < 1,
    "Inerzia non valida");
  require(hydraulics.overtopDepth === undefined || positive(hydraulics.overtopDepth), "Altezza di sormonto non valida");

  const inside = ({ x, y }) => nonnegative(x) && x < width && nonnegative(y) && y < height;
  require(terrain.length > 0, "Terreno mancante");
  for (const { from, to, radius } of terrain) {
    require([from, to].every((point) => inside(point) && Number.isFinite(point.bed)) &&
      (from.x !== to.x || from.y !== to.y) && positive(radius), "Geometria del terreno non valida");
  }

  if (level.bedTexture) {
    const { seed, scale, amplitude } = level.bedTexture;
    require(Number.isInteger(seed) && positive(scale) && nonnegative(amplitude), "Rumore del fondo non valido");
  }
  const texture = level.bedTexture && { ...level.bedTexture, width, height };
  const cols = width / cellSize;
  const rows = height / cellSize;
  const bed = Array.from({ length: cols * rows }, (_, i) => {
    const x = (i % cols + 0.5) * cellSize;
    const y = (Math.floor(i / cols) + 0.5) * cellSize;
    let elevation = Infinity;
    for (const { from, to, radius } of terrain) {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const t = Math.max(0, Math.min(1, ((x - from.x) * dx + (y - from.y) * dy) / (dx * dx + dy * dy)));
      if (Math.hypot(x - from.x - t * dx, y - from.y - t * dy) <= radius) {
        elevation = Math.min(elevation, from.bed + t * (to.bed - from.bed));
      }
    }
    if (elevation === Infinity) return null;
    return texture ? elevation + bedTexture(x, y, texture) : elevation;
  });

  function cellsFor(fixture) {
    require(inside(fixture) && positive(fixture.radius), "Posizione idraulica non valida");
    const cells = bed.flatMap((elevation, i) => {
      const x = (i % cols + 0.5) * cellSize;
      const y = (Math.floor(i / cols) + 0.5) * cellSize;
      return elevation !== null && Math.hypot(x - fixture.x, y - fixture.y) <= fixture.radius ? [i] : [];
    });
    require(cells.length > 0, "La posizione idraulica deve intersecare il letto");
    return Object.freeze(cells);
  }

  level.sources = [source, ...(level.tributaries ?? [])];
  for (const entry of level.sources) {
    require(positive(entry.rate), "Portata della sorgente non valida");
    entry.cells = cellsFor(entry);
  }
  for (const zone of level.forbidden ?? []) {
    require(inside(zone) && positive(zone.radius), "Zona interdetta non valida");
  }
  const ids = new Set();
  for (const outlet of outlets) {
    require(typeof outlet.id === "string" && outlet.id && !ids.has(outlet.id) && positive(outlet.rate) &&
      ["mill", "capture"].includes(outlet.kind) && nonnegative(outlet.weight), "Uscita non valida");
    ids.add(outlet.id);
    outlet.cells = cellsFor(outlet);
  }

  const faces = [];
  for (let i = 0; i < bed.length; i += 1) {
    if (bed[i] === null) continue;
    const col = i % cols;
    const row = Math.floor(i / cols);
    if (col + 1 < cols && bed[i + 1] !== null) {
      faces.push({ from: i, to: i + 1, x: (col + 1) * cellSize, y: row * cellSize, dx: 0, dy: cellSize });
    }
    if (row + 1 < rows && bed[i + cols] !== null) {
      faces.push({ from: i, to: i + cols, x: col * cellSize, y: (row + 1) * cellSize, dx: cellSize, dy: 0 });
    }
  }

  level.grid = { cols, rows, bed, faces };
  function freeze(value) {
    if (value && typeof value === "object" && !Object.isFrozen(value)) {
      Object.values(value).forEach(freeze);
      Object.freeze(value);
    }
    return value;
  }
  return freeze(level);
}
