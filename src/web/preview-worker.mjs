import { compileLevel } from "../core/level.mjs";
import { runSimulation } from "../core/simulation.mjs";

let level;
self.addEventListener("message", ({ data }) => {
  if (data.definition) {
    level = compileLevel(data.definition);
    return;
  }
  try {
    self.postMessage({ id: data.id, result: runSimulation(level, data.logs) });
  } catch {
    self.postMessage({ id: data.id });
  }
});
