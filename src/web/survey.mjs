export function createSurvey(definition, accept, fail) {
  let worker;
  let id = 0;
  let closed = false;
  try {
    worker = new Worker(new URL("./preview-worker.mjs", import.meta.url), { type: "module" });
    worker.addEventListener("message", ({ data }) => {
      if (closed || data.id !== id) return;
      if (data.spatial) accept(data.spatial);
      else fail();
    });
    worker.addEventListener("error", () => {
      if (closed) return;
      closed = true;
      worker.terminate();
      fail();
    });
    worker.postMessage({ definition });
  } catch {
    closed = true;
    worker?.terminate();
    fail();
  }
  return {
    request(logs, point) {
      if (closed || !worker) return false;
      try {
        worker.postMessage({ id: ++id, logs, point });
        return true;
      } catch {
        closed = true;
        worker.terminate();
        return false;
      }
    },
    cancel() { id += 1; },
    destroy() { closed = true; worker?.terminate(); }
  };
}

export function qualitative(dry, state, point, radius = 85) {
  const { cols, rows, cellSize, depth, flowX, flowY } = state.spatial;
  const spatial = {
    cols, rows, cellSize, depth: new Float64Array(depth.length),
    flowX: new Float64Array(depth.length), flowY: new Float64Array(depth.length)
  };
  for (let i = 0; i < depth.length; i += 1) {
    const x = (i % cols + 0.5) * cellSize;
    const y = (Math.floor(i / cols) + 0.5) * cellSize;
    if (Math.hypot(x - point.x, y - point.y) > radius || depth[i] < 0.00055) continue;
    spatial.depth[i] = depth[i] > 0.08 ? 0.12 : depth[i] > 0.025 ? 0.052 : 0.012;
    const magnitude = Math.hypot(flowX[i], flowY[i]);
    if (magnitude < 0.024) continue;
    const angle = Math.round(Math.atan2(flowY[i], flowX[i]) * 4 / Math.PI) * Math.PI / 4;
    spatial.flowX[i] = 0.28 * Math.cos(angle);
    spatial.flowY[i] = 0.28 * Math.sin(angle);
  }
  return { ...dry, spatial };
}
