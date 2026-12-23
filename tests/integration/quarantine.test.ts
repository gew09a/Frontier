import { randomUUID } from 'node:crypto';
import { FRONTIER, SANDBOX } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import { boot, createDatabase, createHero, play, sleep, sql, until } from './support.ts';

/** Rows that every constraint of the database accepts and the game cannot use. They cost one item or quest, not a character and not the server. */
const BAD_QUEST = '{"id":"cull:old","name":"A quest from an older version"}';
const item = (db: string, character: string, pos: number, stats: string, base = 'charm'): Promise<{ uid: string }[]> =>
  sql(db, "insert into character_items (uid, character_id, base, name, slot, rarity, ilvl, req, stats, look, location, bag_pos) values ($1, $2, $3, 'Thing', 'trinket', 'rare', 3, 1, $4, 'trinket/jewel/gold', 'bag', $5) returning uid", [randomUUID(), character, base, stats, pos]);

describe('rows that make no sense', () => {
  it('are put away when a character enters, who plays on with everything else, and so does everybody', async () => {
    const db = await createDatabase('quarantine');
    const s = await boot(db, { zones: [SANDBOX, FRONTIER] });
    const good = await play(s.url, await createHero(s.api));
    const hero = await createHero(s.api), id = hero.character.id;
    await sql(db, "insert into character_quests (character_id, quest_id, status, def, progress, accepted_at) values ($1, 'cull:old', 'active', $2, 0, now())", [id, BAD_QUEST]);
    const [first] = await item(db, id, 0, '{"power": 3}');
    await item(db, id, 1, '{"power": "lots"}');
    await item(db, id, 2, '{"hp": 5}', 'lightsaber');
    const [last] = await item(db, id, 3, '{"hp": 7}');

    const b = await play(s.url, hero);
    const bag = () => b.messages.flatMap((m) => (m.t === 'welcome' || m.t === 'inv' ? [m.inv.bag.map((i) => i.uid)] : [])).at(-1);
    expect(bag()).toEqual([first!.uid, last!.uid]);
    const tick = s.world.tick;
    await sleep(1000);
    // Both hear from the server as always, and no tick has failed.
    expect(s.world.tick - tick).toBeGreaterThan(15);
    expect(good.closed).toBeNull();
    expect(s.logs.filter((l) => /failed/.test(l))).toEqual([]);
    expect(await fetch(`${s.http}/api/health`).then((r) => r.status)).toBe(200);

    // Nothing is lost: it can be repaired and put back. And the log says whose it was.
    const away = await sql(db, 'select source, character_id, row, problem from quarantine order by id');
    expect(away.map((q) => [q.source, q.character_id, q.row.uid ?? q.row.quest_id, q.problem])).toEqual([
      ['character_items', id, expect.any(String), expect.stringContaining('stats.power')], ['character_items', id, expect.any(String), expect.stringContaining('no such item')], ['character_quests', id, 'cull:old', expect.any(String)],
    ]);
    expect(away[2]!.row.def).toEqual(JSON.parse(BAD_QUEST));
    expect(s.logs.filter((l) => l.startsWith('quarantined') && l.includes(id))).toHaveLength(3);

    // The gaps they leave in the bag do not get in the way of the next save.
    b.send({ t: 'equip', uid: last!.uid });
    await until('the bag to be stored', async () => (await sql(db, 'select location, bag_pos from character_items where character_id = $1 order by location', [id])).map((r) => `${r.location} ${r.bag_pos}`).join() === 'bag 0,gear null');
    expect(s.logs.filter((l) => /refused/.test(l))).toEqual([]);
  });

  it('are put away at the start as well, when they belong to the world', async () => {
    const db = await createDatabase('quarantineworld');
    await (await boot(db, { zones: [SANDBOX, FRONTIER] })).close();
    await sql(db, "insert into sieges (id, node, from_node, stage, meter, intensity, days, boss_spawned, boss_killed, declared_by, started_day) values ('s1', 'dawnhold', 'broken_spire', 'skirmish', 0, 1, 2, false, false, 'dev', 0)");
    await sql(db, `insert into siege_quests (id, siege_id, source, def, open) values ('s1:q1', 's1', 'dm', '{"id":"s1:q1","siegeId":"s1"}', true)`);
    await sql(db, `insert into world_modifiers (id, node, kind, payload, until_day) values ('loot:dawnhold', 'dawnhold', 'loot', '{"rarityBonus":[1]}', 100)`);
    const s = await boot(db, { zones: [SANDBOX, FRONTIER] });
    await play(s.url, await createHero(s.api));
    await sleep(600);
    expect(s.logs.filter((l) => /failed/.test(l))).toEqual([]);
    expect(s.world.living!.war.sieges.map((x) => x.record.id)).toEqual(['s1']);
    expect((await sql(db, 'select source, character_id from quarantine order by source'))).toEqual([{ source: 'siege_quests', character_id: null }, { source: 'world_modifiers', character_id: null }]);
  });
});
