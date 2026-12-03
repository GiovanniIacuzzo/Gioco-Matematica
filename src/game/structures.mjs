const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const village = [3.15, 1.26];

export function hydrograph(terms, seconds) {
  return terms.reduce((sum, [kind, rate, at, span, power, end]) => {
    switch (kind) {
      case "constant": return sum + rate;
      case "pulse": return sum + (seconds > at && seconds < span ? rate : 0);
      case "ramp": return sum + (end == null || seconds <= end ? rate * clamp((seconds - at) / span, 0, 1) ** power : 0);
      case "gaussian": return sum + rate * Math.exp(-((seconds - at) ** 2) / span);
      default: throw new Error(`Idrogramma sconosciuto: ${kind}`);
    }
  }, 0);
}

export function rasterStructures({ cols, rows, dx }, level) {
  const inlet = [], outlets = [[], []], drain = [];
  const { mill, fields, drain: outlet } = level.structures;
  const near = (x, y, at, radius) => Math.hypot(x - at[0], y - at[1]) < radius;
  for (let i = 0; i < cols * rows; i += 1) {
    const x = (i % cols + .5) * dx, y = (Math.floor(i / cols) + .5) * dx;
    if (x < .36 && Math.abs(y - level.inletYM) < .16) inlet.push(i);
    if (mill && near(x, y, mill.at, mill.radiusM)) outlets[0].push(i);
    fields?.at.forEach((at, index) => {
      if (near(x, y, at, fields.radiusM)) outlets[index].push(i);
    });
    if (outlet && x > 3.5 && Math.abs(y - 1.02) < .33) drain.push(i);
  }
  return { inlet, outlets, drain };
}

export function createForcing(grid, level, controls, startS = 0) {
  const { inlet, outlets, drain } = rasterStructures(grid, level);
  const sources = new Set(inlet), sinks = outlets.map((items) => new Set(items)), drains = new Set(drain);
  const { mill, fields, drain: outlet } = level.structures;
  const source = (i, time, depth) => {
    const { gate, release, irrigation } = controls();
    if (sources.has(i)) return gate ? hydrograph(level.hydrograph, time + startS) / (inlet.length * grid.dx ** 2) : 0;
    if (mill && sinks[0].has(i)) return -mill.ratePerS * depth;
    if (fields && irrigation >= 0 && sinks[irrigation].has(i)) return -fields.ratePerS * depth;
    if (outlet && drains.has(i)) return -(release ? outlet.openPerS ?? 0 : outlet.closedPerS) * depth;
    return 0;
  };
  return { inlet, outlets, source };
}
