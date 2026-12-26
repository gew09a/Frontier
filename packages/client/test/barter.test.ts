import { emptyGear, mulberry32, rollItem, type InventoryState, type ItemInstance, type WireHalf } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { slashOf } from '../src/game/party/partyState.ts';
import { ACTIONS } from '../src/input/bindings.ts';
import { UI_KEYS } from '../src/ui/keys.ts';
import { changeOf, countOf, noRoom, present, putGood, putItem, stepOf, takeOut } from '../src/ui/logic/barter.ts';
import { BARTER_KEY } from '../src/ui/windows/barter.ts';

const item = (uid: string, name = uid, o: Partial<ItemInstance> = {}): ItemInstance => ({ ...rollItem('charm', 9, 'rare', mulberry32(3), uid), name, ...o });
const half = (o: Partial<WireHalf> = {}): WireHalf => ({ things: [], coins: 0, locked: false, accepted: false, ...o });
const NONE = { things: [], coins: 0 };

describe('my half', () => {
  it('takes things and numbers of things, and never the same twice', () => {
    const a = putItem(NONE, item('x')), one = 'offer' in a ? a.offer : NONE;
    expect(one.things).toEqual([{ uid: 'x' }]);
    expect(putItem(one, item('x'))).toEqual({ offer: one });
    expect(putItem(one, item('b', 'Oath', { bound: true }))).toEqual({ why: 'Oath is yours alone.' });
    const b = putGood(one, 'bread', 3, 5), two = 'offer' in b ? b.offer : NONE;
    expect(countOf(two, 'bread')).toBe(3);
    expect(putGood(two, 'bread', 99, 5)).toMatchObject({ offer: { things: [{ uid: 'x' }, { good: 'bread', n: 5 }] } });
    expect(putGood(two, 'bread', NaN, 5)).toMatchObject({ offer: { things: [{ uid: 'x' }] } });
    expect(putGood(two, 'horse_brown', 1, 1)).toHaveProperty('why');
    expect(takeOut(two, 0).things).toEqual([{ good: 'bread', n: 3 }]);
    const full = { things: Array.from({ length: 8 }, (_, i) => ({ uid: `f${i}` })), coins: 0 };
    expect(putItem(full, item('y'))).toHaveProperty('why'); expect(putGood(full, 'bread', 1, 5)).toHaveProperty('why');
  });
});

describe('what the other one does', () => {
  it('is said, and what is less than before stands out', () => {
    const sword = { item: item('s', 'Fine Sword') }, stick = { item: item('t', 'Fine Sword') };
    expect(changeOf(half(), half({ things: [sword] }), 'Rowan')).toMatchObject({ less: false, coins: false, text: 'Rowan adds Fine Sword.' });
    // The oldest trick there is: the same name, and another thing.
    const swap = changeOf(half({ things: [sword] }), half({ things: [stick] }), 'Rowan');
    expect(swap).toMatchObject({ less: true, text: 'Rowan has taken back Fine Sword and put in Fine Sword.' });
    expect([...swap.things]).toEqual([0]);
    expect(changeOf(half({ coins: 50_000 }), half({ coins: 500 }), 'Rowan')).toMatchObject({ less: true, coins: true, text: 'Money: 5s instead of 5g.' });
    expect(changeOf(half({ coins: 5 }), half(), 'Rowan')).toMatchObject({ less: true, text: 'Rowan has taken back the money.' });
    expect(changeOf(half({ things: [{ good: 'bread', n: 9 }] }), half({ things: [{ good: 'bread', n: 1 }] }), 'Rowan')).toMatchObject({ less: true, text: 'Larkwell Loaf: now 1 instead of 9.' });
    expect(changeOf(half({ things: [sword] }), half({ things: [sword], locked: true }), 'Rowan')).toMatchObject({ less: false, text: null });
  });
  it('is only accepted when both have locked and there was time to look', () => {
    const b = (mine: Partial<WireHalf>, theirs: Partial<WireHalf>) => ({ name: 'Rowan', mine: half(mine), theirs: half(theirs) });
    expect(stepOf(b({}, { locked: true }), 0).does).toBe('lock');
    expect(stepOf(b({ locked: true }, {}), 0).does).toBeNull();
    expect(stepOf(b({ locked: true }, { locked: true }), 1200)).toEqual({ does: null, text: 'Look first… 1.2' });
    expect(stepOf(b({ locked: true }, { locked: true }), 0).does).toBe('accept');
    expect(stepOf(b({ locked: true, accepted: true }, { locked: true }), 0)).toEqual({ does: null, text: 'Waiting for Rowan' });
  });
  it('may not fit, and may be a present', () => {
    const inv: InventoryState = { bag: Array.from({ length: 40 }, (_, i) => item(`b${i}`)), gear: emptyGear(), total: {}, coins: 0, goods: { bread: 98 } }, gift = half({ things: [{ item: item('g') }] });
    expect(noRoom(inv, NONE, gift)).toMatch(/Make 1 free/); expect(noRoom(inv, { things: [{ uid: 'b0' }], coins: 0 }, gift)).toBeNull();
    expect(noRoom(inv, NONE, half({ things: [{ good: 'bread', n: 2 }] }))).toMatch(/cannot carry more/);
    expect(present(gift, half())).toBe('mine'); expect(present(half(), gift)).toBe('theirs'); expect(present(gift, gift)).toBeNull();
  });
});

it('has a key of its own, and words for the chat', () => {
  const code = `Key${BARTER_KEY}`;
  expect(UI_KEYS.filter((k) => k.codes.includes(code))).toHaveLength(1);
  expect(Object.values(ACTIONS).flatMap((a) => [...a.keys])).not.toContain(code);
  expect(slashOf('/trade Una Mae')).toEqual({ k: 'trade', name: 'Una Mae' }); expect(slashOf('/trade')).toEqual({ k: 'trade', name: '' });
});
