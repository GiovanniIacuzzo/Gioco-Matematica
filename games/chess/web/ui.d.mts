import type { Heat } from '../../../shared/cup.ts';
export function mount(config: {
  home(): void;
  team: string;
  minutes: number;
  mode: string;
  race: number[];
  heat(): Heat | undefined;
  start(): boolean;
  deadline(): number;
  submit(index: number, points: number): void;
  finish(expired: boolean): void;
}): void;
