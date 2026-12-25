import { beforeAll, describe, expect, it } from 'vitest';
import { BOOKS, contHeight, liftAt, planOf, realmHomes, settleRealm, surfaceIn, townOf, type HubPlan } from '@frontier/shared';
import { firstMorning, forgetTowns } from '../../shared/src/realm/builtTown.ts';
import { installRealLand } from '../src/world/land.ts';

/**
 * A town is written down only in part: its houses, and what is asked of it before anybody comes there. The rest both sides work out from the same
 * few lines. So what is on paper has to be what comes out, or somebody bumps into a wall nobody sees.
 */
let hubs: { id: string; hub: HubPlan }[] = [];
beforeAll(() => { installRealLand(); settleRealm(); hubs = BOOKS.flatMap((b) => [...planOf(b.id)!.places].flatMap(([id, p]) => (p.hub?.town ? [{ id, hub: p.hub }] : []))); });
const some = (): typeof hubs => ['dawnreach:dawnhold', 'hollowdown:wethercross', 'riven:edge'].map((id) => hubs.find((h) => h.id === id)!);

describe('a town on paper and a town worked out', () => {
  it('are the same to the millimetre', () => {
    for (const { id, hub } of some()) {
      // A board on which work is posted has become somebody of the town (plan.ts) and is no building any more.
      const t = townOf(hub)!, here = t.structures.filter((o) => o.kind !== 'notice_board' || hub.structures.some((s) => s.kind === o.kind && Math.hypot(s.x - o.x, s.z - o.z) < 0.01)); expect(hub.structures.length, id).toBe(here.length);
      const off = hub.structures.map((s, i) => ({ s, o: here[i]! })).filter(({ s, o }) => s.kind !== o.kind || Math.abs(s.x - o.x) > 0.002 || Math.abs(s.z - o.z) > 0.002 || Math.abs(s.s - o.s) > 0.002);
      expect(off.map(({ s, o }) => `${s.kind} ${s.x}, ${s.z} is ${o.kind} ${o.x}, ${o.z}`), id).toEqual([]);
      expect(hub.open!.map((i) => hub.structures[i]!.kind), `${id}: whose door is open`).toEqual(here.filter((o) => o.open).map((o) => o.kind));
      const [a, b] = [hub.gates, t.gates]; expect(a.map((g) => Math.round(g.x))).toEqual(b.map((g) => Math.round(g.x)));
    }
  }, 60_000);
  it('come out the same when they are worked out a second time', () => {
    const told = (hub: HubPlan): string => { const { structures, small, trees, plots, strips } = townOf(hub)!; return JSON.stringify([structures, small, trees, plots, strips]); };
    for (const { id, hub } of some()) { const one = told(hub); forgetTowns(); expect(told(hub) === one, id).toBe(true); }
  }, 60_000);
  it('lie equally high where somebody stands from the first morning, and nobody works out a town for that', () => {
    for (const { id, hub } of hubs) expect(hub.ups, `${id}: run scripts/realm/bake.ts --all`).toBeDefined();
    const fresh = some().map(({ id, hub }) => ({ id, hub, now: firstMorning(townOf(hub)!, hub.square) }));
    for (const { id, hub, now } of fresh) { expect(hub.paved, id).toBe(now.paved); expect(hub.ups!.length, id).toBe(now.ups!.length); hub.ups!.forEach(([x, z, up], i) => { const o = now.ups![i]!; expect(Math.hypot(x - o[0], z - o[1]), id).toBeLessThan(0.003); expect(up, id).toBeCloseTo(o[2], 3); }); }
    // Beyond its last stone a town lifts nobody.
    for (const { id, hub } of some()) for (let i = 0; i < 48; i++) { const a = i * 0.1309, r = hub.paved! + 0.5; expect(surfaceIn(hub)!.lift(hub.square.x + Math.sin(a) * r, hub.square.z + Math.cos(a) * r), id).toBe(0); }
    forgetTowns(); const t0 = performance.now(); for (const { hub } of hubs) for (const [dx, dz] of hub.ups!) liftAt(hub.stone.x + dx, hub.stone.z + dz);
    expect(performance.now() - t0, 'somebody asks for whole towns').toBeLessThan(250);
    void contHeight; expect(realmHomes().length).toBeGreaterThan(300);
  }, 120_000);
});
