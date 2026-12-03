import { faceOpening } from "./geometry.mjs";

export function prepareHazards(level, logs) {
  const { grid, hazards = {}, step, cellSize } = level;
  const { pressure, flood, wheel, surge } = hazards;
  const monitoredFaces = pressure ? logs.map((log) => grid.faces.flatMap((face, i) =>
    faceOpening([log], face) <= 0.65 ? [i] : [])) : [];
  const bank = flood ? grid.bed.flatMap((bed, i) => {
    const x = (i % grid.cols + 0.5) * cellSize;
    const y = (Math.floor(i / grid.cols) + 0.5) * cellSize;
    return bed !== null && Math.hypot(x - flood.x, y - flood.y) <= flood.radius ? [i] : [];
  }) : [];
  let slow = 0;
  let spilled = 0;
  let failure = null;
  const events = [];
  const broken = new Set();
  const stress = new Float64Array(pressure ? logs.length : 0);

  function record(event, terminal = false) {
    events.push(event);
    if (terminal && !failure) failure = event;
  }

  return {
    rate(time, source) {
      return source.rate * (source === level.source && surge && time >= surge.at - 1e-10 ? surge.factor : 1);
    },
    before(time, volume, head, weights) {
      if (surge && time >= surge.at - 1e-10 && time < surge.at + step - 1e-10) {
        record({ kind: "surge", time: surge.at, value: level.source.rate * surge.factor });
      }
      let changed = false;
      for (const [log, faces] of monitoredFaces.entries()) {
        if (broken.has(log)) continue;
        let difference = 0;
        for (const index of faces) {
          const { from, to } = grid.faces[index];
          if (volume[from] + volume[to] > 1e-6) difference = Math.max(difference, Math.abs(head[from] - head[to]));
        }
        stress[log] = difference / pressure.limit;
        if (difference < pressure.limit) continue;
        broken.add(log);
        changed = true;
        record({ kind: "break", log, time, value: difference, limit: pressure.limit });
      }
      if (changed) {
        const intact = logs.filter((_, i) => !broken.has(i));
        for (let i = 0; i < weights.length; i += 1) weights[i] = faceOpening(intact, grid.faces[i]);
      }
    },
    after(time, volume, rates) {
      if (flood) {
        const capacity = flood.depth * level.hydraulics.cellArea;
        for (const i of bank) {
          const excess = Math.max(0, volume[i] - capacity);
          volume[i] -= excess;
          spilled += excess;
        }
        if (spilled >= flood.limit) record({ kind: "flood", time, value: spilled, limit: flood.limit }, true);
      }
      if (wheel && time >= wheel.from - 1e-10) {
        const rate = rates[wheel.outlet];
        slow = rate < wheel.rate ? slow + 1 : 0;
        if (slow * step >= wheel.duration - 1e-10) {
          record({ kind: "wheel", time, value: rate, limit: wheel.rate, duration: wheel.duration }, true);
        }
      }
    },
    snapshot() {
      return { spilled, events: events.slice(), failure, broken: [...broken], stress: Array.from(stress) };
    },
    failed: () => Boolean(failure)
  };
}
