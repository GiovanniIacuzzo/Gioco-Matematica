import { makeValley } from "../core/valley.mjs";
import { presentationField } from "../core/presentation-field.mjs";
import { valley } from "../levels/valley.mjs";

let session;
self.addEventListener("message", ({ data }) => {
  const { kind, id, action, value } = data;
  try {
    if (kind === "hero") return self.postMessage({ id, result: presentationField() });
    if (kind === "start") session = makeValley(valley.find((level) => level.id === value));
    if (kind === "action") session.action(action, value);
    const result = kind === "tick" ? session.step() : session.view();
    self.postMessage({ id, kind, result });
  } catch (error) {
    self.postMessage({ id, kind, error: error.message });
  }
});
