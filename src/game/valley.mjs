import { shallowWater } from "../core/saint-venant.mjs";
import { heightmap } from "../content/valley.mjs";
import { failure } from "./objectives.mjs";
import { hydrograph, rasterStructures, village } from "./structures.mjs";
import { projectReading } from "./forecast.mjs";

export const interval = .125;
export { projectReading };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function makeValley(level) {
  const grid = heightmap(level.map);
  const { cols, rows, dx, bed } = grid;
  const { inlet, outlets, drain } = rasterStructures(grid, level);
  const { log: canLog, stakes: canMeasure, inletGate, mill, fields, drain: outlet } = level.structures;
  const peak = level.objectives.find(({ kind }) => kind === "timedDrain");
  let gate = true, release = false, irrigation = -1, log = null, peakRelease = false;
  let previous = [0, 0], water = [0, 0], flow = 0, result = null;
  const history = [];
  let stakes = [];
  const sources = new Set(inlet), sinks = outlets.map((items) => new Set(items)), drains = new Set(drain);
  const model = shallowWater({ ...grid, trackSources: true, manning: .025,
    source(i, t, h) {
      if (sources.has(i)) return gate ? hydrograph(level.hydrograph, t) / (inlet.length * dx ** 2) : 0;
      if (mill && sinks[0].has(i)) return -mill.ratePerS * h;
      if (fields && irrigation >= 0 && sinks[irrigation].has(i)) return -fields.ratePerS * h;
      if (outlet && drains.has(i)) return -(release ? outlet.openPerS ?? 0 : outlet.closedPerS) * h;
      return 0;
    }
  });
  const point = ([x,y]) => clamp(Math.floor(y / dx),0,rows-1) * cols + clamp(Math.floor(x / dx),0,cols-1);
  function measure(state) {
    const surface = (at) => state.depth[point(at)] + bed[point(at)];
    return { time: state.time, height: surface(village),
      stakes: stakes.map((at) => state.depth[point(at)]), water: [...water], flow,
      reserve: inlet.reduce((sum, i) => sum + state.exchanged[i], 0) };
  }
  let state = model.snapshot();
  history.push(measure(state));
  function step() {
    if (result) return view();
    const before = state.time;
    state = model.until(Math.min(level.duration, before + interval));
    water = outlets.map((cells) => cells.reduce((sum, i) => sum - state.exchanged[i], 0));
    flow = (water[0] - previous[0]) / (state.time - before);
    previous = water;
    const reading = measure(state);
    history.push(reading);
    const reason = failure(level, reading, peakRelease);
    if (reason || state.time >= level.duration) {
      result = { won: !reason, reason: reason ?? "La valle è al sicuro.", time: state.time };
    }
    return view();
  }
  function action(kind, value) {
    if (result) return;
    if (kind === "log" && canLog) { log = value; model.setObstacles(log ? [log] : []); }
    if (kind === "stakes" && canMeasure) {
      const dropped = value.length > 2;
      stakes = value.slice(-2);
      if (dropped) for (const reading of history) reading.stakes = reading.stakes.slice(1);
    }
    if (kind === "gate" && inletGate) gate = !gate;
    if (kind === "drain" && outlet?.openPerS) {
      release = !release;
      if (release && peak) {
        const rise = projectReading(history, 2, interval);
        peakRelease ||= Boolean(rise && rise.start > peak.minimumM && Math.abs(rise.slope) <= peak.maximumRiseMps);
      }
    }
    if (kind === "field" && fields && Number.isInteger(value) && value >= 0 && value < fields.at.length) irrigation = irrigation === value ? -1 : value;
  }
  function view() {
    return { field: state, reading: history.at(-1), history: history.slice(), stakes, log, gate, release, irrigation, result };
  }
  return { step, action, view };
}
