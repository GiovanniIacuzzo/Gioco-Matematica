// Each silhouette shares the same base and differs in its crown and interior cuts.
const forms: Record<string, [string, string]> = {
  p: ['M20 46Q25 37 25 31A11 11 0 1 1 39 31Q39 37 44 46Z', 'M24 33H40'],
  r: ['M17 46L20 26L14 22V10H22V16H28V10H36V16H42V10H50V22L44 26L47 46Z', 'M20 25H44M20 40H44'],
  b: ['M18 46Q28 40 23 35C9 25 29 15 32 9C35 15 55 25 41 35Q36 40 46 46Z', 'M23 35H41M39 18L30 28M24 40H40'],
  n: [
    'M15 46Q16 38 29 30L30 25L16 34L8 28L21 13L20 6L30 11L35 7L36 12Q53 18 49 46Z',
    'M31 13Q46 20 43 40M21 21L24 19M13 28L14 27',
  ],
  q: ['M18 46L10 17L23 30L21 12L28 25L32 9L36 25L43 12L41 30L54 17L46 46Z', 'M18 37Q32 33 46 37M20 41H44'],
  k: [
    'M18 46C17 39 5 31 12 22Q18 15 28 24L32 15L36 24Q46 15 52 22C59 31 47 39 46 46Z',
    'M19 38Q32 33 45 38M32 32L28 25M32 32L36 25',
  ],
};
export function piece(p: string) {
  const kind = p.toLowerCase(),
    light = p !== kind,
    ink = '#182127',
    fill = light ? '#fffdf2' : '#243036';
  const [body, lines] = forms[kind]!;
  const crown =
    kind === 'q'
      ? [
          [10, 16],
          [21, 11],
          [32, 9],
          [43, 11],
          [54, 16],
        ]
          .map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="3.1"/>')
          .join('')
      : '';
  const cross = kind === 'k' ? '<path d="M32 5V17M27 10H37" stroke-width="4"/>' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="2.6" fill="${fill}" stroke-linecap="round" stroke-linejoin="round">${cross}<path d="${body}"/>${crown}<path d="M16 46H48L53 54V57H11V54Z"/><path d="${lines}M17 51H47" fill="none" stroke="${light ? ink : '#ced8d6'}" stroke-width="2.2"/></g></svg>`;
}
export function chessScene() {
  let cells = '';
  for (let i = 0; i < 18; i++) {
    const p = ({ 1: 'k', 4: 'p', 6: 'p', 8: 'N', 11: 'r', 13: 'B', 16: 'P' } as Record<number, string>)[i];
    cells +=
      '<g transform="translate(' +
      108 * (i % 6) +
      ' ' +
      108 * Math.floor(i / 6) +
      ')"><rect width="108" height="108" fill="' +
      ([8, 15].includes(i) ? '#e5d467' : (i + Math.floor(i / 6)) % 2 ? '#799956' : '#f1efd6') +
      '"/>' +
      (p ? piece(p).replace('<svg ', '<svg width="108" height="108" ') : '') +
      '</g>';
  }
  return '<svg class="scene" viewBox="4 7 640 310" aria-hidden="true">' + cells + '</svg>';
}
