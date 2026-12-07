import type { WasmFactory, WasmModule } from './wasm-types';

export type Rect = readonly [number, number, number, number];
export interface Domain { widthM: number; heightM: number; nx: number; ny: number }

function check(status: number, operation: string) {
  if (status !== 0) throw new Error(`${operation} · codice ${status}`);
}

export class Engine {
  static async load(url: string) {
    const { default: createModule } = await import(/* @vite-ignore */ url) as { default: WasmFactory };
    const wasm = await createModule({ locateFile: name => new URL(name, url).href });
    if (wasm._ruscello_api_version() !== 2) throw new Error('Versione del motore incompatibile.');
    const pointer = wasm._malloc(4);
    if (!pointer) throw new Error('Memoria insufficiente.');
    try {
      check(wasm._ruscello_create(pointer), 'Caricamento del motore');
      const handle = wasm.HEAPU32[pointer >>> 2];
      if (!handle) throw new Error('Caricamento del motore incompleto.');
      return new Engine(wasm, handle);
    } finally {
      wasm._free(pointer);
    }
  }

  private constructor(private wasm: WasmModule, private handle: number) {}
  reset(d: Domain, dt: number) {
    check(this.wasm._ruscello_reset(this.handle, d.widthM, d.heightM, d.nx, d.ny, dt), 'Configurazione');
  }
  solid(x: number, y: number, solid: boolean) {
    check(this.wasm._ruscello_set_solid(this.handle, x, y, Number(solid)), 'Modifica del terreno');
  }
  seed(r: Rect) { check(this.wasm._ruscello_seed(this.handle, ...r), 'Riempimento della vasca'); }
  step(dt: number) {
    const status = this.wasm._ruscello_advance(this.handle, dt);
    if (status === 5 || status === 6)
      throw new Error('La corrente si è fermata. Ricomincia e prova un passaggio più ampio.');
    check(status, 'Passo della simulazione');
  }
  area(r: Rect) { return this.wasm._ruscello_area(this.handle, ...r); }
  time() { return this.wasm._ruscello_time_seconds(this.handle); }
  divergence() { return this.wasm._ruscello_max_divergence(this.handle); }
  masks(size: number) {
    const soil = this.wasm._ruscello_solids(this.handle);
    const water = this.wasm._ruscello_liquid(this.handle);
    return {
      soil: this.wasm.HEAPU8.slice(soil, soil + size),
      water: this.wasm.HEAPU8.slice(water, water + size),
    };
  }
}
