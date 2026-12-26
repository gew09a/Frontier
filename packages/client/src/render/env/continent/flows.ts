import type { RiverLine } from '@frontier/shared';

/**
 * A line of water or lava as whoever draws it wants it: rows close enough together to go round a bend, each with how far it is
 * from both ends, how wide it lies, how steep it runs and how far the pattern on it has been carried by then.
 */
export interface Flow {
  readonly line: RiverLine; readonly n: number; readonly len: number;
  readonly x: Float32Array; readonly z: Float32Array;
  /** Which way it runs. */
  readonly dx: Float32Array; readonly dz: Float32Array;
  readonly level: Float32Array; readonly half: Float32Array;
  /** Middle to the top of the bank, looking downstream. */
  readonly left: Float32Array; readonly right: Float32Array;
  readonly crust: Float32Array; readonly bank: Float32Array;
  /** Metres from the head. */
  readonly at: Float32Array;
  /** The same as time: what runs twice as fast covers half of it. A pattern in it is drawn out where it is steep and torn off nowhere. */
  readonly run: Float32Array;
  /** Rise over run. */
  readonly fall: Float32Array;
}
/** Metres between two rows, about. */
const STEP = 4;
/** How much faster something runs down a slope than on the flat. */
export const haste = (fall: number): number => 1 + 2.4 * Math.min(1, fall);

/** What the land says of a point besides, where it says it. */
type Told = RiverLine['points'][number] & { bedL?: number; bedR?: number; crust?: number; bank?: number };
export function flowOf(line: RiverLine): Flow {
  const p: readonly Told[] = line.points, xs: number[] = [], zs: number[] = [], from: number[] = [], part: number[] = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[i]!, b = p[i + 1]!, o = p[Math.max(0, i - 1)]!, c = p[Math.min(p.length - 1, i + 2)]!, n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / STEP));
    for (let k = 0; k < n; k++) { const t = k / n; xs.push(bend(o.x, a.x, b.x, c.x, t)); zs.push(bend(o.z, a.z, b.z, c.z, t)); from.push(i); part.push(t); }
  }
  const end = p[p.length - 1]!; xs.push(end.x); zs.push(end.z); from.push(p.length - 2); part.push(1);
  const n = xs.length, make = (): Float32Array => new Float32Array(n), f = { line, n, len: 0, x: Float32Array.from(xs), z: Float32Array.from(zs), dx: make(), dz: make(), level: make(), half: make(), left: make(), right: make(), crust: make(), bank: make(), at: make(), run: make(), fall: make() };
  for (let i = 0; i < n; i++) {
    const a = p[from[i]!]!, b = p[from[i]! + 1]!, t = part[i]!, on = (u: number, v: number): number => u + (v - u) * t;
    f.level[i] = on(a.level, b.level); f.half[i] = on(a.half, b.half); f.left[i] = on(a.bedL ?? a.half + 4, b.bedL ?? b.half + 4); f.right[i] = on(a.bedR ?? a.half + 4, b.bedR ?? b.half + 4); f.crust[i] = on(a.crust ?? -1, b.crust ?? -1); f.bank[i] = on(a.bank ?? 0.5, b.bank ?? 0.5);
    const h = Math.max(0, i - 1), j = Math.min(n - 1, i + 1), dx = f.x[j]! - f.x[h]!, dz = f.z[j]! - f.z[h]!, l = Math.hypot(dx, dz) || 1;
    f.dx[i] = dx / l; f.dz[i] = dz / l;
  }
  for (let i = 0; i < n; i++) { const h = Math.max(0, i - 1), j = Math.min(n - 1, i + 1), l = Math.hypot(f.x[j]! - f.x[h]!, f.z[j]! - f.z[h]!) || 1; f.fall[i] = Math.max(0, (f.level[h]! - f.level[j]!) / l); }
  for (let i = 1; i < n; i++) { const d = Math.hypot(f.x[i]! - f.x[i - 1]!, f.z[i]! - f.z[i - 1]!); f.at[i] = f.at[i - 1]! + d; f.run[i] = f.run[i - 1]! + d / haste((f.fall[i]! + f.fall[i - 1]!) / 2); }
  f.len = f.at[n - 1]!;
  // A skin forms with the way it has come, and tears where it falls.
  for (let i = 0; i < n; i++) if (f.crust[i]! < 0) f.crust[i] = Math.max(0, Math.min(1, 0.15 + 0.7 * Math.min(1, f.at[i]! / 1400) - 1.6 * f.fall[i]!));
  return f;
}
/** Through b and c, bent as a and d ask for it, and no further than half way. */
function bend(a: number, b: number, c: number, d: number, t: number): number { const m = (c - a) * 0.5, q = (d - b) * 0.5, u = t * t, v = u * t; return b * (2 * v - 3 * u + 1) + m * (v - 2 * u + t) + c * (3 * u - 2 * v) + q * (v - u); }
