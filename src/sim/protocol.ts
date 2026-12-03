export type Point = readonly [number, number];

export interface Wall {
  x: number;
  y: number;
  length: number;
  width: number;
  angle: number;
}

export type Action =
  | { action: "log"; value: Wall }
  | { action: "stakes"; value: Point[] }
  | { action: "field"; value: number }
  | { action: "gate" | "drain"; value?: undefined };

export type Request =
  | { kind: "start"; id: number; value: string }
  | { kind: "tick" | "hero"; id: number }
  | ({ kind: "action"; id: number } & Action);

export interface RenderField {
  cols: number;
  rows: number;
  time: number;
  bed: Float32Array<ArrayBuffer>;
  depth: Float32Array<ArrayBuffer>;
  momentumX: Float32Array<ArrayBuffer>;
  momentumY: Float32Array<ArrayBuffer>;
  obstacle?: Wall;
}

export interface Reading {
  time: number;
  height: number;
  stakes: number[];
  water: number[];
  reserve: number;
  flow: number;
}

export interface Frame {
  field: RenderField;
  reading: Reading;
  history: Reading[];
  stakes: Point[];
  log: Wall | null;
  gate: boolean;
  release: boolean;
  irrigation: number;
  result: { won: boolean; reason: string; time: number } | null;
}

type GameKind = Exclude<Request["kind"], "hero">;
export type Response =
  | { kind: "hero"; id: number; result: RenderField }
  | { kind: GameKind; id: number; result: Frame }
  | { kind: Request["kind"]; id: number; error: string };
