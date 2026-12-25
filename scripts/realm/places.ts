import { arrivalsIn, contHeight, contRoads, planOf, regionAt, townOf, waterAt, wondersOf, type RegionId } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { plateOf } from '../../packages/shared/src/sense/tidy.ts';

/**
 * Where one stands to look at a place as somebody does who comes there: on its own track, ninety metres before the middle and forty,
 * and in the middle with a look back. One line for every picture, a name and what the preview page is asked for (places.sh takes them):
 * npx tsx scripts/realm/places.ts <region> [place ...]
 * With `from:<region>` instead of places: the first four hundred metres of the country behind every border with that one, at the road, looking on.
 */
installRealLand();
const [region, ...only] = process.argv.slice(2) as [RegionId, ...string[]], plan = planOf(region)!, G = 4, W = 20000, wonders = wondersOf(plan);
type P = { x: number; z: number };
const cell = (x: number, z: number): number => (Math.floor(x / G) + 5000) * W + Math.floor(z / G) + 5000, spot = (k: number): P => ({ x: (Math.floor(k / W) - 5000 + 0.5) * G, z: ((k % W) - 5000 + 0.5) * G });
const trod = new Set<number>(), road = new Set<number>(), mark = (into: Set<number>, x: number, z: number, r: number): void => { for (let i = -r; i <= r; i += G / 2) for (let k = -r; k <= r; k += G / 2) if (i * i + k * k <= r * r) into.add(cell(x + i, z + k)); };
const along = (l: readonly P[]): void => { for (let i = 1; i < l.length; i++) { const a = l[i - 1]!, b = l[i]!, n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 2)); for (let k = 0; k <= n; k++) mark(road, a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n, 3); } };
for (const r of contRoads()) if (r.points.some((p) => regionAt(p.x, p.z) === region)) along(r.points);
for (const l of plan.lanes) along(l);
for (const p of plan.places.values()) { const t = p.hub && townOf(p.hub); if (t) for (const s of t.streets) along(s.line.points); }
for (const w of plan.worn) mark(trod, w.x, w.z, Math.max(3, w.r));

/** From the middle to the nearest road over trodden ground; grass counts eight times. */
function wayOut(m: P): P[] {
  const cost = new Map<number, number>([[cell(m.x, m.z), 0]]), back = new Map<number, number>(), done = new Set<number>(), rows: number[][] = [[cell(m.x, m.z)]]; let end = -1;
  for (let c = 0; c < rows.length && end < 0 && c < 4000; c++) for (const k of rows[c] ?? []) { if (done.has(k)) continue; done.add(k); if (road.has(k)) { end = k; break; } for (const [n, s] of [[1, 2], [-1, 2], [W, 2], [-W, 2], [W + 1, 3], [W - 1, 3], [1 - W, 3], [-1 - W, 3]] as const) { const q = k + n, e = c + s * (trod.has(q) || road.has(q) ? 1 : 8); if (e < (cost.get(q) ?? Infinity)) { cost.set(q, e); back.set(q, k); (rows[e] ??= []).push(q); } } }
  const l: P[] = []; for (let k = end; k >= 0; k = back.get(k) ?? -1) l.push(spot(k)); return l.reverse();
}
/** Nobody looks out of a hedge or a rock: what stands here, and whether one stands in it. */
const plates = [...plan.structures, ...wonders.flatMap((w) => w.pieces)].map(plateOf), inside = (p: P): boolean => plates.some((q) => { const dx = p.x - q.cx, dz = p.z - q.cz; return Math.abs(dx * q.c - dz * q.n) < q.hx + 1.4 && Math.abs(dx * q.n + dz * q.c) < q.hz + 1.4; });
const at = (l: readonly P[], d: number): P => { let left = d; for (let i = 1; i < l.length; i++) { const a = l[i - 1]!, b = l[i]!, s = Math.hypot(b.x - a.x, b.z - a.z); if (s >= left) return { x: a.x + ((b.x - a.x) * left) / s, z: a.z + ((b.z - a.z) * left) / s }; left -= s; } return l.at(-1)!; };
const say = (name: string, p: P, to: P): void => { const deep = Math.max(0, (waterAt(p.x, p.z)?.level ?? -999) - contHeight(p.x, p.z)); console.log(`${name} mode=continent&x=${p.x.toFixed(1)}&z=${p.z.toFixed(1)}&yaw=${(((Math.atan2(to.x - p.x, to.z - p.z) * 180) / Math.PI + 360) % 360).toFixed(0)}&d=0&h=${(2.4 + deep).toFixed(1)}&pitch=-4&t=0.42&hero=0`); };
const from = only.find((o) => o.startsWith('from:'))?.slice(5);
if (from) {
  let n = 0; const seen: P[] = [];
  for (const a of arrivalsIn(region, [])) {
    if (a.from !== from || seen.some((q) => Math.hypot(q.x - a.pts[0]!.x, q.z - a.pts[0]!.z) < 120)) continue; seen.push(a.pts[0]!); n++;
    // An arrival knows two hundred metres. From there on along the same road, away from the border.
    const l = [...a.pts], r = contRoads().map((q) => q.points as readonly P[]).reduce((b, q) => { const d = Math.min(...q.map((c) => Math.hypot(c.x - l.at(-1)!.x, c.z - l.at(-1)!.z))); return d < b.d ? { d, q } : b; }, { d: Infinity, q: [] as readonly P[] }).q;
    const near = (p: P): number => r.reduce((b, c, i) => (Math.hypot(c.x - p.x, c.z - p.z) < Math.hypot(r[b]!.x - p.x, r[b]!.z - p.z) ? i : b), 0), i0 = near(l[0]!), i1 = near(l.at(-1)!), d = Math.sign(i1 - i0); if (d) for (let i = i1 + d, m = 0; r[i] && m < 230 && regionAt(r[i]!.x, r[i]!.z) === region; i += d) { m += Math.hypot(r[i]!.x - l.at(-1)!.x, r[i]!.z - l.at(-1)!.z); l.push(r[i]!); }
    for (const [k, m] of [6, 70, 140, 215, 290, 370].entries()) say(`${region}_${n}${'abcdef'[k]}`, at(l, m), at(l, m + 34));
  }
  process.exit(0);
}
for (const [id, p] of plan.places) {
  const name = id.slice(region.length + 1); if (p.hub || (only.length && !only.includes(name))) continue;
  const m = wonders.find((w) => w.area === id)?.middle ?? plan.hearts.find((h) => h.area === id) ?? p.outline, way = wayOut(m); if (way.length < 4) { console.error(`${name}: no way out`); continue; }
  const open = (d: number): P => { for (const e of [0, 2, -2, 4, -4, 6, 8, 10]) { const q = at(way, d + e); if (!inside(q)) return q; } return at(way, d); };
  say(`${name}_a`, open(92), at(way, 46)); say(`${name}_b`, open(42), m); say(`${name}_c`, open(12), at(way, 46));
}
process.exit(0);
