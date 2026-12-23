// Avvia l'intera raccolta con i binari già presenti e il servizio locale dei risultati.
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import { createResultsServer } from '../../tools/results/service.mjs';
import { once } from 'node:events';
import { resolve } from 'node:path';
process.chdir(fileURLToPath(new URL('../..', import.meta.url)));
const results = createResultsServer({
  resultsDirectory: resolve(process.env.RUSCELLO_RESULTS_DIR || 'results'),
});
results.listen(4174, '127.0.0.1');
await once(results, 'listening');
try {
  const vite = await createServer({
    configFile: 'apps/web/vite.config.ts',
    server: { port: 5173, host: '127.0.0.1', strictPort: true },
  });
  await vite.listen();
  vite.printUrls();
} catch (error) {
  results.close();
  throw error;
}
