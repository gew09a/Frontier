import { randomUUID } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { cleanup, createDatabase, sql } from './support.ts';

/** What is marked on a thing, what somebody knows of marks, and when he last had his share, in a real database. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
describe('marks in the database', () => {
  it('stay on the thing, come off it, and what is known of them is known the next day', async () => {
    const { worldUrl, makeSchema } = await import('../../packages/server/src/db/worldSchema.ts'), { migrate } = await import('../../packages/server/src/db/migrate.ts'), { openDatabase } = await import('../../packages/server/src/db/database.ts'), { createCharacterStore } = await import('../../packages/server/src/db/characters.ts'), { diffItems } = await import('../../packages/server/src/db/state.ts'), { rollItem } = await import('@frontier/shared'), { loreKey, shareKey, withMark, withoutMark } = await import('@frontier/shared/frontline');
    const plain = await createDatabase('frontmarks'), url = worldUrl(plain)!, { execFileSync } = await import('node:child_process');
    execFileSync(process.execPath, ['--import', 'tsx', 'packages/server/src/db/migrateCli.ts'], { env: { ...process.env, WORLD: '', DATABASE_URL: plain }, stdio: 'pipe' });
    await makeSchema(url); await migrate(url);
    const logs: string[] = [], db = openDatabase({ url, log: (l) => logs.push(l) }); cleanup(() => db.close());
    const account = (await sql<{ id: string }>(url, "insert into accounts (username, username_key, password_hash) values ('marks', 'marks', 'x') returning id"))[0]!.id, id = (await sql<{ id: string }>(url, "insert into characters (account_id, name, name_key, class_id, zone) values ($1, 'Hale', 'hale', 'warrior', 'continent') returning id", [account]))[0]!.id;
    const store = createCharacterStore(db, (l) => logs.push(l));
    let had = (await store.open(account, id))!;
    const save = async (bag: readonly ReturnType<typeof rollItem>[], more: object = {}, goods: Record<string, number> = {}, kept?: Record<string, number>): Promise<void> => {
      const { kept: _, ...was } = had.state.inv, inv = { ...was, bag: [...bag], goods, ...(kept ? { kept } : {}) };
      expect(await store.save({ id, lease: had.lease, version: had.version + 1, state: { ...had.state, inv, ...more }, items: diffItems({ inv: had.state.inv, bank: had.state.bank }, { inv, bank: had.state.bank }), quests: { remove: [], put: [] }, tales: { remove: [], put: [] }, claims: [] })).toBe(true);
      had = (await store.open(account, id))!;
    };
    const plainOne = rollItem('sword', 15, 'rare', () => 0.4, randomUUID()), made = { ...rollItem('plate', 16, 'rare', () => 0.6, randomUUID()), made: { by: 'Hale', of: 'gate_iron', cut: 'quarry' as never }, worn: 5000 };
    await save([withMark(plainOne, 'spill'), withMark(made, 'give_back')], { front: { did: { old: 2, 'old:front:old_slagtooth': 1 }, learned: ['put_down'], mastery: { greataxe: 1234, [loreKey('spill')]: 2, [shareKey('shore.1')]: 1_798_500_000_000 } } });
    expect(had.state.inv.bag).toEqual([withMark(plainOne, 'spill'), withMark(made, 'give_back')]);
    expect(had.state.front).toEqual({ did: { old: 2, 'old:front:old_slagtooth': 1 }, learned: ['put_down'], mastery: { greataxe: 1234, 'mark:spill': 2, 'share:shore.1': 1_798_500_000_000 } });
    // Only the mark has changed: that alone is worth a write.
    await save([withoutMark(withMark(plainOne, 'spill')), withMark(made, 'last_candle')]);
    expect(had.state.inv.bag).toEqual([plainOne, withMark(made, 'last_candle')]);
    // What came out of a share is still his to use and not to give away the next day, and no longer when it is gone.
    await save([plainOne], {}, { strand_iron: 9, grass_hide: 4 }, { strand_iron: 4 });
    expect([had.state.inv.goods, had.state.inv.kept, had.state.front!.mastery]).toEqual([{ strand_iron: 9, grass_hide: 4 }, { strand_iron: 4 }, { greataxe: 1234, 'mark:spill': 2, 'share:shore.1': 1_798_500_000_000 }]);
    await save([plainOne, withMark(made, 'last_candle')], {}, { grass_hide: 4 }); expect(had.state.inv.kept).toBeUndefined();
    // A mark nobody knows any more does not cost anybody the thing it is on.
    await sql(url, "update character_items set made = '{\"mark\": \"of_a_land_that_is_gone\"}' where uid = $1", [plainOne.uid]);
    had = (await store.open(account, id))!; expect(had.state.inv.bag.length).toBe(2); expect(logs.join()).not.toMatch(/quarantined/);
  }, 120_000);
});
