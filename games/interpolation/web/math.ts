export type Point = [number, number];
export type Method = 'poly' | 'spline' | 'line';
export const methods: Record<Method, string> = {
  poly: 'Polinomio globale',
  spline: 'Spline cubica naturale',
  line: 'Segmenti',
};
export type Fn = (x: number) => number;
export const sorted = (nodes: Point[]) => nodes.slice().sort((a, b) => a[0] - b[0]);
export function interpolate(nodes: Point[], method: Method): Fn {
  const p = sorted(nodes),
    n = p.length;
  if (n > 6001) throw Error('Superata la risoluzione della pista. Riduci il numero di nodi.');
  if (n < 2) throw Error('Servono almeno due punti.');
  if (p.some(([x, y], i) => !Number.isFinite(x + y) || (i > 0 && x - p[i - 1]![0] < 1e-8)))
    throw Error('Ogni punto deve avere una x diversa.');
  const X = p.map((t) => t[0]),
    Y = p.map((t) => t[1]);
  if (method === 'poly') {
    // Barycentric weights in log space with a common normalization.
    const logs = X.map((a) => -X.reduce((s, b) => (a === b ? s : s + Math.log(Math.abs(a - b))), 0));
    const top = Math.max(...logs),
      w = logs.map((l, i) => (i % 2 ? -1 : 1) * Math.exp(l - top));
    return (x) => {
      let num = 0,
        den = 0,
        scale = 0;
      for (let i = 0; i < n; i++) {
        const d = x - X[i]!;
        if (Math.abs(d) < 1e-12) return Y[i]!;
        const t = w[i]! / d;
        num += t * Y[i]!;
        den += t;
        scale += Math.abs(t);
      }
      if (!Number.isFinite(num / den) || Math.abs(den) < 1e-11 * scale)
        throw Error('Interpolazione instabile. Distanzia i punti o cambia metodo.');
      return num / den;
    };
  }
  const h = X.slice(1).map((x, i) => x - X[i]!),
    m = Array<number>(n).fill(0);
  if (method === 'spline') {
    // Thomas elimination for M = second derivatives, M[0] = M[n-1] = 0.
    const u = [0];
    for (let i = 1; i < n - 1; i++) {
      const a = h[i - 1]!,
        b = h[i]!,
        diag = 2 * (a + b) - a * u[i - 1]!;
      u.push(b / diag);
      m[i] = (6 * ((Y[i + 1]! - Y[i]!) / b - (Y[i]! - Y[i - 1]!) / a) - a * m[i - 1]!) / diag;
    }
    for (let i = n - 2; i > 0; i--) m[i] = m[i]! - u[i]! * m[i + 1]!;
  }
  return (x) => {
    let i = 0,
      j = n - 1;
    while (j - i > 1) {
      const k = (i + j) >> 1;
      if (X[k]! <= x) i = k;
      else j = k;
    }
    const b = (x - X[i]!) / h[i]!,
      a = 1 - b;
    return a * Y[i]! + b * Y[j]! + (((a * a * a - a) * m[i]! + (b * b * b - b) * m[j]!) * h[i]! ** 2) / 6;
  };
}
export function sample(nodes: Point[], method: Method): Point[] {
  const p = sorted(nodes),
    f = interpolate(p, method);
  const out: Point[] = [p[0]!];
  function refine(a: Point, b: Point, depth: number) {
    const x = (a[0] + b[0]) / 2,
      y = f(x);
    if (!Number.isFinite(y) || Math.abs(y) > 500 || depth > 16 || out.length > 6000)
      throw Error('Oscillazioni troppo grandi. Riduci o ridistribuisci i punti.');
    if (b[0] - a[0] > 0.032 || Math.abs(y - (a[1] + b[1]) / 2) > 0.001 || Math.abs(b[1] - a[1]) > 0.16) {
      refine(a, [x, y], depth + 1);
      refine([x, y], b, depth + 1);
    } else out.push(b);
  }
  for (let i = 1; i < p.length; i++) refine(p[i - 1]!, p[i]!, 0);
  return out;
}
export function distribute(count: number, cheb: boolean, f: Fn): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1),
      x = cheb ? 5 - 5 * Math.cos(Math.PI * t) : 10 * t;
    return [x, f(x)];
  });
}
export function formula(p: Point[], method: Method) {
  if (p.length < 2) return 'Aggiungi due punti con ascisse diverse.';
  if (method !== 'poly')
    return (
      methods[method] +
      ' · ' +
      (p.length - 1) +
      ' intervalli. ' +
      (method === 'line'
        ? 'Ogni tratto collega due nodi.'
        : 'Le derivate prima e seconda sono continue nei nodi interni.')
    );
  const v = sorted(p);
  if (v.length > 9)
    return 'Grado massimo ' + (v.length - 1) + ' · forma baricentrica. I punti sono elencati sotto.';
  const c = v.map((a) => a[1]);
  for (let j = 1; j < v.length; j++)
    for (let i = v.length - 1; i >= j; i--) c[i] = (c[i]! - c[i - 1]!) / (v[i]![0] - v[i - j]![0]);
  let q = [c.at(-1)!];
  for (let i = c.length - 2; i >= 0; i--) {
    const old = q;
    q = Array.from(
      { length: old.length + 1 },
      (_, j) => (old[j - 1] ?? 0) - v[i]![0] * (old[j] ?? 0) + (j === 0 ? c[i]! : 0),
    );
  }
  return (
    'p(x) ≈ ' +
    (q
      .map((a, i) =>
        Math.abs(a) < 1e-10
          ? ''
          : (a < 0 ? '− ' : '+ ') +
            Number(Math.abs(a).toPrecision(5)) +
            (i ? (i === 1 ? 'x' : 'x^' + i) : ''),
      )
      .reverse()
      .filter(Boolean)
      .join(' ')
      .replace(/^\+ /, '') || '0')
  );
}
