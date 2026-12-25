import { BREATH, BRIARVALE, DIVING, SWIMMING, SWIM_DEPTH, airLeft } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { createArena, emptyField, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';
import { teleportPlayer } from '../src/sim/teleport.ts';
import { DROWNING } from '../src/sim/systems/waters.ts';

const DEEP = { x: 214, z: 60 };
/** Somebody afloat in the middle of Stillmere's lake. */
function afloat(cls: 'warrior' | 'mage' | 'ranger' = 'warrior'): { a: Arena; s: SimPlayer } {
  const a = createArena(BRIARVALE, 7, { start: 'briarvale' }), s = a.join(cls);
  teleportPlayer(a.zone, s.p, DEEP.x, DEEP.z); a.run(400);
  return { a, s };
}
const dive = (a: Arena, s: SimPlayer, ms: number): void => { s.input.my = -1; a.run(ms); s.input.my = 0; };
const blowsOf = (a: Arena, s: SimPlayer): number => a.events('dmg').filter((e) => e.dst === s.p.id && e.abil === DROWNING).length;

describe('under water', () => {
  it('one swims, dives, is seen at the depth one is at, and breathes again above', () => {
    const { a, s } = afloat(); expect(s.p.move.mode).toBe(SWIMMING); expect(s.p.self.air ?? null).toBeNull();
    dive(a, s, 1500); expect(s.p.move.mode).toBe(DIVING); expect(s.p.wire.alt).toBeCloseTo(s.p.move.y, 1); expect(s.p.move.y).toBeLessThan(-SWIM_DEPTH - 3);
    a.run(10_000); const air = s.p.self.air!; expect(airLeft(air, a.zone.now)).toBeGreaterThan(BREATH.seconds - 13); expect(airLeft(air, a.zone.now)).toBeLessThan(BREATH.seconds - 9);
    s.input.my = 1; a.run(3000); s.input.my = 0; expect(s.p.move.mode).toBe(SWIMMING); a.run(2500); expect(s.p.self.air).toBeNull(); expect(blowsOf(a, s)).toBe(0);
  });
  it('without breath it hurts in steps, and whoever turns round then gets up alive from the deepest place', () => {
    const { a, s } = afloat(); dive(a, s, 3000); a.run((BREATH.seconds - 3) * 1000 - 500); expect(blowsOf(a, s)).toBe(0); expect(s.p.hp).toBe(s.p.stats.maxHp);
    a.run(1600); expect(blowsOf(a, s)).toBe(1); a.run(BREATH.hurtMs * 3); expect(blowsOf(a, s)).toBeGreaterThanOrEqual(3); expect(blowsOf(a, s)).toBeLessThanOrEqual(4); expect(s.p.hp).toBeGreaterThan(s.p.stats.maxHp * 0.6);
    s.input.my = 1; a.run(5000); s.input.my = 0; expect(s.p.move.mode).toBe(SWIMMING); expect(s.p.state).not.toBe('dead'); const n = blowsOf(a, s); a.run(4000); expect(blowsOf(a, s)).toBe(n);
  });
  it('whoever stays down dies, and no sooner than that takes', () => {
    const { a, s } = afloat(); dive(a, s, 3000); a.run((BREATH.seconds - 3) * 1000); const from = a.zone.now;
    while (s.p.state !== 'dead' && a.zone.now < from + 60_000) a.run(200);
    expect(s.p.state).toBe('dead'); expect(a.zone.now - from).toBeGreaterThan(18_000); a.run(300); expect(s.p.self.air).toBeNull();
  });
  it('one can cast while hanging in the water, and not while swimming on, up or down included', () => {
    const bed = -10, water = () => ({ kind: 'lake' as const, level: 0, depth: 10, flowX: 0, flowZ: 0 }), height = () => bed;
    const a = createArena({ ...emptyField([{ enemy: 'skirmisher', x: 0, z: 0, roam: 0 }]), height, water, under: { height, water } }, 3), s = a.join('mage', 0, 14), e = a.enemy('skirmisher');
    s.p.god = true; s.p.move.mode = SWIMMING; s.p.move.y = -SWIM_DEPTH; a.run(300); dive(a, s, 700); a.run(600); expect(s.p.move.mode).toBe(DIVING); expect(s.p.control.moving).toBe(false);
    const one = (after?: () => void): string[] => { a.run(3000); s.face(e.id); s.p.target = e.id; const n = a.log.length; s.cast('firebolt', e.id); a.run(500); after?.(); a.run(3500); return a.log.slice(n).filter((q) => q.e === 'castStop' && q.src === s.p.id).map((q) => (q as { reason: string }).reason); };
    expect(one()).toEqual([]); expect(one(() => { s.input.my = 1; })).toEqual(['moved']);
  });
});
