import type { Level, Phase } from '../game/session';

export type Command =
  | { type: 'init'; moduleUrl: string; level: Level }
  | { type: 'open' | 'settle' }
  | { type: 'reset'; level: Level }
  | { type: 'tick'; steps: number; cells: Uint32Array }
  | { type: 'dig' | 'finish'; cells: Uint32Array };


export interface Snapshot {
  soil: Uint8Array<ArrayBuffer>;
  markers: Float32Array<ArrayBuffer>;
  time: number;
  phase: Phase;
  collected: boolean[];
  pond: number;
  peakPond: number;
  divergence: number;
  movingObstacles: Uint32Array<ArrayBuffer>;
  speedRms: number;
  speedMax: number;
  quietReady: boolean;
  geometryRevision: number;
  completion?: 'quiet' | 'manual';
  markerArea: number;
  initialArea: number;
  occupiedArea: number;
  physicsMs: number;
  copyMs: number;
  workerMs: number;
}

export type EngineRequest = {id: number; session: number; command: Command};
export type EngineResponse = {id: number; session: number; snapshot: Snapshot} | {id: number; session: number; error: string};
