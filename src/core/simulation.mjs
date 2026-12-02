import { faceOpening, placementError } from "./geometry.mjs";

export function createSimulation(level, placement = []) {
  if (placement.length > level.maxLogs) throw new RangeError("Troppi tronchi.");
  const error = placementError(level, placement);
  if (error) throw new RangeError(error);

  const { grid, source, outlets, hydraulics, step, steps, cellSize } = level;
  const { bed, faces, cols, rows } = grid;
  const { cellArea, conductance } = hydraulics;
  const active = bed.flatMap((elevation, i) => elevation === null ? [] : [i]);
  const weights = faces.map((face) => faceOpening(placement, face));
  const volume = new Float64Array(bed.length);
  const head = new Float64Array(bed.length);
  const outgoing = new Float64Array(bed.length);
  const next = new Float64Array(bed.length);
  const transfers = new Float64Array(faces.length);
  const removed = new Float64Array(outlets.length);
  const rates = new Float64Array(outlets.length);
  let ticks = 0;

  function advance() {
    if (ticks >= steps) return false;

    const injection = source.rate * step / source.cells.length;
    for (const i of source.cells) volume[i] += injection;
    rates.fill(0);
    for (const [j, outlet] of outlets.entries()) {
      const available = outlet.cells.reduce((sum, i) => sum + volume[i], 0);
      if (available === 0) continue;
      const withdrawal = Math.min(available, outlet.rate * step);
      const fraction = withdrawal / available;
      for (const i of outlet.cells) volume[i] *= 1 - fraction;
      removed[j] += withdrawal;
      rates[j] = withdrawal / step;
    }

    outgoing.fill(0);
    for (const i of active) head[i] = bed[i] + volume[i] / cellArea;
    for (let j = 0; j < faces.length; j += 1) {
      const { from, to } = faces[j];
      const requested = weights[j] * conductance * step * (head[from] - head[to]);
      transfers[j] = requested;
      outgoing[requested >= 0 ? from : to] += Math.abs(requested);
    }

    for (const i of active) {
      outgoing[i] = outgoing[i] > volume[i] ? volume[i] / outgoing[i] : 1;
    }
    next.set(volume);
    for (let j = 0; j < faces.length; j += 1) {
      const { from, to } = faces[j];
      const transfer = transfers[j] * outgoing[transfers[j] >= 0 ? from : to];
      next[from] -= transfer;
      next[to] += transfer;
      transfers[j] = transfer;
    }
    for (const i of active) volume[i] = Math.max(0, next[i]);
    ticks += 1;
    return true;
  }

  function snapshot() {
    const mills = [];
    const enemies = [];
    for (const [i, outlet] of outlets.entries()) {
      const { id, label, kind, weight } = outlet;
      const item = { id, label, volume: removed[i], rate: rates[i], points: removed[i] * weight };
      if (kind === "mill") mills.push(item);
      else enemies.push({ ...item, points: -item.points });
    }
    const scored = [...mills, ...enemies];
    const injected = ticks * step * source.rate;
    const remaining = volume.reduce((sum, amount) => sum + amount, 0);
    const exitVolume = removed.reduce((sum, amount) => sum + amount, 0);
    const flowX = new Float64Array(bed.length);
    const flowY = new Float64Array(bed.length);
    for (let j = 0; j < faces.length; j += 1) {
      const { from, to, dy } = faces[j];
      const component = dy ? flowX : flowY;
      const rate = transfers[j] / (2 * step);
      component[from] += rate;
      component[to] += rate;
    }
    return {
      time: ticks * step,
      done: ticks === steps,
      injected,
      remaining,
      balanceError: injected - remaining - exitVolume,
      score: scored.reduce((sum, item) => sum + item.points, 0),
      mills,
      enemies,
      spatial: { cols, rows, cellSize, depth: volume.map((amount) => amount / cellArea), flowX, flowY }
    };
  }

  return { advance, snapshot, done: () => ticks === steps };
}

export function runSimulation(level, placement = []) {
  const simulation = createSimulation(level, placement);
  while (simulation.advance()) {
    // All trials use the same fixed number of steps.
  }
  return simulation.snapshot();
}
