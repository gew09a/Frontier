import { afterAll, describe, expect, it, vi } from 'vitest';

// Which world is played is said before the first module is loaded (shared/src/which.ts).
const before = vi.hoisted(() => { const was = process.env.WORLD; process.env.WORLD = 'frontline'; return was; });
afterAll(() => { if (before === undefined) delete process.env.WORLD; else process.env.WORLD = before; });

import { ENEMIES, WORLD, playerStats, type ClassId, type EnemyDef } from '@frontier/shared';
import { crudeKit, deedsFor, kitFor, knownAt, rankOf, strengthOf, talentPointsAt } from '@frontier/shared/frontline';
import { createArena, emptyField } from '../../../tests/bots/arena.ts';
import { sample } from '../../../tests/bots/realmBalance.ts';
import { layArms, runArms, takeUp } from '../src/world/frontline/gear/arms.ts';
import { giveSet } from '../src/dev/gearCommands.ts';
import { dressForTheWar } from '../src/world/frontline/gear/kit.ts';
import { gearAction } from '../src/sim/combat/gear.ts';
import { grantXp, recalcStats, setDeeds } from '../src/sim/combat/progression.ts';

const CLASSES3: readonly ClassId[] = ['warrior', 'mage', 'ranger'];
const field = (kind = 'brute', level = 15, x = 0, z = 0) => {
  const foe = sample(kind, level);
  (ENEMIES as Record<string, EnemyDef>)[foe.id] = foe;
  const a = createArena(emptyField([{ enemy: foe.id, x, z, roam: 0, respawnMs: 1e9, level }]), 3);
  return { a, e: a.enemy(foe.id), foe };
};
const fighter = (c: ClassId, x = 0, z = 6) => { const f = field(), s = f.a.join(c, x, z); dressForTheWar(s.p); s.p.hp = s.p.stats.maxHp; return { ...f, s }; };

describe('strength', () => {
  it('comes from gear alone: the best is 41 to 50 % above the crude kit, in health and in power', () => {
    expect(WORLD.id).toBe('frontline');
    for (const c of CLASSES3) {
      const { a, s } = fighter(c), crude = { ...s.p.stats };
      expect(strengthOf(s.p.inv.gear)).toBe(12);
      expect(s.p.level).toBe(12);
      let hp = 0, power = 0;
      for (let i = 0; i < 40; i++) { giveSet(s.p, a.zone.rng, { k: 'giveSet', ilvl: 19, rarity: 'epic' }); hp += s.p.stats.maxHp / 40; power += s.p.stats.power / 40; }
      expect(s.p.level).toBe(19);
      // One outfit is a little more of this and less of that; both together are what counts.
      const both = Math.sqrt((hp / crude.maxHp) * (power / crude.power));
      expect([c, both > 1.41 && both < 1.51, both]).toEqual([c, true, both]);
    }
  });
  it('is not a matter of rank or of the number beside a name', () => {
    const { gear } = crudeKit('ranger', () => 'x'), worn = Object.values(gear);
    expect(playerStats('ranger', 1, { gear: worn })).toEqual(playerStats('ranger', 19, { gear: worn }));
    const { a, s } = fighter('ranger'), was = { ...s.p.stats };
    setDeeds(a.zone, s.p, deedsFor(20));
    expect(s.p.stats).toEqual(was);
  });
});

describe('ranks', () => {
  it('bring abilities and points: five or four at first, all of them at ten', () => {
    for (const c of CLASSES3) {
      expect(Object.keys(knownAt(c, 1)).length).toBe(c === 'warrior' ? 5 : 4);
      expect(Object.keys(knownAt(c, 10)).length).toBe({ warrior: 13, mage: 12, ranger: 11 }[c]);
    }
    expect(talentPointsAt(1)).toBe(0);
    expect(talentPointsAt(20)).toBe(15);
    expect(rankOf(deedsFor(7) - 1)).toBe(6);
  });
  it('come of deeds, and are told', () => {
    const { a, s } = fighter('mage');
    grantXp(a.zone, s.p, 100, 'objective');
    a.run(50);
    expect(s.p.front?.deeds).toBe(100);
    expect(s.p.build.known.arcane_blast).toBeDefined();
    expect(a.events('level').map((e) => e.lvl)).toEqual([2]);
    expect(a.events('learned').map((e) => e.abil)).toContain('arcane_blast');
  });
});

describe('the great axe', () => {
  it('takes two buttons away and lays two others in their places', () => {
    const { a, s } = fighter('warrior'), once = (): void => { const on = s.p.self.bar.filter((e) => e !== null); expect(new Set(on).size).toBe(on.length); }, at = s.p.self.bar.indexOf('shield_bash'), axe = s.p.inv.bag.find((i) => i.base === 'greataxe')!;
    expect(at).toBeGreaterThanOrEqual(0);
    gearAction(a.zone, s.p, { t: 'equip', uid: axe.uid });
    expect(kitFor('warrior', s.p.inv.gear)).toBe('greataxe');
    expect(s.p.build.known).toMatchObject({ hook_and_haul: 4, fell: 4 });
    expect(s.p.build.known.shield_bash).toBeUndefined();
    expect(s.p.self.bar[at]).toBe('hook_and_haul');
    once();
    gearAction(a.zone, s.p, { t: 'equip', uid: s.p.inv.bag.find((i) => i.base === 'sword')!.uid });
    expect(s.p.self.bar[at]).toBe('shield_bash');
    once();
  });
  it('hauls a caster in front of his feet, and what he was casting is over', () => {
    const foe = sample('caster', 12);
    (ENEMIES as Record<string, EnemyDef>)[foe.id] = foe;
    const a = createArena(emptyField([{ enemy: foe.id, x: 0, z: 0, roam: 0, respawnMs: 1e9, level: 12 }]), 5), s = a.join('warrior', 0, 11), e = a.enemy(foe.id);
    dressForTheWar(s.p); s.p.hp = s.p.stats.maxHp;
    gearAction(a.zone, s.p, { t: 'equip', uid: s.p.inv.bag.find((i) => i.base === 'greataxe')!.uid });
    const gap = (): number => Math.hypot(e.move.x - s.p.move.x, e.move.z - s.p.move.z);
    a.run(12_000, () => { s.face(e.id); if (gap() > 11.5) s.walkTo(e.move.x, e.move.z); else s.halt(); return gap() < 12 && gap() > 7 && e.cast?.interruptible === true; });
    expect(gap()).toBeGreaterThan(7);
    const req = s.cast('hook_and_haul', e.id);
    a.run(900);
    expect(s.result(req)).toBeNull();
    expect(Math.hypot(e.move.x - s.p.move.x, e.move.z - s.p.move.z)).toBeLessThan(3);
    expect(a.events('castStop').some((x) => x.src === e.id && x.reason === 'interrupted')).toBe(true);
  });
});

describe('a brute\'s maul', () => {
  it('lies where he fell; anybody may take it up; the eighth blow breaks it', () => {
    for (const c of CLASSES3) {
      const { a, s, e } = fighter(c, 0, 3), bar = [...s.p.self.bar], maul = layArms(a.zone, 'brutes_maul', s.p.move.x, s.p.move.z + 1);
      e.stats = { ...e.stats, maxHp: 1e6 }; e.hp = 1e6; s.p.god = true;
      takeUp(a.zone, s.p, maul);
      const step = (ms: number, each?: () => boolean): void => { a.run(ms, () => { runArms(a.zone); return each?.() ?? false; }); };
      step(100);
      expect(s.p.build.known.maul_crush).toBeDefined();
      expect(s.p.self.bar).toContain('maul_crush');
      expect(s.p.wire.gear?.mainhand).toContain('maul_brute');
      let blows = 0;
      step(60_000, () => { s.face(e.id); s.walkTo(e.move.x, e.move.z + 2.2); const held = s.p.build.known.maul_crush !== undefined; if (held && (s.p.self.cds.maul_crush ?? 0) <= a.now && s.p.self.gcdEnd <= a.now) s.cast('maul_crush', e.id); blows = a.events('fire').filter((x) => x.abil === 'maul_crush').length; return !held; });
      expect(blows).toBe(8);
      expect(s.p.self.bar).toEqual(bar);
      expect(s.p.auras).toEqual([]);
    }
  });
  it('can be let go of, once', () => {
    const { a, s, e } = fighter('mage', 0, 12);
    takeUp(a.zone, s.p, layArms(a.zone, 'brutes_maul', 0, 11));
    a.run(100, () => { runArms(a.zone); });
    s.face(e.id); s.cast('maul_hurl', e.id);
    a.run(1500, () => { runArms(a.zone); });
    expect(a.events('dmg').some((x) => x.abil === 'maul_hurl' && x.amt > 0)).toBe(true);
    expect(s.p.build.known.maul_hurl).toBeUndefined();
    recalcStats(s.p);
    expect(s.p.build.known.firebolt).toBeDefined();
  });
});
