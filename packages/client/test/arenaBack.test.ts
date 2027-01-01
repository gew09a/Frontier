import { describe, expect, it } from 'vitest';
import type { ProvingClientMsg, ProvingState } from '@frontier/shared';
import { USUAL_FOES, USUAL_LINE_UP, usualKit } from '@frontier/shared/proving';
import { createArenaBack, dropTicket, readTicket } from '../src/game/arenaBack.ts';
import { roomLink } from '../src/game/roomChoice.ts';

const state = (o: Partial<ProvingState> = {}, tree: 'hearthkeeper' | 'starless' = 'starless', host = 1): ProvingState => ({ room: 'mill', host, mode: 'pit_1', phase: 'waiting', since: 0, until: null, round: 0, won: [0, 0], rounds: [], result: null, shut: false, people: [{ id: 1, name: 'Ann', bot: false, side: 0, kit: usualKit('mage', tree), in: false }], fill: true, skill: 'new', lineUp: USUAL_LINE_UP, foes: USUAL_FOES, wave: null, ...o });
function tab() {
  const kept = new Map<string, string>(), shelf = () => ({ getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); }, removeItem: (k: string) => { kept.delete(k); } });
  let now = 0; const page = () => { const sent: ProvingClientMsg[] = []; return { sent, back: createArenaBack({ shelf, send: (m) => sent.push(m), now: () => now }) }; };
  return { shelf, page, wait: (ms: number) => { now += ms; } };
}
describe('coming back into a room', () => {
  it('says again what he was and what was fought, when the server has forgotten it', () => {
    const t = tab(), p = t.page(); p.back.knocked('Ann'); p.back.heard(state({}), 1); p.back.heard(state({ mode: 'pit_3', phase: 'fighting' }, 'hearthkeeper'), 1); expect(p.sent).toEqual([]);
    p.back.knocked('Ann'); p.back.heard(state(), 1);
    expect(p.sent).toMatchObject([{ do: 'kit', kit: { tree: 'hearthkeeper' } }, { do: 'anew', mode: 'pit_3', go: true }]);
  });
  it('still knows it when the page is loaded anew while the match waits for the others', () => {
    const t = tab(), a = t.page(); a.back.knocked('Ann'); a.back.heard(state({ mode: 'pit_5', phase: 'fighting' }), 1); a.back.knocked('Ann'); a.back.heard(state(), 1); a.back.heard(state({ mode: 'pit_5' }), 1);
    const b = t.page(); expect(readTicket(t.shelf)).toMatchObject({ name: 'Ann', room: 'mill', going: true }); b.back.knocked('Ann'); b.back.heard(state(), 1); expect(b.sent).toMatchObject([{ do: 'anew', mode: 'pit_5', go: true }]);
  });
  it('leaves the fight to whoever decides it now, and to what is going on', () => {
    for (const s of [state({}, 'starless', 2), state({ phase: 'fighting' })]) { const t = tab(), p = t.page(); p.back.knocked('Ann'); p.back.heard(state({ mode: 'pit_5', phase: 'fighting' }), 1); p.back.knocked('Ann'); p.back.heard(s, 1); expect(p.sent).toEqual([]); }
  });
  it('wants nothing of it in another room, or after choosing anew at the door', () => {
    const t = tab(), p = t.page(); p.back.knocked('Ann'); p.back.heard(state({ mode: 'pit_5' }, 'hearthkeeper'), 1); p.back.knocked('Ann'); p.back.heard(state({ room: 'quarry' }), 1); expect(p.sent).toEqual([]);
    p.back.heard(state({ mode: 'pit_5' }, 'hearthkeeper'), 1); dropTicket(t.shelf); p.back.knocked('Ann'); p.back.heard(state(), 1); expect(p.sent).toEqual([]);
  });
});
it('a link to a room says which world and which room, and nothing else', () => { expect(roomLink('https://a.example/?world=frontline&autojoin=1&name=Ann&room=x#y', 'the mill')).toBe('https://a.example/?world=frontline&room=the+mill'); });
