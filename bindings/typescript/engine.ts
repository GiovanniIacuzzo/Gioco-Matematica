import type { WasmFactory, WasmModule } from './wasm-types';
export async function inspectEngine(moduleUrl: string) {
  const imported = await import(/* @vite-ignore */ moduleUrl) as { default: WasmFactory };
  const module: WasmModule = await imported.default({ locateFile: name => new URL(name, moduleUrl).href });
  if (module._ruscello_api_version() !== 1) throw new Error('Versione API non compatibile.');
  const pointer = module._malloc(4);
  if (!pointer) throw new Error('Memoria insufficiente.');
  let handle = 0;
  try {
    const status = module._ruscello_create(pointer);
    if (status !== 0) throw new Error(`Creazione fallita: ${status}`);
    handle = module.HEAPU32[pointer >>> 2] ?? 0;
    if (!handle) throw new Error('Handle non valido.');
    const reset = module._ruscello_reset(handle, 8, 6, 128, 96, 1 / 60);
    if (reset !== 0) throw new Error(`Configurazione rifiutata: ${reset}`);
    return { apiVersion: 1, solverAvailable: module._ruscello_solver_available(handle) === 1,
      timeSeconds: module._ruscello_time_seconds(handle) };
  } finally {
    if (handle) module._ruscello_destroy(handle);
    module._free(pointer);
  }
}
