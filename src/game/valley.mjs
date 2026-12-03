import { createActuators } from "./actuators.mjs";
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
  const { log: canLog, stakes: canMeasure, fields } = level.structures;
  const peak = level.objectives.find(({ kind }) => kind === "timedDrain");
  let log = null, peakRelease = false;
  let previous = [0, 0], water = [0, 0], flow = 0, result = null;
  const history = [];
  let stakes = [], peakWindow = Infinity;
  const actuators = createActuators(level.structures);
  const controls = actuators.state;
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
    updateActuators(before);
    state = model.until(Math.min(level.duration, before + interval), { borrowed });
    water = outlets.map((cells) => cells.reduce((sum, i) => sum - state.exchanged[i], 0));
    flow = (water[0] - previous[0]) / (state.time - before);
    previous = water;
    const reading = measure(state);
    history.push(reading);
    if (peak && peakWindow === Infinity && history.length > 3 && reading.height > peak.minimumM) {
      const now = projectReading(history, 2, interval);
      const old = projectReading(history.slice(0, -1), 2, interval);
      if (old.slope > peak.maximumRiseMps && Math.abs(now.slope) <= peak.maximumRiseMps) peakWindow = state.time;
    }
    updateActuators(state.time);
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
    if (kind === "field" && !(fields && Number.isInteger(value) && value >= 0 && value < fields.at.length)) return;
    if (["gate", "drain", "field"].includes(kind) && actuators.request(kind, value, state.time)) {
      updateActuators(state.time);
    }
  }

  function updateActuators(time) {
    const events = actuators.advance(time);
    if (peak && events.some(({ tool, active }) => tool === "drain" && active)) {
      peakRelease ||= time >= peakWindow && time <= peakWindow + peak.bandS;
    }
  }

  function view() {
    return { field: state, reading: history.at(-1), history: history.slice(), stakes, log, ...controls, pending: actuators.readings(state.time),
      availability: { gate: actuators.available("gate", state.time), drain: actuators.available("drain", state.time),
        field: actuators.available("field", state.time) }, result };
  }
  return { step, action, view };
}
