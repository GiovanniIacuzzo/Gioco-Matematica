import { axes, contains, faceOpening } from "./geometry.mjs";

const epsilon = 1e-10;

function cut(polygon, signed) {
  const part = [];
  for (let i = 0; i < polygon.length; i += 1) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length];
    const av = signed(a), bv = signed(b);
    if (av <= epsilon) part.push(a);
    if ((av < -epsilon && bv > epsilon) || (av > epsilon && bv < -epsilon)) {
      const t = av / (av - bv);
      part.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
    }
  }
  return part;
}

export function fittedMesh(nx, ny, log, width = 4, height = 2) {
  const nodes = [];
  const triangles = [];
  const lookup = new Map();
  function index(vertex) {
    const key = vertex.map((value) => Math.round(value / epsilon)).join("/");
    if (!lookup.has(key)) {
      lookup.set(key, nodes.length);
      nodes.push(vertex);
    }
    return lookup.get(key);
  }

  const planes = log ? axes(log.angle).flatMap(([x, y], i) => {
    const half = (i === 0 ? log.length : log.width) / 2;
    return [-1, 1].map((sign) => ([u, v]) => sign * ((u - log.x) * x + (v - log.y) * y) - half);
  }) : [];
  function emit(triangle) {
    let pieces = [triangle];
    for (const plane of planes) {
      pieces = pieces.flatMap((polygon) => {
        if (!polygon.some((p) => plane(p) < -epsilon) || !polygon.some((p) => plane(p) > epsilon)) return [polygon];
        return [cut(polygon, plane), cut(polygon, (p) => -plane(p))].filter((part) => part.length >= 3);
      });
    }
    for (const piece of pieces) {
      const [x, y] = piece.reduce(([a, b], [c, d]) => [a + c / piece.length, b + d / piece.length], [0, 0]);
      if (log && contains(log, x, y)) continue;
      for (let j = 1; j < piece.length - 1; j += 1) {
        const [a, b, c] = [piece[0], piece[j], piece[j + 1]];
        const determinant = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
        if (determinant > epsilon) triangles.push([index(a), index(b), index(c)]);
      }
    }
  }

  for (let j = 0; j < ny; j += 1) {
    for (let i = 0; i < nx; i += 1) {
      const a = [i * width / nx, j * height / ny];
      const b = [(i + 1) * width / nx, a[1]];
      const c = [b[0], (j + 1) * height / ny];
      const d = [a[0], c[1]];
      emit([a, b, c]);
      emit([a, c, d]);
    }
  }
  return { nodes, triangles, width, height };
}

function dot(a, b) {
  return a.reduce((sum, value, i) => sum + value * b[i], 0);
}

function solve(rows, rhs) {
  const x = new Float64Array(rhs.length);
  const r = rhs.slice();
  const preconditioned = r.map((value, i) => value / rows[i].get(i));
  const direction = preconditioned.slice();
  let residual = dot(r, preconditioned);
  const target = 1e-10 * Math.max(1, Math.sqrt(dot(rhs, rhs)));
  let iterations = 0;
  while (Math.sqrt(dot(r, r)) > target && iterations < rhs.length * 3) {
    const product = Float64Array.from(rows, (row) => {
      let sum = 0;
      for (const [j, value] of row) sum += value * direction[j];
      return sum;
    });
    const alpha = residual / dot(direction, product);
    for (let i = 0; i < x.length; i += 1) {
      x[i] += alpha * direction[i];
      r[i] -= alpha * product[i];
      preconditioned[i] = r[i] / rows[i].get(i);
    }
    const next = dot(r, preconditioned);
    for (let i = 0; i < x.length; i += 1) direction[i] = preconditioned[i] + next / residual * direction[i];
    residual = next;
    iterations += 1;
  }
  return { x, residual: Math.sqrt(dot(r, r)), iterations };
}

export function finiteElements(mesh, { left = 1, right = 0, conductivity = 1 } = {}) {
  const { nodes, triangles, width } = mesh;
  const evaluate = (boundary, y) => typeof boundary === "function" ? boundary(y) : boundary;
  const boundary = nodes.map(([x, y]) => x < epsilon ? evaluate(left, y)
    : x > width - epsilon ? evaluate(right, y) : null);
  const index = new Int32Array(nodes.length).fill(-1);
  let count = 0;
  boundary.forEach((value, i) => { if (value === null) index[i] = count++; });
  const matrix = Array.from({ length: count }, () => new Map());
  const rhs = new Float64Array(count);
  let area = 0;
  for (const ids of triangles) {
    const [[ax, ay], [bx, by], [cx, cy]] = ids.map((i) => nodes[i]);
    const double = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    area += double / 2;
    const gx = [by - cy, cy - ay, ay - by];
    const gy = [cx - bx, ax - cx, bx - ax];
    for (let i = 0; i < 3; i += 1) {
      const row = index[ids[i]];
      if (row < 0) continue;
      for (let j = 0; j < 3; j += 1) {
        const value = conductivity * (gx[i] * gx[j] + gy[i] * gy[j]) / (2 * double);
        const col = index[ids[j]];
        if (col < 0) rhs[row] -= value * boundary[ids[j]];
        else matrix[row].set(col, (matrix[row].get(col) ?? 0) + value);
      }
    }
  }
  const { x, residual, iterations } = solve(matrix, rhs);
  return { ...mesh, area, residual, iterations,
    values: Float64Array.from(nodes, (_, i) => index[i] < 0 ? boundary[i] : x[index[i]]) };
}

export function finiteDifferences(nx, ny, log, { width = 4, height = 2 } = {}) {
  const dx = width / nx, dy = height / ny;
  const nodes = Array.from({ length: (nx + 1) * (ny + 1) }, (_, i) => [(i % (nx + 1)) * dx, Math.floor(i / (nx + 1)) * dy]);
  const solid = nodes.map(([x, y]) => Boolean(log && contains(log, x, y)));
  const index = new Int32Array(nodes.length).fill(-1);
  let count = 0;
  nodes.forEach(([x], i) => { if (!solid[i] && x > epsilon && x < width - epsilon) index[i] = count++; });
  const matrix = Array.from({ length: count }, () => new Map());
  const rhs = new Float64Array(count);
  for (const [i, row] of index.entries()) {
    if (row < 0) continue;
    const y = Math.floor(i / (nx + 1));
    const neighbors = [[i - 1, 1 / dx ** 2], [i + 1, 1 / dx ** 2]];
    if (y > 0) neighbors.push([i - nx - 1, 1 / dy ** 2]);
    if (y < ny) neighbors.push([i + nx + 1, 1 / dy ** 2]);
    let diagonal = 0;
    for (const [j, weight] of neighbors) {
      if (solid[j]) continue;
      diagonal += weight;
      if (index[j] < 0) rhs[row] += nodes[j][0] === 0 ? weight : 0;
      else matrix[row].set(index[j], -weight);
    }
    matrix[row].set(row, diagonal);
  }
  const { x, residual, iterations } = solve(matrix, rhs);
  return { nx, ny, width, height, nodes, solid, residual, iterations,
    values: Float64Array.from(nodes, ([px], i) => solid[i] ? NaN : index[i] < 0 ? (px === 0 ? 1 : 0) : x[index[i]]) };
}

export function stationaryVolumes(nx, ny, log, { width = 4, height = 2 } = {}) {
  const dx = width / nx, dy = height / ny;
  const nodes = Array.from({ length: nx * ny }, (_, i) => [(i % nx + 0.5) * dx, (Math.floor(i / nx) + 0.5) * dy]);
  const solid = nodes.map(([x, y]) => Boolean(log && contains(log, x, y)));
  const index = new Int32Array(nodes.length).fill(-1);
  let count = 0;
  solid.forEach((value, i) => { if (!value) index[i] = count++; });
  const matrix = Array.from({ length: count }, () => new Map());
  const rhs = new Float64Array(count);
  const logs = log ? [log] : [];
  function connect(i, j, x, y, fx, fy, weight) {
    if (solid[i] || solid[j]) return;
    const a = index[i], b = index[j];
    const g = weight * faceOpening(logs, { x, y, dx: fx, dy: fy });
    if (g <= epsilon) return;
    matrix[a].set(a, (matrix[a].get(a) ?? 0) + g);
    matrix[b].set(b, (matrix[b].get(b) ?? 0) + g);
    matrix[a].set(b, -g);
    matrix[b].set(a, -g);
  }
  for (const [i, row] of index.entries()) {
    if (row < 0) continue;
    const col = i % nx, line = Math.floor(i / nx);
    const x = col * dx, y = line * dy;
    if (col + 1 < nx) connect(i, i + 1, x + dx, y, 0, dy, dy / dx);
    if (line + 1 < ny) connect(i, i + nx, x, y + dy, dx, 0, dx / dy);
    if (col === 0 || col === nx - 1) {
      const wall = 2 * dy / dx;
      matrix[row].set(row, (matrix[row].get(row) ?? 0) + wall);
      if (col === 0) rhs[row] += wall;
    }
  }
  const { x, residual, iterations } = solve(matrix, rhs);
  return { nx, ny, width, height, nodes, solid, residual, iterations,
    values: Float64Array.from(nodes, (_, i) => solid[i] ? NaN : x[index[i]]) };
}

export function harmonicCase(nx) {
  const width = 4, height = 2, k = Math.PI / height;
  const exact = (x, y) => Math.cos(k * y) * Math.sinh(k * (width - x)) / Math.sinh(k * width);
  const mesh = finiteElements(fittedMesh(nx, nx / 2, null, width, height), { left: (y) => exact(0, y) });
  const norm = mesh.triangles.reduce((sum, ids) => {
    const [[ax, ay], [bx, by], [cx, cy]] = ids.map((i) => mesh.nodes[i]);
    const area = 0.5 * ((bx - ax) * (cy - ay) - (cx - ax) * (by - ay));
    const mx = (ax + bx + cx) / 3, my = (ay + by + cy) / 3;
    const discrete = ids.reduce((value, i) => value + mesh.values[i] / 3, 0);
    return sum + area * (discrete - exact(mx, my)) ** 2;
  }, 0);
  return { error: Math.sqrt(norm), residual: mesh.residual };
}
