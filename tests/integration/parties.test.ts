import type { ServerMsg } from '@frontier/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Bot } from '../bots/client.ts';
import { boot, createDatabase, createHero, play, sleep, sql, until, type Hero, type TestServer } from './support.ts';

/** An update in the middle of an evening: one server says goodbye, the next one takes over, and whoever played together still does. */
let db: string;
beforeEach(async () => { db = await createDatabase('parties'); });

type Told = Extract<ServerMsg, { t: 'party' }>;
const party = (b: Bot): Told['party'] => b.messages.filter((m): m is Told => m.t === 'party').at(-1)?.party ?? null;
const names = (b: Bot): string[] => party(b)?.members.map((m) => m.name) ?? [];
const here = (b: Bot): string[] => party(b)?.members.filter((m) => m.id !== null).map((m) => m.name) ?? [];
const rows = (): Promise<unknown[]> => sql(db, 'select character_id from parties_kept');

async function together(s: TestServer, ...heroes: Hero[]): Promise<Bot[]> {
  const bots: Bot[] = []; for (const h of heroes) bots.push(await play(s.url, h));
  for (const [i, h] of heroes.slice(1).entries()) {
    bots[0]!.send({ t: 'party', cmd: { k: 'invite', name: h.character.name } });
    await until('asked', () => bots[i + 1]!.messages.some((m) => m.t === 'partyInvite' && m.from !== null));
    bots[i + 1]!.send({ t: 'party', cmd: { k: 'accept' } }); await until('one more', () => names(bots[0]!).length === i + 2);
  }
  return bots;
}

describe('a party over an update', () => {
  it('is there again for whoever comes back, with everybody in it and the same one leading, and for nobody else', async () => {
    const s = await boot(db), [a, b, c, d] = [await createHero(s.api), await createHero(s.api, 'mage'), await createHero(s.api, 'ranger'), await createHero(s.api)] as [Hero, Hero, Hero, Hero], all = [a, b, c].map((h) => h.character.name);
    const [one] = await together(s, a, b, c); await play(s.url, d);
    // The second one leads by now: it is not simply the first.
    one!.send({ t: 'party', cmd: { k: 'lead', who: party(one!)!.members[1]!.who } }); await until('another leader', () => party(one!)!.leader === party(one!)!.members[1]!.who); const lead = party(one!)!.leader;
    expect(await s.close()).toEqual([]); expect(await rows()).toHaveLength(3);

    const next = await boot(db); expect(await rows(), 'taken out').toEqual([]);
    const back = await play(next.url, c); await until('his party', () => names(back).length === 3);
    expect(names(back)).toEqual(all); expect(here(back)).toEqual([c.character.name]); expect(party(back)!.leader).toBe(lead);
    const first = await play(next.url, a); await until('the first one too', () => here(back).length === 2); expect(names(first)).toEqual(all);
    // Before he knows whom he has blocked he hears nobody.
    await until('his friends and whom he has blocked', () => first.messages.some((m) => m.t === 'friends'));
    back.send({ t: 'party', cmd: { k: 'say', text: 'still here?' } }); await until('they hear each other', () => first.messages.some((m) => m.t === 'chat' && m.ch === 'party' && m.text === 'still here?'));
    const stranger = await play(next.url, d); await sleep(300); expect(party(stranger)).toBeNull();
  }, 60_000);

  it('is forgotten by the time it would have ended anyway, and whoever is deleted meanwhile is missing', async () => {
    const s = await boot(db), [a, b, c, d, e] = [await createHero(s.api), await createHero(s.api), await createHero(s.api), await createHero(s.api), await createHero(s.api)] as [Hero, Hero, Hero, Hero, Hero];
    await together(s, a, b); await together(s, c, d, e); await s.close(); expect(await rows()).toHaveLength(5);
    await sql(db, `update parties_kept set until = now() - interval '1 second' where character_id = any($1::uuid[])`, [[a, b].map((h) => h.character.id)]); await sql(db, 'delete from characters where id = $1', [d.character.id]);
    const next = await boot(db), x = await play(next.url, a), y = await play(next.url, e); await until('what is left of the other', () => names(y).length === 2); expect(names(y)).toEqual([c.character.name, e.character.name]); await sleep(200); expect(party(x)).toBeNull();
  }, 60_000);
});
