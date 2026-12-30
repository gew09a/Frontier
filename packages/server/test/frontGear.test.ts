import { afterAll, describe, expect, it, vi } from 'vitest';

// Which world is played is said before the first module is loaded (shared/src/which.ts).
const before = vi.hoisted(() => { const was = process.env.WORLD; process.env.WORLD = 'frontline'; return was; });
afterAll(() => { if (before === undefined) delete process.env.WORLD; else process.env.WORLD = before; });

import { CRAFT_NODES, OPEN_TRADES, PATTERN_LIST, cutsFor, hideOf, madeItem, scrapsOf, materialOf, patternOf, type MaterialDef, type PatternDef } from '@frontier/shared/crafts';
import { ENEMIES, REGION_IDS, WORLD, addStats, compare, mulberry32, playerStats, regionAt, resolveAbility, resolveField, rollItem, wildGround, type ClassId, type EnemyDef, type ItemStats } from '@frontier/shared';
import { FAMILY_OF, WILD_KINDS, LAIR_MS, OLD_ONES, spanOf, whoIn, NO_ARMOURY, armouryText, betterIn, dressed, hoursIn, lay, used, FRONT_MATERIALS, FRONT_PLAN, LAND_GOODS, PACE, costAt, lastsMs, MASTER_MS, STEP_RANKS, crudeKit, gainOf, knowsLand, frontMaterial, kitFor, materialsOf, strengthOf } from '@frontier/shared/frontline';
import { createArena, emptyField } from '../../../tests/bots/arena.ts';
import { sample } from '../../../tests/bots/realmBalance.ts';
import { layArms, runArms, takeUp } from '../src/world/frontline/gear/arms.ts';
import { captureState, belongingsFrom, diffItems } from '../src/db/state.ts';
import { itemProblem } from '../src/db/rows.ts';
import { craftAction, finishCraft } from '../src/world/crafts/make.ts';
import { runWear, wearOnLeaving, writeWear } from '../src/world/frontline/gear/wear.ts';
import { installRealLand } from '../src/world/land.ts';
import { armsOf } from '@frontier/shared/frontline';
import { oldOnesNow, runWild, settleWild } from '../src/world/frontline/gear/wild.ts';
import { setTrouble } from '../src/world/frontline/incidents/state.ts';
import type { Zone } from '../src/sim/zone.ts';
import { takeSpare } from '../src/world/frontline/gear/spare.ts';
import { castersOf, closeChorus, chorusProgress, openChorus, runChorus } from '../src/world/frontline/gear/chorus.ts';
import { interact, interactMeta } from '../src/world/interact.ts';
import { setMastery } from '../src/world/frontline/gear/mastery.ts';
import { frontSpoils } from '../src/world/frontline/gear/spoils.ts';
import { createNpc } from '../src/sim/entities.ts';
import { addEntity } from '../src/sim/zone.ts';
import { giveSet } from '../src/dev/gearCommands.ts';
import { school } from '../src/world/frontline/gear/dev.ts';
import { dressForTheWar, gearOfToday } from '../src/world/frontline/gear/kit.ts';
import { gearAction } from '../src/sim/combat/gear.ts';
import { grantKillXp, recalcStats } from '../src/sim/combat/progression.ts';

const CLASSES3: readonly ClassId[] = ['warrior', 'mage', 'ranger'];
const field = (kind = 'brute', level = 15, x = 0, z = 0) => {
  const foe = sample(kind, level);
  (ENEMIES as Record<string, EnemyDef>)[foe.id] = foe;
  const a = createArena(emptyField([{ enemy: foe.id, x, z, roam: 0, respawnMs: 1e9, level }]), 3);
  return { a, e: a.enemy(foe.id), foe };
};
const fighter = (c: ClassId, x = 0, z = 6) => { const f = field(), s = f.a.join(c, x, z); dressForTheWar(s.p); s.p.hp = s.p.stats.maxHp; return { ...f, s }; };

describe('strength', () => {
  it('comes from gear alone: the best is 41 to 50 % above the crude kit, in what one does and in what one stands', () => {
    expect(WORLD.id).toBe('frontline');
    for (const c of CLASSES3) {
      // Crude things hold power and health and nothing else, better ones critical hits and haste besides: so it is what one hits for that is measured, not the power alone.
      const { a, s } = fighter(c), hits = (x: typeof s.p.stats): number => x.power * (1 + 0.75 * x.crit) * (1 + x.haste), crude = { ...s.p.stats };
      expect(strengthOf(s.p.inv.gear)).toBe(12);
      expect(s.p.level).toBe(12);
      let hp = 0, power = 0;
      for (let i = 0; i < 40; i++) { giveSet(s.p, a.zone.rng, { k: 'giveSet', ilvl: 19, rarity: 'epic' }); hp += s.p.stats.maxHp / 40; power += hits(s.p.stats) / 40; }
      expect(s.p.level).toBe(19);
      // One outfit is a little more of this and less of that; both together are what counts.
      const both = Math.sqrt((hp / crude.maxHp) * (power / hits(crude)));
      expect([c, both > 1.41 && both < 1.51, both]).toEqual([c, true, both]);
    }
  });
  it('is not a matter of what one has learned, or of the number beside a name', () => {
    const { gear } = crudeKit('ranger', () => 'x'), worn = Object.values(gear);
    expect(playerStats('ranger', 1, { gear: worn })).toEqual(playerStats('ranger', 19, { gear: worn }));
    const { a, s } = fighter('ranger'), was = { ...s.p.stats };
    school(s.p, 99, 15);
    expect(s.p.stats).toEqual(was);
  });
});

describe('what one makes', () => {
  const minus = (x: ItemStats): boolean => Object.values(x).some((v) => v < 0), plus = (x: ItemStats): boolean => Object.values(x).some((v) => v > 0), less = (a: ItemStats, b: ItemStats): ItemStats => addStats({ ...a }, b, -1);
  const front = (p: PatternDef): readonly MaterialDef[] => FRONT_MATERIALS.filter((m) => m.family === p.bill[0]![0]);
  it('is more in every number than what the camp hands out, whatever it is made of and cut for', () => {
    for (const c of CLASSES3) {
      const { gear, bag } = crudeKit(c, () => 'c'), crude = [...Object.values(gear), ...bag];
      for (const p of PATTERN_LIST) { const old = crude.find((i) => i?.base === p.base); if (!old) continue; for (const m of front(p)) for (const cut of cutsFor(p, c)) for (const hand of [m.needs, m.needs + 3]) { const it = madeItem(p, m, cut.id, hand, 'x'), d = less(it.stats, old.stats); expect([it.name, it.ilvl, d, minus(d), plus(d)]).toEqual([it.name, it.ilvl, d, false, true]); } }
    }
  });
  it('is never less in anything than the same thing of plainer stuff', () => {
    for (const p of PATTERN_LIST) for (const cut of cutsFor(p)) { const all = LAND_GOODS.map((g) => materialsOf(g).filter((m) => m.family === p.bill[0]![0])); for (const steps of all) steps.slice(1).forEach((m, i) => { for (const [a, b] of [[0, 0], [3, 0], [0, 3]] as const) { const was = steps[i]!, d = less(madeItem(p, materialOf(m.id)!, cut.id, m.needs + b, 'x').stats, madeItem(p, materialOf(was.id)!, cut.id, was.needs + a, 'x').stats); expect([p.id, cut.id, m.id, d, minus(d)]).toEqual([p.id, cut.id, m.id, d, false]); } }); }
  });
  it('and neither is what one finds', () => {
    let seed = 1;
    for (const c of CLASSES3) { const { gear, bag } = crudeKit(c, () => 'c'); for (const old of [...Object.values(gear), ...bag]) if (old) for (let s = 13; s <= 19; s++) for (let i = 0; i < 6; i++) { const it = rollItem(old.base, s, 'rare', mulberry32(seed++), 'x', { classId: c }), d = less(it.stats, old.stats); expect([it.name, s, d, minus(d), plus(d)]).toEqual([it.name, s, d, false, true]); } }
  });
  it('a stronger thing of one\'s own kind gets the arrow, and strength is said against what is there', () => {
    const { gear } = crudeKit('ranger', () => 'c'), ring = madeItem(patternOf('smith:ring')!, materialOf('strand_iron')!, 'whetstone', 1, 'x'), g = gainOf('ranger', gear, ring);
    expect(compare(gear, ring, 'ranger').verdict).toBe('better');
    expect([g.strength, g.was, g.hit > 0, g.stand > 0, g.from === g.to, g.bare]).toEqual([13, 12, true, true, true, false]);
    const wand = madeItem(patternOf('woodwright:wand')!, materialOf('wreck_oak')!, 'kiln', 1, 'x'), mage = crudeKit('mage', () => 'c').gear, w = gainOf('mage', mage, wand);
    expect([w.bare, compare(mage, wand, 'mage').verdict]).toEqual([true, 'worse']);
  });
  it('things from before the numbers changed are brought up to today when somebody comes in', () => {
    const { s } = fighter('warrior'), i = s.p.inv.gear.finger1!, own = madeItem(patternOf('smith:ring')!, materialOf('strand_iron')!, 'kiln', 1, 'x', 'own');
    const hp = s.p.stats.maxHp; s.p.inv = { ...s.p.inv, gear: { ...s.p.inv.gear, finger1: { ...i, stats: { power: 1, crit: 9 } } }, bag: [{ ...own, stats: { power: 2 } }] }; recalcStats(s.p);
    expect(s.p.stats.maxHp).toBeLessThan(hp);
    gearOfToday(s.p); expect(s.p.inv.gear.finger1).toEqual(i); expect(s.p.inv.bag[0]).toEqual(own); expect(s.p.stats.maxHp).toBe(hp);
    const was = s.p.inv; gearOfToday(s.p); expect(s.p.inv).toBe(was);
  });
});

describe('the great axe', () => {
  it('takes two buttons away and lays two others in their places', () => {
    const { a, s } = fighter('warrior'); school(s.p, 99, 0); const once = (): void => { const on = s.p.self.bar.filter((e) => e !== null); expect(new Set(on).size).toBe(on.length); }, at = s.p.self.bar.indexOf('shield_bash'), axe = s.p.inv.bag.find((i) => i.base === 'greataxe')!;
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

describe('orb and crossbow', () => {
  const arm = (c: ClassId, base: string, far: number) => { const f = fighter(c, 0, far); gearAction(f.a.zone, f.s.p, { t: 'equip', uid: f.s.p.inv.bag.find((i) => i.base === base)!.uid }); f.e.stats = { ...f.e.stats, maxHp: 1e6 }; f.e.hp = 1e6; f.s.p.god = true; school(f.s.p, 99, 9); f.a.run(100); return f; };
  it('the orb throws while its mage walks, and its moon falls on those who stay', () => {
    const { a, s, e } = arm('mage', 'orb', 12), at = s.p.move.x;
    expect(kitFor('mage', s.p.inv.gear)).toBe('orb');
    expect(s.p.self.bar).toContain('cold_needles'); expect(s.p.self.bar).toContain('slow_moon'); expect(s.p.self.bar).not.toContain('firebolt');
    s.face(e.id); const req = s.cast('cold_needles', e.id);
    a.run(1200, () => { s.walkTo(8, 12); return false; });
    expect(s.result(req)).toBeNull(); expect(Math.abs(s.p.move.x - at)).toBeGreaterThan(1);
    expect(a.events('dmg').filter((x) => x.abil === 'cold_needles').length).toBe(3);
    s.halt(); a.run(1500); s.face(e.id); s.cast('slow_moon', e.id);
    let fell = false; a.run(9000, () => { s.p.self.res = 100; fell ||= e.activeAuras.some((x) => x.def.id === 'moonstruck'); return fell; });
    expect(fell).toBe(true);
  });
  it('the crossbow sends them back, and is made, worn and saved like any other', () => {
    const { a, s, e } = arm('ranger', 'crossbow', 9), gap = (): number => Math.hypot(e.move.x - s.p.move.x, e.move.z - s.p.move.z);
    expect(s.p.self.bar).toContain('crank_bolt'); expect(s.p.self.bar).toContain('through_the_lot');
    s.halt(); a.run(1500, () => gap() < 6); s.face(e.id); s.p.self.res = 100;
    const was = gap(), req = s.cast('through_the_lot', e.id);
    let far = 0; a.run(2600, () => { if (a.events('dmg').some((x) => x.abil === 'through_the_lot')) far = Math.max(far, gap()); return false; });
    expect(s.result(req)).toBeNull(); expect(far).toBeGreaterThan(Math.min(was, 3) + 1.5);
    const row = diffItems(null, captureState(s.p)).put.find((r) => JSON.stringify(r).includes('"crossbow"'))!;
    expect(itemProblem(row)).toBeNull();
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

describe('knowing a weapon', () => {
  it('comes of fighting with it, stays with the person, and makes nobody stronger', () => {
    const { a, s } = fighter('warrior'), hold = (base: string): void => { gearAction(a.zone, s.p, { t: 'equip', uid: s.p.inv.bag.find((i) => i.base === base)!.uid }); };
    hold('greataxe');
    const was = { ...s.p.stats };
    // A minute and a bit is counted as what it is, for what was in the hands.
    s.p.god = true; for (let t = 0; t < 1300; t++) { s.p.engaged = true; runWear(a.zone); a.run(50); }
    wearOnLeaving(a.zone, s.p);
    expect(s.p.front!.mastery.greataxe).toBeGreaterThan(55_000); expect(s.p.front!.mastery.shield).toBeUndefined();
    setMastery(a.zone, s.p, 'greataxe', 0.99, MASTER_MS); expect(s.p.build.talents).toBe(s.p.talents);
    setMastery(a.zone, s.p, 'greataxe', 1, MASTER_MS);
    expect(s.p.build.talents.knack_greataxe).toBe(1); expect(s.p.talents.knack_greataxe).toBeUndefined(); expect(s.p.self.talents).toBe(s.p.talents);
    a.run(50); expect(a.events('learned').some((x) => x.abil === 'knack_greataxe')).toBe(true);
    expect(s.p.stats).toEqual(was);
    hold('sword'); expect(s.p.build.talents.knack_greataxe).toBeUndefined();
    hold('greataxe'); expect(s.p.build.talents.knack_greataxe).toBe(1);
  });
  it('gives the hook back for whoever dies by his hand', () => {
    const { a, s, e } = fighter('warrior', 0, 3);
    gearAction(a.zone, s.p, { t: 'equip', uid: s.p.inv.bag.find((i) => i.base === 'greataxe')!.uid });
    setMastery(a.zone, s.p, 'greataxe', 1, MASTER_MS); s.p.god = true; a.run(1500);
    s.face(e.id); s.cast('hook_and_haul', e.id); a.run(1600);
    expect(s.p.self.cds.hook_and_haul ?? 0).toBeGreaterThan(a.now + 5000);
    e.hp = 1; s.p.self.res = 100; s.face(e.id); s.cast('fell', e.id); a.run(1200);
    expect(e.state).toBe('dead'); expect(s.p.self.cds.hook_and_haul ?? 0).toBeLessThanOrEqual(a.now);
  });
  it('reaches where it says it reaches', () => {
    for (const [c, base, abil, far] of [['mage', 'orb', 'slow_moon', 0], ['ranger', 'bow', 'aimed_shot', 4]] as const) {
      const { a, s } = fighter(c), before = resolveAbility(abil, s.p.build)?.range ?? 0;
      const it = s.p.inv.bag.find((i) => i.base === base); if (it) gearAction(a.zone, s.p, { t: 'equip', uid: it.uid });
      setMastery(a.zone, s.p, kitFor(c, s.p.inv.gear), 1, MASTER_MS);
      expect(resolveAbility(abil, s.p.build)!.range).toBe((far ? before : resolveAbility(abil, s.p.build)!.range) + far);
      if (abil === 'slow_moon') expect(resolveField('slow_moon', s.p.build, 'slow_moon').r).toBe(7.5);
    }
  });
});

describe('the spell of many voices', () => {
  const scene = (helpers = 0) => {
    const a = createArena(emptyField([]), 9), broken: number[][] = [], ward = createNpc(a.zone.nextId(), 'thing', 'Ward', null, 0, 20, 0, a.zone.collision, { body: 'hung_ward' });
    addEntity(a.zone, ward);
    const ours = Array.from({ length: helpers }, (_, i) => { const e = createNpc(a.zone.nextId(), 'person', 'Speaker', null, 2 + i, 1, 0, a.zone.collision, { body: 'folk_monk' }); addEntity(a.zone, e); return e; });
    const id = openChorus(a.zone, { x: 0, z: 0, yaw: 0, aim: ward.id, helpers: () => ours.map((e) => e.id), broken: (v) => broken.push(v.map((p) => p.id)) });
    const step = (ms: number, until: () => boolean = () => false): number => { const from = a.now; a.run(ms, () => { runChorus(a.zone, 50); return until(); }); return a.now - from; };
    return { a, id, ours, broken, step, ward, join: (p: Parameters<typeof interact>[1]) => interact(a.zone, p, id, a.now), at: () => chorusProgress(a.zone, id) };
  };
  it('is nothing for one, takes two, and is faster with each up to five', () => {
    const took: number[] = [];
    for (const n of [1, 2, 3, 5]) {
      const t = scene(), who = Array.from({ length: n }, (_, i) => t.a.join('mage', Math.sin(i * 1.3) * 2, Math.cos(i * 1.3) * 2));
      t.step(100); for (const s of who) t.join(s.p);
      took.push(t.step(40_000, () => t.broken.length > 0));
      expect(t.broken.map((v) => v.length)).toEqual(n < 2 ? [] : [n]);
      if (n === 1) { expect(t.at()).toBe(0); expect(who[0]!.p.casting?.def.id).toBe('use_speaking_circle'); } else expect(who.every((s) => s.p.casting === null)).toBe(true);
    }
    expect(took[1]).toBeGreaterThan(27_000); expect(took[1]).toBeLessThan(30_000);
    expect(took[2]).toBeLessThan(took[1]!); expect(took[3]).toBeLessThan(13_500);
  });
  it('is one player and one of ours; fades when he goes; and a hard blow ends it, a light one does not', () => {
    const t = scene(1), s = t.a.join('ranger', 0, 2);
    t.step(3000); expect(t.at()).toBe(0);
    t.join(s.p); t.step(8000);
    const far = t.at(); expect(far).toBeGreaterThan(0.2); expect(castersOf(t.a.zone, t.id)).toEqual([s.p.id, t.ours[0]!.id]);
    s.p.hp -= s.p.stats.maxHp * 0.1; t.step(1000); expect(s.p.casting).not.toBeNull();
    s.p.hp -= s.p.stats.maxHp * 0.4; t.step(200); expect(s.p.casting).toBeNull();
    t.step(1500); expect(t.at()).toBeLessThan(far); expect(t.at()).toBeGreaterThan(0);
    expect(interactMeta(t.a.zone, s.p, t.a.zone.npcs.get(t.id)!).prompt).toBe('Start the ritual');
    t.step(20_000); expect(t.at()).toBe(0); expect(t.broken).toEqual([]);
    // The place has changed hands: it is simply over.
    t.join(s.p); t.step(1000); closeChorus(t.a.zone, t.id); t.step(200); expect(s.p.casting).toBeNull(); expect(t.a.zone.npcs.has(t.id)).toBe(false); expect(t.broken).toEqual([]);
  });
});

describe('making', () => {
  const bench = (plain: boolean) => {
    const f = fighter('warrior', 0, 40), { a, s } = f, station = { id: 'front:test', zone: 'continent' as const, trade: 'smith' as const, name: 'Bench', verb: 'Work', x: s.p.move.x, z: s.p.move.z + 1, yaw: 0, ...(plain ? { plain: true as const } : {}) };
    const e = createNpc(a.zone.nextId(), 'station', 'Bench', null, station.x, station.z, 0, a.zone.collision, { craft: { station } });
    addEntity(a.zone, e);
    s.p.inv = { ...s.p.inv, goods: Object.fromEntries(FRONT_MATERIALS.map((m) => [m.id, 60])) };
    const make = (pattern: string, of: string): string => { s.messages.length = 0; craftAction(a.zone, s.p, { t: 'craft', do: 'make', npc: e.id, trade: 'smith', pattern, of, cut: 'quarry' } as never, a.now); a.run(4000); return s.messages.flatMap((m) => (m.t === 'notice' && m.kind === 'error' ? [m.text] : [])).join(); };
    return { ...f, e, make };
  };
  it('asks for the stuff alone, one bench for every trade, and the material is the strength', () => {
    const { s, make } = bench(true);
    expect(s.p.crafts.now).toEqual(OPEN_TRADES);
    expect(make('smith:greataxe', 'bellows_iron')).toBe('');
    const axe = s.p.inv.bag.at(-1)!;
    expect([axe.base, axe.ilvl, axe.rarity, axe.req, axe.made?.of]).toEqual(['greataxe', 15, 'rare', 1, 'bellows_iron']);
    expect(s.p.inv.goods.bellows_iron).toBe(60 - costAt(patternOf('smith:greataxe')!.bill[0]![1], 1));
    // One piece too few is too few, and it says so.
    const wood = costAt(patternOf('woodwright:bow')!.bill[0]![1], 1), hold = (n: number): void => { s.p.inv = { ...s.p.inv, goods: { ...s.p.inv.goods, bough_wood: n } }; };
    hold(wood - 1); expect(make('woodwright:bow', 'bough_wood')).toMatch(new RegExp(`short of Oak: ${wood - 1} of ${wood}`)); hold(wood);
    expect(make('woodwright:bow', 'bough_wood')).toBe('');
    expect(s.p.inv.bag.at(-1)!.base).toBe('bow');
    // Not yet, and not here.
    expect(make('smith:sword', 'gate_iron')).toMatch(/workshop/);
  });
  it('gets better at a stuff: whoever has made three different things of it makes everything of it one strength better', () => {
    const { s, make } = bench(false), last = () => s.p.inv.bag.at(-1)!;
    s.p.inv = { ...s.p.inv, goods: Object.fromEntries(FRONT_MATERIALS.map((m) => [m.id, 400])) };
    for (const pat of ['smith:sword', 'smith:dagger', 'smith:ring']) { expect(make(pat, 'gate_iron')).toBe(''); expect(last().ilvl).toBe(17); }
    s.p.inv = { ...s.p.inv, goods: Object.fromEntries(FRONT_MATERIALS.map((m) => [m.id, 400])) };
    expect(make('smith:ring', 'gate_iron')).toBe(''); expect(last().ilvl).toBe(18);
    // Of another stuff he knows nothing yet.
    expect(make('smith:ring', 'bellows_iron')).toBe(''); expect(last().ilvl).toBe(15); void finishCraft;
  });
  it('has something of every step lying in countries that are there', () => {
    for (const m of FRONT_MATERIALS) { expect(materialOf(m.id)).toBe(m); if (m.region) { expect(REGION_IDS).toContain(m.region); expect(CRAFT_NODES.filter((n) => n.material === m).length).toBeGreaterThan(m.needs === STEP_RANKS[3] ? 3 : 11); } }
  });
  it('comes apart into stuff of the land it was made in, and what was found into that of the first', () => {
    const p = patternOf('smith:ring')!, found = rollItem('ring', 15, 'rare', mulberry32(3), 'x');
    expect(Object.keys(scrapsOf(madeItem(p, materialOf('weir_iron')!, 'kiln', 5, 'x')))).toEqual(['weir_iron', 'windbreak_elm']); expect(Object.keys(scrapsOf(found))).toEqual(['bellows_iron', 'bough_wood']);
    expect([knowsLand(materialOf('weir_iron')!, {}), knowsLand(materialOf('weir_iron')!, { calf_hide: 1 }), knowsLand(materialOf('bellows_iron')!, {})]).toEqual([false, true, true]);
  });
  it('is a list for each land, and no land is stronger than another', () => {
    const shore = LAND_GOODS[0]!, ids = LAND_GOODS.flatMap((g) => materialsOf(g).map((m) => m.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const g of LAND_GOODS) { expect(materialsOf(g).map((m) => [m.family, m.ilvl, m.needs])).toEqual(materialsOf(shore).map((m) => [m.family, m.ilvl, m.needs])); for (const m of materialsOf(g)) if (m.region) expect(g.countries).toContain(m.region); }
    // Nobody has written down what lies in this one yet.
    expect(frontMaterial('metal', 0, 'no_such_country').id).toBe('strand_iron');
  });
  it('comes off whoever holds a place by what the place lives on', () => {
    const { a, s, e } = fighter('mage'), node = FRONT_PLAN.nodes.find((n) => FAMILY_OF[n.good] === 'timber')!, of = (front: string | null): number => {
      let wood = 0;
      for (let i = 0; i < 600; i++) { const slot = front ? { ...e.slot!, spawn: { ...e.slot!.spawn, front } } : e.slot; for (const [id, n] of Object.entries(frontSpoils({ ...e, slot, def: { ...e.def, rank: 'elite', body: 'skirmisher' } } as never, s.p, a.zone.rng).goods)) if (materialOf(id)!.family === 'timber') wood += n; }
      return wood;
    };
    expect(of(node.id)).toBeGreaterThan(of(null) * 1.5);
  });
  it('and their dead have stuff on them, their best people the best', () => {
    const { a, s, e } = fighter('mage');
    let stuff = 0, gear = 0;
    for (let i = 0; i < 400; i++) { const d = frontSpoils({ ...e, def: { ...e.def, rank: 'normal', body: 'skirmisher' } } as typeof e, s.p, a.zone.rng); stuff += Object.values(d.goods).reduce((x, y) => x + y, 0); gear += d.items.length; for (const id of Object.keys(d.goods)) expect(materialOf(id)!.needs).toBeLessThan(STEP_RANKS[3]); for (const it of d.items) { expect(it.ilvl).toBeLessThanOrEqual(19); expect(it.req).toBe(1); } }
    // As often as the pace of gear has it, a piece or two at once; and very seldom a finished thing (gear/pace.ts).
    expect(stuff / 400).toBeGreaterThan(PACE.spoils.normal.stuff); expect(stuff / 400).toBeLessThan(PACE.spoils.normal.stuff * 2);
    expect(gear / 400).toBeLessThan(0.04);
    expect(frontSpoils({ ...e, def: { ...e.def, rank: 'champion', body: 'champion' } } as typeof e, s.p, a.zone.rng).goods.banner_thread).toBeGreaterThanOrEqual(3);
  });
});

describe('spare gear', () => {
  it('goes onto the soldiers, makes them better, and is worn out there', () => {
    const { a, s } = fighter('warrior');
    giveSet(s.p, a.zone.rng, { k: 'giveSet', ilvl: 17, rarity: 'epic' });
    const suit = Object.values(s.p.inv.gear).filter((i) => i !== null), all = suit.reduce((m, i) => lay(m, i), NO_ARMOURY);
    // A whole outfit is one man for as long as it would have lasted its owner.
    const lasts = (2 * lastsMs({ ilvl: 17 })) / 3_600_000; expect(all.fine).toBeGreaterThan(lasts * 0.9); expect(all.fine).toBeLessThan(lasts * 1.01); expect(NO_ARMOURY).toEqual({});
    expect(dressed(all, 3)).toEqual(['fine', 'fine', 'fine']); expect(dressed(NO_ARMOURY, 2)).toEqual(['crude', 'crude']);
    expect(betterIn('peerless')).toBeCloseTo(1.45); expect(betterIn('crude')).toBe(1);
    let left = all, h = 0; while (dressed(left, 3)[0] !== 'crude' && h < 99) { left = used(left, 3, 3_600_000); h++; }
    expect(h).toBe(Math.round(lasts / 3)); expect(armouryText(left, 3)).toMatch(/basic gear/);
    const chest = suit.find((i) => i.slot === 'chest')!; expect(hoursIn({ ...chest, worn: lastsMs(chest) / 2 })).toBeCloseTo(hoursIn(chest) / 2);
  });
  it('comes out of the bag, once, and never off his back or the camp\'s own', () => {
    const { a, s } = fighter('mage'), crude = s.p.inv.bag[0]!;
    expect(takeSpare(s.p, crude.uid)).toEqual({ why: 'The soldiers already have this basic gear.' });
    giveSet(s.p, a.zone.rng, { k: 'giveSet', ilvl: 15, rarity: 'rare' }); giveSet(s.p, a.zone.rng, { k: 'giveSet', ilvl: 13, rarity: 'uncommon' });
    const worn = s.p.inv.gear.chest!, it = s.p.inv.bag.find((i) => i.ilvl === 15)!;
    expect(takeSpare(s.p, worn.uid).why).toBe('That item is not in your bag.');
    expect(takeSpare(s.p, it.uid)).toEqual({ item: it }); expect(takeSpare(s.p, it.uid).why).toBeDefined();
    expect(s.p.inv.bag.some((i) => i.uid === it.uid)).toBe(false);
  });
});

describe('wear', () => {
  it('takes hours of fighting, more the better a thing is, warns twice, never in a fight, and gives a third back', () => {
    const { a, s } = fighter('warrior');
    giveSet(s.p, a.zone.rng, { k: 'giveSet', ilvl: 16, rarity: 'rare' });
    const told = (): string[] => { const t = s.p.outbox.flatMap((m) => (m.t === 'notice' ? [m.text] : [])); s.p.outbox.length = 0; return t; }, chest = s.p.inv.gear.chest!, lasts = lastsMs(chest); expect(lasts).toBeGreaterThan(lastsMs({ ilvl: 13 }));
    writeWear(s.p, lasts * 0.76, true); expect(told().filter((t) => t.includes('25% durability')).length).toBeGreaterThan(5);
    writeWear(s.p, lasts * 0.15, true); expect(told().some((t) => t.includes('10% durability'))).toBe(true);
    writeWear(s.p, lasts, false); expect(s.p.inv.gear.chest!.uid).toBe(chest.uid);
    writeWear(s.p, 0, true);
    expect(told().some((t) => t.startsWith(`${chest.name} has broken. You get`))).toBe(true);
    // The camp's own in its place, everywhere, and that one lasts.
    expect(strengthOf(s.p.inv.gear)).toBe(12); expect(s.p.level).toBe(12);
    expect(s.p.inv.goods.bellows_iron ?? 0).toBeGreaterThan(5);
    const crude = s.p.inv.gear.chest; writeWear(s.p, lasts * 3, true); expect(s.p.inv.gear.chest).toEqual(crude);
  });
  it('is saved with the thing, whoever made it, and comes back', () => {
    const { a, s } = fighter('ranger');
    giveSet(s.p, a.zone.rng, { k: 'giveSet', ilvl: 14, rarity: 'uncommon' });
    s.p.inv = { ...s.p.inv, gear: { ...s.p.inv.gear, chest: { ...s.p.inv.gear.chest!, made: { by: 'Somebody', of: 'grass_hide', cut: 'quarry' } } } };
    const was = captureState(s.p); writeWear(s.p, 3_600_000, true);
    const now = captureState(s.p), put = diffItems(was, now).put, back = belongingsFrom(put).inv.gear;
    expect(put.length).toBeGreaterThan(10);
    for (const row of put) expect(itemProblem(row)).toBeNull();
    expect(back.chest).toEqual(s.p.inv.gear.chest); expect(back.chest!.worn).toBe(3_600_000); expect(back.chest!.made!.by).toBe('Somebody');
    expect(back.legs).toEqual(s.p.inv.gear.legs); expect(back.legs!.made).toBeUndefined();
  });
});

describe('beasts', () => {
  it('stand in every land as its list says, wear its hides, and are no deed of war', () => {
    const herds = WILD_KINDS.filter((k) => k.way === 'herd');
    for (const b of [...herds, ...OLD_ONES]) { const d = ENEMIES[b.enemy]; expect(d, b.enemy).toBeDefined(); expect(hideOf(d, 15), b.enemy).not.toBeNull(); expect(armsOf(d), b.enemy).toBeNull(); }
    for (const g of LAND_GOODS) for (const c of g.countries) { expect(g.old.some((o) => o.in === c), c).toBe(true); }
    expect(hideOf(ENEMIES[herds[0]!.enemy], 12, 'f_strand')).toMatchObject({ id: 'grass_hide' });
    expect(hideOf(ENEMIES[OLD_ONES[0]!.enemy], 14, 'f_strand')).toEqual({ id: 'horned_hide', n: 4 });
    const { a, s, e } = fighter('ranger'), wild = { ...e, def: ENEMIES[herds[0]!.enemy] } as typeof e;
    for (let i = 0; i < 50; i++) { const { items, goods } = frontSpoils(wild, s.p, a.zone.rng); expect(items).toEqual([]); expect(Object.keys(goods).every((g) => g === 'game_meat' || g === 'beast_bone')).toBe(true); }
    grantKillXp(a.zone, wild, [s.p]); expect(s.p.front!.did).toEqual({ beast: 1, [`beast:${herds[0]!.enemy}`]: 1 });
  });
  it('and the old ones each have a place where one can stand, away from the ways, for a while', () => {
    const zone = { life: { sources: [], cells: new Map(), hooks: [] }, now: 0 } as never;
    installRealLand(); settleWild(zone);
    const now = oldOnesNow(zone); expect(now.length).toBe(OLD_ONES.length);
    for (const o of now) { expect(wildGround(o.x, o.z), o.enemy).toBe(true); expect(regionAt(o.x, o.z)).toBe(OLD_ONES.find((r) => r.enemy === o.enemy)!.in); expect(o.level).toBeLessThanOrEqual(19); for (const n of FRONT_PLAN.nodes) expect(Math.hypot(n.x - o.x, n.z - o.z), o.enemy).toBeGreaterThan(n.r); }
    expect(spanOf(LAIR_MS - 1)).toBe(0); expect(spanOf(LAIR_MS)).toBe(1);
  });
  it('and an old one that has come home to a den is not in its lair as well, nor there again as soon as it has fallen', () => {
    installRealLand();
    const zone = { life: { sources: [], cells: new Map(), hooks: [] }, now: 1 } as never as Zone & { now: number }, den = FRONT_PLAN.wilds.find((w) => w.kind === 'den')!, beast = whoIn('@old', regionAt(den.x, den.z), 0);
    settleWild(zone);
    const there = (): boolean => { zone.now += 10_000; runWild(zone); return oldOnesNow(zone).some((o) => o.enemy === beast); }, list: unknown[] = [], others = oldOnesNow(zone).length - 1;
    setTrouble(zone, { f: { plan: FRONT_PLAN }, q: { list } } as never);
    expect(there()).toBe(true);
    list.push({ kind: 'den', stage: 0, place: den.id }); expect(there()).toBe(false); expect(oldOnesNow(zone).length).toBe(others);
    list.length = 0; expect(there()).toBe(false);
    vi.useFakeTimers(); try { vi.setSystemTime(Date.now() + LAIR_MS); expect(there()).toBe(true); } finally { vi.useRealTimers(); }
  });
});
