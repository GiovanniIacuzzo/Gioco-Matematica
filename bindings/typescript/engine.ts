import type { WasmFactory, WasmModule } from './wasm-types';

export type Rect = readonly [number, number, number, number];
export interface Screen { row: number; left: number; width: number; travel: number; interval: number }
export interface Domain { widthM: number; heightM: number; nx: number; ny: number }

function check(status: number, operation: string) {
  if (status !== 0) throw new Error(`${operation} · codice ${status}`);
}

export class Engine {
  static async load(url: string) {
    const { default: createModule } = await import(/* @vite-ignore */ url) as { default: WasmFactory };
    const wasm = await createModule({ locateFile: name => new URL(name, url).href });
    if (wasm._ruscello_api_version() !== 5) throw new Error('Versione del motore incompatibile.');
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

  private markerBuffer = 0;
  private markerCapacity = 0;

  private constructor(private wasm: WasmModule, private handle: number) {}
  reset(d: Domain, dt: number) {
    check(this.wasm._ruscello_reset(this.handle, d.widthM, d.heightM, d.nx, d.ny, dt), 'Configurazione');
  }
  solid(x: number, y: number, solid: boolean) {
    check(this.wasm._ruscello_set_solid(this.handle, x, y, Number(solid)), 'Modifica del terreno');
  }
  diggable(x: number, y: number) {
    check(this.wasm._ruscello_set_diggable(this.handle,x,y), 'Terra scavabile');
  }
  excavate(cells: Uint32Array) {
    if (!cells.length) return false;
    const before = this.geometryRevision();
    const ptr = this.wasm._malloc(cells.byteLength);
    if (!ptr) throw new Error('Memoria dello scavo insufficiente.');
    try {
      this.wasm.HEAPU32.set(cells, ptr >>> 2);
      check(this.wasm._ruscello_excavate(this.handle,ptr,cells.length), 'Scavo del terreno');
      return this.geometryRevision() !== before;
    } finally { this.wasm._free(ptr); }
  }
  geometryRevision() { return this.wasm._ruscello_geometry_revision(this.handle); }
  seed(r: Rect) { check(this.wasm._ruscello_seed(this.handle, ...r), 'Riempimento della vasca'); }
  screen(s: Screen) {
    check(this.wasm._ruscello_set_screen(this.handle, s.row, s.left, s.width, s.travel, s.interval), 'Paratia');
  }
  screenLeft() { return this.wasm._ruscello_screen_left(this.handle); }
  rmsSpeed() { return this.wasm._ruscello_rms_speed(this.handle); }
  maxSpeed() { return this.wasm._ruscello_max_speed(this.handle); }
  step(dt: number) {
    const status = this.wasm._ruscello_advance(this.handle, dt);
    if (status === 5) throw new Error('Errore numerico: il calcolo della pressione non è convergente.');
    if (status === 6) throw new Error('Errore numerico: il passo supera il limite di trasporto.');
    check(status, 'Passo della simulazione');
  }
  area(r: Rect) { return this.wasm._ruscello_area(this.handle, ...r); }
  time() { return this.wasm._ruscello_time_seconds(this.handle); }
  divergence() { return this.wasm._ruscello_max_divergence(this.handle); }
  soil(size: number) {
    const ptr = this.wasm._ruscello_solids(this.handle);
    return this.wasm.HEAPU8.slice(ptr, ptr + size);
  }
  occupiedCells(size: number) {
    const ptr = this.wasm._ruscello_liquid(this.handle);
    return this.wasm.HEAPU8.subarray(ptr, ptr + size).reduce((sum, wet) => sum + wet, 0);
  }
  markers() {
    const length = 2 * this.wasm._ruscello_marker_count(this.handle);
    if (length > this.markerCapacity) {
      const replacement = this.wasm._malloc(length * Float32Array.BYTES_PER_ELEMENT);
      if (!replacement) throw new Error('Memoria marcatori insufficiente.');
      this.wasm._free(this.markerBuffer);
      this.markerBuffer = replacement;
      this.markerCapacity = length;
    }
    check(this.wasm._ruscello_copy_markers(this.handle, this.markerBuffer, length), 'Copia dei marcatori');
    const start = this.markerBuffer >>> 2;
    return this.wasm.HEAPF32.slice(start, start + length);
  }
}
