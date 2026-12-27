import type { Mission } from './mission.ts';
// One extra checkpoint along the reference path, before the bonus or the lane boundary.
const checkpoints: Record<string, [number, number, number]> = {
  'orbit-01': [5.31, 5.85, 2],
  'orbit-02': [4.62, 5.38, 2],
  'orbit-03': [3.5, 6.25, 1],
  'orbit-04': [4.68, 5.87, 2],
  'orbit-05': [5.31, 4.46, 2],
  'orbit-06': [3.41, 6.41, 1],
  'orbit-07': [5.32, 6.59, 2],
  'orbit-08': [3.49, 6.18, 1],
  'orbit-09': [3.49, 6.99, 1],
  'orbit-10': [3.5, 6.2, 1],
  'orbit-11': [5.32, 4.17, 2],
  'orbit-12': [3.43, 3.99, 1],
  'orbit-13': [5.36, 4.88, 2],
  'orbit-14': [3.4, 4.24, 1],
  'orbit-15': [3.44, 3.97, 1],
  'orbit-16': [3.2, 4.68, 1],
  'orbit-17': [3.46, 3.77, 1],
  'orbit-18': [5.1, 7.25, 2],
  'orbit-19': [5.19, 7.6, 2],
  'orbit-20': [3.22, 5.45, 1],
  'orbit-21': [6.64, 6.98, 2],
  'orbit-22': [4.58, 7.69, 1],
  'orbit-23': [3.04, 6.71, 1],
  'orbit-24': [4.83, 7.39, 1],
  'orbit-25': [3.36, 6.76, 1],
  'orbit-26': [2.58, 7.18, 1],
  'orbit-27': [2.63, 7.02, 1],
  'orbit-28': [3.77, 5.76, 2],
  'orbit-29': [3.76, 5.39, 2],
  'orbit-30': [3.75, 5.04, 2],
};
export function tournamentMission(m: Mission): Mission {
  const [x, y, i] = checkpoints[m.id]!;
  const stars = m.stars.slice();
  stars.splice(i, 0, [x, y]);
  return { ...m, stars, split: m.split === undefined ? undefined : m.split + 1, ordered: true };
}
