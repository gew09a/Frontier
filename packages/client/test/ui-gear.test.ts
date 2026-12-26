import { GEAR_SLOTS, ITEM_BASES, PALETTES, RARITIES, SETS, emptyGear, makeUnique, rollItem, type InventoryState, type ItemInstance, type ItemStats } from '@frontier/shared';
import { clientMsgSchema } from '@frontier/shared/validation';
import { describe, expect, it } from 'vitest';
import { wearSound } from '../src/audio/gear.ts';
import { readGearSlash } from '../src/game/gearSlash.ts';
import { readSlash } from '../src/game/slash.ts';
import { gearArt } from '../src/ui/icons/gearArt.ts';
import { iconIds } from '../src/ui/icons/index.ts';
import { amounts, averageLevel, comparison, diffsOf, kindName, lineOf, otherPlace, setOf, share, signed, spiritNote, verdictOf } from '../src/ui/logic/gear.ts';

const thing = (base: string, stats: ItemStats, uid = base): ItemInstance => ({ ...rollItem(base, 5, 'uncommon', () => 0.5, uid), stats });
const inv = (gear: Partial<InventoryState['gear']>): InventoryState => ({ bag: [], gear: { ...emptyGear(), ...gear }, total: {}, coins: 0, goods: {} });

describe('comparing gear', () => {
  it('says what would change, and which way that points', () => {
    const now = inv({ mainhand: thing('sword', { power: 3, hp: 9, crit: 2 }, 'old') }), next = thing('axe', { power: 5, hp: 4 });
    expect(diffsOf(comparison(next, now, 'warrior').change)).toEqual([{ k: 'power', d: 2 }, { k: 'hp', d: -5 }, { k: 'crit', d: -2 }]);
    expect(lineOf(comparison(next, now, 'warrior').change)).toBe('+2 Power, −5 Health, −2 Critical');
    expect(verdictOf(thing('axe', { power: 9 }), inv({}), 'warrior', 5)).toBe('better');
    expect(verdictOf(thing('axe', { power: 1 }), now, 'warrior', 5)).toBe('worse');
    expect(verdictOf(thing('axe', { power: 3, hp: 9, crit: 2 }), now, 'warrior', 5)).toBe('even');
    // No arrow on what I cannot wear, or not yet.
    expect(verdictOf(thing('staff', { power: 90 }), now, 'warrior', 5)).toBe('no');
    expect(verdictOf(rollItem('sword', 30, 'epic', () => 0.5, 'x'), now, 'warrior', 5)).toBe('no');
  });
  it('weighs a two-handed weapon against both hands', () => {
    const both = inv({ mainhand: thing('sword', { power: 4 }), offhand: thing('shield', { armor: 10, hp: 12 }) }), c = comparison(thing('greatsword', { power: 6 }), both, 'warrior');
    expect(c.off.map((i) => i.base)).toEqual(['sword', 'shield']);
    expect(c.change).toEqual({ power: 2, armor: -10, hp: -12 });
  });
  it('names the other ring as well, when two are worn', () => {
    const a = thing('ring', { power: 1 }, 'a'), b = thing('ring', { power: 4 }, 'b'), next = thing('ring', { power: 3 }, 'c');
    expect(comparison(next, inv({ finger1: b, finger2: a }), 'mage').off).toEqual([a]);
    expect(otherPlace(next, inv({ finger1: b, finger2: a }).gear, 'mage')).toMatchObject({ off: b, change: { power: -1 } });
    expect(otherPlace(next, inv({ finger1: b }).gear, 'mage')).toBeNull();
  });
  it('knows sets, and how much of one is worn', () => {
    const [first, second] = SETS.barrow!.pieces, gear = { ...emptyGear(), head: makeUnique(first!, '1'), shoulders: makeUnique(second!, '2') }, v = setOf(gear.head, gear)!;
    expect(v).toMatchObject({ name: SETS.barrow!.name, worn: 2 });
    expect(v.pieces.filter((p) => p.worn)).toHaveLength(2);
    expect(v.bonuses.map((b) => b.on)).toEqual([true, false]);
    expect(setOf(thing('sword', {}), gear)).toBeNull();
  });
});

describe('words', () => {
  it('signs numbers, and says what a rating comes to for me', () => {
    expect([signed(4), signed(-6), signed(0)]).toEqual(['+4', '−6', '0']);
    expect([share(0.013), share(0.126), share(0)]).toEqual(['1.3%', '13%', '0%']);
    expect(amounts('power', 5, 10)).toBe('');
    // The same rating is worth less the higher one gets.
    expect(parseFloat(amounts('crit', 10, 10))).toBeGreaterThan(parseFloat(amounts('crit', 10, 40)));
  });
  it('averages over every place; two hands count for both', () => {
    expect(averageLevel(emptyGear())).toBe(0);
    const at = (base: string): ItemInstance => rollItem(base, 16, 'common', () => 0.5, base);
    expect(averageLevel({ ...emptyGear(), mainhand: at('staff') })).toBe(2);
    expect(averageLevel({ ...emptyGear(), mainhand: at('sword') })).toBe(1);
  });
  it('has a word, a drawing in every colour and a sound for every kind of thing', () => {
    for (const id of Object.keys(ITEM_BASES)) {
      const b = ITEM_BASES[id]!;
      if (b.armor || b.weapon) expect(kindName({ base: id }), id).not.toBe('');
      for (const p of Object.values(PALETTES)) for (const band of [0, 3, 5]) { const art = gearArt(id, { ...p, band }); expect(art, id).toBeTruthy(); expect(art, id).not.toMatch(/NaN|undefined/); }
      expect(wearSound({ base: id })).toMatch(/^wear_/);
    }
    for (const s of GEAR_SLOTS) expect(iconIds('sl')).toContain(s);
    expect(RARITIES).toHaveLength(5);
  });
});

describe('spirit', () => {
  it('says what it does for me, and nothing to a warrior, whose rage does not come back by itself', () => {
    expect(spiritNote('mage')).toBe('better heals, mana comes back faster');
    expect(spiritNote('ranger')).toBe('focus comes back faster');
    expect(spiritNote('warrior')).toBe('');
  });
  it('counts for whoever has a use for it when two things are compared', () => {
    const with_ = thing('ring', { power: 3, spirit: 6 }), without = inv({ finger1: thing('ring', { power: 3 }, 'a'), finger2: thing('ring', { power: 3 }, 'b') });
    expect(verdictOf(with_, without, 'mage', 5)).toBe('better');
    for (const c of ['ranger', 'warrior'] as const) expect(verdictOf(with_, without, c, 5), c).toBe('even');
  });
});

describe('commands for trying gear out', () => {
  const read = (line: string) => { const [name = '', ...words] = line.split(' '); return readGearSlash(name, words); };
  it('are understood in any order, and only ever become messages the server accepts', () => {
    expect(read('gear 20 epic')).toEqual({ t: 'dev', cmd: { k: 'giveSet', ilvl: 20, rarity: 'epic' } });
    expect(read('gear tank rare 12 leather')).toEqual({ t: 'dev', cmd: { k: 'giveSet', ilvl: 12, rarity: 'rare', role: 'tank', armor: 'leather' } });
    expect(read('gear Barrow')).toMatchObject({ t: 'dev', cmd: { set: 'barrow' } });
    expect(read('item nobodys_oath')).toMatchObject({ t: 'dev', cmd: { k: 'giveItem', base: 'nobodys_oath' } });
    expect(read('item greatsword 30 rare')).toEqual({ t: 'dev', cmd: { k: 'giveItem', base: 'greatsword', ilvl: 30, rarity: 'rare' } });
    for (const line of ['gear 20 epic', 'gear 999', 'gear 0 common', 'gear barrow', 'item staff', 'item sword 99 legendary']) { const r = read(line); expect(r?.t, line).toBe('dev'); if (r?.t === 'dev') expect(clientMsgSchema.safeParse({ t: 'dev', cmd: r.cmd }).success, line).toBe(true); }
  });
  it('say what is wrong instead of guessing, and leave other words alone', () => {
    for (const line of ['gear nonsense', 'item', 'item laser', 'item constructor', 'gear __proto__']) expect(read(line), line).toMatchObject({ t: 'say', error: true });
    expect(read('gear')).toMatchObject({ t: 'say', error: false });
    expect(read('fly')).toBeNull();
  });
  it('are reached from the chat, beside the others', () => {
    expect(readSlash('/Gear 20 epic')).toEqual({ t: 'dev', cmd: { k: 'giveSet', ilvl: 20, rarity: 'epic' } });
    expect(readSlash('/item nobodys_oath')).toMatchObject({ t: 'dev', cmd: { k: 'giveItem', base: 'nobodys_oath' } });
    expect(readSlash('/craft 5')).toEqual({ t: 'dev', cmd: { k: 'craft', hand: 5, stores: 60 } }); expect(readSlash('/craft')).toMatchObject({ t: 'say', error: true });
    expect(readSlash('/heal')).toEqual({ t: 'dev', cmd: { k: 'heal' } });
    expect(readSlash('/nonsense')).toMatchObject({ t: 'say', error: true });
    expect(readSlash('/help')).toMatchObject({ text: expect.stringContaining('/gear') });
    expect(readSlash('I found gear')).toBeNull();
  });
});
