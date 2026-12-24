import { BRIARVALE, FRONTIER, LESSONS, PEOPLE, SANDBOX, STARTING_ABILITIES, untaughtKnown } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import type { PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import type { StartOptions } from '../../packages/server/src/server.ts';
import { changePurse } from '../../packages/server/src/world/purse.ts';
import { boot, createDatabase, createHero, play, sql, until, type Hero, type TestServer } from './support.ts';

let db: string;
beforeAll(async () => { db = await createDatabase('vale'); });

const VALE: StartOptions = { zones: [SANDBOX, FRONTIER, BRIARVALE], startZone: 'briarvale', lingerMs: 0 };
const entity = (s: TestServer, h: Hero): PlayerEntity => [...s.world.zones.values()].flatMap((z) => [...z.players.values()]).find((e) => e.characterId === h.character.id)!;
const rows = (h: Hero): Promise<any[]> => sql(db, 'select tale_id, status, parts from character_tales where character_id = $1 order by tale_id', [h.character.id]);
const row = async (h: Hero): Promise<any> => (await sql(db, 'select * from characters where id = $1', [h.character.id]))[0];

describe('Briarvale is saved', () => {
  it('begins there, and brings back quests, coins, goods, lessons and places', async () => {
    const s = await boot(db, VALE);
    const hero = await createHero(s.api, 'mage');
    let b = await play(s.url, hero);
    expect(b.messages.find((m) => m.t === 'welcome')).toMatchObject({ t: 'welcome', zone: 'briarvale', self: { known: Object.fromEntries(STARTING_ABILITIES.mage.map((a) => [a, 1])) }, inv: { coins: 0, goods: {} } });
    let p = entity(s, hero);
    const stand = (who: keyof typeof PEOPLE): void => b.send({ t: 'dev', cmd: { k: 'teleport', x: PEOPLE[who].x + 1, z: PEOPLE[who].z + 1 } });
    stand('alda');
    b.send({ t: 'quest', action: 'accept', questId: 'tale:welcome' });
    await b.waitFor('a quest', () => p.tales.active.length === 1);
    // A quest taken is saved at once, not with the next round.
    await until('it to be stored', async () => (await rows(hero)).length === 1);
    stand('hobb');
    b.send({ t: 'quest', action: 'turnin', questId: 'tale:welcome' });
    b.send({ t: 'quest', action: 'accept', questId: 'tale:lesson' });
    b.send({ t: 'dev', cmd: { k: 'tale', id: 'tale:boars', state: 'active' } });
    await b.waitFor('the next ones', () => p.tales.active.some((t) => t.id === 'tale:boars'));
    p.tales = { ...p.tales, active: p.tales.active.map((t) => (t.id === 'tale:boars' ? { ...t, parts: [5] } : t)) };
    const lesson = LESSONS.mage[0]!;
    b.send({ t: 'dev', cmd: { k: 'level', level: lesson.level } });
    b.send({ t: 'dev', cmd: { k: 'coins', amount: 5000 } });
    b.send({ t: 'dev', cmd: { k: 'giveGood', id: 'bread', n: 7 } });
    stand('quillon');
    await b.waitFor('bread', () => p.inv.goods.bread === 7);
    const teacher = [...s.world.zones.get('briarvale')!.npcs.values()].find((e) => e.person?.id === 'quillon')!;
    b.send({ t: 'service', npc: teacher.id, what: 'train' });
    b.send({ t: 'train', abil: lesson.abil });
    await b.waitFor('a lesson', () => p.self.known[lesson.abil] === lesson.rank);
    b.send({ t: 'dev', cmd: { k: 'teleport', x: 0, z: -40 } });
    await b.waitFor('somewhere new', () => p.seen.length > 1);
    const before = { tales: p.tales, coins: p.inv.coins, goods: p.inv.goods, skills: p.skills, seen: [...p.seen].sort() };
    expect(before.coins).toBeGreaterThan(5000 - lesson.cost - 1);
    await b.close();
    await until('the last save', () => s.world.zones.get('briarvale')!.players.size === 0);

    b = await play(s.url, hero);
    p = entity(s, hero);
    expect({ tales: { active: [...p.tales.active].sort((x, y) => x.id.localeCompare(y.id)), done: [...p.tales.done].sort() }, coins: p.inv.coins, goods: p.inv.goods, skills: p.skills, seen: [...p.seen].sort() })
      .toEqual({ ...before, tales: { active: [...before.tales.active].sort((x, y) => x.id.localeCompare(y.id)), done: [...before.tales.done].sort() } });
    await b.waitFor('to be told', () => b.messages.some((m) => m.t === 'tales' && m.log.length === before.tales.active.length) && b.messages.some((m) => m.t === 'places'));
    expect((await rows(hero)).filter((r) => r.status === 'done')).toHaveLength(before.tales.done.length);
  });

  it('takes old characters as they are: everything of their level known, no coins, in the zone they were in', async () => {
    const s = await boot(db, VALE);
    const hero = await createHero(s.api, 'ranger');
    // As migration 007 leaves them.
    await sql(db, "update characters set zone = 'frontier', x = 0, z = 0, yaw = 0, hp = 50, resource = 50, level = 9, skills = null, seen = '{}' where id = $1", [hero.character.id]);
    const b = await play(s.url, hero);
    expect(b.messages.find((m) => m.t === 'welcome')).toMatchObject({ t: 'welcome', zone: 'frontier', self: { known: untaughtKnown('ranger', 9) } });
    const p = entity(s, hero);
    expect(p.skills).toBeNull();
    b.send({ t: 'dev', cmd: { k: 'level', level: 10 } });
    await b.waitFor('level 10', () => p.level === 10);
    expect(p.self.known).toEqual(untaughtKnown('ranger', 10));
  });

  it('gives those who paid for a lesson that is no longer taught the one that took its place', async () => {
    const s = await boot(db, VALE);
    const mage = await createHero(s.api, 'mage'), warrior = await createHero(s.api, 'warrior');
    await sql(db, "update characters set level = 5, skills = '{\"firebolt\": 2, \"arcane_mend\": 1, \"renewing_light\": 2, \"group_mend\": 1}' where id = $1", [mage.character.id]);
    await sql(db, "update characters set level = 5, skills = '{\"shield_slam\": 1, \"cleave\": 1, \"taunt\": 1}' where id = $1", [warrior.character.id]);
    const m = await play(s.url, mage), w = await play(s.url, warrior);
    expect(entity(s, mage).skills).toEqual({ firebolt: 2, arcane_blast: 1, blink: 1, meteor: 1 });
    // Nobody has to buy what everybody is born with.
    expect(entity(s, warrior).skills).toEqual({ savage_strike: 1, shield_slam: 1, cleave: 1, taunt: 1 });
    await m.close(); await w.close();
  });

  it('drops what the game no longer knows, and never coins below nothing', async () => {
    const s = await boot(db, VALE);
    const hero = await createHero(s.api, 'warrior');
    await sql(db, "update characters set coins = 40, goods = '{\"bread\": 2, \"unobtainium\": 9, \"potion\": -4}', skills = '{\"cleave\": 9, \"charge\": 1, \"fly\": 1}', seen = '{larkwell,atlantis}' where id = $1", [hero.character.id]);
    await sql(db, "insert into character_tales values ($1, 'tale:gone', 'done', null), ($1, 'tale:boars', 'active', '{3,1}')", [hero.character.id]);
    const b = await play(s.url, hero);
    const p = entity(s, hero);
    expect(p.inv).toMatchObject({ coins: 40, goods: { bread: 2 } });
    expect(Object.keys(p.skills!)).not.toContain('fly');
    expect(p.seen).toEqual(['larkwell']);
    expect(p.tales).toEqual({ done: [], active: [{ id: 'tale:boars', parts: [0] }] });
    p.inv = changePurse(p.inv, -90);
    await b.close();
    await until('the last save', async () => (await row(hero)).coins === 0);
    await expect(sql(db, 'update characters set coins = -1 where id = $1', [hero.character.id])).rejects.toThrow(/check/);
  });

  it('travels to Dawnhold by coach, and back', async () => {
    const s = await boot(db, VALE);
    const hero = await createHero(s.api, 'warrior');
    const b = await play(s.url, hero);
    const vale = s.world.zones.get('briarvale')!, frontier = s.world.zones.get('frontier')!, p = entity(s, hero);
    const bram = [...vale.npcs.values()].find((e) => e.person?.coach)!;
    b.send({ t: 'dev', cmd: { k: 'teleport', x: bram.move.x + 1, z: bram.move.z + 1 } });
    b.send({ t: 'service', npc: bram.id, what: 'travel' });
    await b.waitFor('Dawnhold', () => frontier.players.has(p.id));
    const edda = [...frontier.npcs.values()].find((e) => e.to?.zone === 'briarvale')!;
    b.send({ t: 'dev', cmd: { k: 'teleport', x: edda.move.x + 1, z: edda.move.z + 1 } });
    b.send({ t: 'interact', id: edda.id });
    await b.waitFor('Briarvale', () => vale.players.has(p.id));
    expect(Math.hypot(p.move.x - bram.move.x, p.move.z - bram.move.z)).toBeLessThan(12);
  });
});
