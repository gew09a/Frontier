import { beforeAll, describe, expect, it, vi } from 'vitest';

/** Whoever is sent out on his first evening and does nothing but walk where the arrow points gets there on his own feet: over the real ground, between the real walls. */
vi.hoisted(() => { (globalThis as { frontierWorld?: string }).frontierWorld = 'frontline'; });
const load = async () => ({ s: await import('@frontier/shared'), c: await import('@frontier/shared/crafts'), f: await import('@frontier/shared/frontline'), g: await import('../src/ui/logic/route/guide.ts'), at: await import('../src/ui/logic/route/grounds.ts') });
let m: Awaited<ReturnType<typeof load>>;
interface P { x: number; z: number }
beforeAll(async () => { m = await load(); (await import(/* @vite-ignore */ new URL('../../server/src/world/land.ts', import.meta.url).href) as { installRealLand(): void }).installRealLand(); }, 120_000);

/** Metres he has walked; Infinity: he never gets there. As soon as he sees it the arrow points at the thing itself, and no longer along the way. */
const SEEN_M = 80;
/** One for all of them, as a page has. */
let sheet: ReturnType<Awaited<ReturnType<typeof load>>['at']['aldermarkGround']> | null = null;
function follow(from: P, to: P, near = 2.4): number {
  const guide = m.g.createGuide(sheet ??= m.at.aldermarkGround(/* avoid.ts, WILDER */ 4)), world = m.s.collisionForZone(m.s.ZONES.continent), me = m.s.createMoveState(from.x, from.z, 0, world); let now = 1000, gone = 0, held = 0;
  for (let i = 0; i < 9000; i++, now += m.s.INPUT_DT * 1000) {
    const off = Math.hypot(to.x - me.x, to.z - me.z); if (off < near) return Math.round(gone);
    let l: P = to; if (off > SEEN_M) { guide.work(50, now); l = guide.lead('t', me as never, 1, to, now); if (!guide.way('t')) continue; }
    const dx = l.x - me.x, dz = l.z - me.z, d = Math.hypot(dx, dz) || 1, { x, z } = me;
    m.s.stepMovement(me, { seq: i, mx: dx / d, mz: dz / d, yaw: Math.atan2(dx, dz), jump: held > 20 && i % 20 === 0, ability: null, target: null, dtMs: 50 } as never, m.s.PLAYER_SPEED, world);
    const step = Math.hypot(me.x - x, me.z - z); gone += step; held = step < 0.05 ? held + 1 : 0;
  }
  return Infinity;
}
describe('the way the arrow leads', () => {
  it('leads from the camp to everything a newcomer is sent for', () => {
    const home = m.f.FRONT_PLAN.start, near = m.c.CRAFT_NODES.filter((n) => /wreck_oak|strand_iron|red_flax/.test(n.id) && Math.hypot(n.x - home.x, n.z - home.z) < 520), rise = m.s.PLACES['front:shore.0_hill' as keyof typeof m.s.PLACES]!;
    const all = [...near, { id: 'the rise', x: rise.x, z: rise.z }, ...m.f.COUNTERS.map((c, i) => ({ id: `counter ${i}`, x: c.x, z: c.z }))].map((n) => ({ id: n.id, air: Math.round(Math.hypot(n.x - home.x, n.z - home.z)), led: follow(home, n) }));
    expect(all.length).toBeGreaterThan(18); // The three who count us sit outside our line, beyond the brook and the scarp: one goes round.
    expect(all.filter((o) => o.led > o.air * (o.id.startsWith('counter') ? 2.2 : 1.6) + 60).map((o) => `${o.id}: ${o.led} m for ${o.air}`)).toEqual([]);
  }, 240_000);
  it('and from each heap to the next ones, from whichever side he comes', () => {
    const home = m.f.FRONT_PLAN.start, near = m.c.CRAFT_NODES.filter((n) => /wreck_oak|strand_iron|red_flax/.test(n.id) && Math.hypot(n.x - home.x, n.z - home.z) < 470), bad: string[] = [];
    for (const n of near) for (const o of near.filter((q) => q !== n).sort((a, b) => Math.hypot(a.x - n.x, a.z - n.z) - Math.hypot(b.x - n.x, b.z - n.z)).slice(0, 5)) { const air = Math.hypot(n.x - o.x, n.z - o.z), gone = follow(o, n); if (gone > air * 2 + 80) bad.push(`${o.id} to ${n.id}: ${gone} m for ${Math.round(air)}`); }
    expect(bad).toEqual([]);
  }, 400_000);
  it('keeps out of their places and off their checkpoints on the way to somewhere behind the front, and goes through what is ours', async () => {
    const { createAvoid, WILDER } = await import('../src/ui/frontline/avoid.ts'), g = m.at.aldermarkGround(WILDER), avoid = createAvoid(g), guide = m.g.createGuide(g), P = m.f.FRONT_PLAN, home = P.start, bad: string[] = []; let now = 1000;
    const front = (ours: readonly string[]) => ({ nodes: new Map(P.nodes.map((n) => [n.id, { phase: n.ring === 0 || ours.includes(n.id) ? 'front' as const : 'enemy' as const }])), pickets: new Map(P.pickets.map((q) => [q.id, { by: ours.length ? 'none' as const : 'them' as const }])) });
    const way = (key: string, to: P): readonly P[] => { for (let i = 0; i < 4000; i++) { now += 50; guide.lead(key, home, 12, to, now); guide.work(50, now); const w = guide.way(key); if (w) return w.line; } return []; };
    expect(avoid.tell(front([]))).toBe(true); expect(avoid.tell(front([])), 'nothing new').toBe(false);
    for (const h of m.f.HAUNTS.filter((q) => ['stockade', 'depot', 'landing', 'siegeyard'].includes(q.id))) {
      const l = way(h.id, h); if (l.length < 2) { bad.push(`no way to ${h.id}`); continue; }
      for (const o of [...P.nodes.filter((n) => n.ring > 0), ...P.pickets]) if (l.some((p) => Math.hypot(p.x - o.x, p.z - o.z) < o.r)) bad.push(`to ${h.name} through ${'name' in o ? o.name : o.id}`);
    }
    expect(bad).toEqual([]);
    // The road through a village of ours is the way again.
    const there = P.nodes.find((n) => n.name === 'Greenfield')!, depot = m.f.HAUNTS.find((h) => h.id === 'depot')!; expect(avoid.tell(front(P.nodes.map((n) => n.id)))).toBe(true); guide.forget(); const old = guide.way('depot')!.line; for (let i = 0; i < 4000 && guide.way('depot')?.line === old; i++) { now += 50; guide.lead('depot', home, 12, depot, now); guide.work(50, now); }
    expect(guide.way('depot')!.line.some((p) => Math.hypot(p.x - there.x, p.z - there.z) < there.r)).toBe(true);
  }, 240_000);
  it('leads round the hairpins below Eastgate, the Moor Pass and the Coast Road gate, and not over the scarp between their legs, on foot and on a horse', async () => {
    const { createAvoid, WILDER } = await import('../src/ui/frontline/avoid.ts'), g = m.at.aldermarkGround(WILDER), world = m.s.collisionForZone(m.s.ZONES.continent), bad: string[] = []; createAvoid(g);
    for (const [where, low, high] of [['Eastgate', { x: 2750, z: 464 }, { x: 2822, z: 523 }], ['Moor Pass', { x: 2617, z: -2387 }, { x: 2653, z: -2427 }], ['Coast Road', { x: -2879, z: -1636 }, /* Behind the gate the neighbor has a road of his own. */ m.f.NEAR_LANDS.length > 0 ? { x: -3140, z: -1603 } : { x: -3254, z: -1624 }], ['Moor Pass road', { x: 2735, z: -2324 }, { x: 2617, z: -2387 }]] as const) for (const [a, b] of [[low, high], [high, low]] as const) for (const pace of [1, m.s.RIDE.pace]) {
      const guide = m.g.createGuide(g), me = m.s.createMoveState(a.x, a.z, 0, world); let now = 1000, i = 0, off = Infinity, held = 0;
      for (; i < 15000 && off > 8; i++, now += m.s.INPUT_DT * 1000) { guide.work(50, now); const l = guide.lead('t', me as never, 12, b, now); if (!guide.way('t')) continue; const dx = l.x - me.x, dz = l.z - me.z, d = Math.hypot(dx, dz) || 1, { x, z } = me; m.s.stepMovement(me, { seq: i, mx: dx / d, mz: dz / d, yaw: Math.atan2(dx, dz), jump: held > 20 && i % 20 === 0, ability: null, target: null, dtMs: 50 } as never, m.s.PLAYER_SPEED * pace, world); held = Math.hypot(me.x - x, me.z - z) < 0.05 ? held + 1 : 0; off = Math.hypot(b.x - me.x, b.z - me.z); }
      if (off > 8) bad.push(`${where} ${a === low ? 'up' : 'down'} at ${pace}: stands at ${Math.round(me.x)}, ${Math.round(me.z)}`);
    }
    expect(bad).toEqual([]);
  }, 240_000);
});
