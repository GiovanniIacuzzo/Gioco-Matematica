import type { EngineRequest, EngineResponse } from './protocol';
export function inspectInWorker(moduleUrl: string): Promise<EngineResponse> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./physics.worker.ts', import.meta.url), { type: 'module' });
    const timer = setTimeout(() => { worker.terminate(); reject(new Error('Caricamento scaduto.')); }, 15000);
    const cleanup = () => { clearTimeout(timer); worker.terminate(); };
    worker.onmessage = (event: MessageEvent<EngineResponse>) => {
      if (event.data.id !== 1) return;
      cleanup(); resolve(event.data);
    };
    worker.onerror = () => { cleanup(); reject(new Error('Avvio del Worker non riuscito.')); };
    worker.postMessage({ type: 'inspect', id: 1, moduleUrl } satisfies EngineRequest);
  });
}
