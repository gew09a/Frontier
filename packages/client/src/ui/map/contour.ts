import type { P } from './geometry.ts';

/** Where a line crosses the side between two corners, as a share of its length. */
const cross = (a: number, b: number, level: number): number => (b === a ? 0.5 : Math.max(0, Math.min(1, (level - a) / (b - a))));

/** Pairs of sides (top, right, bottom, left) for each pattern of corners inside, with the inside at the left hand. */
const PAIRS: readonly (readonly (readonly [from: number, to: number])[])[] = [
  [], [[3, 0]], [[0, 1]], [[3, 1]], [[1, 2]], [], [[0, 2]], [[3, 2]], [[2, 3]], [[2, 0]], [], [[2, 1]], [[1, 3]], [[1, 0]], [[0, 3]], [],
];

/**
 * The closed lines around everything above `level` on a grid of cols × rows values, in grid units
 * (marching squares). Beyond the grid counts as outside, so every line closes.
 */
export function contours(cols: number, rows: number, value: (i: number, j: number) => number, level: number): P[][] {
  const at = (i: number, j: number) => (i < 0 || j < 0 || i >= cols || j >= rows ? -1e9 : value(i, j));
  const next = new Map<string, { to: string; p: P }>();
  for (let j = -1; j < rows; j++) for (let i = -1; i < cols; i++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1);
    const k = (a > level ? 1 : 0) | (b > level ? 2 : 0) | (c > level ? 4 : 0) | (d > level ? 8 : 0);
    if (k === 0 || k === 15) continue;
    const mid = a + b + c + d > level * 4;
    const pairs = k === 5 ? (mid ? [[3, 2], [1, 0]] : [[3, 0], [1, 2]]) : k === 10 ? (mid ? [[0, 3], [2, 1]] : [[0, 1], [2, 3]]) : PAIRS[k]!;
    // Sides are shared with the neighbour, so both must call them by the same name.
    const key = [`h${i},${j}`, `v${i + 1},${j}`, `h${i},${j + 1}`, `v${i},${j}`];
    const point = [() => ({ x: i + cross(a, b, level), y: j }), () => ({ x: i + 1, y: j + cross(b, c, level) }), () => ({ x: i + cross(d, c, level), y: j + 1 }), () => ({ x: i, y: j + cross(a, d, level) })];
    for (const [from, to] of pairs) next.set(key[from!]!, { to: key[to!]!, p: point[from!]!() });
  }
  const out: P[][] = [];
  while (next.size > 0) {
    const loop: P[] = [];
    let k = next.keys().next().value as string;
    for (let s = next.get(k); s; s = next.get(k)) { next.delete(k); loop.push(s.p); k = s.to; }
    if (loop.length > 2) out.push(loop);
  }
  return out;
}

/** Size of the ground inside a loop. */
export const areaOf = (loop: readonly P[]): number => { let s = 0; loop.forEach((p, i) => { const q = loop[(i + 1) % loop.length]!; s += p.x * q.y - q.x * p.y; }); return Math.abs(s) / 2; };

const f = (v: number): string => (Math.round(v * 10) / 10).toString();
/** Smooth closed line through all points (Catmull-Rom as cubic Béziers). */
export function smoothLoop(pts: readonly P[]): string {
  const n = pts.length, at = (i: number) => pts[((i % n) + n) % n]!;
  let d = `M${f(at(0).x)} ${f(at(0).y)}`;
  for (let i = 0; i < n; i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2);
    d += `C${f(b.x + (c.x - a.x) / 6)} ${f(b.y + (c.y - a.y) / 6)} ${f(c.x - (e.x - b.x) / 6)} ${f(c.y - (e.y - b.y) / 6)} ${f(c.x)} ${f(c.y)}`;
  }
  return `${d}z`;
}
