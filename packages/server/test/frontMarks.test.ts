import { afterAll, describe, expect, it, vi } from 'vitest';

// Which world is played is said before the first module is loaded (shared/src/which.ts).
const before = vi.hoisted(() => { const was = process.env.WORLD; process.env.WORLD = 'frontline'; return was; });
afterAll(() => { if (before === undefined) delete process.env.WORLD; else process.env.WORLD = before; });

import { CONTINENT, NOTHING, exchange, freeOf, keepsItem, offerProblem, stillThere, type Offer, ABILITIES, AURAS, ENEMIES, FIELDS, GOODS, TALES, isPast, resolveAbility, talentMods, type ClassId, type EnemyDef, type ItemInstance } from '@frontier/shared';
import { clientMsgSchema } from '@frontier/shared/validation';
import { CRAFT_NODES, madeItem, materialOf, patternOf } from '@frontier/shared/crafts';
import { HALLS, SHARE, deedKey, type NodeId, hallById, hallRares, shareKey, sharesOf } from '@frontier/shared/frontline';
import { suitCost } from '../../../tests/bots/suits.ts';
import { BEST_STUFF, FRONT_PLAN, LASTS_MS, lastsMs, MARKS, MARK_LIST, MARK_TAKES, OLD_ONES, PART_SLOTS, RARE, RARES, WILD_KINDS, crudeKit, isCrude, loreOf, markKey, marksWorn, raresOn, whereRare, whoHas, withMark } from '@frontier/shared/frontline';
import { createArena, emptyField } from '../../../tests/bots/arena.ts';
import { SETS_, lives } from '../../../tests/bots/frontMarks.ts';
import { sample } from '../../../tests/bots/realmBalance.ts';
import { belongingsFrom, captureState, diffItems } from '../src/db/state.ts';
import { itemProblem } from '../src/db/rows.ts';
import { giveSet } from '../src/dev/gearCommands.ts';
import { damage } from '../src/sim/combat/damage.ts';
import { snapshotAttacker } from '../src/sim/combat/rules.ts';
import { recalcStats } from '../src/sim/combat/progression.ts';
import { did } from '../src/world/frontline/gear/did.ts';
import { createNpc, type PlayerEntity } from '../src/sim/entities.ts';
import { addEntity } from '../src/sim/zone.ts';
import { craftAction } from '../src/world/crafts/make.ts';
import { frontSpoils } from '../src/world/frontline/gear/spoils.ts';
import { dressForTheWar } from '../src/world/frontline/gear/kit.ts';
import { installRealLand } from '../src/world/land.ts';
import { changePurse, spendOn } from '../src/world/purse.ts';
import { takeShares, workedFor } from '../src/world/frontline/gear/shares.ts';
import { ON_DEED, act } from '../src/world/frontline/war/run.ts';
import { warIn } from '../src/world/frontline/war/state.ts';
import { hearsay, runMarks, tellOfMark } from '../src/world/frontline/gear/marks.ts';
import { writeWear } from '../src/world/frontline/gear/wear.ts';

const CLASSES3: readonly ClassId[] = ['warrior', 'mage', 'ranger'];
const ranged = (kind: string, level: number): EnemyDef => { const foe = sample(kind, level); (ENEMIES as Record<string, EnemyDef>)[foe.id] = foe; return foe; };
/** Somebody in good clothes, `n` foes in a heap before him. */
const field = (c: ClassId, n = 1, kind = 'brute') => {
  const foe = ranged(kind, 15), a = createArena(emptyField(Array.from({ length: n }, (_, i) => ({ enemy: foe.id, x: i * 2, z: 0, roam: 0, respawnMs: 1e9, level: 15 }))), 3), s = a.join(c, 0, 3);
  dressForTheWar(s.p); giveSet(s.p, a.zone.rng, { k: 'giveSet', ilvl: 16, rarity: 'rare' }); s.p.hp = s.p.stats.maxHp;
  return { a, s, foes: [...a.zone.enemies.values()] };
};
/** Puts a mark where it belongs, without a bench. */
const wear = (p: PlayerEntity, id: string): void => {
  const slots = PART_SLOTS[MARKS[id]!.part];
  p.inv = { ...p.inv, gear: Object.fromEntries(Object.entries(p.inv.gear).map(([k, i]) => [k, i && slots.includes(i.slot) ? withMark(i, id) : i])) as typeof p.inv.gear };
  recalcStats(p);
};
const errors = (s: { p: PlayerEntity }): string => { const t = s.p.outbox.flatMap((m) => (m.t === 'notice' && m.kind === 'error' ? [m.text] : [])).join(' '); s.p.outbox.length = 0; return t; };

describe('the list of marks', () => {
  it('has something for every part, says what it gives and what it costs, and every rare thing is good for exactly one', () => {
    expect(new Set(MARK_LIST.map((m) => m.of)).size).toBe(MARK_LIST.length);
    expect([...RARES.map((r) => r.id)].sort()).toEqual(MARK_LIST.map((m) => m.of).sort());
    for (const r of RARES) expect(GOODS[r.id]?.kind).toBe('rare');
    for (const m of MARK_LIST) for (const c of CLASSES3) {
      expect(m.gives(c, 1).length).toBeGreaterThan(10); expect(m.costs(c, 1).length).toBeGreaterThan(10);
      expect(m.gives(c, 1).length + m.costs(c, 1).length).toBeLessThan(190);
      // Every one takes something away, and whatever it names is there.
      for (const x of m.mods(c, 1)) {
        if (x.t === 'also') expect(ABILITIES[x.of]?.classId).toBe(c);
        if (x.t === 'ability' && Array.isArray(x.of)) for (const id of x.of as string[]) expect(ABILITIES[id]?.classId).toBe(c);
        if (x.t === 'proc') { for (const id of x.proc.of ?? []) expect(ABILITIES[id]?.classId).toBe(c); for (const e of x.proc.then) { if (e.t === 'aura') expect(AURAS[e.aura]).toBeDefined(); if (e.t === 'field') expect(FIELDS[e.field]).toBeDefined(); } }
      }
    }
  });
  it('is found with somebody in this land, by name', () => {
    for (const r of RARES) { expect(whoHas(r, 'shore')).not.toBe(''); expect(whereRare(r, 'shore')).not.toMatch(/undefined|none that/); }
    for (const o of OLD_ONES) expect(raresOn(o.enemy).map((r) => r.id)).toEqual([o.has]);
    // Every hall is good for one, and no hall is meant that is not there.
    for (const h of HALLS) expect([h.id, hallRares(h.id).length > 0]).toEqual([h.id, true]);
    for (const r of RARES) if (r.from.k === 'hall') expect(hallById(r.from.hall)).toBeDefined();
    // Whoever holds the first place already has one, or nobody would ever hear of this.
    const first = FRONT_PLAN.nodes.find((n) => n.ring === 1 && n.lord)!;
    expect(raresOn(`front:${first.lord}`).length).toBe(1);
    expect(raresOn('front:spear')).toEqual([]);
  });
});

describe('at the bench', () => {
  const bench = () => {
    const f = field('warrior'), { a, s } = f; a.zone.enemies.clear();
    const station = { id: 'front:test', zone: 'continent' as const, trade: 'smith' as const, name: 'Bench', verb: 'Work', x: s.p.move.x, z: s.p.move.z + 1, yaw: 0, plain: true as const }, e = createNpc(a.zone.nextId(), 'station', 'Bench', null, station.x, station.z, 0, a.zone.collision, { craft: { station } });
    addEntity(a.zone, e);
    const say = (m: Record<string, unknown>): string => { s.p.outbox.length = 0; craftAction(a.zone, s.p, { t: 'craft', npc: e.id, ...m } as never, a.now); const at = errors(s); s.messages.length = 0; a.run(4000); return at || s.messages.flatMap((x) => (x.t === 'notice' && x.kind === 'error' ? [x.text] : [])).join(' '); };
    return { ...f, say, npc: e.id };
  };
  it('takes the rare thing and three of the best, once to a piece, and gives only the rare thing back', () => {
    const { s, say } = bench(), chest = (): ItemInstance => s.p.inv.gear.chest!, was = { ...chest() };
    expect(say({ do: 'mark', uid: chest().uid, mark: 'give_back' })).toMatch(/don't have the rare material/);
    s.p.inv = { ...s.p.inv, goods: { salt_horn: 1 } };
    expect(say({ do: 'mark', uid: chest().uid, mark: 'give_back' })).toMatch(/3 pieces of top quality/);
    // Of whatever kind, from more than one if it has to be.
    s.p.inv = { ...s.p.inv, goods: { salt_horn: 1, spill: 1, [BEST_STUFF[0]!]: 1, [BEST_STUFF[1]!]: MARK_TAKES } };
    expect(say({ do: 'mark', uid: s.p.inv.gear.head!.uid, mark: 'give_back' })).toMatch(/can't add this mark/);
    expect(say({ do: 'mark', uid: chest().uid, mark: 'give_back' })).toBe('');
    expect(chest()).toEqual({ ...was, mark: 'give_back' });
    expect([s.p.inv.goods.salt_horn ?? 0, s.p.inv.goods[BEST_STUFF[1]!] ?? 0, s.p.inv.goods[BEST_STUFF[0]!]]).toEqual([0, 0, 1]);
    expect(s.p.self.marks).toEqual({ give_back: 1 });
    expect(say({ do: 'mark', uid: chest().uid, mark: 'last_candle' })).toMatch(/already/);
    expect(say({ do: 'unmark', uid: chest().uid })).toBe('');
    expect(chest()).toEqual(was); expect(s.p.inv.goods.salt_horn).toBe(1); expect(s.p.self.marks).toEqual({});
  });
  it('holds in nothing of the camp\'s, and is asked for in words the server reads', () => {
    const { s, say, npc } = bench(); let k = 0;
    s.p.inv = { ...s.p.inv, goods: { salt_horn: 1, [BEST_STUFF[0]!]: 9 }, gear: crudeKit('warrior', () => `crude${k++}`).gear };
    expect(isCrude(s.p.inv.gear.chest!)).toBe(true);
    expect(say({ do: 'mark', uid: s.p.inv.gear.chest!.uid, mark: 'give_back' })).toMatch(/crafted items/);
    expect(clientMsgSchema.parse({ t: 'craft', do: 'mark', npc, uid: 'x', mark: 'spill' })).toMatchObject({ do: 'mark', mark: 'spill' });
  });
  it('is saved with the thing and comes back, and comes out of what is worn through', () => {
    const { s } = bench(), was = captureState(s.p); wear(s.p, 'give_back');
    const put = diffItems(was, captureState(s.p)).put;
    expect(put.length).toBe(1); expect(itemProblem(put[0])).toBeNull();
    expect(belongingsFrom(put).inv.gear.chest).toEqual(s.p.inv.gear.chest);
    s.p.inv = { ...s.p.inv, goods: {} }; writeWear(s.p, lastsMs(s.p.inv.gear.chest!), true);
    expect(s.p.inv.gear.chest!.mark).toBeUndefined(); expect(s.p.inv.goods.salt_horn).toBe(1);
  });
});

describe('what a mark does', () => {
  it('counts on what is worn, one of a kind and three of a lining, and is no talent', () => {
    for (const c of CLASSES3) for (const m of MARK_LIST) {
      const { s } = field(c), talents = s.p.talents; wear(s.p, m.id);
      expect([m.id, marksWorn(s.p.inv.gear)]).toEqual([m.id, { [m.id]: m.part === 'lining' ? 3 : 1 }]);
      expect(s.p.build.talents[markKey(m.id, c)]).toBe(m.part === 'lining' ? 3 : 1); expect(s.p.talents).toBe(talents);
    }
  });
  it('spills over to whoever stands beside him', () => {
    const { a, s, foes } = field('warrior', 3); wear(s.p, 'spill'); a.run(200);
    a.events('dmg').length = 0; s.cast('savage_strike', foes[0]!.id); a.run(700);
    const hit = a.events('dmg').filter((e) => e.src === s.p.id && e.abil === 'savage_strike'), first = hit.find((e) => e.dst === foes[0]!.id)!;
    expect(new Set(hit.map((e) => e.dst)).size).toBe(3);
    for (const e of hit) if (e !== first) expect(e.amt / first.amt).toBeLessThan(0.45);
  });
  it('halves one kind of harm with three pieces, and only that one', () => {
    const { a, s, foes } = field('ranger'), by = snapshotAttacker(foes[0]!); s.p.god = false;
    const takes = (school: 'fire' | 'shadow' | 'physical'): number => { let n = 0; for (let i = 0; i < 60; i++) { s.p.hp = s.p.stats.maxHp; n += damage(a.zone, { ...by, crit: 0 }, s.p, { base: 40, coeff: 0, school, abil: null, kind: 'dot' }); } return n / 60; };
    const was = [takes('fire'), takes('shadow'), takes('physical')]; wear(s.p, 'ash_lining');
    expect(takes('fire') / was[0]!).toBeCloseTo(0.5, 1); expect(takes('shadow') / was[1]!).toBeCloseTo(1, 1); expect(takes('physical') / was[2]!).toBeCloseTo(1, 1);
    expect(talentMods(s.p.build.talents).self.done).toBeCloseTo(-0.33, 5);
  });
  it('lights a candle for whoever is nearly down, once a minute', () => {
    const { a, s, foes } = field('mage'); wear(s.p, 'last_candle'); const by = snapshotAttacker(foes[0]!);
    const strike = (): void => { s.p.hp = s.p.stats.maxHp * 0.4; damage(a.zone, { ...by, crit: 0 }, s.p, { base: s.p.stats.maxHp * 0.1, coeff: 0, school: 'fire', abil: null, kind: 'dot' }); };
    strike(); expect(s.p.activeAuras.map((x) => x.def.id)).toContain('mark_candle');
    s.p.activeAuras.length = 0; strike(); expect(s.p.activeAuras.map((x) => x.def.id)).not.toContain('mark_candle');
  });
  it('leaves ice where a leap began, and the leap knows what it costs', () => {
    const { a, s } = field('mage'), was = resolveAbility('blink', s.p.build)!.cooldownMs; wear(s.p, 'cold_feet');
    expect(resolveAbility('blink', s.p.build)!.cooldownMs).toBe(was + 3000);
    s.cast('blink'); a.run(200); expect(a.events('field').map((e) => e.field)).toContain('mark_ice');
  });
  it('is meant for the other weapon as well', () => {
    const { s } = field('warrior'), of = (id: string): number => resolveAbility(id, s.p.build)!.skill, was = [of('fell'), of('shield_slam'), of('cleave')]; wear(s.p, 'one_blow');
    // Everything he does is weaker; these two come out 45 % ahead of what they were.
    const done = 1 + talentMods(s.p.build.talents).self.done; expect(of('fell') / was[0]! * done).toBeCloseTo(1.45, 1); expect(of('shield_slam') / was[1]! * done).toBeCloseTo(1.45, 1); expect(of('cleave')).toBe(was[2]);
  });
});

describe('what is known of them', () => {
  it('comes with the thing itself, or from somebody who has heard of it, and then with a name and a place', () => {
    const { a, s } = field('ranger'), old = OLD_ONES[0]!, e = { ...a.zone.enemies.values().next().value!, def: ENEMIES[old.enemy as keyof typeof ENEMIES] } as never;
    let got = 0; for (let i = 0; i < 200; i++) if (frontSpoils(e, s.p, a.zone.rng).goods[old.has!]) got++;
    expect(got / 200).toBeGreaterThan(0.45); expect(got / 200).toBeLessThan(0.75);
    s.p.inv = { ...s.p.inv, goods: { [old.has!]: 1 } }; a.zone.now += 2000; runMarks(a.zone);
    expect(loreOf(s.p.front!.mastery, MARK_LIST.find((m) => m.of === old.has)!.id)).toBe(2);
    const told = tellOfMark(s.p, 3, 'shore')!; expect(loreOf(s.p.front!.mastery, told.mark.id)).toBe(1); expect(told.text).toContain(RARE[told.mark.of]!.said);
    for (let i = 0; i < 40; i++) tellOfMark(s.p, i); expect(tellOfMark(s.p, 1)).toBeNull();
  });
});

describe('hearsay', () => {
  it('is told by people and boards, one an hour each, to whoever is no longer quite new', () => {
    const { a, s } = field('mage'), marn = { id: 'shore:marn' } as never, board = { id: 'shore:board', board: true } as never;
    expect(hearsay(s.p, marn, a.now)).toBeNull(); did(a.zone, s.p, 'made');
    const first = hearsay(s.p, marn, a.now, 'shore')!; expect(first).toMatch(/for a mark/); expect(hearsay(s.p, marn, a.now + 60_000)).toBeNull();
    expect(hearsay(s.p, board, a.now)).toMatch(/^There is a note/); expect(Object.keys(s.p.front!.mastery).filter((k) => k.startsWith('mark:')).length).toBe(2);
    expect(hearsay(s.p, marn, a.now + 3_700_000)).not.toBeNull();
  });
});
describe('strength', () => {
  // Everything a person does to them until he falls, against the same person without the mark (tests/bots/frontMarks.ts; that one prints it, with many more lives).
  it('does not come of a mark: whoever wears one is worth what he was, give or take little', () => {
    const [big, men] = SETS_, root = (c: ClassId, marks: string[]): number => (Math.sqrt(lives(c, big!, 19, 20, marks, 10).done / base[c][0]) + Math.sqrt(lives(c, men!, 19, 20, marks, 10).done / base[c][1])) / 2;
    const base = Object.fromEntries(CLASSES3.map((c) => [c, [lives(c, big!, 19, 20, [], 10).done, lives(c, men!, 19, 20, [], 10).done]])) as Record<ClassId, [number, number]>;
    for (const c of CLASSES3) for (const m of MARK_LIST) { const k = root(c, [m.id]); expect([c, m.id, k > (m.part === 'lining' ? 0.75 : 0.88) && k < 1.1, k]).toEqual([c, m.id, true, k]); }
  }, 60_000);
  // The owner's band is 40 to 50 % for everything together. Best gear makes 1.445 of the crude kit (1.425 a warrior, 1.468 a mage, 1.441 a ranger: frontGear.test.ts, hits times health; in the four fights here 1.35 to 1.44), so there is hardly room for more. GEAR: what it was worth to each of them over these four fights, 60 lives each. The strongest of all 105 trios, by class.
  it('nor of three together, with the best gear: at most 1.48 of the crude kit over four fights, and never above 1.6', () => {
    const GEAR = { warrior: 1.41, mage: 1.35, ranger: 1.44 }, TOP: Readonly<Record<ClassId, readonly string[][]>> = { warrior: [['counterweight', 'blood_price', 'cold_feet'], ['bread', 'blood_price', 'cold_feet'], ['spill', 'give_back', 'not_there']], mage: [['tongue', 'give_back', 'not_there'], ['mercy', 'give_back', 'not_there'], ['tongue', 'blood_price', 'cold_feet']], ranger: [['bread', 'blood_price', 'not_there'], ['mercy', 'give_back', 'not_there'], ['spill', 'give_back', 'not_there']] };
    for (const c of CLASSES3) { const base = SETS_.map((q) => lives(c, q, 19, 20, [], 24).done); for (const t of TOP[c]) { const k = SETS_.map((q, i) => GEAR[c] * Math.sqrt(lives(c, q, 19, 20, t, 24).done / base[i]!)), all = k.reduce((x, y) => x + y, 0) / k.length; expect([c, t.join('+'), all < 1.485, Math.max(...k) < 1.6, all, k]).toEqual([c, t.join('+'), true, true, all, k]); } }
    // With a lining on top of it, in the very fight it is made for.
    for (const c of CLASSES3) { const q = SETS_[3]!, k = GEAR[c] * Math.sqrt(lives(c, q, 19, 20, [...TOP[c][0]!, 'night_lining'], 24).done / lives(c, q, 19, 20, [], 24).done); expect([c, k < 1.6, k]).toEqual([c, true, k]); }
  }, 90_000);
  it('a lining is worth it where that harm is, and nowhere else', () => {
    const ruin = SETS_[3]!, men = SETS_[1]!, k = (set: typeof ruin): number => lives('ranger', set, 19, 20, ['night_lining'], 12).done / lives('ranger', set, 19, 20, [], 12).done;
    expect(k(ruin)).toBeGreaterThan(1.02); expect(k(men)).toBeLessThan(0.95);
  }, 60_000);
});
describe('six from three places', () => {
  /** 28 hours a week, a quarter of them in a fight (frontUpkeep.ts: 10 to 20 minutes of an hour while a place is taken, more for whoever hunts). */
  const WEEK = { hours: 28, fights: 0.25 };
  it('feed themselves with everyday gear, without picking up a thing', () => {
    const near = FRONT_PLAN.nodes.filter((n) => n.ring > 0).slice(0, 3).map((n) => n.id), need = CLASSES3.reduce((n, c) => n + suitCost(c), 0) / 3 * ((WEEK.hours * WEEK.fights * 3_600_000) / LASTS_MS);
    // Seven evenings, each time everything that has been put by since the last one.
    let mine: Record<string, number> = Object.fromEntries(near.map((n) => [deedKey(n), 0])), got = 0; const kinds = new Set<string>();
    for (let day = 0; day < 7; day++) { const now = day * 24 * 3_600_000; for (const s of sharesOf((n) => near.includes(n), mine, now)) if (s.earned && s.at <= now) { got += s.n; kinds.add(materialOf(s.id)!.family); mine = { ...mine, [shareKey(s.node)]: now }; } }
    expect(got).toBe(7 * 3 * SHARE.each); // Of the plainest step everything costs a third since 2 January (gear/pace.ts): three places now give what three people wear out of it.
    expect(got / need).toBeGreaterThan(0.9); expect(got / need).toBeLessThan(3.2);
    // One place is no more than enough for one, and what they do not give lies in the countries round them, or walks about there.
    expect(got / 3 / need).toBeLessThan(1.1);
    for (const f of ['metal', 'timber', 'fibre', 'hide']) if (!kinds.has(f)) expect([f, f === 'hide' ? WILD_KINDS.some((k) => k.way === 'herd' && k.in.includes('grass')) : CRAFT_NODES.some((n) => n.material.family === f && ['f_strand', 'f_longgrass', 'f_underbough'].includes(n.country))]).toEqual([f, true]);
  });
  it('and is there once a day, at any bench, as long as the place is ours', () => {
    const none = sharesOf(() => false, {}, 0); expect(none).toEqual([]);
    const all = sharesOf(() => true, {}, 0); expect(all.length).toBe(FRONT_PLAN.nodes.filter((n) => n.ring > 0).length);
    // Better stuff from farther away, and never the best.
    for (const s of all) expect(materialOf(s.id)!.needs).toBeLessThan(13);
    expect(materialOf(all.find((s) => s.node === 'shore.8')!.id)!.ilvl).toBeGreaterThan(materialOf(all.find((s) => s.node === 'shore.1')!.id)!.ilvl);
  });
});
describe('a share', () => {
  const DAY = 24 * 3_600_000, T = 1_800_000_000_000;
  /** Somebody in the second world itself, at a bench, with the first two places ours. */
  const there = () => {
    installRealLand();
    const a = createArena(CONTINENT, 5, { start: 'continent' }), { zone } = a, s = a.join('warrior'), f = warIn(zone)!, [one, two] = f.plan.nodes.filter((n) => n.ring > 0).map((n) => n.id) as [NodeId, NodeId];
    for (const n of [one, two]) act(f, { t: 'phase', node: n, to: 'front' });
    const bench = { id: 1 } as never, take = (now: number): string => { s.p.outbox.length = 0; takeShares(zone, s.p, bench, now); return errors(s); }, all = (): number => Object.values(s.p.inv.kept ?? {}).reduce((n, v) => n + v, 0);
    return { a, zone, s, f, one, two, take, all };
  };
  it('is put by only for whoever has done something for the place, within the week', () => {
    const { s, zone, one, two, take, all } = there();
    // Ours, but nobody there has ever heard of him: nothing, from none of them.
    expect(take(T)).toMatch(/no share for you/); expect(all()).toBe(0);
    for (const tell of ON_DEED) tell(zone, s.p, 'load', one);
    const now = Date.now(); expect(take(now)).toBe(''); expect(all()).toBe(SHARE.each);
    expect(take(now + 1000)).toMatch(/share today/); expect(take(now + DAY)).toBe(''); expect(all()).toBe(2 * SHARE.each);
    // A week without a hand for them, and it goes to somebody else; a deed at the other place brings that one's, and not this one's.
    expect(take(now + 8 * DAY)).toMatch(/no share for you/);
    workedFor(s.p, two, now + 8 * DAY); expect(take(now + 8 * DAY)).toBe(''); expect(all()).toBe(3 * SHARE.each);
  }, 60_000);
  it('can be neither handed over nor sold, and nobody gets round it by selling his own; what is made of it can go', () => {
    const { a, zone, s, one, take } = there(), other = a.join('mage'); workedFor(s.p, one, T); expect(take(T)).toBe('');
    const id = Object.keys(s.p.inv.kept!)[0]!, name = GOODS[id]!.name, n = SHARE.each, give = (k: number): Offer => ({ things: [{ good: id, n: k }], coins: 0 });
    const nowHas = s.p.inv.goods[id]!; s.p.inv = changePurse(s.p.inv, 0, { [id]: 10 - nowHas + n }); expect([s.p.inv.goods[id], s.p.inv.kept![id], freeOf(s.p.inv, id)]).toEqual([10 + n, n, 10]);
    expect(offerProblem(s.p.inv, give(10))).toBeNull(); expect(offerProblem(s.p.inv, give(11))).toContain(name);
    expect(exchange(s.p.inv, give(11), other.p.inv, NOTHING).ok).toBe(false); expect(stillThere(s.p.inv, give(12)).things).toEqual(give(10).things);
    // Ten sold or given: the four are still there, and still his.
    const r = exchange(s.p.inv, give(10), other.p.inv, NOTHING); if (!r.ok) throw new Error(r.why);
    expect([r.a.goods[id], r.a.kept![id], freeOf(r.a, id)]).toEqual([n, n, 0]); expect(freeOf(r.b, id)).toBe(10); expect(r.b.kept).toBeUndefined();
    s.p.inv = changePurse(s.p.inv, 0, { [id]: -10 }); expect(freeOf(s.p.inv, id)).toBe(0);
    // Into a thing of his own it goes first, and the thing is like any other.
    s.p.inv = changePurse(s.p.inv, 0, { [id]: 6 }); s.p.inv = spendOn(s.p.inv, 0, { [id]: n + 1 }); expect([s.p.inv.goods[id], s.p.inv.kept, freeOf(s.p.inv, id)]).toEqual([5, undefined, 5]);
    const made = madeItem(patternOf('smith:axe')!, materialOf('strand_iron')!, 'quarry' as never, 5, 'Hale', 'u1'); expect(keepsItem(made)).toBeNull();
    void zone;
  }, 60_000);
});
describe('good gear', () => {
  it('takes no quest away: nobody has outgrown anything over there by being handed a good coat', () => {
    const { s } = field('warrior'); giveSet(s.p, () => 0.5, { k: 'giveSet', ilvl: 19, rarity: 'epic' }); expect(s.p.level).toBe(19);
    for (const t of Object.values(TALES)) expect(isPast(t, s.p.level, () => false), t.name).toBe(false);
  });
});
