import type { Land } from '../../render/env/dungeon/world/land.ts';

/** Rough tools for laying out a trial scene by hand: ways and places with a height, everything else falls off beside them. A dungeon of the game has its ground from the shared data instead. */
export interface Way { line: readonly (readonly [x: number, z: number, y: number, half: number])[]; /** Metres down for each metre beside it. */ falls: number }
export const along = (w: Way, x: number, z: number): { d: number; y: number; t: number } => {
  let best = { d: Infinity, y: 0, t: 0 };
  for (let i = 0; i + 1 < w.line.length || i === 0; i++) {
    const a = w.line[i]!, b = w.line[i + 1] ?? a, dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l)) : 0, d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - (a[3] + (b[3] - a[3]) * t);
    if (d < best.d) best = { d, y: a[2] + (b[2] - a[2]) * t, t: i + t };
  }
  return best;
};
export const inPoly = (p: readonly (readonly [number, number])[], x: number, z: number): number => {
  let d = Infinity, on = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[j]!, [bx, bz] = p[i]!, dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t));
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) on = !on;
  }
  return on ? d : -d;
};
export function landOf(x0: number, z0: number, x1: number, z1: number, cell: number, bed: (x: number, z: number) => number, ways: readonly Way[], fields: readonly { shape: readonly (readonly [number, number])[]; y: (x: number, z: number) => number; falls: number }[]): Land {
  const cols = Math.round((x1 - x0) / cell) + 1, rows = Math.round((z1 - z0) / cell) + 1, h = new Float32Array(cols * rows), walk = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = x0 + i * cell, z = z0 + j * cell; let y = bed(x, z), w = -9;
    for (const q of ways) { const a = along(q, x, z); y = Math.max(y, a.y - Math.max(0, a.d) * q.falls); w = Math.max(w, -a.d); }
    for (const q of fields) { const d = inPoly(q.shape, x, z); y = Math.max(y, q.y(x, z) - Math.max(0, -d) * q.falls); w = Math.max(w, d); }
    h[j * cols + i] = y; walk[j * cols + i] = w;
  }
  return { x0, z0, cell, cols, rows, h, walk };
}
