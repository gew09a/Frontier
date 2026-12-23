import { AURAS, CLASSES, OUT_OF_COMBAT_MS, PULL_MELEE, PULL_RANGED, addThreat, threatPercent, type EnemySpawn } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { applyAura } from '../src/sim/combat/auras.ts';
import { damage } from '../src/sim/combat/damage.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import { addThreatTo } from '../src/sim/combat/threat.ts';
import { refreshBuild } from '../src/world/talents.ts';
import type { EnemyEntity, Entity } from '../src/sim/entities.ts';
import { createArena, emptyField, type Arena } from '../../../tests/bots/arena.ts';

const mob = (x = 0, z = 0, enemy: EnemySpawn['enemy'] = 'skirmisher'): EnemySpawn => ({ enemy, x, z, roam: 0 });

/** Huge health pool and no attacks: measures what players do without anything dying. */
function tame(e: EnemyEntity): EnemyEntity {
  e.stats = { ...e.stats, maxHp: 1e9, armor: 0 };
  e.hp = 1e9;
  e.def = { ...e.def, abilities: [], auto: { ...e.def.auto, range: -10 }, speed: 0, leashRadius: 1e9 };
  // A standing target counts as busy, or it would give up on players it cannot reach.
  Object.defineProperty(e.ai, 'usefulAt', { get: () => Infinity, set: () => {} });
  return e;
}
const hit = (a: Arena, by: Entity, dst: Entity, base: number): number => damage(a.zone, { ...snapshotAttacker(by), crit: 0 }, dst, { base, coeff: 0, school: 'arcane', abil: null, kind: 'direct' });

describe('damage and healing', () => {
  it('delivers projectiles after distance / speed, on the first tick at or after hitAt', () => {
    const a = createArena(emptyField([mob()]), 2);
    const e = tame(a.enemy('skirmisher'));
    const r = a.join('ranger', 0, 20);
    r.face(e.id);
    r.cast('quick_shot', e.id);
    a.run(1000);
    const fire = a.events('fire').find((f) => f.abil === 'quick_shot')!;
    expect(fire.hitAt - fire.at).toBeCloseTo(((20 - e.radius) / 46) * 1000, 0);
    const dmg = a.events('dmg').find((d) => d.abil === 'quick_shot')!;
    expect(dmg.t).toBeGreaterThanOrEqual(fire.hitAt);
    expect(dmg.t - fire.hitAt).toBeLessThan(50);
    expect(dmg).toMatchObject({ src: r.p.id, dst: e.id, kind: 'direct', school: 'physical' });
  });

  it('auto-attack starts with the first ability, keeps its rhythm, pauses while casting', () => {
    const a = createArena(emptyField([mob()]), 2);
    const e = tame(a.enemy('skirmisher'));
    const m = a.join('mage', 0, 15);
    m.face(e.id);
    m.cast('arcane_blast', e.id);
    a.run(10_000);
    const autos = a.events('fire').filter((f) => f.abil === null);
    expect(m.p.self.auto).toBe(true);
    expect(autos.length).toBe(Math.floor(10_000 / CLASSES.mage.auto.intervalMs) + 1);
    const before = autos.length;
    a.run(6000, () => { m.p.self.res = 120; if (!m.p.queued) m.cast('firebolt', e.id); });
    expect(a.events('fire').filter((f) => f.abil === null).length - before).toBeLessThanOrEqual(1);
    m.do({ t: 'stopCast' });
    m.do({ t: 'auto', on: false });
    a.run(2000);
    expect(m.p.self.auto).toBe(false);
  });

  it('warriors gain rage from dealing and from taking damage', () => {
    const a = createArena(emptyField([mob()]), 2);
    const e = tame(a.enemy('skirmisher'));
    const w = a.join('warrior', 0, 2.5);
    w.attack(e.id);
    a.run(100);
    expect(w.p.self.res).toBe(CLASSES.warrior.auto.resourceGain);
    hit(a, e, w.p, w.p.stats.maxHp / 2 / 1.0);
    expect(w.p.self.res).toBeGreaterThan(CLASSES.warrior.auto.resourceGain + 20);
  });

  it('never hits friends: areas skip players, a heal skips enemies', () => {
    const a = createArena(emptyField([mob()]), 2);
    const e = tame(a.enemy('skirmisher'));
    const m = a.join('mage', 0, 3), w = a.join('warrior', 0.5, 3), r = a.join('ranger', -0.5, 3);
    for (const s of [m, w, r]) { s.p.level = 3; s.face(e.id); s.p.self.res = 100; s.p.hp = 40; }
    e.hp = 1e9 - 500;
    m.cast('frost_nova'); w.cast('cleave'); r.cast('volley', e.id);
    a.run(1500);
    m.cast('meteor', e.id);
    a.run(3500);
    m.p.level = 5; m.p.talents = { learn_mend: 1 }; refreshBuild(m.p);
    m.cast('arcane_mend', w.p.id);
    a.run(1500);
    expect(new Set(a.events('dmg').map((d) => d.dst))).toEqual(new Set([e.id]));
    expect(new Set(a.events('heal').map((h) => h.dst))).toEqual(new Set([w.p.id]));
    const refused = m.cast('firebolt', w.p.id);
    a.run(100);
    expect(m.result(refused)).toBe('badTarget');
    // A hostile target on a friendly spell falls back to the caster.
    m.cast('arcane_mend', e.id);
    a.run(1500);
    expect(a.events('heal').at(-1)).toMatchObject({ dst: m.p.id, abil: 'arcane_mend' });
  });

  it('cleave needs the enemy in front, volley hits the ground around the target', () => {
    const a = createArena(emptyField([mob(0, 0), mob(3, 0), mob(0, 12)]), 2);
    for (const e of a.zone.enemies.values()) tame(e);
    const w = a.join('warrior', 0, 2.5), r = a.join('ranger', 0, 18);
    const [near, side, behind] = [...a.zone.enemies.values()] as [EnemyEntity, EnemyEntity, EnemyEntity];
    w.p.self.res = 100; r.p.level = 2;
    w.input.yaw = 0; // back turned
    a.run(50);
    w.cast('cleave');
    a.run(1100);
    expect(a.events('dmg').filter((d) => d.abil === 'cleave')).toHaveLength(0);
    w.face(near.id);
    a.run(50);
    w.cast('cleave');
    a.run(300);
    expect(a.events('dmg').filter((d) => d.abil === 'cleave').map((d) => d.dst).sort()).toEqual([near.id, side.id].sort());
    r.cast('volley', near.id);
    a.run(50);
    expect(a.events('fire').find((f) => f.abil === 'volley')).toMatchObject({ x: 0, z: 0 });
    a.run(1000);
    expect(a.events('dmg').filter((d) => d.abil === 'volley').map((d) => d.dst).sort()).toEqual([near.id, side.id].sort());
    expect(behind.hp).toBe(1e9);
  });

  it('regenerates health only out of combat', () => {
    const a = createArena(emptyField([mob()]), 2);
    const e = tame(a.enemy('skirmisher'));
    const w = a.join('warrior', 0, 40);
    hit(a, e, w.p, 75);
    a.run(50);
    const hurt = w.p.hp;
    a.run(OUT_OF_COMBAT_MS - 100);
    expect(w.p.hp).toBe(hurt);
    expect(w.p.self.combat).toBe(true);
    a.run(2100);
    expect(w.p.self.combat).toBe(false);
    expect((w.p.hp - hurt) / w.p.stats.maxHp).toBeCloseTo(0.12, 1);
  });
});

describe('auras', () => {
  const dot = AURAS.poison_arrow!;

  it('ticks a DoT exactly duration / interval times, first tick after one interval', () => {
    const a = createArena(emptyField([mob()]), 2);
    const e = tame(a.enemy('skirmisher'));
    const r = a.join('ranger', 0, 15);
    applyAura(a.zone, e, dot.id, snapshotAttacker(r.p), a.now);
    const t0 = a.now;
    a.run(15_000);
    const dots = a.events('dmg').filter((d) => d.kind === 'dot');
    expect(dots.map((d) => d.t - t0)).toEqual([1, 2, 3, 4, 5, 6].map((i) => i * dot.tick!.everyMs));
    expect(dots.every((d) => !d.crit)).toBe(true);
    expect(e.auras).toEqual([]);
  });

  it('refreshing never loses a tick, whenever it happens', () => {
    for (const refreshAt of [200, 1400, 1500, 5950, 8900]) {
      const a = createArena(emptyField([mob()]), 2);
      const e = tame(a.enemy('skirmisher'));
      const by = snapshotAttacker(a.join('ranger', 0, 15).p);
      applyAura(a.zone, e, dot.id, by, a.now);
      const t0 = a.now;
      a.run(refreshAt);
      applyAura(a.zone, e, dot.id, by, a.now);
      a.run(20_000);
      const ticks = a.events('dmg').filter((d) => d.kind === 'dot').map((d) => d.t - t0);
      for (let i = 0; i < ticks.length; i++) expect(ticks[i]).toBe((i + 1) * 1500);
      expect(ticks.length * 1500, `refresh at ${refreshAt}`).toBeGreaterThanOrEqual(refreshAt + dot.durationMs - 1e-6);
    }
  });

  it('snapshots power, keeps DoTs of two players apart, shares slows', () => {
    const a = createArena(emptyField([mob()]), 2);
    const e = tame(a.enemy('skirmisher'));
    const one = a.join('ranger', 0, 15).p, two = a.join('ranger', 2, 15).p;
    applyAura(a.zone, e, dot.id, snapshotAttacker(one), a.now);
    applyAura(a.zone, e, dot.id, snapshotAttacker(two), a.now);
    applyAura(a.zone, e, 'frost_nova', snapshotAttacker(one), a.now);
    applyAura(a.zone, e, 'frost_nova', snapshotAttacker(two), a.now);
    expect(e.auras.map((x) => x.id)).toEqual([dot.id, dot.id, 'frost_nova']);
    expect(e.mods.speed).toBe(0.35);
    one.stats = { ...one.stats, power: 10_000 };
    a.run(1500);
    expect(Math.max(...a.events('dmg').map((d) => d.amt))).toBeLessThan(20);
  });

  it('toggles a stance on and off, and its numbers are real', () => {
    const a = createArena(emptyField([mob()]), 2);
    const e = tame(a.enemy('skirmisher'));
    const w = a.join('warrior', 0, 30);
    w.p.level = 2;
    const taken = (): number => { const hp = w.p.hp = w.p.stats.maxHp = 1e6; hit(a, e, w.p, 1000); return hp - w.p.hp; };
    const plain = taken();
    w.cast('defensive_stance');
    a.run(50);
    expect(w.p.auras).toMatchObject([{ id: 'defensive_stance', end: 0, dur: 0 }]);
    expect(taken() / plain).toBeCloseTo(0.7, 0);
    a.run(2000);
    w.cast('defensive_stance');
    a.run(50);
    expect(w.p.auras).toEqual([]);
  });
});

describe('threat', () => {
  it('swaps at 110% in melee and 130% at range, and taunt overrides both', () => {
    const a = createArena(emptyField([mob()]), 2);
    const e = tame(a.enemy('skirmisher'));
    const w = a.join('warrior', 0, 2.5), other = a.join('warrior', 2.5, 0), r = a.join('ranger', 0, 15);
    addThreatRaw(a, e, w.p.id, 1000);
    a.run(400);
    expect(e.target).toBe(w.p.id);
    const set = (id: number, n: number): void => { e.threat.entries.set(id, n); a.run(50); };
    set(other.p.id, 1000 * PULL_MELEE - 1);
    expect(e.target).toBe(w.p.id);
    set(r.p.id, 1000 * PULL_RANGED - 1);
    expect(e.target).toBe(w.p.id);
    set(other.p.id, 1000 * PULL_MELEE + 1);
    expect(e.target).toBe(other.p.id);
    set(r.p.id, (1000 * PULL_MELEE + 1) * PULL_RANGED + 1);
    expect(e.target).toBe(r.p.id);
    w.cast('taunt', e.id);
    a.run(50);
    expect(e.target).toBe(w.p.id);
    // Taunt matches the leader, so the tank keeps the target after it wears off.
    a.run(4000);
    expect(e.target).toBe(w.p.id);
    w.do({ t: 'target', id: e.id });
    a.run(50);
    expect(w.p.self.threat).toBe(100);
    expect(threatPercent(e.threat, r.p.id)).toBeGreaterThanOrEqual(90);
  });

  it('heal threat is half the healing, split over everyone fighting', () => {
    const a = createArena(emptyField([mob(0, 0), mob(4, 0)]), 2);
    const [one, two] = [...a.zone.enemies.values()].map(tame) as [EnemyEntity, EnemyEntity];
    const w = a.join('warrior', 0, 2.5), m = a.join('mage', 0, 20);
    addThreatRaw(a, one, w.p.id, 1000); addThreatRaw(a, two, w.p.id, 1000);
    a.run(400);
    w.p.hp = 20;
    m.p.level = 5; m.p.talents = { learn_mend: 1 }; refreshBuild(m.p);
    m.cast('arcane_mend', w.p.id);
    a.run(1300);
    const healed = a.events('heal').reduce((n, h) => n + h.amt, 0);
    expect(healed).toBeGreaterThan(20);
    expect(one.threat.entries.get(m.p.id)).toBeCloseTo(healed * 0.25, 5);
    expect(two.threat.entries.get(m.p.id)).toBeCloseTo(healed * 0.25, 5);
    expect(m.p.self.combat).toBe(true);
  });

  it('an opened wound bleeds, and a stunned enemy is hit half again as hard', () => {
    const strike = (stunned: boolean): { hit: number; bled: number } => {
      const a = createArena(emptyField([mob()]), 2);
      const e = tame(a.enemy('skirmisher')), w = a.join('warrior', 0, 2.5);
      w.face(e.id);
      w.p.stats = { ...w.p.stats, crit: 0 };
      if (stunned) applyAura(a.zone, e, 'shield_bash_stun', snapshotAttacker(w.p), a.now);
      w.cast('savage_strike', e.id);
      a.run(7000);
      const dmg = a.events('dmg');
      return { hit: dmg.find((d) => d.abil === 'savage_strike')!.amt, bled: dmg.filter((d) => d.kind === 'dot').length };
    };
    const plain = strike(false), helpless = strike(true);
    expect(plain.bled).toBe(4);
    expect(helpless.hit / plain.hit).toBeGreaterThan(1.4);
    expect(helpless.hit / plain.hit).toBeLessThan(1.6);
  });

  it('shield slam threat uses effect, class and stance multipliers', () => {
    const a = createArena(emptyField([mob()]), 2);
    const e = tame(a.enemy('skirmisher'));
    const w = a.join('warrior', 0, 2.5);
    w.face(e.id);
    w.p.level = 2;
    w.cast('defensive_stance');
    a.run(100);
    w.p.nextSwingAt = Infinity;
    w.cast('shield_slam', e.id);
    a.run(200);
    const dealt = a.events('dmg').find((d) => d.abil === 'shield_slam')!.amt;
    // Plus 1 for having walked into its aggro radius.
    expect(e.threat.entries.get(w.p.id)).toBeCloseTo(dealt * 4 * CLASSES.warrior.threatMult * AURAS.defensive_stance!.threatMult! + 1, 3);
  });
});

function addThreatRaw(a: Arena, e: EnemyEntity, id: number, n: number): void {
  addThreatTo(a.zone, e, id, 1);
  addThreat(e.threat, id, n - 1);
}
