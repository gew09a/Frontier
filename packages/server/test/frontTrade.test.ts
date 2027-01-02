import { afterAll, describe, expect, it, vi } from 'vitest';

// Which world is played is said before the first module is loaded (shared/src/which.ts).
const before = vi.hoisted(() => { const was = process.env.WORLD; process.env.WORLD = 'frontline'; return was; });
afterAll(() => { if (before === undefined) delete process.env.WORLD; else process.env.WORLD = before; });

import { ENEMIES, GOODS, ITEM_BASES, PEOPLE, VENDORS, basesFor, coinText, itemPrice, itemWorth, mulberry32, rollItem, statPoints, vendorGear, type ClassId, type EnemyDef, type PersonId, type VendorId } from '@frontier/shared';
import { MATERIAL_LIST, PATTERN_LIST, billOf, cutsFor, hideOf, madeItem, scrapsOf, stuffOf } from '@frontier/shared/crafts';
import { FRONT_COUNTERS, FRONT_ENEMIES, FRONT_PEOPLE, FRONT_PLAN, FRONT_TALES, crudeKit, homeOfPerson, lastsMs, leftOf, purseOf, repairCost, questCoins, rarityAt } from '@frontier/shared/frontline';
import { createArena, emptyField } from '../../../tests/bots/arena.ts';
import { itemProblem } from '../src/db/rows.ts';
import { createNpc, type NpcEntity } from '../src/sim/entities.ts';
import { lootCorpse } from '../src/sim/combat/loot.ts';
import { addEntity } from '../src/sim/zone.ts';
import { closeBanks, moveItem } from '../src/world/bank.ts';
import { dressForTheWar } from '../src/world/frontline/gear/kit.ts';
import { frontPurse } from '../src/world/frontline/gear/spoils.ts';
import { closeCounters, serve, servicesOf } from '../src/world/vale/talk.ts';
import { sellJunk, trade } from '../src/world/vale/trade.ts';

const CLASSES: readonly ClassId[] = ['warrior', 'mage', 'ranger'], PLENTY = Object.fromEntries(MATERIAL_LIST.map((m) => [m.id, 9999]));
const worthOf = (goods: Readonly<Record<string, number>>): number => Object.entries(goods).reduce((n, [id, k]) => n + GOODS[id]!.worth * k, 0);
/** Everything that is for sale anywhere over here. */
const shelf = (c: ClassId) => FRONT_COUNTERS.flatMap((v) => vendorGear(v.id, c));
const COUNTERS = new Set(FRONT_COUNTERS.map((c) => c.id as VendorId)), traders = FRONT_PEOPLE.filter((p) => p.vendor || p.bank);

describe('money in the second world', () => {
  it('nobody earns anything by buying and selling again, or by taking apart what he has bought', () => {
    for (const v of FRONT_COUNTERS) for (const id of v.goods) { const g = GOODS[id]!; expect(g.price, id).toBeGreaterThan(0); expect(g.worth, id).toBeLessThan(g.price * 0.5); }
    // What is for sale is no material: so nothing can be made of bought stuff.
    for (const v of FRONT_COUNTERS) for (const id of v.goods) expect(['food', 'potion', 'horse'], id).toContain(GOODS[id]!.kind);
    for (const c of CLASSES) for (const i of shelf(c)) { expect(itemWorth(i), i.name).toBeLessThan(itemPrice(i) * 0.5); expect(worthOf(scrapsOf(i)), i.name).toBeLessThan(itemPrice(i)); }
  });
  it('making things is not how one gets rich, and neither is selling what they are made of', () => {
    for (const m of MATERIAL_LIST) for (const p of PATTERN_LIST.filter((q) => q.bill[0]![0] === m.family)) for (const cut of cutsFor(p)) for (const hand of [m.needs, m.needs + 3]) {
      const i = madeItem(p, m, cut.id, hand, 'x'), raw = worthOf(stuffOf(billOf(p, m, PLENTY))), made = itemWorth(i), what = `${i.name}: stuff ${raw}, made ${made}`;
      expect(made, what).toBeLessThanOrEqual(raw * 4); expect(raw, what).toBeLessThanOrEqual(made * 3);
      // Taking it apart gives back less than it took.
      expect(worthOf(scrapsOf(i)), what).toBeLessThan(raw);
    }
    // Whoever sells his iron and buys a sword for it has paid for it ten times over.
    const iron = PATTERN_LIST.find((p) => p.base === 'sword')!, raw = worthOf(stuffOf(billOf(iron, MATERIAL_LIST.find((m) => m.family === 'metal')!, PLENTY)));
    expect(itemPrice(shelf('warrior').find((i) => i.base === 'sword')!)).toBeGreaterThan(raw * 10);
  });
  it('what the camp hands out for nothing brings next to nothing', () => {
    let n = 0; for (const c of CLASSES) { const { gear, bag } = crudeKit(c, () => `u${n++}`); for (const i of [...Object.values(gear), ...bag]) if (i) expect(itemWorth(i), i.name).toBe(1); }
  });
  it('what is for sale is better than what the camp hands out in something, worse in nothing, and weaker than the first thing of its kind one makes', () => {
    for (const c of CLASSES) {
      let n = 0; const { gear, bag } = crudeKit(c, () => `u${n++}`), crude = [...Object.values(gear), ...bag];
      for (const i of shelf(c)) {
        expect(itemProblem({ ...i, uid: '00000000-0000-4000-8000-000000000001', bound: false, unique_id: null, made: null, location: 'bag', bag_pos: 0, gear_place: null }), i.name).toBeNull();
        const old = crude.find((x) => x?.base === i.base); if (!old) continue;
        expect(statPoints(i.stats), i.name).toBeGreaterThan(statPoints(old.stats)); for (const [k, v] of Object.entries(old.stats)) expect((i.stats as Record<string, number>)[k] ?? 0, `${i.name} ${k}`).toBeGreaterThanOrEqual(v);
        const p = PATTERN_LIST.find((x) => x.base === i.base), m = p && MATERIAL_LIST.find((x) => x.family === p.bill[0]![0]); if (!p || !m) continue;
        for (const cut of cutsFor(p, c)) { const made = madeItem(p, m, cut.id, m.needs, 'x'); expect(made.ilvl, i.name).toBeGreaterThan(i.ilvl); expect(statPoints(made.stats), i.name).toBeGreaterThan(statPoints(i.stats)); }
      }
    }
  });
  it('a find is worth something, and more the stronger whoever had it', () => {
    for (const c of CLASSES) for (const b of basesFor(c)) { let was = 0; for (const s of [13, 15, 17, 19]) { const w = itemWorth(rollItem(b.id, s, rarityAt(s), mulberry32(3), 'x', { classId: c })); expect(w, `${b.id} ${s}`).toBeGreaterThan(was); was = w; } }
  });
  it('a first evening brings what three to five useful things cost', () => {
    const quests = FRONT_TALES.filter((t) => t.page).reduce((n, t) => n + t.rewards.coins, 0), rng = mulberry32(9); let purses = 0; for (let i = 0; i < 40; i++) purses += purseOf('normal', 12, rng);
    const useful = CLASSES.flatMap((c) => shelf(c).map(itemPrice)), one = useful.reduce((a, b) => a + b, 0) / useful.length, all = quests + purses;
    console.log(`a first evening: ${coinText(quests)} for quests, ${coinText(purses)} from forty of theirs; a useful thing costs ${coinText(Math.round(one))}`);
    expect(all / one).toBeGreaterThan(3); expect(all / one).toBeLessThan(6);
  });
});

describe('where coins come from', () => {
  it('whoever is a person has a purse, and no beast has', () => {
    const rng = mulberry32(5), has = (d: EnemyDef): number => { let n = 0; for (let i = 0; i < 40; i++) n += frontPurse({ def: d, level: d.level } as never, rng); return n; };
    for (const d of Object.values(FRONT_ENEMIES).map((e) => ENEMIES[e.id as keyof typeof ENEMIES])) { if (/hound|dog\b|\bbear|wolf/i.test(d.name) || d.still || hideOf(d, d.level)) expect(has(d), d.name).toBe(0); }
    for (const id of ['spear', 'axe', 'slinger', 'singer', 'breaker', 'hand', 'militia', 'harrak']) expect(has(ENEMIES[`front:${id}` as keyof typeof ENEMIES]), id).toBeGreaterThan(0);
  });
  it('lie on the body for everybody who had a part in it, and go into the purse with the rest', () => {
    const foe = ENEMIES['front:breaker' as keyof typeof ENEMIES], a = createArena(emptyField([{ enemy: foe.id, x: 0, z: 0, roam: 0, respawnMs: 1e9, level: 13 }]), 3), s = a.join('warrior', 0, 1.5), o = a.join('mage', 1.5, 0), e = a.enemy(foe.id); let coins = 0;
    a.zone.front = { here: new Set() };
    for (let i = 0; i < 30; i++) coins += frontPurse(e, a.zone.rng); expect(coins).toBeGreaterThan(200);
    e.loot = new Map([[s.p.id, { items: [], coins: 31, goods: {} }], [o.p.id, { items: [], coins: 27, goods: {} }]]); e.state = 'dead';
    const was = [s.p.inv.coins, o.p.inv.coins]; lootCorpse(a.zone, s.p, e.id); lootCorpse(a.zone, o.p, e.id); expect([s.p.inv.coins - was[0]!, o.p.inv.coins - was[1]!]).toEqual([31, 27]);
  });
  it('every quest pays some on top, by what it is worth', () => {
    for (const t of FRONT_TALES.filter((q) => !q.rewards.learns)) expect(t.rewards.coins, t.name).toBeGreaterThanOrEqual(15);
    expect(questCoins(100)).toBe(150);
  });
});

describe('who trades', () => {
  it('everybody at the portal has one trade, with a name under his own and a sign, and one of them keeps things', () => {
    const camp = traders.filter((p) => homeOfPerson(p.id) === FRONT_PLAN.nodes.find((n) => n.ring === 0)!.id);
    expect(camp.map((p) => [p.name, PEOPLE[p.id].title]).sort()).toEqual([['Ansel Pike', 'General Goods'], ['Berrit Holt', 'Blacksmith'], ['Hanna Cobb', 'Food'], ['Joss Wender', 'Storage'], ['Kit Farrow', 'Horses'], ['Lettice Moon', 'Clothing'], ['Sister Oda', 'Potions']]);
    expect(camp.filter((p) => p.bank).map((p) => p.name)).toEqual(['Joss Wender']);
    for (const p of traders) if (p.vendor) { expect(COUNTERS.has(p.vendor), p.name).toBe(true); expect(VENDORS[p.vendor].sign, p.name).toBeTruthy(); }
    for (const c of CLASSES) for (const base of ['mainhand', 'twohand'].flatMap((s) => basesFor(c).filter((b) => b.slot === s && crudeKit(c, () => 'u').bag.concat(Object.values(crudeKit(c, () => 'u').gear).filter((i) => i !== null)).some((i) => i.base === b.id)))) expect(vendorGear('front:forge', c).some((i) => i.base === base.id), `${c} ${base.id}`).toBe(true);
    for (const c of FRONT_COUNTERS) for (const b of c.gear) expect(ITEM_BASES[b], b).toBeDefined();
  });
  it('in every place that has been taken somebody trades and keeps things, and nobody who is still out there does', () => {
    for (const n of FRONT_PLAN.nodes.filter((q) => q.ring > 0)) expect(traders.filter((p) => homeOfPerson(p.id) === n.id && p.vendor && p.bank), n.name).toHaveLength(1);
  });
  it('the smith says that what one makes oneself is better', () => { expect(PEOPLE['front:smith' as PersonId].lines).toContain('What you craft yourself is better than what I sell.'); expect(VENDORS['front:forge'].note).toBe('What you craft yourself is better than what I sell.'); });
});

describe('at the counter', () => {
  const shop = (who: string) => {
    const a = createArena(emptyField([]), 3), s = a.join('warrior', 0, 0); a.zone.front = { here: new Set() }; dressForTheWar(s.p);
    const stand = (id: string, x: number): NpcEntity => { const d = PEOPLE[id as PersonId], e = createNpc(a.zone.nextId(), 'person', d.name, null, x, 1, 0, a.zone.collision, { person: d }); addEntity(a.zone, e); return e; };
    return { a, s, e: stand(who, 1), stand };
  };
  it('a newcomer buys food and a potion, sells iron, hides, a found sword and his junk, and takes the sword back', () => {
    const { a, s: { p }, e } = shop('front:quartermaster'); p.inv = { ...p.inv, coins: 100, goods: { strand_iron: 20, grass_hide: 4, beast_bone: 3 } };
    expect(servicesOf(a.zone, p, e.person!)).toEqual(['trade']); serve(a.zone, p, e.id, 'trade'); expect(p.shop?.vendor).toBe('front:store');
    trade(a.zone, p, 'buy', 'potion', 2); expect([p.inv.coins, p.inv.goods.potion]).toEqual([20, 2]); trade(a.zone, p, 'buy', 'potion', 1); expect(p.inv.goods.potion).toBe(2);
    trade(a.zone, p, 'sell', 'strand_iron', 20); trade(a.zone, p, 'sell', 'grass_hide', 4); expect([p.inv.coins, p.inv.goods.strand_iron, p.inv.goods.grass_hide]).toEqual([44, undefined, undefined]);
    sellJunk(a.zone, p); expect([p.inv.coins, p.inv.goods.beast_bone]).toEqual([53, undefined]);
    const sword = rollItem('sword', 13, 'uncommon', mulberry32(2), 'found', { classId: 'warrior' }), w = itemWorth(sword); p.inv = { ...p.inv, bag: [...p.inv.bag, sword] };
    trade(a.zone, p, 'sell', 'found', 1); expect(p.inv.coins).toBe(53 + w); expect(p.shop!.buyback[0]).toBe(sword); trade(a.zone, p, 'buyback', 'found', 1); expect(p.inv.coins).toBe(53); expect(p.inv.bag).toContain(sword);
    // His own axe out of the crates: a copper, and it is out of the way.
    const axe = p.inv.bag.find((i) => i.base === 'greataxe')!; trade(a.zone, p, 'sell', axe.uid, 1); expect(p.inv.coins).toBe(54);
    const ring = vendorGear('front:store', 'warrior').find((i) => i.base === 'ring')!; p.inv = { ...p.inv, coins: 1000 }; trade(a.zone, p, 'buy', ring.uid, 1); expect(p.inv.coins).toBe(1000 - itemPrice(ring)); expect(p.inv.bag.at(-1)).toMatchObject({ base: 'ring', name: 'Plain Ring' });
    p.move.x = 40; closeCounters(a.zone); expect(p.shop).toBeNull();
  });
  it('the smith mends what one wears, for the part of it that is gone, and nobody else does', () => {
    const { a, s: { p }, e, stand } = shop('front:smith'), m = MATERIAL_LIST.find((x) => x.family === 'metal')!, sword = { ...madeItem(PATTERN_LIST.find((x) => x.base === 'sword')!, m, cutsFor(PATTERN_LIST.find((x) => x.base === 'sword')!)[0]!.id, m.needs, 'x', 'mine'), worn: Math.round(lastsMs({ ilvl: 13 }) / 2) };
    p.inv = { ...p.inv, coins: 50, gear: { ...p.inv.gear, mainhand: sword } }; const cost = repairCost(p.inv.gear); expect(cost).toBeGreaterThan(50); expect(cost).toBeLessThan(150);
    serve(a.zone, p, e.id, 'trade'); trade(a.zone, p, 'repair', 'gear', 1); expect([p.inv.coins, p.inv.gear.mainhand]).toEqual([50, sword]);
    p.inv = { ...p.inv, coins: 300 }; trade(a.zone, p, 'repair', 'gear', 1); expect(p.inv.coins).toBe(300 - cost); expect(leftOf(p.inv.gear.mainhand!)).toBe(1); expect(p.inv.gear.mainhand).toMatchObject({ uid: 'mine', stats: sword.stats, made: sword.made });
    trade(a.zone, p, 'repair', 'gear', 1); expect(p.inv.coins).toBe(300 - cost);
    const pike = stand('front:quartermaster', -1); p.inv = { ...p.inv, gear: { ...p.inv.gear, mainhand: sword } }; serve(a.zone, p, pike.id, 'trade'); trade(a.zone, p, 'repair', 'gear', 1); expect(p.inv.coins).toBe(300 - cost);
  });
  it('the carter keeps what one leaves with him, and whoever walks away has closed it', () => {
    const { a, s: { p }, e } = shop('front:carter'); expect(servicesOf(a.zone, p, e.person!)).toEqual(['bank']); serve(a.zone, p, e.id, 'bank'); expect(p.bankOpen).toBe(e.id);
    const thing = p.inv.bag[0]!; moveItem(a.zone, p, 'deposit', thing.uid); expect(p.bank).toEqual([thing]); expect(p.inv.bag).not.toContain(thing); closeBanks(a.zone); expect(p.bankOpen).toBe(e.id);
    p.move.x = 40; closeBanks(a.zone); expect(p.bankOpen).toBeNull(); moveItem(a.zone, p, 'withdraw', thing.uid); expect(p.bank).toEqual([thing]);
  });
  it('whoever has the say in a place of ours does both', () => {
    const d = traders.find((p) => p.vendor === 'front:depot')!, { a, s: { p }, e } = shop(d.id); expect(servicesOf(a.zone, p, e.person!)).toEqual(['trade', 'bank']);
    serve(a.zone, p, e.id, 'trade'); expect(p.shop?.vendor).toBe('front:depot'); serve(a.zone, p, e.id, 'bank'); expect(p.bankOpen).toBe(e.id);
  });
  it('whoever sells horses has the two one does not begin with', () => {
    const { a, s: { p }, e } = shop('shore:kit'); p.level = 12; p.inv = { ...p.inv, coins: 20_000, goods: { horse_brown: 1 } }; serve(a.zone, p, e.id, 'trade');
    trade(a.zone, p, 'buy', 'horse_brown', 1); expect(p.inv.coins).toBe(20_000); trade(a.zone, p, 'buy', 'horse_grey', 1); expect([p.inv.coins, p.inv.goods.horse_grey]).toEqual([14_000, 1]);
    trade(a.zone, p, 'sell', 'horse_grey', 1); expect(p.inv.goods.horse_grey).toBe(1);
  });
});
