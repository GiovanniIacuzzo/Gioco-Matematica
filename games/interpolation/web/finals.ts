import type { Level } from './model.ts';
import type { Point } from './math.ts';
// The second ball, where present, has a separate checkpoint.
const checkpoints: Record<string, Point[]> = {
  'Scia dorata': [[5.36, 5.56]],
  Controcorrente: [[4.75, 4.58]],
  'La valle': [[7.53, 4.56]],
  'Doppia pendenza': [[6.55, 5.84]],
  'Orbita bassa': [[5.29, 2.82]],
  'Il viadotto': [[5.31, 4.03]],
  'Tra due torri': [[6.55, 5.78]],
  'Salto di quota': [[5.32, 4.33]],
  'La strettoia': [[4.69, 4.04]],
  'Ponte sospeso': [[7.5, 3.98]],
  'Meno è meglio': [[5.33, 5.51]],
  'Filo teso': [[4.78, 5.06]],
  'Ripulisci la valle': [[7.53, 4.56]],
  'Il nodo nascosto': [[6.56, 5.65]],
  Equilibrio: [[5.31, 4.03]],
  'Il bordo ribelle': [[3.26, 5.6]],
  'L’onda lunga': [[5.32, 4.85]],
  'Falsa precisione': [[3.33, 6.23]],
  'La trappola': [[7.43, 3.99]],
  'Effetto Runge': [[3.36, 6.01]],
  'Verso i bordi': [[3.47, 5.76]],
  'Distanze diverse': [[3.41, 5.9]],
  'Nodi gemelli': [[5.14, 4.7]],
  'La distribuzione': [[3.36, 5.94]],
  'Oltre il picco': [[5.1, 3.43]],
  'Vela viola': [[5.38, 4.33]],
  'Il tornante': [[7.47, 3.91]],
  'Due vie': [
    [3.99, 4.48],
    [6.01, 4.48],
  ],
  Specchio: [
    [2.62, 5.6],
    [7.28, 5.35],
  ],
  Costellazione: [
    [2.65, 5.58],
    [6.17, 5.08],
  ],
};
export function tournamentLevel(l: Level): Level {
  const checkpointsForLevel = checkpoints[l.title]!;
  return {
    ...l,
    lanes: l.lanes.map((lane, i) => ({ ...lane, stars: lane.stars.concat([checkpointsForLevel[i]!]) })),
  };
}
