import { Line, widthAt, type Street, type Town } from '@frontier/shared/town';

/**
 * Where a street climbs more than a cart can, people have laid steps: as deep as the hill lets them be, a hand's breadth and a half
 * high, between two rows of kerbstones. And where the ground breaks off there is no street at all: it goes on above. Asked of the
 * ground, not of the plan: nothing stands elsewhere because of it, and one stands as high on the steps as on any other stones.
 */
export interface Climb { street: Street; from: number; to: number; sheer: boolean }
/** Rise over run, over three metres: more than a cart wants, and more than anybody can climb. */
const STEEP = 0.3, SHEER = 1.25, OVER = 1.5;
/** As high as a step is, and as deep as one is at least and at most. */
const RISE = 0.17, DEEP = [0.25, 1.15] as const;

export function climbsOf(t: Pick<Town, 'streets'>, high: (x: number, z: number) => number): Climb[] {
  const out: Climb[] = [];
  for (const street of t.streets) {
    const { line } = street, n = Math.floor(line.length); if (n < 4) continue;
    const up = Array.from({ length: n + 1 }, (_, i) => { const a = line.on(Math.max(0, i - OVER)), b = line.on(Math.min(line.length, i + OVER)); return Math.abs(high(b.x, b.z) - high(a.x, a.z)) / Math.min(OVER * 2, Math.min(line.length, i + OVER) - Math.max(0, i - OVER)); });
    // A landing of three paces on the way up belongs to the stairs.
    const runs: [number, number][] = []; up.forEach((g, i) => { if (g <= STEEP) return; const l = runs[runs.length - 1]; if (l && i - l[1] <= 3) l[1] = i; else runs.push([i, i]); });
    for (const [a, b] of runs) {
      if (b - a < 2) continue;
      let from = Math.max(0, a - 0.5); const to = Math.min(line.length, b + 0.5);
      for (let i = a; i <= b; i++) { if (up[i]! <= SHEER) continue; let e = i; while (e < b && up[e + 1]! > SHEER) e++; if (e - i >= 2) { if (i - 1 - from > 1.5) out.push({ street, from, to: i - 1, sheer: false }); out.push({ street, from: Math.max(0, i - 1), to: Math.min(line.length, e + 1), sheer: true }); from = e + 1; } i = e; }
      if (to - from > 1.5) out.push({ street, from, to, sheer: false });
    }
  }
  return out;
}
/** Metres to the edge of these stairs, positive on them: what else is laid there ends at it. */
export function onClimb(c: Climb, gated: boolean): { x0: number; z0: number; x1: number; z1: number; in(x: number, z: number): number } {
  const l = c.street.line, pts = [l.on(c.from), ...l.points.filter((_, i) => l.at[i]! > c.from + 0.05 && l.at[i]! < c.to - 0.05), l.on(c.to)].map(({ x, z }) => ({ x, z })), own = new Line(pts), half = widthAt(c.street, (c.from + c.to) / 2, gated) + 0.5, a = own.on(0), b = own.on(own.length), r = half + 1;
  return {
    x0: Math.min(...pts.map((p) => p.x)) - r, z0: Math.min(...pts.map((p) => p.z)) - r, x1: Math.max(...pts.map((p) => p.x)) + r, z1: Math.max(...pts.map((p) => p.z)) + r,
    // Sideways as far as the kerbstones go, lengthwise from the first step to the last.
    in: (x, z) => Math.min(half - own.near({ x, z }).d, (x - a.x) * a.ux + (z - a.z) * a.uz, (b.x - x) * b.ux + (b.z - z) * b.uz),
  };
}
export interface Tread { a: number; b: number; half: number }
/** One step after the other, each as deep as the hill is steep there. */
export function treadsOf(c: Climb, high: (x: number, z: number) => number, gated: boolean): Tread[] {
  const out: Tread[] = [], l = c.street.line;
  for (let at = c.from; at < c.to - 0.05;) {
    const p = l.on(Math.max(0, at - 0.4)), q = l.on(Math.min(l.length, at + 0.8)), g = Math.abs(high(q.x, q.z) - high(p.x, p.z)) / 1.2, deep = Math.min(DEEP[1], Math.max(DEEP[0], (RISE + Math.max(0, g - 0.7) * 0.16) / Math.max(0.05, g))), end = c.to - at - deep < DEEP[0] ? c.to : at + deep;
    out.push({ a: at, b: end, half: widthAt(c.street, (at + end) / 2, gated) }); at = end;
  }
  return out;
}
