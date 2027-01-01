import { describe, expect, it } from 'vitest';
import type { GameEvent } from '../src/protocol.ts';
import { createMeter, finish, record, type Report } from '../src/proving/meter.ts';

type At = readonly [now: number, ev: GameEvent];
const hit = (src: number, dst: number, abil: string | null, amt: number, more: object = {}): GameEvent => ({ e: 'dmg', src, dst, abil, amt, crit: false, school: 'physical', kind: abil ? 'direct' : 'auto', ...more });
const aura = (dst: number, id: string, on: boolean, src = 2): GameEvent => ({ e: 'aura', dst, src, aura: id, on });
const fire = (src: number, abil: string | null, at: number): GameEvent => ({ e: 'fire', src, abil, target: null, x: 0, z: 0, yaw: 0, at, hitAt: at });
const read = (evs: readonly At[], end = 10_000, owner?: (id: number) => number): Report[] => { const m = createMeter([1, 2], 0, owner); for (const [now, ev] of evs) record(m, ev, now); return finish(m, end); };

describe('the meter', () => {
  it('adds up what each ability did, a ward\'s share included, and what reached the other one', () => {
    const [a, b] = read([[100, hit(1, 2, 'fireball', 30)], [200, hit(1, 2, 'fireball', 50, { crit: true, absorbed: 20 })], [300, hit(1, 2, null, 5)]]) as [Report, Report];
    expect(a.damage).toBe(105); expect(a.deeds.map((d) => [d.abil, d.damage, d.hits, d.crits, d.largest])).toEqual([['fireball', 100, 2, 1, 70], ['', 5, 1, 0, 5]]);
    expect(b).toMatchObject({ taken: 85, absorbed: 20 }); expect(b.blows[0]).toMatchObject({ from: 1, abil: 'fireball', amount: 80, largest: 50 });
  });
  it('counts a companion as his owner, and no blow against oneself as a deed', () => {
    const [a] = read([[100, hit(7, 2, null, 12)], [100, hit(1, 1, null, 9)]], 1000, (id) => (id === 7 ? 1 : id)) as [Report];
    expect(a.damage).toBe(12); expect(a.taken).toBe(9);
  });
  it('tells healing that was needed from healing that was not', () => {
    const [a] = read([[100, { e: 'heal', src: 1, dst: 2, abil: 'arcane_mend', amt: 40, over: 15, crit: false, kind: 'direct' }]]) as [Report];
    expect(a).toMatchObject({ healing: 40, over: 15 });
  });
  it('measures stuns and slows once, however many lie over each other', () => {
    const [a] = read([[1000, aura(1, 'shield_bash_stun', true)], [2000, aura(1, 'stillness', true)], [3000, aura(1, 'shield_bash_stun', false)], [4000, aura(1, 'stillness', false)], [5000, aura(1, 'hobbled', true)], [6000, aura(1, 'hobbled', false)], [9000, aura(1, 'chilled', true)]]) as [Report];
    expect(a).toMatchObject({ stunnedMs: 3000, slowedMs: 2000, rootedMs: 0 });
  });
  it('knows a stun again that somebody else has taken over', () => {
    expect(read([[1000, aura(1, 'stillness', true, 2)], [3000, aura(1, 'stillness', false, 3)]])[0]!.stunnedMs).toBe(2000);
  });
  it('measures the time without anything in hand: not casts, not the wait after an instant, not a stun', () => {
    const [a] = read([
      [1000, { e: 'castStart', src: 1, abil: 'fireball', target: 2, start: 1000, end: 3000 }], [3000, fire(1, 'fireball', 3000)],
      [3500, aura(1, 'shield_bash_stun', true)], [5500, aura(1, 'shield_bash_stun', false)],
      [5500, fire(1, 'frost_nova', 5500)],
    ]) as [Report];
    // 0 to 1 s, 3 to 3.5 s, 6.5 to 10 s.
    expect(a.idleMs).toBe(5000);
  });
  it('ends a cast where it was broken off, and says by whom', () => {
    const [a, b] = read([[0, { e: 'castStart', src: 1, abil: 'fireball', target: 2, start: 0, end: 2000 }], [500, { e: 'castStop', src: 1, abil: 'fireball', reason: 'interrupted', by: 2 }]], 1000) as [Report, Report];
    expect(a.idleMs).toBe(500); expect(b.interrupts).toBe(1);
  });
  it('says who fell, when, to whom and to what, and stops counting for him', () => {
    const [a] = read([[1000, aura(1, 'hobbled', true)], [4000, hit(2, 1, 'fireball', 99)], [4000, { e: 'death', id: 1, by: 2 }], [5000, aura(1, 'hobbled', false)]]) as [Report];
    expect(a).toMatchObject({ fell: { at: 4000, by: 2, abil: 'fireball' }, liveMs: 4000, slowedMs: 3000, idleMs: 4000 });
  });
});
