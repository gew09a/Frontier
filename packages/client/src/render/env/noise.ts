/** Small deterministic value noise. Terrain colour, density masks and hills all sample this. */
const hash = (x: number, y: number): number => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export function noise2(x: number, y: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const fbm = (x: number, y: number): number => noise2(x, y) * 0.55 + noise2(x * 2.1 + 7, y * 2.1 - 3) * 0.3 + noise2(x * 4.3 - 11, y * 4.3 + 5) * 0.15;
export const jitter = (x: number, y: number, k: number): number => hash(Math.round(x * 97) + k * 7919, Math.round(y * 89) - k * 104729) - 0.5;
export const smoothstep = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Distance to a polyline of [x, z] points. */
export function pathDistance(path: readonly (readonly [number, number])[], x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i + 1 < path.length; i++) {
    const [ax, az] = path[i]!, [bx, bz] = path[i + 1]!, dx = bx - ax, dz = bz - az;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

/** Length of (x, z). Math.hypot allocates on every call, so anything that runs per frame uses this. */
export const dist = (x: number, z: number): number => Math.sqrt(x * x + z * z);
