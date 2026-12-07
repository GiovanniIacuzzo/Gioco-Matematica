export type EngineRequest = { type: 'inspect'; id: number; moduleUrl: string };
export type EngineResponse =
  | { type: 'status'; id: number; apiVersion: number; solverAvailable: boolean; timeSeconds: number }
  | { type: 'error'; id: number; message: string };
