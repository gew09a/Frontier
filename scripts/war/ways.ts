import { mkdirSync, writeFileSync } from 'node:fs';
import { BOOKS, HOLDS, contRoadDistance, contRoads, contSites, fedBy, holdLayout, planOf, regionAt, townOf, waterAt, waystoneAt, waystoneSites, settleRealm } from '@frontier/shared';
import { toRim } from '@frontier/shared/town';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { STEP, layGrid, spread, wayBack, type Grid } from './grid.ts';

/**
 * The ways the Host marches: from every hold to those it feeds, door to door, over open land, across roads by the shortest way and
 * along them only where there is no other bridge; round towns, waystones and other people's walls. And for its patrols
 * a way beside every road (`beside:…`), so far off that one sees them from it and is not seen (realm/quiet.ts). Bakes them into packages/shared/assets/war/ways.json, where the server
 * reads them. Again after holds, hubs or the land have changed: `npx tsx scripts/war/ways.ts` (two minutes). The
 * test packages/server/test/warWays.test.ts says when it is due.
 */
installRealLand();
settleRealm();
const t0 = Date.now(), grid = layGrid(), N = Math.round(Math.sqrt(grid.cost.length));
type Spot = { x: number; z: number };
/** Metres from the edge of a road which are the travellers' own. The land measures no further than forty. */
const OFF_M = 35, DEAR = 7;
for (let i = 0; i < grid.cost.length; i++) if (Number.isFinite(grid.cost[i]!) && contRoadDistance(grid.x(i), grid.z(i)) < OFF_M) grid.cost[i] = Math.max(1, grid.cost[i]!) * DEAR;
interface Shut extends Spot { r: number; hold?: string; town?: true }
const shut: Shut[] = [
  ...waystoneSites().map((s) => ({ ...waystoneAt(s), r: 16 })),
  ...contSites().filter((s) => s.kind === 'capital' || s.kind === 'town' || s.kind === 'village' || s.kind === 'harbour').map((s) => ({ x: s.x, z: s.z, r: s.r + 14, town: true as const })),
  ...BOOKS.flatMap((b) => planOf(b.id)!.safe.map((s) => ({ x: s.x, z: s.z, r: s.r + (s.town ? 10 : 6), ...(s.town ? { town: true as const } : {}) }))),
  // Through a toll one can walk; everything else has walls, tents and other people's business in it.
  ...HOLDS.filter((h) => h.kind !== 'toll').map((h) => ({ x: h.x, z: h.z, r: h.r + 6, hold: h.id })),
];
const doors = new Map(HOLDS.map((h) => { const l = holdLayout(h, 'host', 3); return [h.id, { x: l.door.x, z: l.door.z }]; }));
/**
 * Before the door of a hold one is outside its walls: a wide funnel from there to its edge. Its own people set out through it and arrive through
 * it, and the rest of its ground is as shut to their ways as anybody else's: they march, and do not go through their own palisades.
 */
const before = (c: Shut, x: number, z: number): boolean => { const d = doors.get(c.hold!)!, l = Math.hypot(d.x - c.x, d.z - c.z) || 1; return (x - d.x) * (d.x - c.x) + (z - d.z) * (d.z - c.z) > (Math.hypot(x - d.x, z - d.z) * 0.45 - 6) * l; };
/**
 * Where a village lies right in a pass, the circle round it shuts the pass. Then one goes past the village as it is: so far from its gardens and
 * from its corn. Patrols turn round long before (world/war/columns.ts); only a party that means a town comes through there.
 */
const GARDEN_M = 24, CORN_M = 4;
const hubs = BOOKS.flatMap((b) => [...planOf(b.id)!.places.values()].flatMap((p) => { const town = p.hub ? townOf(p.hub) : null; return p.hub && town ? [{ ...p.hub.square, r: (p.hub.far ?? p.hub.r) + GARDEN_M + 6, town }] : []; }));
const inVillage = (x: number, z: number): boolean => hubs.some((h) => Math.hypot(h.x - x, h.z - z) < h.r && (h.town.plots.some((q) => Math.abs(q.x - x) < 90 && Math.abs(q.z - z) < 90 && toRim(q.quad, { x, z }) < GARDEN_M) || h.town.strips.some((f) => f.points.some((q) => Math.hypot(q.x - x, q.z - z) < f.half + CORN_M))));
/** The same ground with some of it closed; only what changes is touched, and put back afterwards. `past`: villages as they are, and not their circles. */
function closing(but: readonly string[], past = false, through = false): () => void {
  const was: [number, number][] = [];
  if (past) for (const h of hubs) for (let x = h.x - h.r; x <= h.x + h.r; x += STEP / 2) for (let z = h.z - h.r; z <= h.z + h.r; z += STEP / 2) { const i = grid.at(x, z); if (Number.isFinite(grid.cost[i]!) && inVillage(x, z)) { was.push([i, grid.cost[i]!]); grid.cost[i] = Infinity; } }
  for (const c of shut) {
    const own = c.hold !== undefined && but.includes(c.hold); if ((past && c.town) || (through && own)) continue;
    for (let x = c.x - c.r; x <= c.x + c.r; x += STEP / 2) for (let z = c.z - c.r; z <= c.z + c.r; z += STEP / 2) if (Math.hypot(x - c.x, z - c.z) < c.r) { const i = grid.at(x, z); if (Number.isFinite(grid.cost[i]!) && !(own && before(c, grid.x(i), grid.z(i)))) { was.push([i, grid.cost[i]!]); grid.cost[i] = Infinity; } }
  }
  return () => { for (let k = was.length - 1; k >= 0; k--) grid.cost[was[k]![0]] = was[k]![1]; };
}
/** On the road in its middle, not beside it. */
function onRoad(p: Spot): Spot {
  let d = contRoadDistance(p.x, p.z), at = p;
  if (d > 7) return p;
  for (let r = 6; r > 0.6; r *= 0.62) for (let i = 0; i < 12; i++) { const q = { x: at.x + Math.sin(i * 0.5236) * r, z: at.z + Math.cos(i * 0.5236) * r }, e = contRoadDistance(q.x, q.z); if (e < d - 0.02 && Math.hypot(q.x - p.x, q.z - p.z) < 9) { d = e; at = q; } }
  return at;
}
const wet = (x: number, z: number): boolean => { const w = waterAt(x, z); return w !== null && (w.kind === 'lava' || w.depth > 1.05) && contRoadDistance(x, z) > 0.5; };
function open(g: Grid, a: Spot, b: Spot, but: readonly string[], past = false, through = false): boolean {
  const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(l / 1.5)), ends = Math.min(contRoadDistance(a.x, a.z), contRoadDistance(b.x, b.z)), road = Math.max(contRoadDistance(a.x, a.z), contRoadDistance(b.x, b.z)) < 1;
  for (let i = 0; i <= n; i++) { const x = a.x + ((b.x - a.x) * i) / n, z = a.z + ((b.z - a.z) * i) / n; if (!Number.isFinite(g.cost[g.at(x, z)]!) || wet(x, z) || (road && contRoadDistance(x, z) > 1.5) || contRoadDistance(x, z) < Math.min(OFF_M, ends) - 3 || shut.some((c) => !(past && c.town) && Math.hypot(c.x - x, c.z - z) < c.r - 2 && !(c.hold !== undefined && but.includes(c.hold) && (through || before(c, x, z))))) return false; }
  return true;
}
const out: Record<string, number[]> = {};
let longest = 0, total = 0;
// `through`: a door in the lee of a cliff, and no way from it but over its own ground. Better a way through the yard than none.
for (const [past, through] of [[false, false], [false, true], [true, true]] as const) for (const from of HOLDS) {
  const feeds = from.feeds.filter((id) => !out[id]);
  if (feeds.length === 0) continue;
  const but = [from.id, ...from.feeds], reopen = closing(but, past, through), a = doors.get(from.id)!, f = spread(grid, a.x, a.z);
  for (const id of feeds) {
    const b = doors.get(id)!;
    let end = b;
    if (!Number.isFinite(f.far[grid.at(b.x, b.z)]!)) { let best = Infinity; for (let r = 1; r < 60 && best === Infinity; r++) for (let i = 0; i < 16; i++) { const q = { x: b.x + Math.sin(i * 0.3927) * r * 4, z: b.z + Math.cos(i * 0.3927) * r * 4 }, d = f.far[grid.at(q.x, q.z)]!; if (d < best) { best = d; end = q; } } }
    const raw = wayBack(grid, f, end.x, end.z).reverse();
    if (raw.length < 2 || !Number.isFinite(f.far[grid.at(end.x, end.z)]!) || Math.hypot(end.x - b.x, end.z - b.z) > 60) { if (past) console.log(`no way on foot: ${from.id} -> ${id}`); continue; }
    const pts = [a, ...raw.slice(1, -1).map(onRoad), b], way: Spot[] = [pts[0]!];
    for (let i = 0; i < pts.length - 1;) { let k = i + 1; for (let j = Math.min(pts.length - 1, i + 7); j > k; j--) if (open(grid, pts[i]!, pts[j]!, but, past, through)) { k = j; break; } way.push(pts[k]!); i = k; }
    if (past) console.log(`past a village: ${from.id} -> ${id}`); else if (through) console.log(`over their own ground: ${from.id} -> ${id}`);
    out[id] = way.flatMap((p) => [Math.round(p.x), Math.round(p.z)]);
    const len = way.reduce((s, p, i) => (i ? s + Math.hypot(p.x - way[i - 1]!.x, p.z - way[i - 1]!.z) : 0), 0); total += len; longest = Math.max(longest, len);
  }
  reopen();
}
// ── Beside the roads ──
const BESIDE_LEAST_M = 440, LEAP_M = 64; let beside = 0, besideM = 0;
contRoads().forEach((r, n) => {
  const pts = r.points.filter((_, i) => i % 3 === 0 || i === r.points.length - 1), runs: { way: Spot[]; from: number; to: number; len: number }[] = [];
  for (const side of [1, -1]) {
    let way: Spot[] = [], from = 0, to = 0, len = 0;
    const done = (): void => { if (len >= BESIDE_LEAST_M) runs.push({ way, from, to, len }); way = []; len = 0; };
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(pts.length - 1, i + 1)]!, l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = ((b.z - a.z) / l) * side, nz = (-(b.x - a.x) / l) * side, was = way.at(-1);
      let q: Spot | null = null;
      for (let d = OFF_M + r.half + 5; d <= 96 && !q; d += 4) { const x = p.x + nx * d, z = p.z + nz * d, c = grid.cost[grid.at(x, z)]!; if (c < 3.4 && contRoadDistance(x, z) >= OFF_M && !wet(x, z) && !shut.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 8)) q = { x, z }; }
      if (!q) { if (was && Math.hypot(p.x - was.x, p.z - was.z) > LEAP_M + 60) done(); return; }
      if (was) { const d = Math.hypot(q.x - was.x, q.z - was.z); if (d < 10) return; if (d > LEAP_M || !open(grid, was, q, [])) done(); else { len += d; to = i; } }
      if (!way.length) from = i;
      way.push(q);
    });
    done();
  }
  const taken: { from: number; to: number }[] = [];
  for (const q of runs.sort((a, b) => b.len - a.len)) {
    if (taken.some((t) => Math.min(t.to, q.to) - Math.max(t.from, q.from) > (q.to - q.from) * 0.35)) continue;
    taken.push(q); beside++; besideM += q.len; out[`beside:${n}:${taken.length}`] = q.way.flatMap((p) => [Math.round(p.x), Math.round(p.z)]);
  }
});
void N; void regionAt;
mkdirSync('packages/shared/assets/war', { recursive: true });
writeFileSync('packages/shared/assets/war/ways.json', `{\n${Object.entries(out).map(([k, v]) => `"${k}":[${v.join()}]`).join(',\n')}\n}\n`);
console.log(`${beside} ways beside roads, ${Math.round(besideM / 1000)} km; ${Object.keys(out).length - beside} ways, ${Math.round(total / 1000)} km in all, the longest ${Math.round(longest)} m, ${Math.round((Date.now() - t0) / 1000)} s`);
