export interface Level {
  readonly id: string;
  readonly name: string;
  readonly chapter: 1 | 2;
  readonly duration: number;
  readonly map: string;
  readonly inletYM: number;
  readonly limit?: number;
  readonly goal: string;
  readonly cue: string;
  readonly hint: string;
  readonly learned: string;
  readonly hydrograph: readonly HydrographTerm[];
  readonly structures: Structure;
  readonly objectives: readonly Objective[];
  readonly teaching: {
    alertAtS?: number;
    revealModel?: boolean;
    forecast?: "recent" | "compare" | "window";
  };
}

type HydrographTerm =
  | readonly ["constant", metresCubedPerSecond: number]
  | readonly ["pulse", metresCubedPerSecond: number, startS: number, endS: number]
  | readonly ["ramp", metresCubedPerSecond: number, startS: number, durationS: number, exponent: number, endS?: number]
  | readonly ["gaussian", metresCubedPerSecond: number, centreS: number, spreadS2: number];

type Point = readonly [xM: number, yM: number];

type Structure = {
  log?: boolean;
  stakes?: boolean;
  inletGate?: { delayS: number };
  mill?: { at: Point; radiusM: number; ratePerS: number };
  fields?: { at: readonly Point[]; radiusM: number; ratePerS: number; delayS?: number; maxOpenS?: number; acceptUntilS?: number };
  drain?: { closedPerS: number; openPerS?: number; delayS?: number; maxOpenS?: number };
};

type Objective =
  | { kind: "delivered" | "reserve" | "mill"; minimumM3: number }
  | { kind: "finalLevel"; maximumM: number }
  | { kind: "timedDrain"; minimumM: number; maximumRiseMps: number; bandS: number };

export function validateLevels(levels: unknown): readonly Level[];
export function heightmap(name: string): { cols: number; rows: number; dx: number; bed: Float64Array; depth: Float64Array };
export const valley: readonly Level[];
