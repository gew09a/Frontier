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

export function flowOf(line: RiverLine): Flow {
  const p = line.points, xs: number[] = [], zs: number[] = [], from: number[] = [], part: number[] = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[i]!, b = p[i + 1]!, o = p[Math.max(0, i - 1)]!, c = p[Math.min(p.length - 1, i + 2)]!, n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / STEP));
    for (let k = 0; k < n; k++) { const t = k / n; xs.push(bend(o.x, a.x, b.x, c.x, t)); zs.push(bend(o.z, a.z, b.z, c.z, t)); from.push(i); part.push(t); }
  }
  const end = p[p.length - 1]!; xs.push(end.x); zs.push(end.z); from.push(p.length - 2); part.push(1);
  const n = xs.length, make = (): Float32Array => new Float32Array(n), f = { line, n, len: 0, x: Float32Array.from(xs), z: Float32Array.from(zs), dx: make(), dz: make(), level: make(), half: make(), left: make(), right: make(), crust: make(), bank: make(), at: make(), run: make(), fall: make() };
  for (let i = 0; i < n; i++) {
    const a = p[from[i]!]!, b = p[from[i]! + 1]!, t = part[i]!, on = (u: number, v: number): number => u + (v - u) * t;
    f.level[i] = on(a.level, b.level); f.half[i] = on(a.half, b.half); f.left[i] = on(a.bedL, b.bedL); f.right[i] = on(a.bedR, b.bedR); f.crust[i] = on(a.crust, b.crust); f.bank[i] = on(a.bank, b.bank);
    const h = Math.max(0, i - 1), j = Math.min(n - 1, i + 1), dx = f.x[j]! - f.x[h]!, dz = f.z[j]! - f.z[h]!, l = Math.hypot(dx, dz) || 1;
    f.dx[i] = dx / l; f.dz[i] = dz / l;
  }
  for (let i = 0; i < n; i++) { const h = Math.max(0, i - 1), j = Math.min(n - 1, i + 1), l = Math.hypot(f.x[j]! - f.x[h]!, f.z[j]! - f.z[h]!) || 1; f.fall[i] = Math.max(0, (f.level[h]! - f.level[j]!) / l); }
  for (let i = 1; i < n; i++) { const d = Math.hypot(f.x[i]! - f.x[i - 1]!, f.z[i]! - f.z[i - 1]!); f.at[i] = f.at[i - 1]! + d; f.run[i] = f.run[i - 1]! + Math.hypot(d, f.level[i]! - f.level[i - 1]!) / haste((f.fall[i]! + f.fall[i - 1]!) / 2); }
  f.len = f.at[n - 1]!;
  return f;
}
/** Through b and c, bent as a and d ask for it, and no further than half way. */
function bend(a: number, b: number, c: number, d: number, t: number): number { const m = (c - a) * 0.5, q = (d - b) * 0.5, u = t * t, v = u * t; return b * (2 * v - 3 * u + 1) + m * (v - 2 * u + t) + c * (3 * u - 2 * v) + q * (v - u); }

/**
 * Where the ground really comes up through the surface, metres from the middle to the left and to the right of every row. `half` only says how
 * far it can get; between the two the bank swings in and out. Smoothed a little along the stream: one stone does not make a bay.
 */
export function shoresOf(f: Flow, height: (x: number, z: number) => number): { left: Float32Array; right: Float32Array } {
  const side = (s: number): Float32Array => {
    const raw = new Float32Array(f.n), out = new Float32Array(f.n);
    // Every second row is asked, the ones between lie between.
    for (let i = 0; i < f.n; i++) { if (i & 1 && i + 1 < f.n) continue; const most = f.half[i]! + 1.5, ox = -f.dz[i]! * s, oz = f.dx[i]! * s; let d = Math.min(1, most); while (d < most && height(f.x[i]! + ox * d, f.z[i]! + oz * d) < f.level[i]!) d += 1; raw[i] = Math.min(d, most); }
    for (let i = 1; i + 1 < f.n; i += 2) raw[i] = (raw[i - 1]! + raw[i + 1]!) / 2;
    for (let i = 0; i < f.n; i++) { const a = raw[Math.max(0, i - 1)]!, b = raw[i]!, c = raw[Math.min(f.n - 1, i + 1)]!; out[i] = Math.max(b, (a + 2 * b + c) / 4); }
    return out;
  };
  return { left: side(-1), right: side(1) };
}

/** A stretch counts as a fall from this slope and this drop on, metres. The grid leaves out what is between two such points (build.ts). */
export const FALL = { slope: 0.8, drop: 1.6 } as const;
export const falling = (a: RiverLine['points'][number], b: RiverLine['points'][number]): boolean => { const d = a.level - b.level; return d > FALL.drop && d > FALL.slope * Math.hypot(b.x - a.x, b.z - a.z); };
