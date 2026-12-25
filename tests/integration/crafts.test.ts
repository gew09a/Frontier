import { randomUUID } from 'node:crypto';
import { cp, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { rollItem } from '@frontier/shared';
import { NO_CRAFTS, madeItem, materialOf, patternOf, type CraftState } from '@frontier/shared/crafts';
import { describe, expect, it } from 'vitest';
import { createCharacterStore } from '../../packages/server/src/db/characters.ts';
import { openDatabase } from '../../packages/server/src/db/database.ts';
import { MIGRATIONS_DIR, migrate } from '../../packages/server/src/db/migrate.ts';
import { diffItems } from '../../packages/server/src/db/state.ts';
import { cleanup, createDatabase, sql } from './support.ts';

/** A database as it was before anybody could make anything, with people in it, brought up to date by the real migration. */
describe('what is saved of making things', () => {
  it('old characters lose nothing, and what somebody makes and learns comes back as it was', async () => {
    const url = await createDatabase('crafts'), dir = await mkdtemp(join(tmpdir(), 'frontier-015-'));
    cleanup(() => rm(dir, { recursive: true, force: true }));
    for (const f of (await readdir(MIGRATIONS_DIR)).filter((n) => /^0(0\d|1[0-5])_/.test(n))) await cp(join(MIGRATIONS_DIR, f), join(dir, f));
    await migrate(url, { dir });
    const account = (await sql<{ id: string }>(url, "insert into accounts (username, username_key, password_hash) values ('Old', 'old', 'x') returning id"))[0]!.id;
    const id = (await sql<{ id: string }>(url, "insert into characters (account_id, name, name_key, class_id, level, zone, goods, coins) values ($1, 'Hild', 'hild', 'warrior', 8, 'briarvale', '{\"ore\": 7, \"pelt\": 3}', 55) returning id", [account]))[0]!.id;
    const sword = rollItem('sword', 7, 'rare', () => 0.4, randomUUID());
    await sql(url, "insert into character_items (character_id, uid, base, name, slot, rarity, ilvl, req, stats, look, bind, bound, location, bag_pos, gear_place) values ($1, $2, 'sword', $3, 'mainhand', 'rare', 7, 3, $4, $5, 'equip', true, 'gear', null, 'mainhand')", [id, sword.uid, sword.name, JSON.stringify(sword.stats), sword.look]);
    expect((await migrate(url)).at(0)).toMatch(/^016_/);

    const logs: string[] = [], db = openDatabase({ url, log: (l) => logs.push(l) }); cleanup(() => db.close());
    const store = createCharacterStore(db, (l) => logs.push(l)), old = (await store.open(account, id))!;
    expect(old.state).toMatchObject({ level: 8, crafts: NO_CRAFTS, inv: { coins: 55, goods: { ore: 7, pelt: 3 } } });
    expect(old.state.inv.gear.mainhand).toMatchObject({ uid: sword.uid, name: sword.name, stats: sword.stats, bound: true }); expect(old.state.inv.gear.mainhand!.made).toBeUndefined();

    const made = madeItem(patternOf('smith:mail_head')!, materialOf('candle_iron')!, 'anvil', 7, 'Hild', randomUUID()), crafts: CraftState = { trades: { smith: 71, weaver: 3 }, now: ['smith'], made: ['smith:mail_head/candle_iron'], taken: { 'briarvale:bloom_3': Date.now() + 60_000 } };
    const inv = { ...old.state.inv, bag: [made], goods: { ...old.state.inv.goods, candle_iron: 212 } };
    expect(await store.save({ id, lease: old.lease, version: old.version + 1, state: { ...old.state, inv, crafts }, items: diffItems({ inv: old.state.inv, bank: old.state.bank }, { inv, bank: old.state.bank }), quests: { remove: [], put: [] }, tales: { remove: [], put: [] }, claims: [] })).toBe(true);
    const again = (await store.open(account, id))!;
    expect(again.state.crafts).toEqual(crafts); expect(again.state.inv.bag).toEqual([made]); expect(again.state.inv.goods).toEqual({ ore: 7, pelt: 3, candle_iron: 212 });
    expect(diffItems({ inv, bank: [] }, { inv: again.state.inv, bank: [] })).toEqual({ remove: [], put: [] });

    // Rubbish in the column is forgotten and does not keep anybody out; a thing with a broken label goes to quarantine, as every broken thing does.
    await sql(url, "update characters set crafts = '{\"trades\": {\"smith\": -4, \"king\": 9}, \"now\": [\"king\"], \"made\": 5}' where id = $1", [id]);
    await sql(url, "update character_items set made = '{\"by\": 5}' where uid = $1", [made.uid]);
    const worse = (await store.open(account, id))!;
    expect(worse.state.crafts).toEqual(NO_CRAFTS); expect(worse.state.inv.bag).toEqual([]); expect(logs.join()).toMatch(/quarantined character_items/);
    await expect(sql(url, "update characters set crafts = '[]' where id = $1", [id])).rejects.toThrow();
  });
});
