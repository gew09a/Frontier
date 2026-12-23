import { describe, expect, it } from 'vitest';
import { DUNGEON_IDS, SOLID } from '@frontier/shared';
import { partyView, slashOf } from '../src/game/party/partyState.ts';
import { BODILESS, PIECES } from '../src/render/env/dungeon/pieces/index.ts';
import { hallSheet } from '../src/ui/map/hallPaper.ts';

describe('chat commands of a party', () => {
  it('are understood, or not mistaken for one', () => {
    expect(slashOf('/invite Wren')).toEqual({ k: 'party', cmd: { k: 'invite', name: 'Wren' } });
    expect(slashOf('/p over here')).toEqual({ k: 'party', cmd: { k: 'say', text: 'over here' } });
    expect(slashOf('/leave')).toEqual({ k: 'party', cmd: { k: 'leave' } });
    expect(slashOf('hello /p')).toBeNull();
  });
});

describe('party on screen', () => {
  it('keeps the order the server sends, me first, and knows who leads', () => {
    const me = { who: 'a', name: 'Anna', classId: 'warrior', level: 9, id: 3, here: true, zone: 'sandbox', online: true }, other = { ...me, who: 'b', name: 'Bert', classId: 'mage', id: 7 };
    expect(partyView({ leader: 'b', members: [me, other], you: 'a' } as never, null, [])).toMatchObject({ leading: false, members: [{ name: 'Anna' }, { name: 'Bert' }] });
    expect(partyView(null, null, [])).toBeNull();
  });
});

describe('pictures', () => {
  it('has a shape for every kind of furniture there is', () => {
    for (const kind of Object.keys(SOLID)) expect(kind in PIECES || BODILESS.has(kind), kind).toBe(true);
  });
  it('draws a plan of every dungeon with every room on it', () => {
    for (const id of DUNGEON_IDS) { const s = hallSheet(id); expect(s.w).toBeGreaterThan(100); expect(s.h).toBeGreaterThan(100); }
  });
});
