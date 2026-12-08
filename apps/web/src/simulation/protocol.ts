import type { Level, Phase, Stroke } from '../game/session';

export type Command =
  | { type: 'init'; moduleUrl: string; level: Level }
  | { type: 'reset' | 'open' }
  | { type: 'tick'; steps: number }
  | { type: 'dig'; strokes: Stroke[] };

export interface Snapshot {
  soil: Uint8Array<ArrayBuffer>;
  markers: Float32Array<ArrayBuffer>;
  time: number;
  phase: Phase;
  collected: boolean[];
  pond: number;
  peakPond: number;
  divergence: number;
  markerArea: number;
  occupiedArea: number;
  physicsMs: number;
  copyMs: number;
  workerMs: number;
}

export type EngineRequest = {id: number; command: Command};
export type EngineResponse = {id: number; snapshot: Snapshot} | {id: number; error: string};
