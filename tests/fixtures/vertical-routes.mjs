export const route = [[15,51],[18,48],[24,44],[28,39],[28,31],[27,27],[26,20],[26,14],[27,9]];
export const alternate = [[17,51],[25,48],[30,43],[31,37],[31,25],[29,18],[30,11]];
export const wrong = [[14,51],[10,45],[8,36],[5,30],[4,21],[9,14],[12,9]];

export function touchPoints(path) {
  return path.slice(1).flatMap(([bx, by], i) => {
    const [ax, ay] = path[i];
    const steps = Math.ceil(Math.hypot(ax-bx, ay-by) / 2);
    return Array.from({length: steps + 1}, (_, j) =>
      [ax + (bx-ax) * j/steps, ay + (by-ay) * j/steps]);
  });
}

export const innerDetour = [[15,51],[18,48],[24,44],[22,40],[22,34],[28,31],[31,28],[29,22],[27,17],[27,9]];
