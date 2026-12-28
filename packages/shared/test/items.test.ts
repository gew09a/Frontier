import { describe, expect, it } from 'vitest';
import {
  ARMOR_SLOTS, BAND_FROM, BASE_LIST, BUDGET_PER_LEVEL, COUNTRY_COLOURS, CLASS_IDS, CLASS_ROLES, ENEMIES, GEAR_SLOTS, INVENTORY_SIZE, ITEM_BASES, LOOK_SLOTS, LOOT_TABLES, PALETTES, PLACE_SHARE, PROFILES, PROFILE_IDS, RARITIES, RARITY_MULT, REWARD_SLOTS, SETS, STAT_IDS, STYLES, SUIT_ARMOR, SUIT_SHARE,
  TALES, UNIQUES, UNIQUE_IDS, VENDORS, bandOf, canEquip, compare, describeLook, emptyGear, equip, familiesOf, fullSet, gearStats, itemChoices, itemFor, itemPrice, itemWorth, levelNeeded, madeFor, makeUnique, moveInBag, mulberry32, placesOf, playerStats, ratingShare, regionStock, rollItem, rollReward, rollTable,
  sortBag, starterGear, statPoints, swapFor, swapPlaces, unequip, usableBy, vendorGear, visibleGear, wearProblem,
  type ClassId, type GearSlot, type ItemInstance, type ItemStats, type Rarity, type VendorId,
  DUNGEONS, rollLoot, spoilsTable,
} from '../src/index.ts';

const seeds = (n: number): number[] => Array.from({ length: n }, (_, i) => i * 7919 + 13);
const setOf = (c: ClassId, level: number, rarity: Rarity, seed: number, role = CLASS_ROLES[c][0]!): ItemInstance[] => Object.values(fullSet(c, level, rarity, mulberry32(seed), (p) => p, { role })).filter((i): i is ItemInstance => i !== null);
const mean = (v: readonly number[]): number => v.reduce((a, b) => a + b, 0) / v.length;
/** Whatever an item is, this has to hold. */
function sound(i: ItemInstance): void {
  const b = ITEM_BASES[i.base]!, [place, style, palette] = i.look.split('/');
  expect(b, i.base).toBeDefined();
  expect(i.slot, i.name).toBe(b.slot);
  expect(i.name, i.base).toMatch(/^\S.*\S$/);
  expect(i.name).not.toMatch(/undefined|null|  /);
  for (const [k, v] of Object.entries(i.stats)) { expect(STAT_IDS, i.name).toContain(k); expect(Number.isInteger(v), `${i.name} ${k}`).toBe(true); expect(v, `${i.name} ${k}`).toBeGreaterThan(0); }
  expect(place).toBe(i.slot === 'twohand' ? 'mainhand' : i.slot);
  expect(STYLES[style!], i.look).toBeDefined();
  expect(PALETTES[palette!], i.look).toBeDefined();
  // A helmet of cloth looks like cloth, and an axe like an axe.
  expect([b.armor, b.weapon, b.slot === 'back' ? 'cloak' : 'jewel'], i.look).toContain(STYLES[style!]!.kind);
  expect(i.req).toBeGreaterThanOrEqual(1);
  expect(i.req).toBeLessThanOrEqual(50);
}

describe('the budget', () => {
  it('is shared out over the body, and adds up to one', () => {
    expect(GEAR_SLOTS.reduce((n, s) => n + PLACE_SHARE[s], 0)).toBeCloseTo(1, 6);
    expect(ARMOR_SLOTS.reduce((n, s) => n + SUIT_SHARE[s], 0)).toBeCloseTo(1, 6);
  });

  /** What sword, plate and charm, staff, robe and charm, bow, leathers and charm gave per level, at the prices of the first version. */
  const OLD: Readonly<Record<ClassId, { points: number; armor: number }>> = { warrior: { points: 1.5 + 9 * 0.18, armor: 5 }, mage: { points: 2 + 6 * 0.18, armor: 1.5 }, ranger: { points: 1.6 + 6.5 * 0.18 + 0.264, armor: 2.8 } };
  it.each(CLASS_IDS)('a full uncommon set is worth to a %s what the old three pieces were, at every level', (c) => {
    for (const level of [5, 10, 20, 35, 50]) {
      const k = (level + 1) * RARITY_MULT.uncommon, totals = seeds(20).map((s) => gearStats(setOf(c, level, 'uncommon', s))), points = totals.map(({ armor: _armor, ...rest }) => statPoints(rest));
      expect(mean(points) / (OLD[c].points * k), `level ${level}`).toBeGreaterThan(0.95);
      // Whole numbers are coarse on small things: at level 5 a bracer has one point to spend, and it cannot spend half of one.
      expect(mean(points) / (OLD[c].points * k), `level ${level}`).toBeLessThan(level < 10 ? 1.07 : 1.05);
      expect(mean(totals.map((t) => t.armor!)) / (OLD[c].armor * k), `armor at ${level}`).toBeGreaterThan(0.93);
      expect(mean(totals.map((t) => t.armor!)) / (OLD[c].armor * k), `armor at ${level}`).toBeLessThan(1.1);
      // Nobody is lucky enough to break it.
      for (const p of points) { expect(p / (BUDGET_PER_LEVEL * k)).toBeGreaterThan(0.9); expect(p / (BUDGET_PER_LEVEL * k)).toBeLessThan(1.1); }
    }
  });
  it('better rarities and higher levels are better, for every single base', () => {
    for (const b of BASE_LIST) {
      const worth = (l: number, r: Rarity): number => mean(seeds(12).map((s) => statPoints(rollItem(b.id, l, r, mulberry32(s), 'x').stats)));
      for (const l of [12, 30, 50]) for (let r = 1; r < RARITIES.length; r++) expect(worth(l, RARITIES[r]!), `${b.id} ${l} ${RARITIES[r]}`).toBeGreaterThan(worth(l, RARITIES[r - 1]!));
      for (const [a, z] of [[4, 9], [9, 16], [30, 36]] as const) expect(worth(z, 'uncommon'), `${b.id} ${z}`).toBeGreaterThan(worth(a, 'uncommon'));
    }
  });
  it('ratings age: what is a lot at ten is little at fifty', () => {
    for (const k of ['crit', 'haste', 'guard', 'spirit'] as const) {
      expect(ratingShare(k, 10, 10)).toBeGreaterThan(ratingShare(k, 10, 50) * 3);
      for (let l = 1; l < 50; l++) expect(ratingShare(k, 10, l + 1)).toBeLessThan(ratingShare(k, 10, l));
    }
  });
  it('is never more than a character can use: caps hold for the best set there is', () => {
    for (const c of CLASS_IDS) for (const p of PROFILE_IDS) {
      const gear = Object.values(fullSet(c, 56, 'epic', mulberry32(3), (x) => x)).map((i) => (i ? rollItem(i.base, 56, 'epic', () => 0.5, 'x', { profile: p }) : null)), s = playerStats(c, 50, { gear });
      expect(s.crit).toBeLessThanOrEqual(0.6); expect(s.haste).toBeLessThanOrEqual(0.5); expect(s.guard).toBeLessThanOrEqual(0.35); expect(s.spirit).toBeLessThanOrEqual(1);
      for (const v of Object.values(s)) expect(Number.isFinite(v)).toBe(true);
    }
  });
});

describe('generated things', () => {
  it('hold together, whatever is rolled', () => {
    for (const b of BASE_LIST) for (const r of RARITIES) for (const l of [1, 2, 3, 7, 8, 15, 24, 33, 42, 50, 58]) for (const s of seeds(3)) sound(rollItem(b.id, l, r, mulberry32(s), 'x'));
  });
  it('are the same thing for the same dice, and give something at every level', () => {
    for (const b of BASE_LIST) for (const r of RARITIES) {
      const one = rollItem(b.id, 14, r, mulberry32(5), 'x');
      expect(rollItem(b.id, 14, r, mulberry32(5), 'x')).toEqual(one);
      for (const s of seeds(6)) expect(Object.keys(rollItem(b.id, 1, r, mulberry32(s), 'x').stats).length, b.id).toBeGreaterThan(0);
    }
  });
  it('never make nonsense for a class', () => {
    for (const c of CLASS_IDS) for (const s of seeds(60)) {
      const i = rollReward(c, 22, 'rare', mulberry32(s), 'x');
      expect(canEquip(i, c), i.name).toBe(true);
      expect(madeFor(ITEM_BASES[i.base]!, c), i.name).toBe(true);
      // Spirit is for those who heal and have mana; guard for those who stand in front.
      if (c !== 'mage') expect(i.stats.spirit, `${c}: ${i.name}`).toBeUndefined();
      if (c !== 'warrior') expect(i.stats.guard, `${c}: ${i.name}`).toBeUndefined();
      if (i.slot === 'mainhand' || i.slot === 'twohand') expect(i.stats.power, i.name).toBeGreaterThan(0);
    }
  });
  it('also hold for what is made for nobody in particular: somebody can use it, with those stats', () => {
    for (const b of BASE_LIST) for (const s of seeds(12)) {
      const i = rollItem(b.id, 20, 'uncommon', mulberry32(s), 'x'), who = CLASS_IDS.filter((c) => usableBy(b, c));
      expect(who.length, b.id).toBeGreaterThan(0);
      if (i.stats.spirit) expect(who, i.name).toContain('mage');
      if (i.stats.guard) expect(who, i.name).toContain('warrior');
    }
  });
  it('look the part: ragged at first, magnificent at the end', () => {
    expect(BAND_FROM.map(bandOf)).toEqual([0, 1, 2, 3, 4, 5]);
    for (const a of ['cloth', 'leather', 'mail', 'cloak'] as const) expect(familiesOf(a).map((f) => f.band)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(rollItem('plate', 2, 'common', () => 0.5, 'x').look).toMatch(/^chest\/scrap\//);
    expect(rollItem('plate', 50, 'common', () => 0.5, 'x').look).toMatch(/^chest\/kingsguard\//);
    expect(rollItem('greatsword', 30, 'uncommon', () => 0.5, 'x').look).toMatch(/^mainhand\/greatsword_ornate\//);
  });
  it('what is found in one country goes together, and countries differ', () => {
    const colours = (level: number): Map<string, number> => { const n = new Map<string, number>(); for (const s of seeds(30)) for (const i of setOf('warrior', level, 'epic', s)) if (ITEM_BASES[i.base]!.armor) { const p = i.look.split('/')[2]!; n.set(p, (n.get(p) ?? 0) + 1); } return n; };
    const most = [38, 42, 46, 49].map((l) => { const n = colours(l), all = [...n.values()].reduce((a, b) => a + b, 0), [name, k] = [...n].sort((a, b) => b[1] - a[1])[0]!; expect(k / all, `level ${l}`).toBeGreaterThan(0.6); return name; });
    expect(new Set(most).size).toBe(4);
    for (const [, palettes] of COUNTRY_COLOURS) for (const p of palettes) expect(PALETTES[p], p).toBeDefined();
    // Every family and make has something to wear in every country it is worn in.
    for (const b of BASE_LIST) for (let l = 1; l <= 56; l++) expect(rollItem(b.id, l, 'rare', mulberry32(l), 'x').look.split('/')).toHaveLength(3);
  });
  it('can be worn by whoever beat what dropped them', () => {
    for (const r of RARITIES) for (const [l, over] of [[8, 2], [20, 2], [40, 2]] as const) expect(levelNeeded(l + over, r)).toBeLessThanOrEqual(l);
    expect(levelNeeded(56, 'legendary')).toBe(50);
  });
});

describe('looks', () => {
  it('never fail, whatever comes over the wire', () => {
    for (const s of ['', 'nonsense', 'chest//', 'mainhand/laser/pink', 'head/scrap/pink', '/', 'back/__proto__/constructor']) { const d = describeLook(s); expect(d.style, s).toBeDefined(); expect(d.palette.main, s).toMatch(/^#[0-9a-f]{6}$/); }
  });
  it('every style comes in colours there are, and every special one has a plain relative of its kind', () => {
    for (const s of Object.values(STYLES)) {
      expect(s.palettes.length, s.id).toBeGreaterThan(0);
      for (const p of s.palettes) expect(PALETTES[p], `${s.id} ${p}`).toBeDefined();
      if (s.like) { expect(STYLES[s.like]?.kind, s.id).toBe(s.kind); expect(STYLES[s.like]!.like, s.id).toBeUndefined(); }
    }
  });
  it('shows what can be seen, and keeps rings to oneself', () => {
    const gear = fullSet('warrior', 10, 'rare', mulberry32(1), (p) => p, { role: 'tank' }), seen = visibleGear(gear);
    expect(Object.keys(seen).sort()).toEqual([...LOOK_SLOTS].sort());
    for (const [slot, look] of Object.entries(seen)) expect(look.startsWith(`${slot}/`)).toBe(true);
  });
});

describe('things made by hand', () => {
  it('are sound, are theirs at once, and have a line to say', () => {
    const names = new Set<string>();
    for (const id of UNIQUE_IDS) {
      const i = makeUnique(id, 'x'), u = UNIQUES[id]!;
      sound(i);
      expect(i).toMatchObject({ unique: id, bound: true, bind: 'pickup' });
      expect(id).toMatch(/^[a-z0-9_]+$/);
      expect(u.text.length, id).toBeGreaterThan(15);
      expect(u.text + u.name, id).not.toMatch(/[—–]/);
      expect(names.has(i.name), i.name).toBe(false);
      names.add(i.name);
      expect(CLASS_IDS.some((c) => canEquip(i, c)), id).toBe(true);
      // A good step above what falls out of a table, and no more.
      const plain = mean(seeds(10).map((s) => statPoints(rollItem(u.base, u.ilvl, u.rarity, mulberry32(s), 'x').stats)));
      expect(statPoints(i.stats) / plain, id).toBeGreaterThan(0.95);
      // Half a point is what rounding can do to a ring.
      expect(statPoints(i.stats), id).toBeLessThan(plain * 1.25 + 0.5);
    }
    expect(() => makeUnique('no_such_thing', 'x')).toThrow(/unknown unique/);
  });
  it('sets help when worn together, and only then', () => {
    for (const set of Object.values(SETS)) {
      const items = set.pieces.map((p) => makeUnique(p, p)), alone = (n: number): ItemStats => items.slice(0, n).reduce<ItemStats>((sum, i) => { for (const [k, v] of Object.entries(i.stats)) sum[k as keyof ItemStats] = (sum[k as keyof ItemStats] ?? 0) + v; return sum; }, {});
      expect(new Set(items.map((i) => i.slot)).size, set.id).toBe(items.length);
      expect(gearStats(items.slice(0, 1))).toEqual(alone(1));
      const four = statPoints(gearStats(items.slice(0, 4))), plain = statPoints(alone(4));
      expect(four, set.id).toBeGreaterThan(plain);
      expect(four / plain, set.id).toBeLessThan(1.3);
    }
  });
});

describe('what enemies drop', () => {
  const roll = (table: string, c: ClassId, seed: number, level = 12): ItemInstance[] => { let n = 0; return rollTable(table, { level, classId: c, rng: mulberry32(seed), uid: () => `u${n++}` }); };
  it('every enemy names a table, and every table can be rolled for everybody', () => {
    for (const e of Object.values(ENEMIES)) expect(LOOT_TABLES[e.loot], `${e.id}: ${e.loot}`).toBeDefined();
    for (const id of Object.keys(LOOT_TABLES)) for (const c of CLASS_IDS) for (const s of seeds(15)) {
      const got = roll(id, c, s);
      got.forEach(sound);
      expect(new Set(got.map((i) => i.uid)).size).toBe(got.length);
      expect(got.filter((i) => i.unique).length, id).toBe(new Set(got.flatMap((i) => (i.unique ? [i.unique] : []))).size);
    }
    // And nothing made by hand is out of reach: somebody has every table with names in it, or it waits for a dungeon.
    const used = new Set(Object.values(ENEMIES).map((e) => e.loot)), later = /^(sunscar|gloam|palewaste|cinder|wyrm)_boss$/;
    for (const [id, t] of Object.entries(LOOT_TABLES)) if (t.some((r) => r.named)) expect(used.has(id) || later.test(id), id).toBe(true);
    const reachable = new Set([...Object.values(LOOT_TABLES).flatMap((t) => t.flatMap((r) => r.named ?? [])), ...Object.values(TALES).flatMap((t) => Object.values(t.rewards.named ?? {})), ...Object.values(DUNGEONS).flatMap((d) => Object.values(d.loot).flatMap((l) => [...(l.named ?? []), ...(l.sure ?? [])]))]);
    for (const id of UNIQUE_IDS) expect(reachable.has(id), id).toBe(true);
    expect(() => roll('nothing_like_that', 'mage', 1)).toThrow(/unknown loot table/);
    expect(() => roll('constructor', 'mage', 1)).toThrow(/unknown loot table/);
  });
  it('mostly something for the one who finds it, now and then something to sell', () => {
    for (const c of CLASS_IDS) {
      const all = seeds(2500).flatMap((s) => roll('common', c, s)), mine = all.filter((i) => madeFor(ITEM_BASES[i.base]!, c)).length / all.length;
      expect(all.length / 2500, c).toBeGreaterThan(0.3);
      expect(mine, c).toBeGreaterThan(0.8);
      expect(mine, c).toBeLessThan(0.97);
      // Every place gets its turn.
      expect(new Set(all.map((i) => i.slot)).size, c).toBeGreaterThanOrEqual(14);
    }
  });
  it('whoever has a name drops only what the one who beat them can wear', () => {
    for (const id of ['champion', 'boss', 'greymaw', 'mudwallow', 'tallowick', 'silkmother', 'rusk', 'hoard', 'wyrm_boss']) for (const c of CLASS_IDS) for (const s of seeds(25)) for (const i of roll(id, c, s).filter((x) => !['elite'].includes(x.base))) if (i.unique || ['champion', 'boss', 'hoard'].includes(id)) expect(canEquip(i, c), `${id} ${c}: ${i.name}`).toBe(true);
  });
  it('a warrior is given the mail and not the choir robe', () => {
    const last = spoilsTable(DUNGEONS.drowned_abbey.loot.abbot!, 5);
    for (const s of seeds(60)) for (const i of rollLoot(last, { level: 14, classId: 'warrior', rng: mulberry32(s), uid: () => 'u' })) if (i.unique && ITEM_BASES[i.base]!.armor) expect(ITEM_BASES[i.base]!.armor).toBe('mail');
  });
  it('a bonus helps, and an empty place on the body is filled sooner', () => {
    const rank = (bonus: number): number => mean(seeds(1500).flatMap((s) => rollTable('champion', { level: 9, classId: 'mage', rng: mulberry32(s), uid: () => 'u', bonus })).map((i) => RARITIES.indexOf(i.rarity)));
    expect(rank(0.15)).toBeGreaterThan(rank(0) + 0.1);
    const gear = { ...fullSet('ranger', 9, 'common', mulberry32(2), (p) => p), head: null }, heads = (g?: Record<GearSlot, ItemInstance | null>): number => seeds(3000).flatMap((s) => rollTable('common', { level: 9, classId: 'ranger', rng: mulberry32(s), uid: () => 'u', ...(g ? { gear: g } : {}) })).filter((i) => i.slot === 'head').length;
    expect(heads(gear)).toBeGreaterThan(heads() * 1.6);
  });
});

describe('what is promised', () => {
  it('itemFor: the same thing for the same seed, for every place and class', () => {
    for (const c of CLASS_IDS) for (const slot of REWARD_SLOTS) for (const l of [2, 14, 33, 50]) for (const r of ['common', 'uncommon', 'rare', 'epic'] as const) {
      const i = itemFor(slot, l, r, c, 'tale:x');
      expect(i, `${c} ${slot}`).not.toBeNull();
      sound(i!);
      expect(itemFor(slot, l, r, c, 'tale:x')).toEqual(i);
      expect(canEquip(i!, c)).toBe(true);
      expect(placesOf(i!.slot).some((p) => p.startsWith(slot === 'weapon' ? 'mainhand' : slot === 'ring' ? 'finger' : slot)), `${slot} ${i!.slot}`).toBe(true);
    }
    expect(itemFor('head', 9, 'rare', 'mage', 1)).not.toEqual(itemFor('head', 9, 'rare', 'mage', 2));
  });
  it('a choice is one: different things, and one for each purpose a class has', () => {
    for (const c of CLASS_IDS) for (const slot of REWARD_SLOTS) for (const s of seeds(8)) {
      const three = itemChoices(slot, 20, 'rare', c, s);
      expect(new Set(three.map((i) => i.uid)).size).toBe(three.length);
      expect(new Set(three.map((i) => JSON.stringify(i.stats))).size, `${c} ${slot}`).toBe(three.length);
      if (c === 'warrior' && ['head', 'chest', 'ring', 'weapon'].includes(slot)) { expect(three, slot).toHaveLength(3); expect(three.some((i) => i.stats.guard), slot).toBe(true); expect(three.some((i) => !i.stats.guard), slot).toBe(true); }
      if (c === 'mage' && slot === 'weapon') expect(three.some((i) => i.stats.spirit)).toBe(true);
    }
  });
});

describe('merchants', () => {
  it('sell each class what was made for it, plain things first, and never at a loss', () => {
    for (const v of Object.keys(VENDORS) as VendorId[]) for (const c of CLASS_IDS) for (const i of vendorGear(v, c)) { sound(i); expect(madeFor(ITEM_BASES[i.base]!, c), i.name).toBe(true); expect(itemPrice(i)).toBeGreaterThan(itemWorth(i)); }
    for (const c of CLASS_IDS) for (const s of ARMOR_SLOTS) expect(vendorGear('armor', c).some((i) => i.slot === s && i.ilvl === 1), `${c} ${s}`).toBe(true);
  });
  it('of far countries as well', () => {
    for (const kind of ['arms', 'armor', 'sundries'] as const) for (const [a, z] of [[8, 14], [45, 50]] as const) {
      const all = regionStock(kind, a, z);
      expect(all.length).toBeGreaterThan(5);
      for (const g of all) { expect(ITEM_BASES[g.base], g.base).toBeDefined(); expect(g.ilvl).toBeGreaterThanOrEqual(a); expect(g.ilvl).toBeLessThanOrEqual(z); }
      if (kind !== 'sundries') for (const c of CLASS_IDS) expect(all.some((g) => madeFor(ITEM_BASES[g.base]!, c)), `${kind} ${c}`).toBe(true);
    }
  });
});

describe('wearing', () => {
  const it5 = (base: string, uid = base, l = 5): ItemInstance => rollItem(base, l, 'uncommon', () => 0.5, uid), who = { classId: 'warrior' as const, level: 50 };
  it('arrives dressed and gains nothing by it', () => {
    for (const c of CLASS_IDS) {
      let n = 0;
      const kit = starterGear(c, () => `${n++}`);
      for (const i of Object.values(kit)) if (i) { sound(i); expect(canEquip(i, c), i.name).toBe(true); expect(i.stats).toEqual({}); }
      expect(playerStats(c, 1, { gear: Object.values(kit) })).toEqual(playerStats(c, 1));
      for (const p of ['chest', 'legs', 'feet', 'mainhand'] as const) expect(kit[p], `${c} ${p}`).not.toBeNull();
    }
  });
  it('knows who may wear what, and from when', () => {
    expect(CLASS_IDS.map((c) => canEquip(it5('mail_head'), c))).toEqual([true, false, false]);
    expect(CLASS_IDS.map((c) => canEquip(it5('leather_head'), c))).toEqual([true, false, true]);
    expect(CLASS_IDS.map((c) => canEquip(it5('cloth_head'), c))).toEqual([true, true, true]);
    expect(CLASS_IDS.map((c) => canEquip(it5('ring'), c))).toEqual([true, true, true]);
    expect(wearProblem(it5('mail_head', 'x', 20), 'warrior', 5)).toBe('level');
    expect(wearProblem(it5('mail_head', 'x', 20), 'mage', 5)).toBe('class');
    expect(wearProblem({ ...it5('ring'), base: 'constructor' }, 'mage', 50)).toBe('class');
  });
  it('never loses or doubles anything, whatever is put on, taken off and moved', () => {
    const rng = mulberry32(99), one = <T>(l: readonly T[]): T => l[Math.floor(rng() * l.length)]!;
    let bag = BASE_LIST.filter((b) => usableBy(b, 'warrior')).flatMap((b, n) => [it5(b.id, `a${n}`, 3 + (n % 9)), ...(n % 4 === 0 ? [it5(b.id, `b${n}`, 12)] : [])]).slice(0, INVENTORY_SIZE), gear = emptyGear();
    const all = bag.map((i) => i.uid).sort();
    for (let n = 0; n < 3000; n++) {
      const die = rng();
      if (die < 0.5 && bag.length) { const r = equip({ bag, gear }, one(bag).uid, who, INVENTORY_SIZE, rng() < 0.3 ? one(GEAR_SLOTS) : undefined); if (r.ok) ({ bag, gear } = r); } else if (die < 0.75) { const r = unequip({ bag, gear }, one(GEAR_SLOTS), INVENTORY_SIZE, rng() < 0.5 ? Math.floor(rng() * 50) : undefined); if (r.ok) ({ bag, gear } = r); } else if (die < 0.85) gear = swapPlaces(gear, one(GEAR_SLOTS), one(GEAR_SLOTS)) ?? gear;
      else if (die < 0.95 && bag.length) bag = moveInBag(bag, one(bag).uid, Math.floor(rng() * 45)); else bag = sortBag(bag, 'warrior');
      expect([...bag, ...Object.values(gear)].flatMap((i) => (i ? [i.uid] : [])).sort()).toEqual(all);
      for (const s of GEAR_SLOTS) if (gear[s]) expect(placesOf(gear[s].slot)).toContain(s);
      expect(gear.mainhand?.slot === 'twohand' && gear.offhand !== null).toBe(false);
      expect(bag.length).toBeLessThanOrEqual(INVENTORY_SIZE);
    }
  });
  it('one of a kind is one of a kind: a second goes in the place of the first', () => {
    const a = makeUnique('unnamed_ring', 'a'), b = makeUnique('unnamed_ring', 'b'), gear = { ...emptyGear(), finger1: a };
    expect(swapFor(gear, b)).toEqual({ place: 'finger1', off: ['finger1'] });
    expect(swapFor(gear, b, 'finger2').place).toBe('finger1');
  });
  it('becomes theirs when put on, if it is that sort of thing', () => {
    const r = equip({ bag: [it5('sword'), rollItem('ring', 2, 'common', () => 0.5, 'plain')], gear: emptyGear() }, 'sword', who, 40);
    expect(r).toMatchObject({ ok: true, item: { bound: true } });
    expect(equip({ bag: [rollItem('ring', 2, 'common', () => 0.5, 'plain')], gear: emptyGear() }, 'plain', who, 40)).toMatchObject({ ok: true, item: { bind: 'none' } });
  });
  it('an old character\'s three pieces, stronger than their place, are still only replaced by something better', () => {
    const heirloom: ItemInstance = { ...it5('plate', 'old', 8), stats: { armor: 61, hp: 60 } }, gear = { ...emptyGear(), chest: heirloom };
    expect(compare(gear, rollItem('plate', 9, 'uncommon', () => 0.5, 'new'), 'warrior').verdict).toBe('worse');
    expect(compare(gear, rollItem('plate', 40, 'uncommon', () => 0.5, 'new'), 'warrior').verdict).toBe('better');
  });
  it('profiles spend all they have, and no more', () => { for (const p of Object.values(PROFILES)) expect(Object.values(p.shares).reduce((a, b) => a + b, 0), p.id).toBeCloseTo(1, 6); });
  it('armour classes keep their distance', () => { expect(SUIT_ARMOR.mail).toBeGreaterThan(SUIT_ARMOR.leather * 1.5); expect(SUIT_ARMOR.leather).toBeGreaterThan(SUIT_ARMOR.cloth * 1.5); });
});
