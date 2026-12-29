import { beforeAll, describe, expect, it, vi } from 'vitest';

/** The caches of every land: their way up, tried with the game's own feet, and what lies up there. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
const load = async () => ({ s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), land: await import('../src/world/land.ts'), world: await import('../src/sim/world.ts'), tele: await import('../src/sim/teleport.ts'), inter: await import('../src/world/interact.ts'), caches: await import('../src/world/frontline/incidents/caches.ts') });
let m: Awaited<ReturnType<typeof load>>;
beforeAll(async () => { m = await load(); m.land.installRealLand(); }, 120_000);
type Hoard = ReturnType<Awaited<ReturnType<typeof load>>['f']['hoardOf']>;

/** From one stone to the next, or from the ground: runs at it, jumps where the ground ends, and lands. `late`: metres later than that. Where he ends up. */
function hop(world: import('@frontier/shared').CollisionWorld, from: { x: number; z: number; y: number }, to: Hoard['steps'][number], late: number): import('@frontier/shared').MoveState {
  const { s } = m, st = s.createMoveState(from.x, from.z, 0, world); st.y = from.y; st.on = from.y > world.height(from.x, from.z) + 0.1; st.grounded = true;
  const l = Math.hypot(to.x - from.x, to.z - from.z), mx = (to.x - from.x) / l, mz = (to.z - from.z) / l, edge = l - to.r - 1.05 + late; let jumped = false;
  for (let i = 0; i < 240; i++) {
    const gone = Math.hypot(st.x - from.x, st.z - from.z), there = st.y > to.y - 0.3 && Math.hypot(st.x - to.x, st.z - to.z) < to.r - 0.2, jump = !jumped && gone > edge - 1.1; if (jump) jumped = true;
    s.stepMovement(st, { seq: i, mx: there ? 0 : mx, mz: there ? 0 : mz, yaw: Math.atan2(mx, mz), jump }, s.PLAYER_SPEED, world);
  }
  return st;
}
describe('an ancient cache', () => {
  it('has a way up in every land that has one, stone by stone, and no stone can be left out', () => {
    const zone = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }).startZone, { collision } = zone, wilds = m.f.FRONT_WILDS.filter((w) => w.kind === 'cache');
    expect(wilds.length).toBeGreaterThan(1);
    for (const w of wilds) {
      const h = m.f.hoardOf(w), said = `${w.id} ${h.steps.map((q) => `${q.kind} ${q.x.toFixed(1)},${q.z.toFixed(1)} r${q.r.toFixed(1)} top ${(q.y - m.s.contHeight(q.x, q.z)).toFixed(1)}`).join(' | ')}`;
      for (const q of h.steps) { zone.land?.warm(q.x, q.z, 30, 99); expect(m.s.waterAt(q.x, q.z), said).toBeFalsy(); expect(m.s.standOn(collision, q.x, q.z, 0.4, q.y + 0.4).y, said).toBeCloseTo(q.y, 0); }
      const first = h.steps[0]!, second = h.steps[1]!, a = Math.atan2(first.x - second.x, first.z - second.z), start = { x: first.x + Math.sin(a) * (first.r + 5), z: first.z + Math.cos(a) * (first.r + 5) };
      let at = { ...start, y: collision.height(start.x, start.z) };
      h.steps.forEach((q, i) => {
        // It need not be the perfect moment: any of these will do, or somebody who plays with a bad line never gets up.
        const tries = [-0.5, -0.2, 0.1, 0.4].map((late) => hop(collision, at, q, late)), good = tries.filter((e) => Math.abs(e.y - q.y) < 0.35 && Math.hypot(e.x - q.x, e.z - q.z) < q.r + 0.4);
        expect(good.length, `${said}, stone ${i}: ${tries.map((e) => `${e.y.toFixed(1)} at ${Math.hypot(e.x - q.x, e.z - q.z).toFixed(1)}`).join(', ')}, wanted ${q.y.toFixed(1)}`).toBeGreaterThan(1);
        const next = h.steps[i + 1]; if (next) { const back = Math.atan2(q.x - next.x, q.z - next.z), r = Math.max(0, q.r - 0.7); at = { x: q.x + Math.sin(back) * r, z: q.z + Math.cos(back) * r, y: q.y }; }
        // Over one of them: too high, whoever he is.
        const far = h.steps[i + 1]; if (far) { const low = i === 0 ? { ...start, y: collision.height(start.x, start.z) } : h.steps[i - 1]!; expect(far.y - low.y, said).toBeGreaterThan(2.2); }
      });
    }
  });

  it('gives once a week to whoever is up there, and nothing to whoever stands below', () => {
    const world = m.world.createWorld([m.s.CONTINENT], 3, 0, { start: 'continent' }), zone = world.startZone, p = m.world.spawnPlayer(zone, 'Orla', 'ranger'), h = m.f.hoardOf(m.f.FRONT_WILDS.find((w) => w.kind === 'cache')!);
    let now = 0; const step = (ms: number): void => { for (let t = 0; t < ms; t += 50) { p.lastInputAt = now; m.world.tickWorld(world, now += 50); for (const q of zone.faults.splice(0)) throw new Error(q.what, { cause: q.err }); } }, best = (): number => Object.entries(p.inv.goods).reduce((n, [id, k]) => n + (m.f.FRONT_MATERIALS.some((x) => x.id === id) ? k : 0), 0);
    const first = h.steps[0]!, foot = { x: h.chest.x + (h.chest.x - first.x) * 0.6, z: h.chest.z + (h.chest.z - first.z) * 0.6 };
    p.god = true; m.tele.teleportPlayer(zone, p, foot.x, foot.z); step(4000);
    const chest = [...zone.npcs.values()].find((e) => m.caches.isCache(zone, e))!; expect(chest).toBeTruthy(); expect(chest.move.y).toBeCloseTo(h.chest.y, 1); const had = best(), bag = p.inv.bag.length;
    m.inter.interact(zone, p, chest.id, zone.now); step(4000); expect(best()).toBe(had);
    // Up, the short way.
    Object.assign(p.move, { x: h.chest.x + 1.4, z: h.chest.z, y: h.chest.y, on: true, grounded: true, vy: 0 }); zone.grid.update(p); step(200); expect(p.move.y).toBeCloseTo(h.chest.y, 0);
    m.inter.interact(zone, p, chest.id, zone.now); expect(p.casting?.def.id).toBe('use_find_cache'); step(5000);
    expect(best()).toBe(had + 11); expect(p.inv.bag.length).toBe(bag + 1);
    m.inter.interact(zone, p, chest.id, zone.now); step(5000); expect(best()).toBe(had + 11);
    // The next Monday.
    m.caches.cacheIn(zone)!.clock = () => Date.now() + 7 * 86_400_000; m.inter.interact(zone, p, chest.id, zone.now); step(5000); expect(best()).toBe(had + 22);
  });
});
