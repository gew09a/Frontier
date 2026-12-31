import { afterAll, describe, expect, it, vi } from 'vitest';

// Which world is played is said before the first module is loaded (shared/src/which.ts).
const before = vi.hoisted(() => { const g = globalThis as { frontierWorld?: string }, was = g.frontierWorld; g.frontierWorld = 'frontline'; return was; });
afterAll(() => { (globalThis as { frontierWorld?: string }).frontierWorld = before; });

import { CLASS_IDS, ENEMIES, REGIONS, REGION_IDS, type EnemyId } from '@frontier/shared';
import { FRONT_PLAN, STANDS, crudeKit, deepOn, gapNow, finePowerOf, gapMult, landAt, levelOf, nodeOf, powerAt, powerOf, standsTo, strengthFor, strengthOf } from '@frontier/shared/frontline';
import { createEnemy } from '../src/sim/entities.ts';
import { damage, heal } from '../src/sim/combat/damage.ts';
import { recalcStats } from '../src/sim/combat/progression.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import { createArena, emptyField } from '../../../tests/bots/arena.ts';
import { fight, footOf, party, type Foe } from '../../../tests/bots/frontPower.ts';

describe('who has how much', () => {
  it('goes by what they hold and how deep in the land, and nowhere by who is online', () => {
    expect([powerAt('picket', 0), powerAt('picket', 1), powerAt('post', 0), powerAt('village', 0), powerAt('village', 1), powerAt('town', 1), powerAt('town', 1, { lord: true })]).toEqual([115, 125, 130, 135, 145, 165, 180]);
    expect(powerAt('town', 1, { own: 175, lord: true, awake: true })).toBe(180);
    for (const n of FRONT_PLAN.nodes) if (n.ring > 0) {
      const p = powerOf(levelOf(FRONT_PLAN, n.id, 0)), out = powerOf(levelOf(FRONT_PLAN, n.id, 0, 'scout')), lord = powerOf(levelOf(FRONT_PLAN, n.id, 0, 'lord'));
      expect([n.id, p >= 125 && p <= 170, out < p, lord > p, Number.isInteger(p)]).toEqual([n.id, true, true, true, true]);
    }
    const first = FRONT_PLAN.nodes.filter((n) => landAt(FRONT_PLAN, n.id).id === FRONT_PLAN.lands[0]!.id && n.ring === 1);
    for (const n of first) expect(powerOf(levelOf(FRONT_PLAN, nodeOf(FRONT_PLAN, n.id).id, 0))).toBeGreaterThanOrEqual(130);
  });
  it('and the wild ones by country: weak at the portal, and no country beyond the best gear by more than a little', () => {
    const all = REGION_IDS.map((r) => REGIONS[r].levels.map(powerOf));
    expect(Math.min(...all.map((l) => l[0]!))).toBe(85); expect(Math.max(...all.map((l) => l[1]!))).toBeLessThanOrEqual(175);
  });
});

describe('what lies between two', () => {
  it('is the same share both ways, and has an end', () => {
    expect(gapMult(strengthFor(100), strengthFor(130))).toBeCloseTo(1 - 3 * gapNow().per10); expect(gapMult(strengthFor(130), strengthFor(100))).toBeCloseTo(1 + 3 * gapNow().per10);
    expect(gapMult(12, 12)).toBe(1); expect(gapMult(strengthFor(100), strengthFor(180))).toBeCloseTo(1 - gapNow().most);
  });
  it('counts between a player and an enemy, both ways, and between nobody else; and never for healing', () => {
    const mean = (n: number, f: () => number): number => { let s = 0; for (let i = 0; i < n; i++) s += f(); return s / n; };
    const a = createArena(emptyField([]), 1), s = a.join('warrior', 0, 0), o = a.join('mage', 4, 0), foe = (power: number) => { const e = createEnemy(a.zone.nextId(), ENEMIES['front:spear' as EnemyId], strengthFor(power), 2, 2, 0, 0, null, a.zone.collision); e.stats = { ...e.stats, maxHp: 1e9, armor: 0 }; e.hp = 1e9; a.zone.entities.set(e.id, e); a.zone.enemies.set(e.id, e); return e; };
    s.p.inv = { ...s.p.inv, gear: crudeKit('warrior', () => 'x').gear }; recalcStats(s.p); expect(s.p.level).toBe(12);
    const weak = foe(100), strong = foe(130), spec = { base: 100, coeff: 0, school: 'fire' as const, abil: null, kind: 'dot' as const };
    const deal = (e: ReturnType<typeof foe>): number => mean(400, () => damage(a.zone, snapshotAttacker(s.p), e, spec)), take = (e: ReturnType<typeof foe>): number => mean(400, () => { s.p.hp = s.p.stats.maxHp = 1e6; return damage(a.zone, snapshotAttacker(e), s.p, spec); });
    expect(deal(strong) / deal(weak)).toBeCloseTo(1 - 3 * gapNow().per10, 1); expect(take(strong) / take(weak)).toBeCloseTo(1 + 3 * gapNow().per10, 1);
    const mend = (level: number): number => { o.p.level = level; return mean(400, () => { s.p.hp = 1; return heal(a.zone, snapshotAttacker(o.p), s.p, { base: 100, coeff: 0, abil: 'arcane_mend', kind: 'hot' }); }); };
    expect(mend(19) / mend(12)).toBeCloseTo(1, 1);
  });
});

describe('how somebody stands to me', () => {
  it('has seven steps, each with a sign of its own, so that nobody needs the colour', () => {
    expect([60, 80, 100, 110, 120, 130, 145].map((p) => standsTo(p, 100).id)).toEqual(['grey', 'green', 'white', 'yellow', 'orange', 'red', 'skull']);
    expect(new Set(STANDS.map((q) => `${q.arrows}${q.id === 'skull'}`)).size).toBe(STANDS.length);
  });
  it('and my own number goes up with the smallest ring', () => {
    const { gear } = crudeKit('warrior', () => 'x'), better = { ...gear, finger1: { ...gear.finger1!, ilvl: 13 } };
    expect(finePowerOf(gear)).toBe(100); expect(strengthOf(gear)).toBe(12); expect(finePowerOf(better)).toBeGreaterThan(100);
  });
});

// tests/bots/frontPower.ts prints the whole table, with more seeds.
describe('what gear can do and what it cannot', () => {
  const one = (id: string, power: number) => (): Foe[] => [{ id, power }], men = (n: number, power: number) => (): Foe[] => ['front:spear', 'front:axe', 'front:slinger', 'front:spear', 'front:singer'].slice(0, n).map((id) => ({ id, power }));
  const foot = (power: number) => (seed: number): Foe[] => one(['front:spear', 'front:axe', 'front:slinger'][seed % 3]!, power)();
  it('crude: small beasts yes, a scout is close, a soldier of a post is a loss', () => {
    for (const c of CLASS_IDS) {
      const w = { power: 100, rank: 1 }, beast = fight(c, w, one('front:wild_tide_goat', 90), 9), scout = fight(c, w, footOf(1, 120), 36), post = fight(c, w, footOf(1, 130), 36);
      expect([c, beast.wins, beast.left > 0.6]).toEqual([c, 1, true]); /* With a longbow one has the better of him by now, but not for nothing. */ expect([c, scout.wins > 0.4 && (scout.wins < 1 || c === 'ranger'), scout.left < (deepOn() ? 0.75 : 0.55), scout.wins]).toEqual([c, true, true, scout.wins]); /* Behind the lines (DEEP) gear holds less of a gap, and he can be beaten. */ expect([c, post.wins <= (deepOn() ? 0.85 : 0.34), post.wins]).toEqual([c, true, post.wins]);
    }
  }, 60_000);
  it('of their own power: one is a fight, a squad never; and three people who keep together have that squad', () => {
    for (const p of [130, 160]) {
      for (const c of CLASS_IDS) { const w = { power: p, rank: 6 }, k = fight(c, w, foot(p), 12); expect([c, k.wins > 0.84, k.seconds > 6 && k.seconds < 13]).toEqual([c, true, true]); expect([c, fight(c, w, men(5, p), 9).wins]).toEqual([c, 0]); }
      expect(party(['warrior', 'mage', 'ranger'], { power: p, rank: 6 }, men(5, p)(), 6).wins).toBeGreaterThan(0.8);
      expect(party(['warrior', 'mage', 'ranger'], { power: p - 30, rank: 3 }, men(5, p)(), 6).wins).toBeLessThan(0.2);
    }
  }, 120_000);
});
