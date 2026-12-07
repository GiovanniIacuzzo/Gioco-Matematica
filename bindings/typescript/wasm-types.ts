/** Version 1 ABI. Internal Wasm32 pointers never leave the worker. */
export interface WasmModule {
  HEAPU32: Uint32Array;
  _malloc(bytes: number): number;
  _free(ptr: number): void;
  _ruscello_api_version(): number;
  _ruscello_create(outPtr: number): number;
  _ruscello_destroy(handle: number): void;
  _ruscello_reset(handle: number, width: number, height: number, nx: number, ny: number, dt: number): number;
  _ruscello_advance(handle: number, dt: number): number;
  _ruscello_time_seconds(handle: number): number;
  _ruscello_solver_available(handle: number): number;
}
export type WasmFactory = (options?: { locateFile: (name: string) => string }) => Promise<WasmModule>;
