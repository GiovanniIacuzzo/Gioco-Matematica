import type { Command, EngineRequest, EngineResponse, Snapshot } from './protocol';

export class PhysicsClient {
  private worker = new Worker(new URL('./physics.worker.ts', import.meta.url), { type: 'module' });
  private id = 0;

  request(command: Command, session: number): Promise<{snapshot: Snapshot; roundTripMs: number; deliveryMs: number}> {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      const start = performance.now();
      const finish = () => {
        clearTimeout(timeout);
        this.worker.onmessage = null;
        this.worker.onerror = null;
      };
      const timeout = setTimeout(() => {
        finish();
        reject(new Error('Il motore non ha risposto.'));
      }, 15000);
      this.worker.onmessage = ({ data }: MessageEvent<EngineResponse>) => {
        const received = performance.now();
        if (data.id !== id || data.session !== session) return;
        finish();
        if ('error' in data) reject(new Error(data.error));
        else {
          const roundTripMs = received - start;
          resolve({snapshot: data.snapshot, roundTripMs,
            deliveryMs: Math.max(0, roundTripMs - data.snapshot.workerMs)});
        }
      };
      this.worker.onerror = () => {
        finish();
        reject(new Error('Avvio della simulazione non riuscito.'));
      };
      this.worker.postMessage({id, session, command} satisfies EngineRequest,
        'cells' in command ? [command.cells.buffer as ArrayBuffer] : []);
    });
  }

  dispose() { this.worker.terminate(); }
}
