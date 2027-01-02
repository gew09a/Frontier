import { describe, expect, it, vi } from 'vitest';

/** The counters of the second world on the page: their signs, what stands first in the talk, and what the shop says. The world has to be named before the first module is loaded. */
vi.hoisted(() => { (globalThis as { frontierWorld?: string }).frontierWorld = 'frontline'; });
import { GOODS, PEOPLE, type PersonId, type TaleOffer } from '@frontier/shared';
import { SERVICE_ICONS } from '../src/ui/icons/vale.ts';
import { pagesOf, sellGoodQuestion, waresOf } from '../src/ui/logic/money.ts';
import { signOfPerson } from '../src/ui/logic/people.ts';
import { SERVICE_TEXT, favourite, talkRows } from '../src/ui/logic/talk.ts';

const person = (id: string) => PEOPLE[id as PersonId];
describe('counters at the portal', () => {
  it('everybody who trades has a sign of his own, and it can be drawn', () => {
    const signs = ['front:quartermaster', 'shore:hanna', 'front:healer', 'front:smith', 'shore:lettice', 'shore:kit', 'front:carter'].map((id) => signOfPerson(person(id), 'warrior'));
    expect(signs).toEqual(['general', 'inn', 'herbs', 'weapons', 'clothes', 'stables', 'bank']); for (const s of signs) expect(SERVICE_ICONS[s], s).toBeDefined();
    expect(signOfPerson(person('front:captain'), 'warrior')).toBe('');
  });
  it('trade stands first in the talk, and Enter still says yes to a quest', () => {
    const offer = { id: 'tale:shore:food' } as unknown as TaleOffer, rows = talkRows([{ offer, status: 'available' }], ['trade', 'bank']);
    expect(rows.map((r) => (r.t === 'service' ? r.what : r.t))).toEqual(['trade', 'bank', 'tale']); expect(favourite(rows)).toBe(2); expect(favourite(rows.slice(0, 2))).toBe(0);
    expect([SERVICE_TEXT.trade.say, SERVICE_TEXT.bank.say]).toEqual(['Trade', 'Storage']);
  });
  it('shelves say what lies on them, and nothing of levels', () => {
    for (const c of ['warrior', 'mage', 'ranger'] as const) for (const v of ['front:store', 'front:kitchen', 'front:still', 'front:forge', 'front:tailor', 'front:stables', 'front:depot'] as const) for (const p of pagesOf(waresOf(v, c))) { expect(p.wares.length).toBeGreaterThan(0); expect(p.name).toMatch(/^(Goods|Weapons|Armor|Jewelry)( and (Weapons|Armor|Jewelry))*$/); }
    expect(pagesOf(waresOf('front:forge', 'warrior')).map((p) => p.name)).toEqual(['Weapons', 'Armor']);
  });
  it('whoever sells iron is told what it is good for, and junk goes without a question', () => {
    expect(sellGoodQuestion(GOODS.strand_iron!, 12)).toBe('Sell 12 Iron for 12c? You need it for crafting.'); expect(sellGoodQuestion(GOODS.beast_bone!, 3)).toBeNull();
  });
});
