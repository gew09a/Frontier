import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

/** Over the border of the coast on the page: nobody gets over it before the ground behind it is there, and then the arrow leads through the open gate and back, and feet follow it (shared frontline/near). */
vi.hoisted(() => { const g = globalThis as { frontierWorld?: string; frontierNear?: string }; g.frontierWorld = 'frontline'; g.frontierNear = '1'; });
afterAll(() => { delete (globalThis as { frontierNear?: string }).frontierNear; });
const load = async () => ({ s: await import('@frontier/shared'), f: await import('@frontier/shared/frontline'), g: await import('../src/ui/logic/route/guide.ts'), at: await import('../src/ui/logic/route/grounds.ts'), n: await import('../src/game/nearLand.ts'), land: await import(/* @vite-ignore */ new URL('../../server/src/world/land.ts', import.meta.url).href) as { installRealLand(): void; readNeighbor(id: string): never } });
let m: Awaited<ReturnType<typeof load>>; interface P { x: number; z: number }
beforeAll(async () => { m = await load(); m.land.installRealLand(); m.f.settleFrontline(); }, 120_000);
/** Above the last hairpin below the gate: in it the arrow cuts the corner over a ledge, neighbor or not. */
const COAST = { x: 2822, z: 523 }, VALE = { x: 3300, z: 760 };

describe('Eastgate', () => {
  it('holds whoever is there before the ground behind it is', () => {
    expect(m.n.mayGo(2905, 588, 0.83, 0.55)).toBe(true); expect(m.n.mayGo(2914, 594, 0.83, 0.55)).toBe(false); expect(m.n.mayGo(2914, 594, -0.83, -0.55)).toBe(true);
  });
  it('is led through in both directions, also by an arrow that was there before', () => {
    const guide = m.g.createGuide(m.at.aldermarkGround(4)), world = m.s.collisionForZone(m.s.ZONES.continent); let now = 1000;
    for (let i = 0; i < 40; i++) { now += 50; guide.lead('t', { ...COAST } as never, 1, VALE, now); guide.work(50, now); }
    (world as import('@frontier/shared').LandCollision).renew(() => true); m.f.nearArrives('eastwood', m.land.readNeighbor('eastwood')); expect(m.n.mayGo(2914, 594, 0.83, 0.55)).toBe(true);
    const walk = (from: P, to: P): { gone: number; over: P | null } => {
      const me = m.s.createMoveState(from.x, from.z, 0, world); let gone = 0, held = 0, over: P | null = null;
      for (let i = 0; i < 9000; i++) {
        now += m.s.INPUT_DT * 1000; if (Math.hypot(to.x - me.x, to.z - me.z) < 3) return { gone, over };
        guide.work(50, now); const l = guide.lead('t', me as never, 1, to, now); if (!guide.way('t')) continue; const dx = l.x - me.x, dz = l.z - me.z, d = Math.hypot(dx, dz) || 1, { x, z } = me, was = m.f.nearAt(x, z);
        m.s.stepMovement(me, { seq: i, mx: dx / d, mz: dz / d, yaw: Math.atan2(dx, dz), jump: held > 20 && i % 20 === 0, ability: null, target: null, dtMs: 50 } as never, m.s.PLAYER_SPEED, world);
        if (m.f.nearAt(me.x, me.z) !== was) over = { x: me.x, z: me.z }; const step = Math.hypot(me.x - x, me.z - z); gone += step; held = step < 0.05 ? held + 1 : 0;
      }
      return { gone: Infinity, over };
    };
    for (const [a, b] of [[COAST, VALE], [VALE, COAST]] as const) { const w = walk(a, b); expect(w.gone).toBeLessThan(1400); expect(Math.hypot(w.over!.x - 2915, w.over!.z - 595), 'through the gate').toBeLessThan(12); }
  }, 240_000);
});
