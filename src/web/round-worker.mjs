import { compileLevel } from "../core/level.mjs";
import { createSimulation } from "../core/simulation.mjs";
import { telemetry } from "./telemetry.mjs";

let simulation;
let ticks;
self.addEventListener("message", ({ data }) => {
  try {
    if (data.definition) {
      simulation = createSimulation(compileLevel(data.definition), data.logs);
      ticks = 0;
      return;
    }
    const samples = [];
    while (ticks < data.target && simulation.advance()) {
      ticks += 1;
      samples.push(telemetry(simulation.snapshot(false)));
    }
    self.postMessage({ samples, state: simulation.snapshot() });
  } catch {
    self.postMessage({ error: true });
  }
});
