import { compileLevel } from "../core/level.mjs";
import { createSimulation, runSimulation } from "../core/simulation.mjs";
import { qualitative } from "./survey.mjs";

let level;
let dry;
self.addEventListener("message", ({ data }) => {
  if (data.definition) {
    level = compileLevel(data.definition);
    dry = createSimulation(level).snapshot();
    return;
  }
  try {
    const { spatial } = qualitative(dry, runSimulation(level, data.logs), data.point);
    self.postMessage({ id: data.id, spatial });
  } catch {
    self.postMessage({ id: data.id });
  }
});
