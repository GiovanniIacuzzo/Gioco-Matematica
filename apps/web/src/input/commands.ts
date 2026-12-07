/** World coordinates are metres; y points upwards. Input conversion belongs here. */
export type PlayerCommand =
  | { type: 'dig'; xM: number; yM: number; radiusM: number }
  | { type: 'open-gate' }
  | { type: 'restart' };
