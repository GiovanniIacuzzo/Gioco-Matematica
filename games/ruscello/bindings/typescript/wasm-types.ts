/** API C v2, Wasm32. Borrowed pointers remain inside the physics worker. */
export interface WasmModule {
  HEAPF32: Float32Array;
  HEAPU32: Uint32Array;
  HEAPU8: Uint8Array;
  _malloc(bytes: number): number;
  _free(ptr: number): void;
  _ruscello_marker_count(handle: number): number;
  _ruscello_copy_markers(handle: number, output: number, capacity: number): number;
  _ruscello_set_diggable(handle: number, x: number, y: number): number;
  _ruscello_excavate(handle: number, indices: number, count: number): number;
  _ruscello_geometry_revision(handle: number): number;
  _ruscello_set_moving_barrier(handle: number, id: number, row: number, left: number,
    width: number, travel: number, interval: number, phaseSteps: number): number;
  _ruscello_moving_barrier_count(handle: number): number;
  _ruscello_copy_moving_barriers(handle: number, output: number, uint32Capacity: number): number;
  _ruscello_rms_speed(handle: number): number;
  _ruscello_max_speed(handle: number): number;
  _ruscello_api_version(): number;
  _ruscello_create(outPtr: number): number;
  _ruscello_destroy(handle: number): void;
  _ruscello_reset(handle: number, width: number, height: number, nx: number, ny: number, dt: number): number;
  _ruscello_advance(handle: number, dt: number): number;
  _ruscello_time_seconds(handle: number): number;
  _ruscello_set_solid(handle: number, x: number, y: number, solid: number): number;
  _ruscello_seed(handle: number, left: number, bottom: number, right: number, top: number): number;
  _ruscello_solids(handle: number): number;
  _ruscello_liquid(handle: number): number;
  _ruscello_area(handle: number, left: number, bottom: number, right: number, top: number): number;
  _ruscello_max_divergence(handle: number): number;
}
export type WasmFactory = (options: { locateFile: (name: string) => string }) => Promise<WasmModule>;
