import { presentationField } from "../core/presentation-field.mjs";
import { calibration, project, projectEstimate } from "../core/project.mjs";
import { diffusionCase, wallCase } from "../core/model-verification.mjs";
import { finiteElements, fittedMesh } from "../core/elliptic.mjs";

self.addEventListener("message", ({ data }) => {
  const { id, kind, value, variant, placement, conductivity } = data;
  try {
    let result;
    if (kind === "hero") result = presentationField();
    if (kind === "calibration") result = calibration(variant);
    if (kind === "estimate") result = projectEstimate(placement, { variant, conductivity });
    if (kind === "project") result = project(placement, { variant, conductivity });
    if (kind === "chain") result = diffusionCase(value);
    if (kind === "boundary") result = wallCase(Math.PI * value / 180, true, 0.6);
    if (kind === "mesh") result = finiteElements(fittedMesh(16, 8, { x: 2, y: 1, angle: Math.PI * value / 180, length: 1.55, width: 0.31 }));
    self.postMessage({ id, kind, result });
  } catch (error) {
    self.postMessage({ id, kind, error: error.message });
  }
});
