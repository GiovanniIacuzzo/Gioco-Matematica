import type { Level, Phase } from '../game/session';

export type Command =
  | { type: 'init'; moduleUrl: string; level: Level }
  | { type: 'reset' | 'open' }
  | { type: 'tick'; steps: number }
  | { type: 'dig'; points: [number, number][] };

export interface Snapshot {
  soil: Uint8Array<ArrayBuffer>;
  water: Uint8Array<ArrayBuffer>;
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
  postedAtMs: number;
}

export type EngineRequest = {id: number; command: Command};
export type EngineResponse = {id: number; snapshot: Snapshot} | {id: number; error: string};
