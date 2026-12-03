import { finiteDifferences, finiteElements, fittedMesh, stationaryVolumes } from "../core/elliptic.mjs";
import { damCase, diffusionCase, lakeCase, tankCase, verification, wallCase } from "../core/model-verification.mjs";

self.addEventListener("message", ({ data }) => {
  const { id, kind, value, method, unsafe, wall } = data;
  try {
    let result;
    switch (kind) {
      case "tank": result = tankCase(value); break;
      case "diffusion": result = diffusionCase(value, method, unsafe); break;
      case "dam": result = damCase(value, { rows: 5, unsafe }); break;
      case "lake": result = lakeCase(value, value / 2); break;
      case "wall": result = wallCase(value * Math.PI / 180, wall, 0.6); break;
      case "fem": {
        const log = wall ? { x: 2, y: 1, angle: value * Math.PI / 180, length: 1.55, width: 0.31 } : null;
        result = { mesh: finiteElements(fittedMesh(16, 8, log)), raster: finiteDifferences(16, 8, log), volumes: stationaryVolumes(16, 8, log) };
        break;
      }
      default: result = verification();
    }
    self.postMessage({ id, result });
  } catch (error) {
    self.postMessage({ id, error: error.message });
  }
});
