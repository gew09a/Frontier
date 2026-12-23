import { beforeAll, describe, expect, it } from 'vitest';
import { boot, createDatabase, createHero, freshName, play, sql } from './support.ts';

let db: string;
beforeAll(async () => { db = await createDatabase('characters'); });
const code = (a: { status: number; body: any }): string => `${a.status} ${a.body?.error?.code}`;

describe('characters', () => {
  it('are created, listed and deleted by their owner', async () => {
    const { api } = await boot(db);
    const { token } = await api.register('Owner');
    const made = await api.call('POST', '/api/characters', { name: "  Mor'dan   Vex ", classId: 'mage' }, token);
    expect(made).toMatchObject({ status: 201, body: { character: { id: expect.any(String), name: "Mor'dan Vex", classId: 'mage', level: 1, zone: 'sandbox', lastPlayedAt: null } } });
    const { character } = made.body;
    expect(Date.now() - Date.parse(character.createdAt)).toBeLessThan(10_000);
    expect((await api.call('GET', '/api/characters', undefined, token)).body).toEqual({ characters: [character], max: 6 });

    const wrong = await api.call('DELETE', `/api/characters/${character.id}`, { confirmName: 'Mordan' }, token);
    expect(code(wrong)).toBe('400 invalid');
    expect(await api.characters(token)).toHaveLength(1);
    expect((await api.call('DELETE', `/api/characters/${character.id}`, { confirmName: "mor'dan vex" }, token)).status).toBe(204);
    expect(await api.characters(token)).toEqual([]);
    expect(code(await api.call('DELETE', `/api/characters/${character.id}`, { confirmName: "Mor'dan Vex" }, token))).toBe('404 not_found');
    // The row stays for support, but the name is free again.
    expect(await sql(db, 'select deleted_at from characters where id = $1', [character.id])).toEqual([{ deleted_at: expect.any(Date) }]);
    await api.create(token, "Mor'Dan Vex");
  });

  it('are listed in what they wear', async () => {
    const { api } = await boot(db);
    const { token } = await api.register('Mirror'), { id } = await api.create(token, 'Vain Hilde', 'warrior');
    const worn = async (): Promise<Record<string, string>> => (await api.call('GET', '/api/characters', undefined, token)).body.characters[0].gear;
    expect(await worn()).toMatchObject({ chest: 'chest/recruit/crimson', mainhand: expect.stringMatching(/^mainhand\/sword/) });
    await sql(db, 'update characters set last_played_at = now() where id = $1', [id]);
    expect(await worn()).toEqual({});
    const put = (slot: string, place: string | null, look: string, at: number | null = null) => sql(db, `insert into character_items (character_id, uid, base, name, slot, rarity, ilvl, req, stats, look, location, bag_pos, gear_place) values ($1, gen_random_uuid(), 'x', 'X', $2, 'rare', 5, 1, '{}', $3, $4, $5, $6)`, [id, slot, look, place ? 'gear' : 'bag', at, place]);
    await put('head', 'head', 'head/footman/iron'); await put('twohand', 'mainhand', 'mainhand/maul_fine/iron'); await put('finger', 'finger1', 'finger/jewel/gold'); await put('chest', null, 'chest/rags/dun', 0);
    expect(await worn()).toEqual({ head: 'head/footman/iron', mainhand: 'mainhand/maul_fine/iron' });
  });

  it('have names that are unique whatever the case or alphabet', async () => {
    const { api } = await boot(db);
    const a = await api.register('NamerA'), b = await api.register('NamerB');
    await api.create(a.token, 'Žofie Ångström');
    for (const same of ['žofie ångström', 'ŽOFIE ÅNGSTRÖM', 'Z\u030cofie A\u030angstro\u0308m']) {
      expect(code(await api.call('POST', '/api/characters', { name: same, classId: 'warrior' }, b.token)), same).toBe('409 name_taken');
    }
    for (const bad of ['X', 'R2D2', '-dash', 'x'.repeat(17), '<img>', '', null]) {
      expect(code(await api.call('POST', '/api/characters', { name: bad, classId: 'warrior' }, b.token)), String(bad)).toBe('400 invalid');
    }
    expect(code(await api.call('POST', '/api/characters', { name: 'Fine Name', classId: 'necromancer' }, b.token))).toBe('400 invalid');
  });

  it('stop at six, even when asked for many at once', async () => {
    const { api } = await boot(db);
    const { token } = await api.register('Collector');
    const answers = await Promise.all(Array.from({ length: 9 }, () => api.call('POST', '/api/characters', { name: freshName('Clone'), classId: 'ranger' }, token)));
    expect(answers.filter((a) => a.status === 201)).toHaveLength(6);
    expect(answers.filter((a) => a.status !== 201).map(code)).toEqual(Array(3).fill('409 too_many_characters'));
  });

  it('belong to one account: nobody else can see, delete, play or disturb them', async () => {
    const s = await boot(db), { api } = s;
    const mine = await createHero(api), thief = await createHero(api);
    const me = await play(s.url, mine);
    expect((await api.characters(thief.token)).map((c) => c.id)).toEqual([thief.character.id]);
    expect(code(await api.call('DELETE', `/api/characters/${mine.character.id}`, { confirmName: mine.character.name }, thief.token))).toBe('404 not_found');
    await expect(play(s.url, { token: thief.token, character: mine.character })).rejects.toThrow('1008 not_found');
    for (const id of ['nonsense', "' or 1=1 --", '00000000-0000-4000-8000-000000000000']) {
      await expect(play(s.url, { ...mine, character: { ...mine.character, id } })).rejects.toThrow('1008 not_found');
      expect(code(await api.call('DELETE', `/api/characters/${encodeURIComponent(id)}`, { confirmName: 'x' }, mine.token))).toBe('404 not_found');
    }
    // The way into the sandbox is closed here.
    await expect(play(s.url, { token: '', character: { ...mine.character, id: '' } }, { name: 'Sandboxer', classId: 'mage' })).rejects.toThrow('1008 unauthorized');
    expect(me.closed).toBeNull();
    expect(s.world.startZone.players.size).toBe(1);
  });

  it('leave the world when they are deleted', async () => {
    const s = await boot(db);
    const hero = await createHero(s.api);
    const b = await play(s.url, hero);
    expect((await s.api.call('DELETE', `/api/characters/${hero.character.id}`, { confirmName: hero.character.name }, hero.token)).status).toBe(204);
    await expect(b.waitFor('never', () => false)).rejects.toThrow('1008 not_found');
    expect(s.world.startZone.players.size).toBe(0);
    await expect(play(s.url, hero)).rejects.toThrow('1008 not_found');
  });
});
