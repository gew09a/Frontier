import { beforeAll, describe, expect, it } from 'vitest';
import { BOOKS, contRoadDistance, contRoads, holdOn, planOf, regionAt, settleRealm, toLines, townOf, waterAt, wondersOf, type RegionId, type RegionPlan } from '@frontier/shared';
import { SPOTS } from '../../packages/shared/src/finds/spots.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';

/** One sees from the road that there is something, and how one gets there: realm/approach.ts treads the tracks, realm/arrivals.ts puts something beside them. */
beforeAll(() => { installRealLand(); settleRealm(); }, 200_000);
type P = { x: number; z: number };
const G = 6, W = 20000, cell = (x: number, z: number): number => (Math.floor(x / G) + 5000) * W + Math.floor(z / G) + 5000, spot = (k: number): P => ({ x: (Math.floor(k / W) - 5000 + 0.5) * G, z: ((k % W) - 5000 + 0.5) * G });

/** For every place, and whatever spot one asks for, the metres of grass between it and the next road: what is trodden costs nothing. Nobody treads a path into a hold of the Host. */
function grassTo(plan: RegionPlan): { places: Map<string, number>; from(p: P): number } {
  const road = new Set<number>(), trod = new Set<number>(), mark = (into: Set<number>, x: number, z: number, r: number): void => { for (let i = -r; i <= r; i += G / 2) for (let k = -r; k <= r; k += G / 2) if (i * i + k * k <= r * r) into.add(cell(x + i, z + k)); };
  const along = (l: readonly P[]): void => { for (let i = 1; i < l.length; i++) { const a = l[i - 1]!, b = l[i]!, n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 3)); for (let k = 0; k <= n; k++) mark(road, a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n, 3); } };
  for (const r of contRoads()) if (r.points.some((p) => regionAt(p.x, p.z) === plan.region)) along(r.points);
  for (const l of plan.lanes) along(l);
  for (const p of plan.places.values()) for (const s of (p.hub && townOf(p.hub)?.streets) || []) along(s.line.points);
  for (const w of plan.worn) mark(trod, w.x, w.z, Math.max(3, w.r));
  // Boards over a brook, and the basket over a chasm, are as good as ground.
  for (const b of plan.spans) for (let d = -b.long / 2 - 3; d <= b.long / 2 + 3; d += 3) mark(trod, b.x + Math.sin(b.yaw) * d, b.z + Math.cos(b.yaw) * d, 3);
  for (const r of SPOTS[plan.region] ?? []) if (r[0] === 'rope') mark(road, r[2], r[3], 3);
  const cost = new Map<number, number>(), rows: number[][] = [[...road]]; for (const k of road) cost.set(k, 0);
  for (let c = 0; c < rows.length && c < 300; c++) for (const k of rows[c] ?? []) { if (cost.get(k) !== c) continue; for (const n of [1, -1, W, -W, W + 1, W - 1, 1 - W, -1 - W]) { const q = k + n, p = spot(q), e = c + (trod.has(q) || road.has(q) ? 0 : 1); if (e >= (cost.get(q) ?? Infinity) || regionAt(p.x, p.z) === null) continue; const w = waterAt(p.x, p.z); if (w && w.depth > 1.3 && !trod.has(q)) continue; cost.set(q, e); (rows[e] ??= []).push(q); } }
  const from = (p: P): number => (cost.get(cell(p.x, p.z)) ?? 999) * G, wonders = wondersOf(plan); return { from, places: new Map([...plan.places].filter(([, p]) => !p.hub).flatMap(([id, p]) => { const m = wonders.find((w) => w.area === id)?.middle ?? plan.hearts.find((h) => h.area === id) ?? p.outline; return holdOn(m.x, m.z, 14) ? [] : [[id, from(m)] as const]; })) };
}

describe.each(BOOKS.map((b) => b.id))('%s', (id: RegionId) => {
  it('has a road or a track at the gate of every place where people live, but for camps that say they move on', () => {
    let paths: ReturnType<typeof grassTo> | null = null; const plan = planOf(id)!, off = [...plan.places].flatMap(([name, p]) => {
      const h = p.hub; if (!h || plan.book.draft.hubs[name.slice(id.length + 1)]!.roving) return []; const far = Math.min(...[h.square, ...h.gates].map((e) => Math.min(contRoadDistance(e.x, e.z), plan.lanes.length ? toLines(plan.lanes, e.x, e.z, 99) : 99)));
      // Up in the mountains it may be a footpath over ledges, if it leads all the way.
      if (far <= 25) return []; const g = Math.min(...(h.gates.length ? h.gates : [{ ...h.square, yaw: 0 }]).map((e) => (paths ??= grassTo(plan)).from({ x: e.x + Math.sin(e.yaw) * 3, z: e.z + Math.cos(e.yaw) * 3 }))); return g > 30 ? [`${name}: ${far.toFixed(0)} m, and ${g} m of grass`] : [];
    });
    expect(off).toEqual([]);
  });
  it('has a trodden way to every place', () => { expect([...grassTo(planOf(id)!).places].filter(([, m]) => m > 48).map(([name, m]) => `${name}: ${m} m of grass`)).toEqual([]); }, 60_000);
});

/** One knows where one is without reading it. Asked of the five countries one comes to first, whose grounds have been written for them (realm/grounds/). */
describe.each(['hollowdown', 'sallowfen', 'elderwood', 'dawnreach', 'highmarch'] as const)('%s', (id) => {
  it('does not put the same ground into every place', () => {
    const areas = Object.values(BOOKS.find((b) => b.id === id)!.draft.areas), seen = new Map<string, number>(); for (const a of areas) for (const g of new Set((a.grounds ?? []).map((q) => q.split('*')[0]!))) seen.set(g, (seen.get(g) ?? 0) + 1);
    expect([...seen].filter(([, n]) => n > areas.length * 0.45).map(([g, n]) => `${g} in ${n} of ${areas.length}`)).toEqual([]);
  });
});
