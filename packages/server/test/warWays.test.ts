import { beforeAll, describe, expect, it } from 'vitest';
import { BOOKS, HOLDS, contRoadDistance, fedBy, holdLayout, planOf, townOf, waterAt, waystoneAt, waystoneSites } from '@frontier/shared';
import { toRim } from '@frontier/shared/town';
import { installRealLand } from '../src/world/land.ts';
import { surveyRealm } from '../src/world/realm/settle.ts';
import { marchWay, pointAt, supplyWay, alongAt } from '../src/world/war/ways.ts';

beforeAll(() => { installRealLand(); surveyRealm(); }, 300_000);
/** Nobody has found a way there on foot. More than these: something has been built across a road, or the land has changed. */
const BY_ROPE = ['tied_down', 'shifting_tents', /* The town called the Edge fills the only crossing now. */ 'tremor_beacon', /* And Highanvil the one between Fort Mitten and this one; the way round was fifteen kilometres. */ 'cloud_foot_beacon'];

describe('the ways of the Host (baked by scripts/war/ways.ts)', () => {
  it('lead from every hold to those it feeds, door to door', () => {
    expect(HOLDS.filter((h) => fedBy(h.id) && !supplyWay(h.id)).map((h) => h.id).sort()).toEqual([...BY_ROPE].sort());
    for (const h of HOLDS) {
      const w = supplyWay(h.id), up = fedBy(h.id);
      if (!w || !up) continue;
      const a = holdLayout(up, 'host', 3).door, b = holdLayout(h, 'host', 3).door, first = w.pts[0]!, last = w.pts.at(-1)!;
      // A layout that has moved its gate by a wagon's length is no reason to walk all of it again.
      expect(Math.hypot(first.x - a.x, first.z - a.z), `${up.id} has another door: run scripts/war/ways.ts`).toBeLessThan(up.r + 30); expect(Math.hypot(last.x - b.x, last.z - b.z), `${h.id} has another door: run scripts/war/ways.ts`).toBeLessThan(h.r + 30);
    }
  });
  it('keep out of towns and off waystones, and out of deep water', () => {
    // A village in a pass is passed at a distance from its gardens; everywhere else one goes round the whole of it.
    const built = BOOKS.flatMap((b) => [...planOf(b.id)!.places.values()].flatMap((p) => { const t = p.hub ? townOf(p.hub) : null; return p.hub && t ? [{ ...p.hub.square, r: p.hub.r + 8, plots: t.plots }] : []; }));
    const past = new Set<string>(), pastIt = (p: { x: number; z: number }): boolean => { const h = built.find((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r); return h !== undefined && h.plots.every((q) => toRim(q.quad, p) > 18); };
    const towns = [...waystoneSites().map((s) => ({ ...waystoneAt(s), r: 11 })), ...BOOKS.flatMap((b) => planOf(b.id)!.safe.filter((s) => s.town))], bad: string[] = [];
    for (const h of HOLDS) { const w = supplyWay(h.id); if (!w) continue; for (let s = 0; s < w.length; s += 6) { const p = pointAt(w, s), t = towns.find((q) => Math.hypot(q.x - p.x, q.z - p.z) < q.r - 1 && !(pastIt(p) && past.add(h.id))); if (t) { bad.push(`${h.id} at ${Math.round(p.x)}, ${Math.round(p.z)}`); break; } const q = waterAt(p.x, p.z); if (q && q.depth > 1.3 && contRoadDistance(p.x, p.z) > 2) { bad.push(`${h.id} is under water at ${Math.round(p.x)}, ${Math.round(p.z)}`); break; } } }
    expect(bad, 'run scripts/war/ways.ts').toEqual([]); expect([...past].sort(), 'only where there is no other way').toEqual(['first_step_beacon']);
  });
  it('can be put together, and one finds oneself on them again', () => {
    const w = marchWay('tallow_keep', 'wool_gate')!, a = supplyWay('palisade_nine')!, b = supplyWay('wool_gate')!;
    expect(w.length).toBeCloseTo(a.length + b.length, 3);
    for (const s of [0, 120, w.length * 0.5, w.length - 3]) { const p = pointAt(w, s); expect(Math.abs(alongAt(w, p.x + 1.2, p.z - 0.8, s) - s)).toBeLessThan(3.5); }
    expect(marchWay('tallow_keep', 'tied_down')).toBeNull();
  });
});
