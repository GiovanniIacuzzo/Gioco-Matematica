// Fixed keys for the numeric stages() contract. Independent of training order.
export const slots: Record<number, string> = {
  8: 'cup-take',
  9: 'cup-pin',
  10: 'cup-fork',
  11: 'cup-pawn',
  12: 'cup-diagonal',
  18: 'cup-double',
  19: 'cup-remove',
  20: 'cup-discovery',
  21: 'cup-deflect',
  22: 'cup-lure',
  23: 'cup-sac',
  24: 'cup-offer',
  28: 'final-28',
  29: 'final-29',
  30: 'final-30',
  31: 'final-31',
  32: 'final-32',
  33: 'final-18',
  34: 'final-19',
  35: 'final-20',
  36: 'final-21',
  37: 'final-22',
};
export function slot(n: number) {
  const id = slots[n];
  if (!id) throw Error('Prova di scacchi sconosciuta');
  return id;
}
export function chessPools(...groups: string[][]): [number[], number[], number[], number[], number[]] {
  if (groups.length !== 5) throw Error('Servono cinque prove');
  return groups.map((group) =>
    group.map((id) => {
      const key = Object.keys(slots).find((k) => slots[+k] === id);
      if (!key) throw Error('ID di scacchi sconosciuto');
      return Number(key) - 3;
    }),
  ) as [number[], number[], number[], number[], number[]];
}
