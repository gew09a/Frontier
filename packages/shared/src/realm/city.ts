import type { Site } from '../continent/api.ts';
import type { StructureKind } from '../frontier/layout.ts';
import type { Rng } from '../rng.ts';
import type { Street } from './boxes.ts';
import { dry, unevenness, type Spot } from './ground.ts';

/**
 * What makes a city of a big town. Nobody has drawn it: some way off the great square, in the gaps the roads leave,
 * smaller squares have come about, crooked streets go from one to the next and out to the roads, and alleys
 * lead off those and end in a yard. No ring road, no spokes.
 */
export interface CityPlan { streets: Street[]; quarters: Spot[] }
const TAU = Math.PI * 2;
const far = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.z - b.z);

/** From one place to another with a bend in it, a point about every two metres. */
function crooked(a: Spot, b: Spot, rng: Rng): Spot[] {
  const l = far(a, b), side = rng() < 0.5 ? -1 : 1, k1 = l * (0.06 + rng() * 0.13) * side, k2 = l * (rng() - 0.5) * 0.16, ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, n = Math.max(2, Math.round(l / 2)), out: Spot[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, off = k1 * Math.sin(t * Math.PI) + k2 * Math.sin(t * TAU); out.push({ x: a.x + ux * l * t - uz * off, z: a.z + uz * l * t + ux * off }); }
  return out;
}

export function cityStreets(site: Site, r: number, open: number, roads: readonly Street[], rng: Rng): CityPlan {
  const streets: Street[] = [], quarters: Spot[] = [], at = (a: number, d: number): Spot => ({ x: site.x + Math.sin(a) * d, z: site.z + Math.cos(a) * d });
  /** What would lie in a river is left out: a street has two ends there. */
  const lay = (points: readonly Spot[], half: number): void => {
    let run: Spot[] = [];
    const flush = (): void => { if (run.length > 5) streets.push({ points: run, half, own: true, inner: true }); run = []; };
    for (const p of points) if (dry(p.x, p.z)) run.push(p); else flush();
    flush();
  };

  // ── Where the roads leave, and the squares in the gaps between them ──
  const same = (a: number, b: number): number => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const ways: { a: number; road: Street }[] = [];
  for (const road of roads) for (const p of road.points) if (Math.abs(far(p, site) - r * 0.6) < 1.6) { const a = Math.atan2(p.x - site.x, p.z - site.z); if (!ways.some((w) => same(w.a, a) < 0.3)) ways.push({ a, road }); }
  const taken = ways.length ? ways.map((w) => w.a) : [site.yaw];
  const wanted = ways.length > 3 ? 4 : 3;
  for (let n = 0; n < 12 && quarters.length < wanted; n++) {
    const s = taken.map((a) => (a + TAU * 2) % TAU).sort((a, b) => a - b);
    let from = 0, wide = 0;
    s.forEach((a, i) => { const gap = (i + 1 < s.length ? s[i + 1]! : s[0]! + TAU) - a; if (gap > wide) { wide = gap; from = a; } });
    const a = from + wide * (wide > 3 ? 0.3 + rng() * 0.12 : 0.42 + rng() * 0.16);
    taken.push(a);
    // The flattest spot out that way, some near, some far.
    let best: Spot | null = null, worst = Infinity;
    for (let i = 0; i < 9; i++) { const q = at(a + (rng() - 0.5) * 0.24, r * (0.4 + rng() * 0.32)), w = unevenness(q.x, q.z, 7); if (dry(q.x, q.z) && w < 2.4 && w + rng() * 0.8 < worst && !roads.some((o) => o.points.some((p) => far(p, q) < 17)) && !quarters.some((o) => far(o, q) < 34)) { best = q; worst = w; } }
    if (best) quarters.push(best);
  }

  // ── Streets: to the great square, and round to whatever comes next, at whatever distance it happens to be ──
  const angle = (p: Spot): number => Math.atan2(p.x - site.x, p.z - site.z), stops = [...quarters.map((q) => ({ a: angle(q), q, road: null as Street | null })), ...ways.map((w) => ({ a: w.a, q: null as Spot | null, road: w.road }))].sort((x, y) => x.a - y.a);
  for (const q of quarters) { const a = angle(q), start = at(a, open * 0.85); lay(crooked(start, q, rng), 2.1); }
  stops.forEach((s, i) => {
    const t = stops[(i + 1) % stops.length]!;
    if (s === t || (!s.q && !t.q)) return;
    /** Where on a road to come out: somewhere between the square and the gate, a little further out or in than the last one. */
    const end = (x: typeof s, other: Spot): Spot | null => {
      if (x.q) return x.q;
      const d = Math.min(r * 0.72, Math.max(open + 12, far(other, site) * (0.55 + rng() * 0.75)));
      return x.road!.points.filter((p) => same(Math.atan2(p.x - site.x, p.z - site.z), x.a) < 0.8).reduce<Spot | null>((m, p) => (m && Math.abs(far(m, site) - d) <= Math.abs(far(p, site) - d) ? m : p), null);
    };
    const a = end(s, (s.q ?? t.q)!), b = end(t, (t.q ?? s.q)!);
    if (a && b && far(a, b) > 12 && far(a, b) < r * 1.5) lay(crooked(a, b, rng), 1.8);
  });

  // ── Alleys, each with a yard at its end ──
  const near = (p: Spot, but: Street): number => [...roads, ...streets].reduce((m, s) => (s === but ? m : s.points.reduce((n, q) => Math.min(n, far(p, q)), m)), 99);
  for (const s of [...roads, ...streets]) for (let i = 9 + Math.floor(rng() * 5), side = rng() < 0.5 ? -1 : 1; i < s.points.length - 6; i += 10 + Math.floor(rng() * 8), side = -side) {
    const p = s.points[i]!, q = s.points[i + 1]!, d = far(p, site);
    if (d < open + 8 || d > r * 0.86) continue;
    const a = Math.atan2(q.x - p.x, q.z - p.z) + (Math.PI / 2 + (rng() - 0.5) * 0.7) * side, len = 17 + rng() * 15, e = { x: p.x + Math.sin(a) * len, z: p.z + Math.cos(a) * len }, half = { x: (p.x + e.x) / 2, z: (p.z + e.z) / 2 };
    if (far(e, site) > r * 0.92 || far(e, site) < open + 10 || !dry(e.x, e.z) || unevenness(e.x, e.z, 4) > 2.4 || near(e, s) < 13 || near(half, s) < 11) continue;
    lay(crooked(p, e, rng), 1.4);
  }
  return { streets, quarters };
}

/** Roofs a city has at least: what the author names, and rows of houses along every street that is left. */
export const CITY_ROOFS = 92;
/** Mostly narrow ones wall to wall, as people build who pay for the street front. */
export const rowHouse = (rng: Rng): StructureKind => { const d = rng(); return d < 0.68 ? 'townhouse' : d < 0.93 ? 'cottage' : 'longhouse'; };
