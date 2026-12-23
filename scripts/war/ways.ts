import { mkdirSync, writeFileSync } from 'node:fs';
import { BOOKS, HOLDS, contRoadDistance, contSites, fedBy, holdLayout, planOf, regionAt, waterAt, waystoneAt, waystoneSites, settleRealm } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { STEP, layGrid, spread, wayBack, type Grid } from './grid.ts';

/**
 * The ways the Host marches: from every hold to those it feeds, door to door, on roads where there are any, round
 * towns, waystones and other people's walls. Bakes them into packages/shared/assets/war/ways.json, where the server
 * reads them. Again after holds, hubs or the land have changed: `npx tsx scripts/war/ways.ts` (two minutes). The
 * test packages/server/test/warWays.test.ts says when it is due.
 */
installRealLand();
settleRealm();
const t0 = Date.now(), grid = layGrid(), N = Math.round(Math.sqrt(grid.cost.length));
type Spot = { x: number; z: number };
interface Shut extends Spot { r: number; hold?: string }
const shut: Shut[] = [
  ...waystoneSites().map((s) => ({ ...waystoneAt(s), r: 16 })),
  ...contSites().filter((s) => s.kind === 'capital' || s.kind === 'town' || s.kind === 'village' || s.kind === 'harbour').map((s) => ({ x: s.x, z: s.z, r: s.r + 14 })),
  ...BOOKS.flatMap((b) => planOf(b.id)!.safe.map((s) => ({ x: s.x, z: s.z, r: s.r + (s.town ? 10 : 6) }))),
  // Through a toll one can walk; everything else has walls, tents and other people's business in it.
  ...HOLDS.filter((h) => h.kind !== 'toll').map((h) => ({ x: h.x, z: h.z, r: h.r + 6, hold: h.id })),
];
const doors = new Map(HOLDS.map((h) => { const l = holdLayout(h, 'host', 3); return [h.id, { x: l.door.x, z: l.door.z }]; }));
/** The same ground with some of it closed; only what changes is touched, and put back afterwards. */
function closing(but: readonly string[]): () => void {
  const was: [number, number][] = [];
  for (const c of shut) {
    if (c.hold && but.includes(c.hold)) continue;
    for (let x = c.x - c.r; x <= c.x + c.r; x += STEP / 2) for (let z = c.z - c.r; z <= c.z + c.r; z += STEP / 2) if (Math.hypot(x - c.x, z - c.z) < c.r) { const i = grid.at(x, z); if (Number.isFinite(grid.cost[i]!)) { was.push([i, grid.cost[i]!]); grid.cost[i] = Infinity; } }
  }
  return () => { for (let k = was.length - 1; k >= 0; k--) grid.cost[was[k]![0]] = was[k]![1]; };
}
/** On the road in its middle, not beside it. */
function onRoad(p: Spot): Spot {
  let d = contRoadDistance(p.x, p.z), at = p;
  if (d > 7) return p;
  for (let r = 6; r > 0.6; r *= 0.62) for (let i = 0; i < 12; i++) { const q = { x: at.x + Math.sin(i * 0.5236) * r, z: at.z + Math.cos(i * 0.5236) * r }, e = contRoadDistance(q.x, q.z); if (e < d - 0.02) { d = e; at = q; } }
  return Math.hypot(at.x - p.x, at.z - p.z) < 9 ? at : p;
}
const wet = (x: number, z: number): boolean => { const w = waterAt(x, z); return w !== null && (w.kind === 'lava' || w.depth > 1.05) && contRoadDistance(x, z) > 0.5; };
function open(g: Grid, a: Spot, b: Spot, but: readonly string[]): boolean {
  const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(l / 4)), road = contRoadDistance(a.x, a.z) < 1 && contRoadDistance(b.x, b.z) < 1;
  for (let i = 0; i <= n; i++) { const x = a.x + ((b.x - a.x) * i) / n, z = a.z + ((b.z - a.z) * i) / n; if (!Number.isFinite(g.cost[g.at(x, z)]!) || wet(x, z) || (road && contRoadDistance(x, z) > 1.5) || shut.some((c) => !(c.hold && but.includes(c.hold)) && Math.hypot(c.x - x, c.z - z) < c.r - 2)) return false; }
  return true;
}
const out: Record<string, number[]> = {};
let longest = 0, total = 0;
for (const from of HOLDS) {
  if (from.feeds.length === 0) continue;
  const but = [from.id, ...from.feeds], reopen = closing(but), a = doors.get(from.id)!, f = spread(grid, a.x, a.z);
  for (const id of from.feeds) {
    const b = doors.get(id)!;
    let end = b;
    if (!Number.isFinite(f.far[grid.at(b.x, b.z)]!)) { let best = Infinity; for (let r = 1; r < 60 && best === Infinity; r++) for (let i = 0; i < 16; i++) { const q = { x: b.x + Math.sin(i * 0.3927) * r * 4, z: b.z + Math.cos(i * 0.3927) * r * 4 }, d = f.far[grid.at(q.x, q.z)]!; if (d < best) { best = d; end = q; } } }
    const raw = wayBack(grid, f, end.x, end.z).reverse();
    if (raw.length < 2 || !Number.isFinite(f.far[grid.at(end.x, end.z)]!) || Math.hypot(end.x - b.x, end.z - b.z) > 60) { console.log(`no way on foot: ${from.id} -> ${id}`); continue; }
    const pts = [a, ...raw.slice(1, -1).map(onRoad), b], way: Spot[] = [pts[0]!];
    for (let i = 0; i < pts.length - 1;) { let k = i + 1; for (let j = Math.min(pts.length - 1, i + 7); j > k; j--) if (open(grid, pts[i]!, pts[j]!, but)) { k = j; break; } way.push(pts[k]!); i = k; }
    out[id] = way.flatMap((p) => [Math.round(p.x), Math.round(p.z)]);
    const len = way.reduce((s, p, i) => (i ? s + Math.hypot(p.x - way[i - 1]!.x, p.z - way[i - 1]!.z) : 0), 0); total += len; longest = Math.max(longest, len);
  }
  reopen();
}
void N; void regionAt;
mkdirSync('packages/shared/assets/war', { recursive: true });
writeFileSync('packages/shared/assets/war/ways.json', `{\n${Object.entries(out).map(([k, v]) => `"${k}":[${v.join()}]`).join(',\n')}\n}\n`);
console.log(`${Object.keys(out).length} ways, ${Math.round(total / 1000)} km in all, the longest ${Math.round(longest)} m, ${Math.round((Date.now() - t0) / 1000)} s`);
