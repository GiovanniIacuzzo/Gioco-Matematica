import { inspectEngine } from '../../../../bindings/typescript/engine';
import type { EngineRequest, EngineResponse } from './protocol';
// Narrow worker interface avoids mixing DOM and WebWorker global declarations.
const workerScope = globalThis as unknown as {
  onmessage: ((event: MessageEvent<EngineRequest>) => void) | null;
  postMessage: (message: EngineResponse) => void;
};
workerScope.onmessage = async ({ data }) => {
  if (data.type !== 'inspect') return;
  try {
    const status = await inspectEngine(data.moduleUrl);
    workerScope.postMessage({ type: 'status', id: data.id, ...status });
  } catch {
    workerScope.postMessage({ type: 'error', id: data.id,
      message: 'Motore non disponibile. Compila WebAssembly seguendo bindings/wasm/README.md.' });
  }
};
