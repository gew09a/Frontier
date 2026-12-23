import { randomUUID } from 'node:crypto';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { MIGRATIONS_DIR, migrate, pendingMigrations, readMigrations } from '../../packages/server/src/db/migrate.ts';
import { cleanup, createDatabase, sql } from './support.ts';

async function folder(files: Record<string, string>): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'frontier-migrations-'));
  cleanup(() => rm(dir, { recursive: true }));
  for (const [name, text] of Object.entries(files)) await writeFile(join(dir, name), text);
  return dir;
}
const tables = async (url: string): Promise<string[]> =>
  (await sql<{ tablename: string }>(url, "select tablename from pg_tables where schemaname = 'public' order by 1")).map((r) => r.tablename);

describe('migration runner', () => {
  it('applies each file once, in order, and remembers it', async () => {
    const url = await createDatabase('once');
    const all = (await readMigrations()).map((m) => m.file);
    expect(all[0]).toBe('001_accounts_characters.sql');
    expect(await pendingMigrations(url)).toEqual(all);
    expect(await tables(url)).toEqual([]);
    expect(await migrate(url)).toEqual(all);
    expect(await tables(url)).toEqual(expect.arrayContaining(['accounts', 'character_items', 'characters', 'schema_migrations', 'sessions']));
    expect(await migrate(url)).toEqual([]);
    expect(await pendingMigrations(url)).toEqual([]);
  });

  it('rolls a broken file back completely, keeps the ones before it, and continues once it is fixed', async () => {
    const url = await createDatabase('broken');
    const dir = await folder({ '001_a.sql': 'create table a (id int);', '002_b.sql': 'create table b (id int); create table a (id int);', '003_c.sql': 'create table c (id int);' });
    await expect(migrate(url, { dir })).rejects.toThrow(/002_b\.sql failed and was rolled back: relation "a" already exists/);
    expect(await tables(url)).toEqual(['a', 'schema_migrations']);
    await writeFile(join(dir, '002_b.sql'), 'create table b (id int);');
    expect(await migrate(url, { dir })).toEqual(['002_b.sql', '003_c.sql']);
  });

  it('refuses files that changed after they were applied, but not because of line endings', async () => {
    const url = await createDatabase('changed');
    const dir = await folder({ '001_a.sql': 'create table a (\n  id int\n);\n' });
    await migrate(url, { dir });
    await writeFile(join(dir, '001_a.sql'), 'create table a (\r\n  id int\r\n);\r\n');
    expect(await migrate(url, { dir })).toEqual([]);
    await writeFile(join(dir, '001_a.sql'), 'create table a (id bigint);');
    await expect(migrate(url, { dir })).rejects.toThrow(/001_a\.sql was changed after it had been applied/);
    await expect(pendingMigrations(url, dir)).rejects.toThrow(/was changed/);
  });

  it('refuses a database that is newer than the build, and file names that leave the order open', async () => {
    const url = await createDatabase('newer');
    const dir = await folder({ '001_a.sql': 'select 1;', '002_future.sql': 'select 1;' });
    await migrate(url, { dir });
    await rm(join(dir, '002_future.sql'));
    await expect(migrate(url, { dir })).rejects.toThrow(/002_future\.sql, which this build does not know/);
    await expect(readMigrations(await folder({ '001_a.sql': '', '001_b.sql': '' }))).rejects.toThrow(/"001_a\.sql" and "001_b\.sql" have the same number/);
    await expect(readMigrations(await folder({ 'nodes.sql': '' }))).rejects.toThrow(/must be named like/);
  });

  it('applies what was numbered earlier and finished later, to a database that is ahead of it', async () => {
    const url = await createDatabase('gaps');
    const dir = await folder({ '001_a.sql': 'create table a (id int);', '004_d.sql': 'create table d (id int);' });
    expect(await migrate(url, { dir })).toEqual(['001_a.sql', '004_d.sql']);
    await writeFile(join(dir, '003_c.sql'), 'create table c (id int);');
    await writeFile(join(dir, '002_b.sql'), 'create table b (id int);');
    await writeFile(join(dir, '005_e.sql'), 'create table e (id int);');
    expect(await pendingMigrations(url, dir)).toEqual(['002_b.sql', '003_c.sql', '005_e.sql']);
    expect(await migrate(url, { dir })).toEqual(['002_b.sql', '003_c.sql', '005_e.sql']);
    expect(await migrate(url, { dir })).toEqual([]);
    await writeFile(join(dir, '003_c.sql'), 'create table c (id bigint);');
    await expect(migrate(url, { dir })).rejects.toThrow(/003_c\.sql was changed/);
  });

  it('gives the same tables whether the continent comes before or after what was numbered below it', async () => {
    const shape = async (url: string): Promise<unknown> => [
      await sql(url, "select table_name, column_name, data_type, is_nullable, column_default from information_schema.columns where table_schema = 'public' order by 1, 2"),
      await sql(url, "select conrelid::regclass::text as t, conname, pg_get_constraintdef(oid) as def from pg_constraint where connamespace = 'public'::regnamespace order by 1, 2"),
    ];
    const all = await readMigrations(), dir = await folder({}), first = all.filter((m) => m.version <= 9 || m.version === 13);
    for (const m of first) await writeFile(join(dir, m.file), m.sql);
    const [straight, late] = [await createDatabase('straight'), await createDatabase('late')];
    await migrate(late, { dir });
    expect(await migrate(late)).toEqual(all.filter((m) => !first.includes(m)).map((m) => m.file));
    await migrate(straight);
    expect(await shape(late)).toEqual(await shape(straight));
  });

  it('lets several servers start at the same moment', async () => {
    const url = await createDatabase('race');
    const dir = await folder({ '001_slow.sql': 'create table a (id int); select pg_sleep(0.3);', '002_b.sql': 'insert into a values (1);' });
    const runs = await Promise.all([1, 2, 3, 4].map(() => migrate(url, { dir })));
    expect(runs.map((r) => r.length).sort()).toEqual([0, 0, 0, 2]);
    expect(await sql(url, 'select * from a')).toHaveLength(1);
  });

  it('ships files that can be read the same way everywhere', async () => {
    const dir = await folder({});
    await cp(MIGRATIONS_DIR, dir, { recursive: true });
    for (const m of await readMigrations(dir)) expect(await readFile(join(dir, m.file), 'utf8')).not.toMatch(/[^\x00-\x7f]/);
  });
});

describe('schema', () => {
  let url: string, hero: string, other: string;
  beforeAll(async () => {
    url = await createDatabase('schema');
    await migrate(url);
    const [account] = await sql(url, "insert into accounts (username, username_key, password_hash) values ('Ann', 'ann', 'x') returning id");
    const add = async (name: string): Promise<string> => (await sql(url, "insert into characters (account_id, name, name_key, class_id, zone) values ($1, $2, lower($2), 'mage', 'sandbox') returning id", [account!.id, name]))[0]!.id;
    hero = await add('Ann');
    other = await add('Bea');
  });
  const item = (character: string, uid: string, slot: string, location: string, pos: number | null): Promise<unknown> =>
    sql(url, "insert into character_items (uid, character_id, base, name, slot, rarity, ilvl, req, stats, look, location, bag_pos, gear_place) values ($1, $2, 'staff', 'Staff', $3, 'rare', 3, 1, '{}', 'mainhand/staff_crude/rust', $4, $5, $6)", [uid, character, slot, location, pos, location === 'gear' ? 'mainhand' : null]);

  it('makes duplicated items impossible', async () => {
    const uid = randomUUID();
    await item(hero, uid, 'twohand', 'gear', null);
    await expect(item(hero, uid, 'twohand', 'bag', 0)).rejects.toThrow(/character_items_pkey/);
    await expect(item(other, uid, 'twohand', 'gear', null)).rejects.toThrow(/character_items_pkey/);
    await expect(item(hero, randomUUID(), 'twohand', 'gear', null)).rejects.toThrow(/one_per_gear_place/);
    await item(hero, randomUUID(), 'twohand', 'bag', 0);
    await expect(item(hero, randomUUID(), 'chest', 'bag', 0)).rejects.toThrow(/one_per_bag_place/);
    await expect(item(hero, randomUUID(), 'chest', 'bag', null)).rejects.toThrow(/check constraint/);
  });

  it('keeps nonsense out of the character row', async () => {
    for (const bad of ["x = 'NaN', z = 0, yaw = 0", 'x = 5', 'level = 51', 'xp = -1', "hp = 'Infinity'", "talents = '[]'", "action_bar = '{}'"]) {
      await expect(sql(url, `update characters set ${bad} where id = $1`, [hero]), bad).rejects.toThrow(/check constraint/);
    }
  });
});
