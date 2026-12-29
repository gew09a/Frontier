import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => { process.env.WORLD = 'frontline'; });
const load = async () => ({ s: await import('@frontier/shared'), c: await import('@frontier/shared/crafts'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts'), w: await import('../src/sim/world.ts'), war: await import('../src/world/frontline/war/state.ts'), run: await import('../src/world/frontline/war/run.ts'), tele: await import('../src/sim/teleport.ts') });
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);

describe('the workshop of every place', () => {
  it('has a bench one gets near enough to, on foot, from the road side of the house', () => {
    const { s, f } = m, world = m.w.createWorld([s.CONTINENT], 3, 0, { start: 'continent' }), zone = world.startZone, war = m.war.warIn(zone)!, p = m.w.spawnPlayer(zone, 'Orla', 'warrior'); p.god = true;
    let now = 0; const step = (n: number): void => { for (let i = 0; i < n; i++) { p.lastInputAt = now; m.w.tickWorld(world, now += 50); } }, far: string[] = [];
    for (const d of f.FRONT_PLAN.nodes) {
      const shop = d.plots.find((q) => q.kind === 'workshop')!; if (d.ring > 0) m.run.act(war, { t: 'phase', node: d.id, to: 'front' });
      Object.assign(war.war.nodes[d.id], { growth: 2, garrison: 4, plots: { board: 1, shrine: 1, palisade: 1, barracks: 1, workshop: 1 } }); war.war = { ...war.war }; m.tele.teleportPlayer(zone, p, d.yard.x, d.yard.z); step(60);
      const e = [...zone.npcs.values()].find((o) => o.craft && Math.hypot(o.move.x - shop.x, o.move.z - shop.z) < 8); if (!e) { far.push(`${d.name}: no bench`); continue; }
      // Straight at it from eight metres before the door, a little to either side.
      let best = Infinity; for (const aside of [-2, 0, 2]) {
        const a = s.createMoveState(shop.x + Math.sin(shop.yaw) * 9 + Math.cos(shop.yaw) * aside, shop.z + Math.cos(shop.yaw) * 9 - Math.sin(shop.yaw) * aside, 0, zone.collision);
        for (let i = 0; i < 200; i++) { const dx = e.move.x - a.x, dz = e.move.z - a.z, l = Math.hypot(dx, dz); best = Math.min(best, l); if (l < 0.3) break; s.stepMovement(a, { seq: i, mx: dx / l, mz: dz / l, yaw: 0, jump: false, my: 0, fast: false }, 5, zone.collision); }
      }
      if (best > m.c.WORK_NEAR - 0.3) far.push(`${d.name}: ${best.toFixed(1)} m`);
    }
    expect(far).toEqual([]);
  }, 200_000);
});
