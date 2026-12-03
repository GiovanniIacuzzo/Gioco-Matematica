import { stretch, surfaceGeometry } from "./diorama-assets.mjs";

export function createWaterSurface(mesh) {
  let cols = 0, rows = 0, current, previousHeight, targetHeight, previousDepth, targetDepth;
  let start = 0, duration = 0, lastSample = 0, blending = false;

  function set(field, animated) {
    if (field === current) return;
    const resized = cols !== field.cols || rows !== field.rows;
    current = field;
    if (resized) {
      cols = field.cols; rows = field.rows;
      mesh.geometry.dispose();
      mesh.geometry = surfaceGeometry(field);
      const size = cols * rows;
      previousHeight = new Float32Array(size);
      targetHeight = new Float32Array(size);
      previousDepth = new Float32Array(size);
      targetDepth = new Float32Array(size);
    }
    const now = performance.now();
    const attributes = mesh.geometry.attributes;
    for (let i = 0; i < field.depth.length; i += 1) {
      const h = field.depth[i];
      previousHeight[i] = attributes.position.array[i * 3 + 1];
      previousDepth[i] = attributes.waterDepth.array[i];
      targetHeight[i] = (field.bed[i] + h) * stretch + .001;
      targetDepth[i] = h;
      attributes.flowAmount.array[i] = Math.hypot(field.momentumX?.[i] ?? 0, field.momentumY?.[i] ?? 0);
    }
    attributes.flowAmount.needsUpdate = true;
    start = now;
    duration = Math.max(25, Math.min(125, now - lastSample));
    lastSample = now;
    blending = true;
    if (resized || !animated) update(now + duration);
  }

  function update(now) {
    if (!blending) return;
    const alpha = Math.max(0, Math.min(1, (now - start) / duration));
    const { position, waterDepth } = mesh.geometry.attributes;
    for (let i = 0; i < targetHeight.length; i += 1) {
      position.array[i * 3 + 1] = previousHeight[i] + alpha * (targetHeight[i] - previousHeight[i]);
      waterDepth.array[i] = previousDepth[i] + alpha * (targetDepth[i] - previousDepth[i]);
    }
    position.needsUpdate = waterDepth.needsUpdate = true;
    if (alpha >= 1) blending = false;
  }
  return { set, update };
}
