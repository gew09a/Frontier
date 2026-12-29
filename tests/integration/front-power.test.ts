import { describe, expect, it, vi } from 'vitest';
import { cleanup, createDatabase, sql } from './support.ts';

/** Power goes by tenths of a strength, and a database that wants whole numbers would refuse to save anybody. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
describe('power in the database', () => {
  it('is kept to the tenth, for the start screen and for whoever sends feedback', async () => {
    const { worldUrl, makeSchema } = await import('../../packages/server/src/db/worldSchema.ts'), { migrate } = await import('../../packages/server/src/db/migrate.ts'), { openDatabase } = await import('../../packages/server/src/db/database.ts'), { createCharacterStore } = await import('../../packages/server/src/db/characters.ts');
    const plain = await createDatabase('frontpower'), url = worldUrl(plain)!, { execFileSync } = await import('node:child_process');
    execFileSync(process.execPath, ['--import', 'tsx', 'packages/server/src/db/migrateCli.ts'], { env: { ...process.env, WORLD: '', DATABASE_URL: plain }, stdio: 'pipe' });
    await makeSchema(url); await migrate(url);
    const db = openDatabase({ url, log: () => {} }); cleanup(() => db.close());
    const account = (await sql<{ id: string }>(url, "insert into accounts (username, username_key, password_hash) values ('power', 'power', 'x') returning id"))[0]!.id, id = (await sql<{ id: string }>(url, "insert into characters (account_id, name, name_key, class_id, zone) values ($1, 'Hale', 'hale', 'mage', 'continent') returning id", [account]))[0]!.id;
    const store = createCharacterStore(db, () => {}), had = (await store.open(account, id))!;
    expect(await store.save({ id, lease: had.lease, version: had.version + 1, state: { ...had.state, level: 12.3 }, items: { remove: [], put: [] }, quests: { remove: [], put: [] }, tales: { remove: [], put: [] }, claims: [] })).toBe(true);
    await sql(url, "insert into feedback (account_id, character_id, kind, name, level, class_id, text) values ($1, $2, 'idea', 'Hale', 12.3, 'mage', 'more iron')", [account, id]);
    expect((await store.open(account, id))!.state.level).toBe(12.3);
    expect((await sql<{ level: number }>(url, 'select level from characters where id = $1', [id]))[0]!.level).toBe(12.3);
    // The old world keeps whole ones.
    expect((await sql<{ data_type: string }>(plain, "select data_type from information_schema.columns where table_schema = 'public' and table_name = 'characters' and column_name = 'level'"))[0]!.data_type).toBe('integer');
  }, 120_000);
});
