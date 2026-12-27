import { ARMOR_SLOTS, ARMOR_WORTH, GOODS, INVENTORY_SIZE, ITEM_BASES, STYLES, clientMsgSafe, describeLook, PALETTES, isArm, itemPoints, itemWorth, levelNeeded, madeFor, rollItem, mulberry32, statPoints } from './craftsHelp.ts';
import { describe, expect, it } from 'vitest';
import {
  CRAFT_NODES, MATERIAL_LIST, RECIPE_CHANCE, RECIPE_LIST, RECIPE_QUALITY, knowsPattern, recipesFrom, NODE_GIVES, NO_CRAFTS, OPEN_TRADES, PATTERN_LIST, TEACHES, TRADES, TRADE_IDS, billOf, craftProblem, craftsFrom, cutsFor, firstTeaches, handIn, handOf, hideOf, isGrown, layDown, learnBy, levelOf, madeItem, materialOf, nodesNear, patternOf, pointsFor,
  stuffOf, takeNode, takeUp, tradeProblem, valeStations, workshopFee, type CraftState,
} from '../src/crafts/index.ts';
import { ENEMIES, REGIONS, REGION_IDS, keepsGood, stackOf } from '../src/index.ts';

const everything = PATTERN_LIST.flatMap((p) => MATERIAL_LIST.filter((m) => m.family === p.bill[0]![0]).flatMap((m) => cutsFor(p).flatMap((c) => [m.needs, m.needs + 3, m.needs + 6, 50].map((hand) => ({ p, m, c, hand, item: madeItem(p, m, c.id, hand, 'Hild') })))));

describe('what comes out', () => {
  it('is worth what a rare find of its level is worth, never more', () => {
    for (const { item, p } of everything) {
      const budget = itemPoints(item.slot, item.ilvl, 'rare') * (p.quality ?? 1), armor = (item.stats.armor ?? 0) * ARMOR_WORTH, spent = statPoints(item.stats) - armor;
      // Whole numbers: half a point of power either way, a sixth of one for each rating, and there may be three of those.
      expect(spent, item.name).toBeLessThanOrEqual(budget + 0.55);
      expect(spent, item.name).toBeGreaterThan(budget - 1);
      // The most armour a found one of that level has.
      const best = Math.max(...Array.from({ length: 30 }, (_, i) => rollItem(p.base, item.ilvl, 'rare', mulberry32(i), 'x').stats.armor ?? 0));
      expect(item.stats.armor ?? 0, item.name).toBeLessThanOrEqual(Math.ceil(best * (p.recipe ? RECIPE_QUALITY / 1.05 : 1)));
      expect(item.req).toBe(levelNeeded(item.ilvl, 'rare'));
    }
  });
  it('is the same thing every time, and looks like something the wardrobe knows', () => {
    for (const { item, p, m, c, hand } of everything) {
      expect(madeItem(p, m, c.id, hand, 'Hild')).toEqual(item);
      const [, style, palette] = item.look.split('/') as [string, string, string];
      // A small thing has only a picture, in any colour there is: a wooden ring is not silver.
      if (style === 'jewel') expect(PALETTES, item.look).toHaveProperty(palette); else expect(STYLES[style]!.palettes, item.look).toContain(palette);
      expect(describeLook(item.look).slot).toBe(item.look.split('/')[0]);
      expect(item.name.length, item.name).toBeLessThanOrEqual(46);
      expect(item.bind).toBe('equip');
    }
  });
  it('grows with the hand, in two steps', () => {
    for (const m of MATERIAL_LIST) { expect([0, 2, 3, 5, 6, 40].map((d) => levelOf(m, m.needs + d) - m.ilvl)).toEqual([0, 0, 1, 1, 2, 2]); expect(materialOf(m.id)).toBe(m); expect(GOODS[m.id]).toMatchObject({ kind: 'material', name: m.name }); }
  });
  it('does not pay for itself at a merchant\'s', () => {
    for (const { item, p, m } of everything) {
      const stuff = p.bill.reduce((n, [, k]) => n + k * GOODS[m.id]!.worth, 0);
      expect(itemWorth(item) - workshopFee(item), item.name).toBeLessThanOrEqual(stuff + itemWorth(item) * 0.55);
      // An hour of nothing but this is no better than an hour of anything else: a piece of the bill takes a quarter of a minute at best. What
      // others earn grows as what things are worth does: three plain enemies a minute leave about as much as one common chest piece brings.
      expect((itemWorth(item) - workshopFee(item)) / (p.bill.reduce((n, [, k]) => n + k, 0) * 0.25), item.name).toBeLessThan(Math.max(8 + item.ilvl * 8, itemWorth({ ilvl: item.ilvl, rarity: 'common', slot: 'chest' }) * 0.8));
    }
  });
  it('has a use for whoever is there: every class finds a cut in what it can wear', () => {
    for (const p of PATTERN_LIST) for (const c of ITEM_BASES[p.base]!.classes ?? (['warrior', 'mage', 'ranger'] as const)) // A charm is for patience, and a ranger has little of that: one kind, as among those one finds.
      expect(cutsFor(p, c).length, `${p.id} ${c}`).toBeGreaterThan(p.base === 'charm' ? 0 : 1);
  });
  it('is something for everybody: each class can have made what it fights with, and a whole suit of its own', () => {
    for (const c of ['warrior', 'mage', 'ranger'] as const) {
      const mine = PATTERN_LIST.filter((p) => !p.recipe).map((p) => ITEM_BASES[p.base]!).filter((b) => madeFor(b, c)), slots = new Set(mine.map((b) => b.slot));
      for (const s of [...ARMOR_SLOTS, 'back', 'offhand', 'neck', 'finger', 'trinket'] as const) expect(slots, `${c} ${s}`).toContain(s);
      expect(mine.some((b) => isArm(b.slot)), c).toBe(true);
      // And out of two trades, which is as many as anybody has.
      const pairs = OPEN_TRADES.flatMap((a, i) => OPEN_TRADES.slice(i + 1).map((b) => [a, b]));
      expect(pairs.some((two) => ['mainhand', ...ARMOR_SLOTS].every((s) => PATTERN_LIST.some((p) => two.includes(p.trade) && !p.recipe && ITEM_BASES[p.base]!.slot === s && madeFor(ITEM_BASES[p.base]!, c)))), c).toBe(true);
    }
  });
});

describe('what it takes', () => {
  const sword = patternOf('smith:sword')!, iron = materialOf('candle_iron')!, me = (hand: number): CraftState => ({ ...NO_CRAFTS, now: ['smith'], trades: { smith: pointsFor(hand) } });
  const ask = (o: Partial<Parameters<typeof craftProblem>[0]> = {}) => craftProblem({ pattern: 'smith:sword', of: 'candle_iron', cut: 'whetstone', crafts: me(5), goods: { candle_iron: 7, sound_hide: 2 }, coins: 9999, room: 1, ...o });
  it('is asked for in this order, and nothing is made without it', () => {
    expect(ask()).toBeNull();
    expect(ask({ pattern: 'smith:spoon' })).toBe('unknown'); expect(ask({ of: 'sound_hide' })).toBe('unknown'); expect(ask({ of: '__proto__' })).toBe('unknown'); expect(ask({ pattern: 'constructor' })).toBe('unknown');
    expect(ask({ crafts: NO_CRAFTS })).toBe('trade'); expect(ask({ crafts: me(4) })).toBe('hand');
    // Nobody makes a sword for a healer, and nobody an unheard-of one.
    expect(ask({ cut: 'lantern' })).toBe('cut'); expect(ask({ cut: 'toString' })).toBe('cut');
    expect(ask({ goods: { candle_iron: 6, sound_hide: 9 } })).toBe('short'); expect(ask({ goods: { candle_iron: 7, thin_hide: 9 } })).toBe('short');
    expect(ask({ coins: 0 })).toBe('coins'); expect(ask({ room: 0 })).toBe('full');
  });
  it('takes the poorest thread that will do', () => {
    expect(stuffOf(billOf(sword, iron, { candle_iron: 9, sound_hide: 1, heavy_hide: 5, thin_hide: 5 }))).toEqual({ candle_iron: 7, sound_hide: 1, heavy_hide: 1 });
  });
});

describe('a recipe somebody has found', () => {
  const found = everything.filter(({ p }) => p.recipe);
  const worth = (i: typeof found[0]['item']): number => statPoints(i.stats);
  it('makes a slightly better thing than the usual pattern, always, and one that is worn from the same level', () => {
    expect(found.length).toBeGreaterThan(500);
    for (const { p, m, c, hand, item } of found) {
      const usual = madeItem(patternOf(`${p.trade}:${p.base}`)!, m, c.id, hand, 'Hild');
      expect(worth(item), item.name).toBeGreaterThan(worth(usual)); expect([item.ilvl, item.req, item.rarity]).toEqual([usual.ilvl, usual.req, 'rare']);
      for (const k of Object.keys(usual.stats) as (keyof typeof usual.stats)[]) if (k !== 'hp') expect(item.stats[k] ?? 0, `${item.name} ${k}`).toBeGreaterThanOrEqual(usual.stats[k]!);
    }
  });
  it('stays below what a boss gives of the same level', () => {
    expect(RECIPE_QUALITY).toBeGreaterThan(1.05); expect(RECIPE_QUALITY).toBeLessThan(1.08);
    for (const { item } of found) expect(statPoints(item.stats) - (item.stats.armor ?? 0) * ARMOR_WORTH, item.name).toBeLessThan(itemPoints(item.slot, item.ilvl, 'rare') * 1.08 + 0.55);
  });
  it('is twelve for every trade, each with a base of its own trade, and costs more than the usual one', () => {
    for (const t of OPEN_TRADES) expect(RECIPE_LIST.filter((r) => r.trade === t)).toHaveLength(12);
    for (const r of RECIPE_LIST) {
      const usual = patternOf(`${r.trade}:${r.base}`)!, sum = (b: typeof r.bill): number => b.reduce((n, [, k]) => n + k, 0);
      expect(usual, r.good).toBeDefined(); expect(r.bill.map(([f]) => f)).toEqual(usual.bill.map(([f]) => f)); expect(sum(r.bill)).toBeGreaterThan(sum(usual.bill));
      expect(patternOf(r.pattern)).toMatchObject({ recipe: r.good, base: r.base }); expect(r.pattern).toMatch(/^[a-z0-9_:]{1,64}$/);
    }
    expect(new Set(PATTERN_LIST.map((p) => p.id)).size).toBe(PATTERN_LIST.length);
  });
  it('is with somebody who exists and has loot, and never with the end of a dungeon', () => {
    for (const r of RECIPE_LIST) for (const id of r.from) {
      const e = (ENEMIES as Record<string, typeof ENEMIES.boar>)[id];
      expect(e, id).toBeDefined(); expect(RECIPE_CHANCE[e!.rank], id).toBeGreaterThan(0); expect(recipesFrom(id)).toContain(r);
    }
    for (const id of ['hollow_king', 'abbot', 'cellarer', 'precentor']) expect(recipesFrom(id)).toEqual([]);
  });
  it('is one of a kind, stays with whoever found it, and is asked for before anything is made', () => {
    const r = RECIPE_LIST[0]!, p = patternOf(r.pattern)!, crafts: CraftState = { ...NO_CRAFTS, now: ['smith'], trades: { smith: pointsFor(5) } }, stuff = { candle_iron: 20, sound_hide: 20 };
    const ask = (goods: Record<string, number>) => craftProblem({ pattern: r.pattern, of: 'candle_iron', cut: 'whetstone', crafts, goods, coins: 9999, room: 1 });
    expect(ask(stuff)).toBe('recipe'); expect(ask({ ...stuff, [r.good]: 1 })).toBeNull(); expect(knowsPattern(p, {})).toBe(false); expect(knowsPattern(patternOf('smith:sword')!, {})).toBe(true);
    expect(GOODS[r.good]).toMatchObject({ kind: 'recipe', price: 0, worth: 0 }); expect(stackOf(r.good)).toBe(1); expect(keepsGood(r.good)).not.toBeNull();
  });
});

describe('learning', () => {
  it('counts what is new and what somebody asked for, and hardly anything else', () => {
    const p = patternOf('smith:sword')!, m = materialOf('bloom')!, begun = takeUp(NO_CRAFTS, 'smith'), a = learnBy(begun, p, m, false), b = learnBy(a.state, p, m, false), c = learnBy(b.state, p, m, true);
    expect([a.points, b.points, c.points]).toEqual([TEACHES.first, TEACHES.again, TEACHES.again + TEACHES.order]);
    expect([a.first, b.first]).toEqual([true, false]);
    expect(c.up).toBe(true); expect(handIn(c.state, 'smith')).toBe(3);
    // A hundred daggers are not worth ten new things.
    let s = a.state; for (let i = 0; i < 100; i++) s = learnBy(s, p, m, false).state;
    expect(handIn(s, 'smith')).toBeLessThan(8);
  });
  it('goes from one to fifty, and every hand can be reached by what there is to make', () => {
    expect(handOf(0)).toMatchObject({ hand: 1 }); expect(handOf(1e9)).toEqual({ hand: 50, into: 0, of: 0 });
    for (const h of [1, 2, 5, 9, 30, 50]) expect(handOf(pointsFor(h)).hand).toBe(h);
    for (const t of OPEN_TRADES) {
      // Everything once with what one can work already, and the next material is within reach. No order is needed for it.
      let points = 0;
      // Of two countries on the same step one is enough, but then nearly everything there is to make there.
      for (const needs of [...new Set(MATERIAL_LIST.map((m) => m.needs))].sort((a, b) => a - b)) { expect(handOf(points).hand, `${t} at ${needs}`).toBeGreaterThanOrEqual(needs); points += firstTeaches(needs) * PATTERN_LIST.filter((p) => !p.recipe && p.trade === t && MATERIAL_LIST.some((m) => m.family === p.bill[0]![0] && m.needs === needs)).length; }
      expect(handOf(points).hand, t).toBeGreaterThanOrEqual(48);
    }
  });
  it('is two at a time, and nothing is lost by changing', () => {
    let s = takeUp(takeUp(NO_CRAFTS, 'smith'), 'leatherworker');
    expect(tradeProblem(s, 'smith')).toBe('have'); expect(tradeProblem(NO_CRAFTS, 'apothecary')).toBe('closed'); expect(tradeProblem(s, 'weaver')).toBe('most');
    s = learnBy(s, patternOf('smith:sword')!, materialOf('bloom')!, true).state;
    const had = s.trades.smith!; s = layDown(s, 'smith'); expect(handIn(s, 'smith')).toBe(0); s = takeUp(s, 'smith'); expect(s.trades.smith).toBe(had); expect(s.now).toHaveLength(2);
  });
  it('is read back as it was written, and rubbish is left out', () => {
    const s: CraftState = { trades: { smith: 31 }, now: ['smith'], made: ['smith:sword/bloom'], taken: { 'briarvale:bloom_1': 5 } };
    expect(craftsFrom(JSON.parse(JSON.stringify(s)))).toEqual(s);
    for (const raw of [null, 7, [], 'x', { trades: [], now: {}, made: 'x', taken: [1] }]) expect(craftsFrom(raw)).toEqual(NO_CRAFTS);
    expect(craftsFrom({ trades: { smith: -3, king: 5, weaver: 2.7 }, now: ['smith', 'smith', 'king', 'weaver', 'leatherworker'], made: ['a', 'orc:axe/mithril', 5], taken: { x: 'y', 'far:gone_3': 9 } })).toEqual({ trades: { weaver: 2 }, now: ['smith', 'weaver'], made: ['orc:axe/mithril'], taken: { 'far:gone_3': 9 } });
  });
});

describe('from the first country to the last', () => {
  it('has something of every family on every step up to item level 50, and a hide for every beast', () => {
    const steps = [...new Set(MATERIAL_LIST.map((m) => m.ilvl))].sort((a, b) => a - b);
    expect(steps).toEqual([4, 8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48]);
    for (const ilvl of steps) for (const f of ['metal', 'timber', 'fibre', 'hide'] as const) expect(MATERIAL_LIST.filter((m) => m.ilvl === ilvl && m.family === f).length, `${f} ${ilvl}`).toBeGreaterThan(0);
    for (const m of MATERIAL_LIST) expect(levelOf(m, 50), m.id).toBe(m.ilvl + 2);
    for (let level = 1; level <= 50; level++) { const m = materialOf(hideOf(ENEMIES.wolf, level)!.id)!; expect(levelNeeded(m.ilvl, 'rare'), `${level}`).toBeLessThanOrEqual(level); }
  });
  it('gives every country what people of its level can wear, and two countries on one step something different', () => {
    for (const id of REGION_IDS) {
      const mine = MATERIAL_LIST.filter((m) => m.region === id); expect(mine.map((m) => m.family).sort(), id).toEqual(['fibre', 'metal', 'timber']);
      for (const m of mine) { expect(levelNeeded(m.ilvl, 'rare'), m.id).toBeLessThanOrEqual(REGIONS[id].levels[0] + 2); expect(m.ilvl + 2, m.id).toBeLessThanOrEqual(REGIONS[id].levels[1] + 2); }
    }
    for (const m of MATERIAL_LIST) for (const o of MATERIAL_LIST) if (m !== o && m.family === o.family && m.ilvl === o.ilvl) expect(m.lean, `${m.id} ${o.id}`).not.toBe(o.lean);
    expect(new Set(MATERIAL_LIST.map((m) => m.word)).size).toBe(MATERIAL_LIST.length); expect(new Set(MATERIAL_LIST.map((m) => m.name)).size).toBe(MATERIAL_LIST.length);
    for (const m of MATERIAL_LIST) { expect(m.name.length, m.name).toBeLessThanOrEqual(34); expect(`${m.good} ${m.desc}`, m.id).not.toMatch(/[\u2013\u2014\u2026\u2018\u2019\u201c\u201d]|\.\.\./); }
  });
  it('teaches more the harder the stuff is, and what was there before teaches what it did', () => {
    expect([1, 5, 9].map(firstTeaches)).toEqual([10, 10, 10]); expect(firstTeaches(13)).toBe(14); expect(firstTeaches(44)).toBe(45);
  });
});

describe('where it lies', () => {
  it('has a number of its own for every spot, and enough of everything', () => {
    expect(new Set(CRAFT_NODES.map((n) => n.id)).size).toBe(CRAFT_NODES.length);
    // A country whose places have not been laid yet has none at all; one that has them has enough of everything.
    const laid = new Set<string>(CRAFT_NODES.map((n) => n.country)); expect(laid.has('briarvale') && laid.has('hollowdown')).toBe(true);
    for (const m of MATERIAL_LIST) if (m.region && laid.has(m.region)) expect(CRAFT_NODES.filter((n) => n.material === m && n.country === m.region).length, m.id).toBeGreaterThanOrEqual(12);
    for (const n of CRAFT_NODES) expect(nodesNear(n.zone, n.x, n.z, 1)).toContain(n);
    // Enough within a walk for the biggest thing there is, without waiting for any to grow again.
    for (const m of MATERIAL_LIST) if (m.region && laid.has(m.region)) expect(CRAFT_NODES.filter((n) => n.material === m).length * NODE_GIVES, m.id).toBeGreaterThanOrEqual(Math.max(...PATTERN_LIST.flatMap((p) => (p.bill[0]![0] === m.family ? [p.bill[0]![1]] : [0]))) * 2);
  });
  it('is one\'s own when it is emptied, and forgotten when it has grown again', () => {
    const [n, o] = CRAFT_NODES as [typeof CRAFT_NODES[0], typeof CRAFT_NODES[0]], a = takeNode(NO_CRAFTS, n!, 1000);
    expect(isGrown(a, n!.id, 2000)).toBe(false); expect(isGrown(a, o!.id, 2000)).toBe(true); expect(isGrown(a, n!.id, a.taken[n!.id]!)).toBe(true);
    expect(Object.keys(takeNode(a, o!, 1e9).taken)).toEqual([o!.id]);
  });
  it('comes off beasts that have some, and off nobody else', () => {
    expect(hideOf(ENEMIES.boar, 2)).toEqual({ id: 'thin_hide', n: 1 }); expect(hideOf(ENEMIES.bear, 6)).toEqual({ id: 'sound_hide', n: 2 }); expect(hideOf(ENEMIES.wolf, 12)?.id).toBe('heavy_hide');
    for (const id of ['bogling', 'cutthroat', 'skeleton', 'spinner', 'straw_man'] as const) expect(hideOf(ENEMIES[id], 5), id).toBeNull();
  });
  it('is worked where the houses for it stand', () => {
    // The other two are taught in Briarvale and worked beyond it; the server's homes.test.ts looks whether there is one where they say.
    expect(valeStations().map((s) => s.trade).sort()).toEqual(['leatherworker', 'smith']);
    for (const t of OPEN_TRADES) expect(TRADES[t].where === undefined, t).toBe(valeStations().some((s) => s.trade === t));
    for (const t of OPEN_TRADES) expect(PATTERN_LIST.filter((p) => !p.recipe && p.trade === t).length).toBeGreaterThanOrEqual(10);
    expect(TRADE_IDS).toHaveLength(5); expect(INVENTORY_SIZE).toBeGreaterThan(0);
  });
});

describe('the messages', () => {
  it('cannot name a result', () => {
    const make = { t: 'craft', do: 'make', npc: 5, pattern: 'smith:sword', of: 'bloom', cut: 'quarry' };
    expect(clientMsgSafe(make)).toBe(true); expect(clientMsgSafe({ ...make, tale: 'tale:gloves' })).toBe(true); expect(clientMsgSafe({ t: 'skin', id: 7 })).toBe(true); expect(clientMsgSafe({ t: 'craft', do: 'take', npc: 5, trade: 'smith' })).toBe(true);
    for (const more of [{ ilvl: 50 }, { rarity: 'epic' }, { hand: 50 }, { item: {} }, { n: 3 }, { do: 'forge' }, { npc: -1 }, { of: 'x'.repeat(80) }]) expect(clientMsgSafe({ ...make, ...more }), JSON.stringify(more)).toBe(false);
    expect(clientMsgSafe({ t: 'craft', do: 'take', npc: 5, trade: 'king' })).toBe(false); expect(clientMsgSafe({ t: 'skin', id: 7, n: 9 })).toBe(false);
  });
});
