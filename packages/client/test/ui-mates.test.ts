import { describe, expect, it } from 'vitest';
import type { PartyMemberView } from '../src/game/party/partyState.ts';
import { elsewhere, labelOfMate, spotOfMate, spreadMates } from '../src/ui/map/mates.ts';

const mate = (o: Partial<PartyMemberView>): PartyMemberView => ({ who: 'c7', name: 'Isolde', classId: 'mage', level: 9, id: 7, zone: 'briarvale', here: true, isMe: false, leads: false, hp: 1, maxHp: 1, res: 0, maxRes: 1, x: 30, z: -40, dead: false, ...o });

describe('people of my party on the maps', () => {
  it('stand where they are, however far away, on the map of their own country', () => {
    expect(spotOfMate(mate({ x: 300, z: -212 }), 'briarvale')).toEqual({ x: 300, z: -212, exact: true });
    expect(spotOfMate(mate({ zone: 'continent', here: true }), 'continent')?.exact).toBe(true);
  });
  it('are shown at the way in, on the map of the land, while they are in Briarvale or in a dungeon', () => {
    for (const zone of ['briarvale', 'drowned_abbey'] as const) { const s = spotOfMate(mate({ zone, here: false }), 'continent')!; expect(s.exact).toBe(false); expect(Number.isFinite(s.x) && Number.isFinite(s.z)).toBe(true); }
    expect(labelOfMate(mate({ zone: 'drowned_abbey' }), false)).toBe('Isolde, The Drowned Abbey');
    expect(labelOfMate(mate({ dead: true }), true)).toBe('Isolde, dead');
  });
  it('are never shown in the wrong place: not from another copy of a dungeon, not from a land this map does not have, not when their line is down', () => {
    expect(spotOfMate(mate({ zone: 'drowned_abbey', here: false }), 'drowned_abbey')).toBeNull();
    expect(spotOfMate(mate({ zone: 'continent', here: false }), 'briarvale')).toBeNull();
    expect(spotOfMate(mate({ id: null }), 'briarvale')).toBeNull();
    const party = { leading: false, members: [mate({ isMe: true }), mate({ zone: 'continent', here: false }), mate({ name: 'Wren', id: null }), mate({ name: 'Teodor' })] };
    expect(elsewhere(party, 'briarvale')).toEqual(['Isolde is in The Aldermark', 'Wren is away']);
  });
  it('can be told apart when all of them stand in one spot, and names never lie on one another', () => {
    const me = { x: 100, y: 100 }, four = spreadMates(Array.from({ length: 4 }, () => ({ x: 100, y: 100 })), me);
    for (const [i, a] of four.entries()) {
      // Never further off than half a mark: on the map of the land that is a walk already.
      expect(Math.hypot(a.x - me.x, a.y - me.y)).toBeLessThanOrEqual(6.01);
      for (const b of [me, ...four.slice(0, i)]) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(4);
      for (const b of four.slice(0, i)) expect(Math.abs(a.x - b.x) >= 74 || Math.abs(a.y + a.line * 14 - (b.y + b.line * 14)) >= 13.9).toBe(true);
    }
    expect(spreadMates([{ x: 10, y: 10 }, { x: 200, y: 90 }], me)).toEqual([{ x: 10, y: 10, line: 0 }, { x: 200, y: 90, line: 0 }]);
  });
});
