import { BANK_SIZE, FRONTIER, INVENTORY_SIZE, NODES, type ItemInstance } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { setNode } from '../src/dev/worldCommands.ts';
import { captureState } from '../src/db/state.ts';
import { abandonPlayer, reclaimPlayer } from '../src/sim/reclaim.ts';
import type { NpcEntity } from '../src/sim/entities.ts';
import { endSiege } from '../src/world/siege.ts';
import { interactMeta } from '../src/world/interact.ts';
import { createArena, type Arena, type SimPlayer } from '../../../tests/bots/arena.ts';
import { besieged, last, notices } from './siegeField.ts';

const thing = (uid: string): ItemInstance => ({ uid, base: 'charm', name: uid, slot: 'trinket', rarity: 'rare', ilvl: 3, req: 1, stats: { hp: 5 }, look: 'trinket/jewel/gold', bind: 'none' });
const things = (n: number, tag = 'i'): ItemInstance[] => Array.from({ length: n }, (_, i) => thing(`${tag}${i}`));
const chestOf = (a: Arena, node: string): NpcEntity => [...a.zone.npcs.values()].find((e) => e.role === 'storehouse_chest' && e.node === node)!;
const uids = (list: readonly ItemInstance[]): string[] => list.map((i) => i.uid);
function stand(a: Arena, s: SimPlayer, e: NpcEntity, dz = 1.6): void { s.p.move.x = e.move.x; s.p.move.z = e.move.z + dz; a.zone.grid.update(s.p); }

function atBank(bag = 3): { a: Arena; s: SimPlayer; chest: NpcEntity } {
  const a = createArena(FRONTIER, 5), s = a.join('mage', NODES.dawnhold.x, NODES.dawnhold.z + 4), chest = chestOf(a, 'dawnhold');
  s.p.inv = { ...s.p.inv, bag: things(bag) };
  stand(a, s, chest);
  a.run(50);
  return { a, s, chest };
}
const open = (a: Arena, s: SimPlayer, chest: NpcEntity): void => { s.do({ t: 'interact', id: chest.id }); a.run(50); };

describe('the bank', () => {
  it('opens at the storehouse of a settlement, moves things both ways, and closes when they walk away', () => {
    const { a, s, chest } = atBank();
    expect(interactMeta(a.zone, s.p, chest)).toMatchObject({ use: 'bank', usable: true, ms: 0 });
    open(a, s, chest);
    expect(last(s, 'bank')).toEqual({ t: 'bank', items: [], size: BANK_SIZE });
    const inv = s.p.inv;
    s.do({ t: 'bank', action: 'deposit', uid: 'i1' });
    a.run(50);
    expect([uids(s.p.inv.bag), uids(s.p.bank)]).toEqual([['i0', 'i2'], ['i1']]);
    // Replaced, not mutated: that is what the saver looks at.
    expect(uids(inv.bag)).toEqual(['i0', 'i1', 'i2']);
    expect(captureState(s.p).bank).toBe(s.p.bank);
    expect(last(s, 'bank')!.items).toEqual([thing('i1')]);
    expect(uids(last(s, 'inv')!.inv.bag)).toEqual(['i0', 'i2']);
    s.do({ t: 'bank', action: 'withdraw', uid: 'i1' });
    a.run(50);
    expect([uids(s.p.inv.bag), uids(s.p.bank)]).toEqual([['i0', 'i2', 'i1'], []]);
    s.input.mz = 1;
    a.run(1500);
    expect(last(s, 'bank')).toEqual({ t: 'bank', items: null, size: BANK_SIZE });
    expect(s.messages.filter((m) => m.t === 'bank' && m.items === null)).toHaveLength(1);
  });

  it('is one and the same in every settlement, and none where nobody lives', () => {
    const { a, s, chest } = atBank();
    open(a, s, chest);
    s.do({ t: 'bank', action: 'deposit', uid: 'i0' });
    a.run(50);
    const other = chestOf(a, 'millbrook');
    stand(a, s, other);
    a.run(50);
    expect(interactMeta(a.zone, s.p, other)).toMatchObject({ use: null });
    open(a, s, other);
    expect(last(s, 'bank')!.items).toBeNull();
    setNode(a.world.living!, { node: 'millbrook', tier: 1 });
    a.run(50);
    const now = chestOf(a, 'millbrook');
    stand(a, s, now);
    open(a, s, now);
    expect(uids(last(s, 'bank')!.items!)).toEqual(['i0']);
  });

  it('does nothing for whoever is not standing at an open one, does not own the thing, or has no room', () => {
    const { a, s, chest } = atBank();
    const deposit = (uid: string): void => { s.do({ t: 'bank', action: 'deposit', uid }); a.run(50); };
    deposit('i0');
    expect(s.p.bank).toEqual([]);
    expect(notices(s)).toContain('Open a storehouse first.');
    open(a, s, chest);
    // Opened here, used from afar in the same breath.
    s.p.move.z += 40;
    deposit('i0');
    expect([s.p.bank.length, s.p.inv.bag.length]).toEqual([0, 3]);
    stand(a, s, chest);
    open(a, s, chest);
    // Worn things have to be taken off first, and other people's things are not theirs.
    s.p.inv = { ...s.p.inv, gear: { ...s.p.inv.gear, trinket1: thing('worn') } };
    deposit('worn');
    deposit('somebody-elses');
    expect(s.p.bank).toEqual([]);
    expect(s.p.inv.gear.trinket1?.uid).toBe('worn');
    s.p.bank = things(BANK_SIZE, 'b');
    deposit('i0');
    expect([s.p.bank.length, s.p.inv.bag.length]).toEqual([BANK_SIZE, 3]);
    expect(notices(s)).toContain('Your storehouse is full.');
    s.p.inv = { ...s.p.inv, bag: things(INVENTORY_SIZE) };
    s.do({ t: 'bank', action: 'withdraw', uid: 'b0' });
    a.run(50);
    expect([s.p.bank.length, s.p.inv.bag.length]).toEqual([BANK_SIZE, INVENTORY_SIZE]);
    expect(notices(s)).toContain('Your bag is full.');
  });

  it('never has a thing twice, however fast the clicks come', () => {
    const { a, s, chest } = atBank(5);
    open(a, s, chest);
    for (let i = 0; i < 60; i++) {
      s.do({ t: 'bank', action: i % 3 ? 'deposit' : 'withdraw', uid: `i${i % 5}` });
      s.do({ t: 'bank', action: 'deposit', uid: `i${(i * 7) % 5}` });
      a.run(50);
      expect([...uids(s.p.inv.bag), ...uids(s.p.bank)].sort()).toEqual(['i0', 'i1', 'i2', 'i3', 'i4']);
    }
  });

  it('is closed for the dead, and after changing connections', () => {
    const { a, s, chest } = atBank();
    open(a, s, chest);
    abandonPlayer(a.zone, s.p);
    reclaimPlayer(a.zone, s.p);
    s.do({ t: 'bank', action: 'deposit', uid: 'i0' });
    a.run(50);
    expect(s.p.bank).toEqual([]);
    open(a, s, chest);
    s.p.state = 'dead';
    a.run(50);
    expect(last(s, 'bank')!.items).toBeNull();
  });

  it('a lost siege touches neither bag nor gear nor bank, not even where the chest stood', () => {
    const { a, w, s: siege, team } = besieged(1, 1), s = team[0]!, chest = chestOf(a, 'millbrook');
    s.p.inv = { ...s.p.inv, bag: things(2), gear: { ...s.p.inv.gear, trinket1: thing('worn') } };
    s.p.bank = things(4, 'b');
    stand(a, s, chest);
    open(a, s, chest);
    const { inv, bank } = s.p;
    setNode(w, { node: 'millbrook', tier: 1 });
    a.run(50);
    endSiege(w, siege.record.id, 'defeat');
    a.run(1000);
    expect(w.states.millbrook).toMatchObject({ tier: 0, ruined: true });
    expect(s.p.inv).toBe(inv);
    expect(s.p.bank).toBe(bank);
    // The town is gone, and its storehouse with it. The things are waiting in the next one.
    expect(last(s, 'bank')!.items).toBeNull();
    const home = chestOf(a, 'dawnhold');
    stand(a, s, home);
    open(a, s, home);
    expect(uids(last(s, 'bank')!.items!)).toEqual(['b0', 'b1', 'b2', 'b3']);
  });
});
