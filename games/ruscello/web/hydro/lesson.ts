import { type Flow, labels, rate } from './model.ts';
export function lesson(f: Flow) {
  const colors = ['#006a60', '#2155ac', '#633f9f'];
  const width = 456,
    height = 185,
    x = (t: number) => 48 + (t / f.l.seconds) * width,
    y = (v: number) => 205 - (v * height) / 100;
  const lines = f.l.targets
    .map(
      (_, i) =>
        '<polyline stroke="' +
        colors[i] +
        '" stroke-width="3" fill="none" points="' +
        f.samples.map((s) => x(s.t) + ',' + y(s.v[i]!)).join(' ') +
        '"/>',
    )
    .join('');
  const rows = [0, 25, 50, 75, 100]
    .map(
      (v) =>
        '<path stroke="#dce4ef" d="M48 ' +
        y(v) +
        'h456"/><text x="40" y="' +
        (y(v) + 4) +
        '" text-anchor="end">' +
        v +
        ' L</text>',
    )
    .join('');
  const times = Array.from(
    { length: 5 },
    (_, i) =>
      '<text x="' +
      x((i * f.l.seconds) / 4) +
      '" y="226" text-anchor="middle">' +
      Number(((i * f.l.seconds) / 4).toFixed(2)) +
      ' s</text>',
  ).join('');
  const values = f.s.litres
    .map((v, i) => '<span style="color:' + colors[i] + '">Bacino ' + labels[i] + ' · ' + v + ' L</span>')
    .join(' &nbsp; ');
  const amount = f.s.litres.reduce((a, b) => a + b, 0);
  return (
    '<h3>Volume nei bacini nel tempo</h3><strong>' +
    values +
    '</strong><svg viewBox="0 0 540 240" width="100%" role="img" aria-label="Volume in litri nel tempo per ogni bacino" style="font:12px system-ui;fill:#445673">' +
    rows +
    times +
    lines +
    '</svg><p>Un tratto ripido indica che il volume cambia rapidamente. Se il grafico scende, l’acqua sta uscendo dal bacino.</p>' +
    '<h3>Portata media netta</h3><p>' +
    amount +
    ' L ÷ ' +
    f.l.seconds +
    ' s = <b>' +
    (amount / f.l.seconds).toFixed(2) +
    ' L/s</b> nei bacini, contando anche il ritardo.</p>' +
    '<h3>Dove sono i 100 litri?</h3><p>' +
    f.s.tank +
    ' L nel serbatoio + ' +
    f.s.channels +
    ' L nei canali + ' +
    amount +
    ' L nei bacini + ' +
    f.s.lost +
    ' L nelle zone di scarico = <b>100 L</b>.</p>' +
    '<h3>Come fa il computer?</h3><p>Il campo è diviso in 36 × 36 celle. Il motore segue 400 particelle da 0,25 L. Ogni 1/' +
    rate +
    ' di secondo calcola come gravità, pressione e ostacoli ne modificano il moto. Attiva “Griglia e flusso” per vedere gli spostamenti di alcune particelle.</p>'
  );
}
