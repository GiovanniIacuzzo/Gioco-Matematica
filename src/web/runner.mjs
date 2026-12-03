export function launchRunner(definition, logs, present, fallback) {
  let worker;
  let closed = false;
  let waiting = false;
  let last = 0;

  function stop() {
    closed = true;
    worker?.terminate();
  }

  function fail() {
    if (closed) return;
    stop();
    fallback();
  }

  try {
    worker = new Worker(new URL("./round-worker.mjs", import.meta.url), { type: "module" });
    worker.addEventListener("message", ({ data }) => {
      if (closed) return;
      waiting = false;
      if (data.error) fail();
      else present(data);
    });
    worker.addEventListener("error", fail);
    worker.postMessage({ definition, logs });
    return {
      advance(target) {
        if (closed || waiting || target <= last) return;
        waiting = true;
        last = target;
        worker.postMessage({ target });
      },
      stop
    };
  } catch {
    stop();
    return null;
  }
}
