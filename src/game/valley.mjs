import { shallowWater } from "../core/saint-venant.mjs";
import { heightmap } from "../content/valley.mjs";
import { failure } from "./objectives.mjs";
import { createForcing, village } from "./structures.mjs";
import { projectReading } from "./forecast.mjs";

export const interval = .125;
export { projectReading };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function makeValley(level, { borrowed = false } = {}) {
  const grid = heightmap(level.map);
  const { cols, rows, dx, bed } = grid;
  const { log: canLog, stakes: canMeasure, inletGate, fields, drain: outlet } = level.structures;
  const peak = level.objectives.find(({ kind }) => kind === "timedDrain");
  let gate = true, release = false, irrigation = -1, log = null, peakRelease = false;
  let previous = [0, 0], water = [0, 0], flow = 0, result = null;
  const history = [];
  let stakes = [];
  const controls = { gate, release, irrigation };
  const { inlet, outlets, source } = createForcing(grid, level, () => controls);
  const model = shallowWater({ ...grid, trackSources: true, manning: .025, source });
  const point = ([x,y]) => clamp(Math.floor(y / dx),0,rows-1) * cols + clamp(Math.floor(x / dx),0,cols-1);
  function measure(state) {
    const surface = (at) => state.depth[point(at)] + bed[point(at)];
    return { time: state.time, height: surface(village),
      stakes: stakes.map((at) => state.depth[point(at)]), water: [...water], flow,
      reserve: inlet.reduce((sum, i) => sum + state.exchanged[i], 0) };
  }
  let state = model.snapshot(borrowed);
  history.push(measure(state));
  function step() {
    if (result) return view();
    const before = state.time;
    state = model.until(Math.min(level.duration, before + interval), { borrowed });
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
    Object.assign(controls, { gate, release, irrigation });
  }
  function view() {
    return { field: state, reading: history.at(-1), history: history.slice(), stakes, log, gate, release, irrigation, result };
  }
  return { step, action, view };
}
