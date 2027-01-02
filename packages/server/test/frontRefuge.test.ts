import { describe, expect, it } from 'vitest';
import { FOOTPRINTS, contRoadDistance, installLand } from '@frontier/shared';
import { AGE, COMING, EVERY_MS, FRONT_HOME, FRONT_PLAN, HOME_COUNT, ageOf, comesAt, comingGroup, comingKind, comingNow, folkAt, homesAt, inTheLight, layout, layoutBuilt, lengthOf, newWar, ringAt, seenOf, comerStands, WAR, walked, waysOver, wireNode, type Foot, type NodeLayout } from '@frontier/shared/frontline';
import { readLand } from '../src/world/land.ts';

/** The people round the portal: only there to be seen, so what is held here is that they never stand in anybody's way, never come twice the same, and that the camp grows. */
installLand(readLand(new URL('../../shared/assets/frontline/', import.meta.url)));
const home = FRONT_HOME, P = FRONT_PLAN.portal, far = (a: Foot, b: Foot): number => Math.hypot(a.x - b.x, a.z - b.z);
const camp = (o: { hours?: number; growth?: 1 | 2 | 3; wall?: number } = {}): NodeLayout => {
  const war = newWar(FRONT_PLAN, 0, 1); war.now = (o.hours ?? 0) * 3_600_000; const w = wireNode(FRONT_PLAN, war, home.id), { state, more } = seenOf({ ...w, gro: o.growth ?? w.gro, plots: { ...w.plots, ...(o.wall ? { palisade: o.wall } : {}) } }); return layout(home, state, more);
};
/** By what stands there, as feet meet it. */
const waysIn = (l: NodeLayout, keep = 2.1): ReturnType<typeof waysOver> => {
  const c = layoutBuilt(l).colliders, folk = folkAt(home.id);
  return waysOver({ x: P.x + 26, z: P.z + 12 }, 88, (x, z) => inTheLight(P, x, z) || folk.some((q) => Math.hypot(q.x - x, q.z - z) < keep) || c.some((q) => { const dx = x - q.x, dz = z - q.z; if (q.k === 'circle') return Math.hypot(dx, dz) < q.r + 0.45; const a = Math.cos(q.yaw), b = Math.sin(q.yaw); return Math.abs(dx * a - dz * b) < q.hx + 0.45 && Math.abs(dx * b + dz * a) < q.hz + 0.45; }));
};

describe('who comes through the portal', () => {
  it('comes every two to four minutes, four to twelve at a time, and never the same kind twice running', () => {
    const seen = new Set<string>();
    for (let n = 9_000_000; n < 9_000_200; n++) {
      const g = comingGroup(n), gap = comesAt(n + 1) - comesAt(n); expect(gap).toBeGreaterThanOrEqual(120_000); expect(gap).toBeLessThanOrEqual(240_000);
      expect(g.comers.length, g.kind).toBeGreaterThanOrEqual(4); expect(g.comers.length, g.kind).toBeLessThanOrEqual(12); expect(g.kind).not.toBe(comingKind(n - 1)); seen.add(g.kind);
      expect(comingGroup(n)).toEqual(g); expect(g.leaves.length).toBe(Math.max(...g.comers.map((c) => c.party)) + 1);
      // Nobody leaves before he has come, and out of step they are.
      for (const c of g.comers) expect(g.leaves[c.party]! + c.lag / c.pace, `${g.kind} ${c.look}`).toBeGreaterThan(comerStands(c) + 1.5); expect(Math.max(...g.leaves), g.kind).toBeLessThan(45);
      expect(new Set(g.comers.map((c) => c.after)).size).toBeGreaterThan(g.comers.length / 2);
    }
    expect([...seen].sort()).toEqual([...COMING].sort());
  });
  it('is out of the light at one moment for everybody, and over before the next ones come', () => {
    const n = 9_000_003, at = comesAt(n); expect(comingNow(at + 1000).group?.n).toBe(n); expect(comingNow(at - 1000).group?.n ?? -1).not.toBe(n); expect(comingNow(at + 1000).next).toBe(comesAt(n + 1)); expect(Math.floor(comesAt(n) / EVERY_MS)).toBe(n);
  });
  it('keeps those together who carry something between them', () => {
    for (let n = 0; n < 160; n++) { const g = comingGroup(n), two = g.comers.filter((c) => c.load === 'beam' || c.load === 'litter'); if (!two.length) continue; expect(two.length).toBe(2); expect(two[0]!.party).toBe(two[1]!.party); expect(two[1]!.after - two[0]!.after).toBeCloseTo((two[1]!.lag - two[0]!.lag) / two[1]!.pace, 1); expect(two[0]!.stop[0]).toBeCloseTo(two[1]!.stop[0], 5); }
  });
});

describe('the camp of those who have fled', () => {
  it('has houses that get further over the hours, and two that never do', () => {
    const day = homesAt(ageOf(24 * 3_600_000, 0)), start = homesAt(0), end = homesAt(AGE.most); expect(start.length).toBe(HOME_COUNT);
    for (let a = 0; a < AGE.most; a++) homesAt(a + 1).forEach((k, i) => { const d = k - homesAt(a)[i]!; expect(d === 0 || d === 1, `house ${i} at ${a}`).toBe(true); });
    expect(day.reduce<number>((a, b) => a + b, 0)).toBeGreaterThan(start.reduce<number>((a, b) => a + b, 0)); expect(end.filter((k) => k === 4).length).toBe(HOME_COUNT - 2); expect(start.filter((k) => k > 0 && k < 4).length).toBeGreaterThan(3);
    expect(camp().key).not.toBe(camp({ hours: 30 }).key); expect(camp().structures.filter((q) => q.kind === 'refuge_house_4').length).toBe(0); expect(camp({ hours: 200 }).structures.filter((q) => q.kind === 'refuge_house_4').length).toBeGreaterThan(2);
  });
  it('has everything a people needs, and nothing of it stands in another thing, in the road, or before anybody one talks to', () => {
    for (const l of [camp(), camp({ hours: 40, growth: 2 }), camp({ hours: 200, growth: 3, wall: 1 })]) {
      const mine = l.structures.filter((q) => q.kind.startsWith('refuge_') && q.kind !== 'refuge_wall'); for (const k of ['refuge_kitchen', 'refuge_names', 'refuge_bell', 'refuge_saw', 'refuge_pen', 'refuge_half_tent', 'refuge_saved']) expect(mine.some((q) => q.kind === k), k).toBe(true);
      for (const q of mine) { const f = FOOTPRINTS[q.kind], r = f.k === 'circle' ? f.r : f.k === 'box' ? Math.min(f.hx, f.hz) : 0; expect(contRoadDistance(q.x, q.z)).toBeGreaterThan(0.5); for (const p of folkAt(home.id)) expect(far(p, q), `${q.kind} by somebody with a name`).toBeGreaterThan(r + 0.8); for (const p of l.posts) expect(far(p, q)).toBeGreaterThan(r + 0.6); }
    }
  });
  it('leaves the way from the portal to the banner open, and everybody one talks to within reach', () => {
    for (const l of [camp(), camp({ hours: 40, growth: 2, wall: 1 })]) {
      const w = waysIn(l), start = { x: P.x + Math.sin(P.yaw) * 13, z: P.z + Math.cos(P.yaw) * 13 }, to = { x: home.banner.x + 3, z: home.banner.z - 3 }, way = w.find(start, to); expect(way).not.toBeNull(); expect(lengthOf(way!)).toBeLessThan(far(start, to) * 1.35);
      const feet = waysIn(l, 0); for (const p of folkAt(home.id)) { const by = feet.near({ x: p.x, z: p.z }, 2.5); expect(by && feet.find(start, by), `${p.x},${p.z}`).not.toBeNull(); }
    }
  });
  it('puts nobody into a wall, and nobody who is only there to be seen before somebody who is there for something', () => {
    const l = camp(), w = waysIn(l), keys = l.extras.map((q) => q.key); expect(new Set(keys).size).toBe(keys.length); expect(keys.length).toBeGreaterThan(30);
    for (const q of l.extras) { if (q.key.startsWith('pen.')) continue; for (const p of folkAt(home.id)) expect(far(p, q), q.key).toBeGreaterThan(1.5); if (q.way) for (let i = 0; i < q.way.length; i++) { const leg = w.find(q.way[i]!, q.way[(i + 1) % q.way.length]!); expect(leg, `${q.key} ${i}`).not.toBeNull(); for (let m = 0; m < lengthOf(leg!); m += 0.8) { const s = walked(leg!, m); expect(w.near(s, 0.9), `${q.key} at ${s.x},${s.z}`).not.toBeNull(); } } }
  });
  it('is about sixty figures from wherever one looks; what is over that from the edge the browser holds back', () => {
    /* Of its posts the camp has only as many as it has soldiers (server war/people.ts). */ const l = camp(), all = [...l.people, ...l.posts.slice(0, Math.ceil(WAR.garrison.portal)), ...folkAt(home.id), ...l.extras, ...l.extras.filter((q) => q.two)]; let worst = 0;
    for (let x = home.x - 80; x <= home.x + 80; x += 10) for (let z = home.z - 80; z <= home.z + 60; z += 10) for (let a = 0; a < 6.28; a += 0.4) worst = Math.max(worst, all.filter((q) => { const d = Math.hypot(q.x - x, q.z - z), b = Math.atan2(q.x - x, q.z - z) - a; return d < 80 && Math.abs(Math.atan2(Math.sin(b), Math.cos(b))) < 0.8; }).length);
    // Since the smithy stands among them (gear/smithy.ts) they are a little closer together: 70.
    expect(worst).toBeLessThanOrEqual(72);
  });
  it('gives those who come somewhere to go: behind the tents, and out of the gate for soldiers', () => {
    const l = camp(), w = waysIn(l), stop = { x: P.x + Math.sin(P.yaw) * 8, z: P.z + Math.cos(P.yaw) * 8 }, hides = l.structures.filter((q) => q.kind === 'refuge_tent' && far(q, P) < 78 && far(q, P) > 17); expect(hides.length).toBeGreaterThan(20); let gone = 0;
    for (const q of hides) { const d = far(q, P), t = { x: q.x + ((q.x - P.x) / d) * 2.9, z: q.z + ((q.z - P.z) / d) * 2.9 }; if (w.find(stop, t)) gone++; } expect(gone / hides.length).toBeGreaterThan(0.8);
    for (const g of ringAt(home).gates) { const way = w.find(stop, g); expect(way).not.toBeNull(); for (let m = 0; m < lengthOf(way!); m += 0.5) { const s = walked(way!, m); expect(inTheLight(P, s.x, s.z), 'back through the portal').toBe(false); } }
  });
});
