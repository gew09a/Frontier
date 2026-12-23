import {
  ABILITIES, ALL_TREES, AURAS, CLASS_IDS, FIELDS, TALENTS, TREES, abilitiesForClass, defaultBar, fillTree, goodEntry, resolveAbility, respecCost, talentMods, talentPoints, taughtBy,
  type Ability, type ClassId, type Talents, type Trigger,
} from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { applyAura } from '../src/sim/combat/auras.ts';
import { houndOf } from '../src/sim/combat/companions.ts';
import { damage } from '../src/sim/combat/damage.ts';
import { trigger } from '../src/sim/combat/procs.ts';
import { setLevel } from '../src/sim/combat/progression.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import type { EnemyEntity } from '../src/sim/entities.ts';
import { forgetTalents, refreshBuild, takeTree } from '../src/world/talents.ts';
import { createArena, emptyField, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';

/** Stands there, takes everything, does nothing. */
function tame(e: EnemyEntity): EnemyEntity {
  e.stats = { ...e.stats, maxHp: 1e9, armor: 0 };
  e.hp = 1e9;
  e.def = { ...e.def, abilities: [], auto: { ...e.def.auto, range: -10 }, speed: 0, leashRadius: 1e9 };
  Object.defineProperty(e.ai, 'usefulAt', { get: () => Infinity, set: () => {} });
  return e;
}
interface Setup { a: Arena; s: SimPlayer; e: EnemyEntity }
/** Somebody of level 50 with every lesson, and any talents at all, whether they add up or not. */
function scene(classId: ClassId, talents: Talents = {}, dist = 2.4, seed = 5): Setup {
  const a = createArena(emptyField([{ enemy: 'skirmisher', x: 0, z: 0, roam: 0 }]), seed), e = tame(a.enemy('skirmisher')), s = a.join(classId, 0, dist);
  s.p.skills = taughtBy(classId, 50);
  setLevel(a.zone, s.p, 50);
  wear(s, talents);
  s.face(e.id);
  a.run(100);
  s.p.self.res = s.p.self.mres;
  return { a, s, e };
}
/** Past the rules, on purpose: one talent by itself is what is being looked at. */
function wear(s: SimPlayer, talents: Talents): void {
  const p = s.p;
  p.talents = talents;
  p.build = { classId: p.classId, talents, known: { ...taughtBy(p.classId, 50), ...Object.fromEntries(talentMods(talents).grants.map((g) => [g, 10])) } };
  p.self.known = p.build.known;
  p.hound = p.build.known.call_hound !== undefined;
}
const everything = (classId: ClassId): Talents => Object.fromEntries(TREES[classId].flatMap((t) => t.talents.map((d) => [d.id, d.max])));
/** Fair in combat, deaf otherwise. */
const has = (p: { activeAuras: readonly { def: { id: string } }[] }, id: string): boolean => p.activeAuras.some((x) => x.def.id === id);

describe('every ability does what it says', () => {
  it.each(Object.values(ABILITIES).map((a) => [a.id, a] as const))('%s', (id, def) => {
    const { a, s, e } = scene(def.classId, everything(def.classId), 2.4);
    s.p.hp = s.p.stats.maxHp * 0.3;
    e.lockedUntil = 0;
    a.run(1500);
    s.p.self.res = s.p.self.mres; s.p.self.cds = {};
    const res = s.p.self.res, before = a.log.length, req = s.cast(id, def.target === 'enemy' ? e.id : null);
    a.run(100);
    expect(s.result(req)).toBeNull();
    a.run(def.castMs + def.impactDelayMs + 1800);
    const seen = a.log.slice(before);
    expect(seen.some((x) => x.e === 'fire' && x.abil === id), 'goes off').toBe(true);
    if (def.cost > 0) expect(res).toBeGreaterThan(0);
    for (const f of def.effects) {
      switch (f.t) {
        case 'damage': expect(seen.some((x) => x.e === 'dmg' && x.abil === id && x.amt > 0), 'hurts').toBe(true); break;
        case 'heal': expect(seen.some((x) => x.e === 'heal' && x.abil === id && x.amt > 0), 'heals').toBe(true); break;
        case 'aura': case 'toggleAura': expect(seen.some((x) => x.e === 'aura' && x.aura === f.aura && x.on), f.aura).toBe(true); break;
        case 'field': expect(seen.some((x) => x.e === 'field' && x.field === f.field)).toBe(true); break;
        case 'dash': expect(seen.some((x) => x.e === 'dash' && x.id === s.p.id)).toBe(true); break;
        case 'taunt': expect(e.threat.target).toBe(s.p.id); break;
        case 'pet': expect(a.zone.companions.size).toBeGreaterThanOrEqual(f.order === 'pack' ? 1 + f.count : 1); break;
        default: break;
      }
    }
  });
});

describe('every talent that acts by itself acts', () => {
  const procs = Object.values(TALENTS).flatMap((d) => talentMods({ [d.id]: d.max }).procs.map((proc) => ({ d, proc })));
  it.each(procs.map((x) => [x.d.id, x] as const))('%s', (_id, { d, proc }) => {
    const { a, s, e } = scene(d.tree.classId, { [d.id]: d.max, ...(proc.on.startsWith('pet') ? { learn_call_hound: 1 } : {}) });
    const { p } = s;
    a.run(100);
    p.hp = p.stats.maxHp / 2; p.self.res = 20;
    p.self.cds = Object.fromEntries(Object.keys(p.build.known).map((k) => [k, a.now + 60_000]));
    const hp = p.hp, res = p.self.res;
    // Dice that always fall right: whether it can happen is the question, not how often.
    a.zone.rng = () => 0;
    trigger(a.zone, p, proc.on, { abil: proc.of?.[0] ?? null, ...(proc.schools ? { school: proc.schools[0]! } : {}), target: proc.on.startsWith('heal') ? p : e, amount: 1000 });
    for (const f of proc.then) {
      if (f.t === 'aura') expect(has(f.on === 'self' || proc.on.startsWith('heal') ? p : e, f.aura), f.aura).toBe(true);
      else if (f.t === 'ward') expect(p.activeAuras.find((x) => x.def.id === f.aura)?.left).toBeGreaterThan(0);
      else if (f.t === 'recover') expect(p.hp).toBeGreaterThan(hp);
      else if (f.t === 'resource') expect(p.self.res).toBe(res + f.amount);
      else if (f.t === 'cooldown') { for (const x of f.of) if (p.build.known[x]) expect(p.self.cds[x] ?? 0, x).toBe(f.ms === undefined ? 0 : a.now + 60_000 - f.ms); }
      else throw new Error(`nobody looks whether ${f.t} works`);
    }
    // The wrong occasion does nothing.
    if (proc.everyMs) expect(p.procReady.get(d.id)).toBeGreaterThan(a.now);
    if (proc.of) { const n = p.activeAuras.length; p.procReady.clear(); trigger(a.zone, p, proc.on, { abil: 'something_else', target: e }); expect(p.activeAuras).toHaveLength(n); }
  });

  it('the fight itself sets off every occasion there is', () => {
    const seen = new Set<Trigger>();
    // One talent that listens to everything: whatever the simulation calls is written down here.
    const listen = (s: SimPlayer): void => {
      const mods = talentMods(s.p.talents) as unknown as { procs: unknown[] };
      mods.procs = (['hit', 'crit', 'auto', 'tick', 'kill', 'heal', 'healCrit', 'hurt', 'low', 'block', 'dodge', 'cast', 'interrupt', 'petHit', 'petCrit'] as Trigger[]).map((on) => ({ id: on, on, get chance() { return 1; }, get then() { seen.add(on); return []; } }));
    };
    const w = scene('warrior', { shield_arm: 5 });
    listen(w.s);
    w.s.attack(w.e.id);
    w.s.cast('savage_strike', w.e.id);
    w.a.zone.rng = () => 0.01;
    w.a.run(4000);
    damage(w.a.zone, snapshotAttacker(w.e), w.s.p, { base: 5, coeff: 0, school: 'physical', abil: null, kind: 'auto' });
    damage(w.a.zone, snapshotAttacker(w.e), w.s.p, { base: w.s.p.stats.maxHp * 0.7, coeff: 0, school: 'fire', abil: null, kind: 'direct' });
    w.e.casting = { def: { castMs: 5000, cooldownMs: 0 } as never, target: null, start: w.a.now, end: w.a.now + 5000, leapt: false };
    w.e.cast = { abil: 'e_ash_bolt', start: 0, end: 1e9, target: null, interruptible: true };
    w.s.cast('shield_bash', w.e.id);
    w.a.run(300);
    w.e.hp = 1;
    w.a.run(3000);
    const r = scene('ranger', { learn_call_hound: 1, light_feet: 3 });
    listen(r.s);
    r.a.run(200);
    r.a.zone.rng = () => 0.01;
    r.s.attack(r.e.id);
    r.a.run(4000);
    damage(r.a.zone, snapshotAttacker(r.e), r.s.p, { base: 5, coeff: 0, school: 'physical', abil: null, kind: 'auto' });
    const m = scene('mage', { learn_mend: 1 });
    listen(m.s);
    m.a.zone.rng = () => 0.01;
    m.s.p.hp = 10;
    m.s.cast('arcane_mend', null);
    m.a.run(2000);
    expect([...seen].sort()).toEqual(['auto', 'block', 'cast', 'crit', 'dodge', 'heal', 'healCrit', 'hit', 'hurt', 'interrupt', 'kill', 'low', 'petCrit', 'petHit', 'tick']);
  });

  it('what a talent did sets off nothing further', () => {
    const { a, s, e } = scene('warrior', { open_vein: 3, red_fist: 3 });
    a.zone.rng = () => 0;
    const by = { ...snapshotAttacker(s.p), echo: true };
    damage(a.zone, by, e, { base: 100, coeff: 0, school: 'physical', abil: 'cleave', kind: 'direct' });
    expect(has(e, 'open_vein')).toBe(false);
    damage(a.zone, { ...by, echo: false }, e, { base: 100, coeff: 0, school: 'physical', abil: 'cleave', kind: 'direct' });
    expect(has(e, 'open_vein')).toBe(true);
  });
});

describe('server and client agree on what a cast is', () => {
  const pressed = (s: SimPlayer, abil: string, target: number | null, using?: string[]): number => { const req = 900 + s.messages.length; s.do({ t: 'cast', req, abil, target, seq: s.p.control.receivedSeq, ...(using ? { using } : {}) }); return req; };
  it('an aura that shortens a cast counts only if the client knew of it, and is used up once', () => {
    const { a, s, e } = scene('mage', { learn_stoke: 1 }, 15);
    applyAura(a.zone, s.p, 'stoked', snapshotAttacker(s.p), a.now);
    pressed(s, 'firebolt', e.id);
    a.run(50);
    // Nobody told us that the client had seen it: the bar runs as it does on their screen.
    expect(s.p.casting?.def.castMs).toBe(ABILITIES.firebolt!.castMs);
    expect(s.p.activeAuras.find((x) => x.def.id === 'stoked')?.stacks).toBe(2);
    s.do({ t: 'stopCast' });
    a.run(1100);
    pressed(s, 'firebolt', e.id, ['stoked']);
    a.run(50);
    expect(s.p.casting).toBeNull();
    expect(a.events('fire').filter((x) => x.abil === 'firebolt')).toHaveLength(1);
    expect(s.p.activeAuras.find((x) => x.def.id === 'stoked')?.stacks).toBe(1);
    a.run(1100);
    pressed(s, 'meteor', e.id, ['stoked']);
    a.run(50);
    expect(has(s.p, 'stoked')).toBe(false);
    expect(a.events('fire').some((x) => x.abil === 'meteor')).toBe(true);
  });
  it('a cast that counts on an aura that is gone is refused instead of taking longer than on screen', () => {
    const { a, s, e } = scene('mage', { learn_stoke: 1 }, 15);
    const req = pressed(s, 'firebolt', e.id, ['stoked']);
    a.run(50);
    expect(s.result(req)).toBe('changed');
    expect(s.p.casting).toBeNull();
    const cheat = pressed(s, 'firebolt', e.id, ['clear_line']);
    a.run(50);
    expect(s.result(cheat)).toBe('changed');
  });
  it('bar, price and cooldown are those of resolveAbility for every ability and tree', () => {
    for (const tree of ALL_TREES) {
      const { a, s, e } = scene(tree.classId, {}, 2.4);
      expect(takeTree(a.zone, s.p, tree.id)).toBeNull();
      a.run(1500);
      for (const def of abilitiesForClass(tree.classId)) {
        if (!s.p.build.known[def.id]) continue;
        const mine = resolveAbility(def.id, s.p.build) as Ability;
        s.p.self.res = s.p.self.mres; s.p.self.cds = {}; s.p.self.gcdEnd = 0; s.p.busyUntil = 0; s.p.procReady.clear();
        s.p.activeAuras = [];
        // Leaps and rushes have carried them off.
        s.p.move.x = 0; s.p.move.z = 2.4; s.p.move.y = 0; s.p.move.dashT = 0; s.p.move.vx = s.p.move.vz = 0; a.zone.grid.update(s.p);
        const n = a.log.length, was = s.p.self.res;
        // No dice, so nothing a talent does by chance gets in the way.
        a.zone.rng = () => 0.999;
        pressed(s, def.id, def.target === 'enemy' ? e.id : null);
        a.run(50);
        if (mine.castMs > 0) expect(s.p.casting!.end - s.p.casting!.start, def.id).toBeCloseTo(mine.castMs, 5);
        a.run(mine.castMs);
        const fired = a.log.slice(n).find((x) => x.e === 'fire' && x.abil === def.id);
        expect(fired, `${tree.id}: ${def.id}`).toBeDefined();
        if (mine.cooldownMs > 0) expect(s.p.self.cds[def.id]! - (fired as { at: number }).at, def.id).toBeLessThanOrEqual(mine.cooldownMs + 1);
        if (mine.cost > 0 && !def.effects.some((f) => f.t === 'resource')) expect(was - s.p.self.res, def.id).toBeGreaterThanOrEqual(mine.cost - 15);
        a.run(600);
      }
    }
  });
});

describe('new things that can happen in a fight', () => {
  const hit = (z: Setup, base: number, o: { school?: 'physical' | 'fire'; kind?: 'direct' | 'auto' | 'dot' } = {}): number => damage(z.a.zone, { ...snapshotAttacker(z.e), crit: 0, level: 50 }, z.s.p, { base, coeff: 0, school: o.school ?? 'fire', abil: null, kind: o.kind ?? 'direct' });
  it('a ward swallows until it is empty, and what is left gets through', () => {
    const z = scene('mage');
    z.s.cast('glass_ward');
    z.a.run(100);
    const ward = z.s.p.activeAuras.find((x) => x.def.id === 'glass_ward')!, full = ward.left, hp = z.s.p.hp;
    expect(full).toBeGreaterThan(z.s.p.stats.maxHp * 0.15);
    expect(full).toBeLessThan(z.s.p.stats.maxHp * 0.6);
    expect(z.s.p.auras.find((x) => x.id === 'glass_ward')?.left).toBe(Math.ceil(full));
    const first = hit(z, full / 2);
    expect(z.s.p.hp).toBe(hp);
    expect(ward.left).toBeCloseTo(full - first, 0);
    hit(z, full);
    expect(has(z.s.p, 'glass_ward')).toBe(false);
    expect(z.s.p.hp).toBeLessThan(hp);
    expect(z.s.p.hp).toBeGreaterThan(hp - full);
    expect(z.a.zone.events.some((x) => x.ev.e === 'dmg' && (x.ev.absorbed ?? 0) > 0)).toBe(true);
  });
  it('shield, feet and hide: talents make blows smaller, or make them miss', () => {
    const plain = scene('warrior'), tank = scene('warrior', { unbowed: 3 });
    for (const z of [plain, tank]) z.a.zone.rng = () => 0.5;
    expect(hit(tank, 1000) / hit(plain, 1000)).toBeCloseTo(0.88, 1);
    const wall = scene('warrior', { shield_arm: 5 });
    wall.a.zone.rng = () => 0.05;
    plain.a.zone.rng = () => 0.05;
    expect(hit(wall, 1000, { school: 'physical' }) / hit(plain, 1000, { school: 'physical' })).toBeCloseTo(0.6, 1);
    const quick = scene('ranger', { light_feet: 3 });
    quick.a.zone.rng = () => 0.05;
    const hp = quick.s.p.hp;
    expect(hit(quick, 1000, { kind: 'auto' })).toBe(0);
    expect(quick.s.p.hp).toBe(hp);
    // Not out of a telegraph.
    expect(hit(quick, 100)).toBeGreaterThan(0);
  });
  it('the harvest brings in all that the wounds still had to give', () => {
    const { a, s, e } = scene('warrior', { learn_gut: 1, learn_harvest: 1 });
    s.cast('gut', e.id);
    a.run(1200);
    s.cast('savage_strike', e.id);
    a.run(1200);
    expect(has(e, 'gutted') && has(e, 'deep_wound')).toBe(true);
    s.p.self.res = 100;
    s.cast('harvest', e.id);
    a.run(400);
    expect(has(e, 'gutted') || has(e, 'deep_wound')).toBe(false);
    const hits = a.events('dmg').filter((d) => d.abil === 'harvest');
    expect(hits).toHaveLength(2);
    expect(hits[1]!.amt).toBeGreaterThan(hits[0]!.amt);
  });
  it('a trap waits, holds the first one who steps in, and is gone', () => {
    const a = createArena(emptyField([{ enemy: 'skirmisher', x: 0, z: 14, roam: 0 }]), 4), s = a.join('ranger', 0, 0), e = a.enemy('skirmisher');
    s.p.skills = taughtBy('ranger', 50); setLevel(a.zone, s.p, 50);
    e.stats = { ...e.stats, maxHp: 1e6, power: 0 }; e.hp = 1e6;
    s.cast('jaw_trap');
    a.run(900);
    expect(a.zone.fields).toHaveLength(1);
    s.face(e.id); s.cast('quick_shot', e.id);
    a.run(6000);
    expect(a.events('fieldStop')).toEqual([expect.objectContaining({ sprung: true })]);
    expect(a.zone.fields).toHaveLength(0);
    expect(a.events('aura').filter((x) => x.aura === 'jawed' && x.on)).toHaveLength(1);
  });
  it('ground that burns does so as long as it says, and closes with a blow if it has one', () => {
    const { a, s, e } = scene('mage', { learn_hollow_star: 1 }, 15);
    s.cast('hollow_star', e.id);
    a.run(7000);
    const hits = a.events('dmg').filter((d) => d.abil === 'hollow_star'), f = FIELDS.hollow_star!;
    expect(hits).toHaveLength(f.ms / f.everyMs + 1);
    expect(hits.at(-1)!.amt).toBeGreaterThan(hits[0]!.amt * 3);
  });
  it('kindly fire warms whoever is hurt most', () => {
    const { a, s, e } = scene('mage', { kindly_fire: 3 }, 12);
    const w = a.join('warrior', 3, 12);
    setLevel(a.zone, w.p, 50);
    w.p.hp = w.p.stats.maxHp * 0.3;
    s.p.hp = s.p.stats.maxHp * 0.8;
    w.p.lastCombatAt = Infinity; s.p.lastCombatAt = Infinity;
    s.cast('firebolt', e.id);
    a.run(2500);
    const heals = a.events('heal').filter((h) => h.abil === 'firebolt'), dealt = a.events('dmg').find((d) => d.abil === 'firebolt')!.amt;
    expect(heals.map((h) => h.dst)).toEqual([w.p.id]);
    expect(heals[0]!.amt / dealt).toBeCloseTo(0.36, 1);
  });
  it('sleep ends with the first scratch', () => {
    const { a, s, e } = scene('mage', {}, 15);
    s.cast('lull', e.id);
    a.run(1800);
    expect(e.mods.stunned).toBe(true);
    s.cast('ember_brand', e.id);
    a.run(1200);
    expect(e.mods.stunned).toBe(false);
  });
  it('a rush strikes as it arrives, from near and from far', () => {
    for (const metres of [5, 16]) {
      const { a, s, e } = scene('warrior', {}, 15), began = a.now;
      s.p.move.x = e.move.x; s.p.move.z = e.move.z + metres; a.zone.grid.update(s.p);
      e.def = { ...e.def, speed: 0, chaseSpeed: 0, abilities: [], auto: { ...e.def.auto, range: 0 } };
      s.cast('rush', e.id);
      let hit = 0, there = 0;
      a.run(1200, () => {
        if (!there && Math.hypot(s.p.move.x - e.move.x, s.p.move.z - e.move.z) - s.p.radius - e.radius < 0.75) there = a.now;
        if (!hit && a.log.some((ev) => ev.e === 'dmg' && ev.abil === 'rush')) hit = a.now;
      });
      expect(there, `${metres} m: gets there`).toBeGreaterThan(began);
      expect(Math.abs(hit - there), `${metres} m: the blow and the arrival`).toBeLessThanOrEqual(100);
    }
  });
  it('a rush goes up to the skin of whoever it is aimed at', () => {
    const { a, s, e } = scene('warrior', {}, 15);
    s.cast('rush', e.id);
    a.run(1200);
    const gap = Math.hypot(s.p.move.x - e.move.x, s.p.move.z - e.move.z) - s.p.radius - e.radius;
    expect(gap).toBeGreaterThan(0);
    expect(gap).toBeLessThan(1.2);
  });
});

describe('the hound', () => {
  it('comes with the talent, fights what its owner fights, and earns for them', () => {
    const { a, s, e } = scene('ranger', { learn_call_hound: 1 }, 14);
    a.run(300);
    const dog = houndOf(a.zone, s.p)!;
    expect(dog.role).toBe('companion');
    expect(s.p.self.pet).toBe(dog.id);
    // Looking at somebody is no order.
    s.do({ t: 'target', id: e.id });
    a.run(1500);
    expect(e.threat.entries.size).toBe(0);
    s.attack(e.id);
    a.run(5000);
    const bites = a.events('dmg').filter((d) => d.src === dog.id);
    expect(bites.length).toBeGreaterThanOrEqual(2);
    expect([...e.threat.entries.keys()]).toEqual([s.p.id]);
    expect([...e.credit]).toEqual([s.p.id]);
  });
  it('follows, keeps up, and goes when it is no longer wanted', () => {
    const { a, s } = scene('ranger', { learn_call_hound: 1 }, 14);
    a.run(200);
    s.input.mx = 1;
    a.run(5000);
    const dog = houndOf(a.zone, s.p)!;
    expect(Math.hypot(dog.move.x - s.p.move.x, dog.move.z - s.p.move.z)).toBeLessThan(5);
    forgetTalents(a.zone, s.p);
    expect(houndOf(a.zone, s.p)).toBeNull();
    expect(a.zone.companions.size).toBe(0);
  });
  it('without one its orders are refused; old friends leave again', () => {
    const { a, s, e } = scene('ranger', { learn_sic_em: 1, learn_old_pack: 1 }, 12);
    const req = s.cast('sic_em', e.id);
    a.run(50);
    expect(s.result(req)).toBe('noPet');
    s.cast('old_pack');
    a.run(200);
    expect(a.zone.companions.size).toBe(2);
    a.run(15_500);
    expect(a.zone.companions.size).toBe(0);
  });
});

describe('learning, forgetting, arranging', () => {
  it('a whole preview at once: allowed, sound, and only ever more', () => {
    const { a, s } = scene('warrior', {}, 40);
    s.p.talents = {}; refreshBuild(s.p);
    const last = (): string | undefined => s.messages.filter((m) => m.t === 'notice').at(-1)?.text;
    const bulwark = fillTree(TREES.warrior[0]!, 20), power = s.p.stats.armor;
    s.do({ t: 'talents', talents: bulwark });
    a.run(100);
    expect(s.p.talents).toEqual(bulwark);
    expect(s.p.self.talents).toBe(s.p.talents);
    expect(s.p.stats.armor).toBeGreaterThan(power);
    // The new ability is known and lies on the bar.
    expect(s.p.self.known.brace).toBe(10);
    expect(s.p.self.bar).toContain('brace');
    expect(a.events('learned').some((x) => x.abil === 'brace')).toBe(true);
    s.do({ t: 'talents', talents: { thick_skin: 5 } });
    a.run(100);
    expect(last()).toMatch(/What is learned/);
    s.do({ t: 'talents', talents: { ...bulwark, eye_of_storm: 1 } as Talents });
    s.do({ t: 'talents', talents: { ...bulwark, learn_eye: 1 } });
    a.run(100);
    expect(last()).toMatch(/does not add up/);
    expect(s.p.talents).toEqual(bulwark);
  });
  it('not in a fight, not with points one does not have', () => {
    const { a, s, e } = scene('warrior');
    s.p.talents = {}; refreshBuild(s.p);
    s.attack(e.id);
    a.run(300);
    s.do({ t: 'talents', talents: { thick_skin: 1 } });
    a.run(100);
    expect(s.p.talents).toEqual({});
    const young = createArena(emptyField([]), 1), k = young.join('mage', 0, 0);
    setLevel(young.zone, k.p, 6);
    k.do({ t: 'talents', talents: { hot_hands: 3 } });
    young.run(100);
    expect(k.p.talents).toEqual({});
    k.do({ t: 'talents', talents: { hot_hands: 2 } });
    young.run(100);
    expect(k.p.talents).toEqual({ hot_hands: 2 });
    // A level taken away by a dev command takes the talents with it, instead of leaving more than was earned.
    setLevel(young.zone, k.p, 5);
    expect(k.p.talents).toEqual({});
  });
  it('only a trainer makes anybody forget, and only for coin', () => {
    const { a, s } = scene('mage', {}, 40);
    takeTree(a.zone, s.p, 'cinderwright', 10);
    s.p.inv = { ...s.p.inv, coins: respecCost(50) + 5 };
    s.do({ t: 'respec' });
    a.run(100);
    expect(Object.keys(s.p.talents).length).toBeGreaterThan(0);
    expect(takeTree(a.zone, s.p, 'bulwark')).toMatch(/warrior/);
  });
  it('the bar is laid out by its owner; what does not belong there is left out', () => {
    const { a, s } = scene('warrior');
    const usual = defaultBar(s.p.build.known);
    expect(usual.slice(0, 8)).toEqual(['savage_strike', 'cleave', 'shield_bash', 'shield_slam', 'taunt', 'defensive_stance', 'quick:potion', 'quick:food']);
    const bar = [...usual];
    bar[0] = 'cleave'; bar[1] = 'savage_strike'; bar[20] = 'firebolt'; bar[21] = goodEntry('potion'); bar[22] = goodEntry('tusk'); bar[23] = 'cleave';
    s.do({ t: 'bar', bar });
    a.run(100);
    expect(s.p.self.bar.slice(0, 2)).toEqual(['cleave', 'savage_strike']);
    expect(s.p.self.bar.slice(20)).toEqual([null, 'good:potion', null, null]);
    expect(s.p.barSaved).toBe(true);
  });
  it('every class can fill each of its trees in the world, not only on paper', () => {
    for (const c of CLASS_IDS) for (const tree of TREES[c]) {
      const { a, s } = scene(c);
      expect(takeTree(a.zone, s.p, tree.id)).toBeNull();
      a.run(200);
      expect(Object.values(s.p.talents).reduce((n, r) => n + r, 0)).toBe(talentPoints(50));
      expect(a.zone.faults).toHaveLength(0);
    }
  });
  it('nothing in the data points at an aura that does not exist', () => { for (const a of Object.values(ABILITIES)) for (const f of a.effects) if (f.t === 'aura') expect(AURAS[f.aura], `${a.id}: ${f.aura}`).toBeDefined(); });
});
