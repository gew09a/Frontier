import { beforeAll, describe, expect, it } from 'vitest';
import { BOOKS, CONTINENT, FOOTPRINTS, PLAYER_SPEED, besideTown, collisionForZone, contRoads, createMoveState, forBrowser, packPlan, planOf, settleRealm, stepMovement, townPieces, townscapeOf, type Structure } from '@frontier/shared';
import { TOWN_FOOTPRINTS } from '@frontier/shared/town';
import { unpackPlan } from '../../shared/src/realm/bake.ts';
import { openHomes } from '../../shared/src/realm/homes.ts';
import { installRealLand } from '../src/world/land.ts';

/** What stands between the houses of a town: it follows from the plan, on both sides, and is in nobody's way. */
beforeAll(() => { installRealLand(); settleRealm(); });
const towns = () => BOOKS.flatMap((b) => { const plan = planOf(b.id)!; return [...plan.places].filter(([, p]) => p.hub).map(([id, place]) => ({ id, plan, place, hub: place.hub!, scape: townscapeOf(plan, id, place) })); });
/** Metres from somebody to the nearest thing one bumps into; 9 if none is near. */
const room = (list: readonly Structure[], x: number, z: number): number => list.reduce((m, s) => {
  const f = FOOTPRINTS[s.kind]; if (f.k !== 'box' && f.k !== 'circle') return m;
  const dx = x - s.x, dz = z - s.z; if (f.k === 'circle') return Math.min(m, Math.hypot(dx, dz) - f.r * s.s);
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw); return Math.min(m, Math.hypot(Math.max(0, Math.abs(dx * c - dz * n) - f.hx * s.s), Math.max(0, Math.abs(dx * n + dz * c) - f.hz)));
}, 9);

describe('between the houses', () => {
  it('every town and village has something of its own, and no more than it can carry', () => {
    for (const t of towns()) {
      const list = t.scape.structures; if (t.hub.r > 40) expect(list.length, t.id).toBeGreaterThan(5);
      if (!t.hub.town) { expect(list.length, t.id).toBeLessThan(200); continue; }
      // In a town out of the rules every hurdle and every cabbage bed is one of them. They cost little because they come out of batches: all that
      // stands in gardens and yards out of one (`town_bits`), everything else out of one for its kind. So it is the batches that are counted here too.
      expect(list.length, t.id).toBeLessThan(2000); expect(new Set(list.map((s) => (s.kind in TOWN_FOOTPRINTS ? 'town_bits' : s.kind))).size, `${t.id}, batches`).toBeLessThan(26);
    }
  });
  it('is not where anybody lives, sells, guards or wakes up', () => {
    for (const { id, plan, hub, scape } of towns()) {
      const list = scape.structures;
      for (const [who, p] of plan.people) expect(room(list, p.x, p.z), `${id} ${who}`).toBeGreaterThan(0.6);
      for (const p of [hub.wake, hub.stone, ...hub.guards]) expect(room(list, p.x, p.z), id).toBeGreaterThan(0.45);
      for (const p of plan.things) expect(room(list, p.x, p.z), `${id} ${p.id}`).toBeGreaterThan(0.9);
      // Of these the browser is not told, so they step aside.
      for (const p of hub.villagers) { const q = besideTown(p); expect(room(townPieces(Math.floor(q.x / 64), Math.floor(q.z / 64)), q.x, q.z), id).toBeGreaterThan(0.3); expect(Math.hypot(q.x - p.x, q.z - p.z), id).toBeLessThan(6.1); }
    }
  });
  it('one gets through on the road', () => {
    const world = collisionForZone(CONTINENT);
    for (const { id, hub } of towns()) for (const r of contRoads()) {
      const way = r.points.filter((p) => Math.hypot(p.x - hub.square.x, p.z - hub.square.z) < hub.r); if (way.length < 3) continue;
      const move = createMoveState(way[0]!.x, way[0]!.z, 0, world); let n = 0;
      for (const p of way) { let there = false; for (let i = 0; i < 400 && !there; i++, n++) { const dx = p.x - move.x, dz = p.z - move.z, l = Math.hypot(dx, dz); if (l < 1.2) there = true; else stepMovement(move, { seq: n, mx: dx / l, mz: dz / l, yaw: 0, jump: false }, PLAYER_SPEED, world); } expect(there, `${id} at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`).toBe(true); }
    }
  });
  it('a browser, which knows less, lays out the same', () => {
    const before = new Map(towns().map((t) => [t.id, JSON.stringify(t.scape)]));
    for (const b of BOOKS) { const plan = unpackPlan(forBrowser(packPlan(planOf(b.id)!)), b); openHomes([plan]); for (const [id, place] of plan.places) if (place.hub) expect(JSON.stringify(townscapeOf(plan, id, place)) === before.get(id), id).toBe(true); }
  });
});
