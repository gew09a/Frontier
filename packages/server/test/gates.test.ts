import { beforeAll, describe, expect, it } from 'vitest';
import { BOOKS, FOOTPRINTS, boardsAt, contHeight, contRoadDistance, contRoads, gateSeat, planOf, townOf, waterAt } from '@frontier/shared';
import { foundingSites, layoutOf, newSettlement, setStage } from '@frontier/shared/settlements';
import { installRealLand } from '../src/world/land.ts';
import { surveyRealm } from '../src/world/realm/settle.ts';
import { keepsNear } from '../src/world/settlements/regions.ts';

/** Nobody cuts a gate into a wall for a meadow, and nobody lays out a lane that ends in a brook. */
type Pt = { x: number; z: number };
beforeAll(() => { installRealLand(); surveyRealm(); }, 300_000);
/** Does a way begin here and lead away: something trodden at the gate itself, and again further out? */
const leads = (g: Pt & { yaw: number }, on: (x: number, z: number) => boolean): boolean => {
  const at = (d: number, u: number): boolean => on(g.x + Math.sin(g.yaw + u) * d, g.z + Math.cos(g.yaw + u) * d), some = (d: number, most: number): boolean => { for (let u = -most; u <= most; u += 1.4 / d) if (at(d, u)) return true; return false; };
  return some(5, 1.2) && [9, 12, 15, 18, 21].filter((d) => some(d, 2)).length >= 4;
};

describe('the ways to a town', () => {
  it('reach every gate of the realm that one can get to', () => {
    const lone: string[] = []; let all = 0;
    for (const b of BOOKS) {
      const plan = planOf(b.id)!, lanes = plan.lanes.flatMap((l) => l), on = (x: number, z: number): boolean => contRoadDistance(x, z) < 1.5 || plan.worn.some((w) => Math.abs(w.x - x) < 5 && Math.hypot(w.x - x, w.z - z) < w.r + 1.2) || lanes.some((w) => Math.hypot(w.x - x, w.z - z) < 3.2);
      for (const p of plan.places.values()) if (p.hub?.town) for (const g of p.hub.gates) { all++; if (!leads(g, on)) lone.push(`${p.row.id} ${g.x.toFixed(0)}, ${g.z.toFixed(0)}`); }
    }
    expect(all).toBeGreaterThan(150);
    // Where a cliff or the sea begins behind the gate it is a gate to look out of.
    expect(lone.length, lone.join('; ')).toBeLessThanOrEqual(12);
  }, 200_000);

  it('cross no water in a town that is too deep for a cart, except over boards', () => {
    const wet: string[] = [];
    for (const b of BOOKS) { const plan = planOf(b.id)!; for (const p of plan.places.values()) if (p.hub?.town) for (const s of townOf(p.hub)!.streets) for (let d = 0; d < s.line.length; d += 1.5) { const q = s.line.on(d), w = waterAt(q.x, q.z); if (w && w.depth > 0.45 && !(boardsAt(plan.spans, q.x, q.z) > w.level)) wet.push(`${p.row.id}: a ${s.kind} is ${w.depth.toFixed(1)} m under water at ${q.x.toFixed(0)}, ${q.z.toFixed(0)}`); } }
    expect(wet).toEqual([]);
  }, 200_000);

  it('lay no boards across a road, where they would be a wall', () => {
    const shut: string[] = [];
    for (const b of BOOKS) for (const s of planOf(b.id)!.spans) for (const r of contRoads()) for (let i = 1; i < r.points.length; i++) {
      const p = r.points[i - 1]!, q = r.points[i]!, l = Math.hypot(q.x - p.x, q.z - p.z); if (Math.hypot(p.x - s.x, p.z - s.z) > s.long / 2 + 12) continue;
      for (let d = 0; d < l; d += 0.7) { const x = p.x + ((q.x - p.x) * d) / l, z = p.z + ((q.z - p.z) * d) / l, up = boardsAt([s], x, z) - contHeight(x, z); if (up > 0.45) { shut.push(`${b.id}: ${up.toFixed(1)} m up at ${x.toFixed(0)}, ${z.toFixed(0)}`); break; } }
    }
    expect(shut).toEqual([]);
  }, 100_000);

  it('are such that nobody stands a post in the water, digs a pond into a hillside or lays a lane up a rock', () => {
    const wrong: string[] = [];
    for (const b of BOOKS) for (const p of planOf(b.id)!.places.values()) {
      if (!p.hub?.town) continue; const t = townOf(p.hub)!;
      for (const s of [...t.structures, ...t.small]) {
        if ((s.kind === 'signpost' || s.kind === 'garden_bush') && (waterAt(s.x, s.z)?.depth ?? 0) > (s.kind === 'signpost' ? 0.1 : 0.3)) wrong.push(`${p.row.id}: ${s.kind} in the water at ${s.x.toFixed(0)}, ${s.z.toFixed(0)}`);
        if (s.kind === 'pond') { const hs = Array.from({ length: 12 }, (_, i) => contHeight(s.x + Math.sin(i * 0.5236) * 3.4 * s.s, s.z + Math.cos(i * 0.5236) * 3 * s.s)), fall = Math.max(...hs) - Math.min(...hs); if (fall > 0.8) wrong.push(`${p.row.id}: a pond on ground that falls ${fall.toFixed(1)} m`); }
      }
      for (const s of t.streets) if (s.kind !== 'main' && !t.plots.some((q) => q.street === s.id)) { let face = 0; for (let d = 1.5; d < s.line.length - 1.5; d++) { const a = s.line.on(d - 1.5), c = s.line.on(d + 1.5); if (Math.abs(contHeight(a.x, a.z) - contHeight(c.x, c.z)) > 3) face++; } if (face > 2) wrong.push(`${p.row.id}: a ${s.kind} nobody lives on goes up a rock face for ${face} m`); }
    }
    expect(wrong).toEqual([]);
  }, 100_000);

  it('go through gates that stand level, neither buried nor in the air', () => {
    const wrong: string[] = []; let all = 0;
    for (const b of BOOKS) for (const p of planOf(b.id)!.places.values()) for (const s of p.hub?.town ? townOf(p.hub)!.structures : []) {
      const f = FOOTPRINTS[s.kind]; if (f.k !== 'gate' || !/^(stone|palisade|great)_gate$/.test(s.kind)) continue; all++; const seat = gateSeat(s.kind, s.x, s.z, s.yaw, contHeight), mid = contHeight(s.x, s.z);
      // One steps over a threshold as high as a hand; and the piers reach down to the lowest ground under them.
      if (mid - seat.y > 0.55 && seat.foot < 3.85) wrong.push(`${p.row.id}: ${s.kind} ${(mid - seat.y).toFixed(1)} m deep in the ground`); if (seat.y > mid + 0.01) wrong.push(`${p.row.id}: ${s.kind} in the air`); if (seat.foot > 3.95) wrong.push(`${p.row.id}: ${s.kind} on piers of ${seat.foot.toFixed(1)} m`);
    }
    expect(all).toBeGreaterThan(60); expect(wrong).toEqual([]);
  }, 100_000);

  it('lead away from the gates of what people found, too, over ground one can walk', () => {
    let all = 0, have = 0; const wrong: string[] = [];
    for (const site of foundingSites()) for (const stage of [3, 5, 7] as const) {
      const s = newSettlement({ ...site, origin: 'site', name: 'Testing' }); s.keeps = keepsNear(site.x, site.z); setStage(s, stage); const t = layoutOf(s).town!, tracks = t.paths.filter((p) => !p.laid && p.half > 0.45 && p.points.length > 1);
      const on = (x: number, z: number): boolean => contRoadDistance(x, z) < 1.5 || tracks.some((p) => p.points.some((q) => Math.hypot(q.x - x, q.z - z) < p.half + 1.7));
      for (const g of t.gates) { all++; const yaw = Math.atan2(g.x - t.x, g.z - t.z); if (leads({ x: g.x, z: g.z, yaw: Math.cos(yaw - g.yaw) < 0 ? g.yaw + Math.PI : g.yaw }, on)) have++; }
      for (const p of tracks) if (p.half > 1) for (let i = 1; i < p.points.length; i++) { const a = p.points[i - 1]!, b2 = p.points[i]!, l = Math.hypot(b2.x - a.x, b2.z - a.z); if (Math.abs(contHeight(b2.x, b2.z) - contHeight(a.x, a.z)) > 1.1 * l + 0.1) wrong.push(`${site.id} ${stage}: a track up a cliff at ${b2.x.toFixed(0)}, ${b2.z.toFixed(0)}`); if ((waterAt(b2.x, b2.z)?.depth ?? 0) > 0.4) wrong.push(`${site.id} ${stage}: a track into the water at ${b2.x.toFixed(0)}, ${b2.z.toFixed(0)}`); }
    }
    expect(wrong.slice(0, 20), `${wrong.length}`).toEqual([]);
    expect(have / all, `${have} of ${all}`).toBeGreaterThan(0.8);
  }, 600_000);
});
