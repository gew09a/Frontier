import { spawnSync } from 'node:child_process';
import { expect, it } from 'vitest';
import { boot, createDatabase, createHero, play, root, sql } from './support.ts';

/** The copy that is made inside the database before something large goes online (scripts/keep-copy.mjs). */
const keep = (db: string, args: string[], env: Record<string, string> = {}): { code: number | null; out: string } => { const r = spawnSync(process.execPath, ['scripts/keep-copy.mjs', ...args], { cwd: root, env: { ...process.env, DATABASE_URL: db, ...env }, encoding: 'utf8' }); return { code: r.status, out: r.stdout + r.stderr }; };
/** Every row of every table of a schema, in an order that does not depend on how it got there. */
async function all(db: string, schema: string): Promise<Record<string, string[]>> {
  const out: Record<string, string[]> = {}; for (const { name } of await sql<{ name: string }>(db, `select table_name as name from information_schema.tables where table_schema = $1 and table_type = 'BASE TABLE'`, [schema])) out[name] = (await sql<{ t: string }>(db, `select t::text from "${schema}"."${name}" t`)).map((r) => r.t).sort(); return out;
}
const tiesOf = (db: string) => sql(db, `select conrelid::regclass::text as at, conname as name, pg_get_constraintdef(oid) as def, convalidated as ok from pg_constraint where contype = 'f' order by 1, 2`);

it('keeps the whole of the first world once, and gives it back as it was', async () => {
  const db = await createDatabase('keepcopy'), server = await boot(db), hero = await createHero(server.api); const bot = await play(server.url, hero); bot.close(); await server.close();
  const before = await all(db, 'public'), ties = await tiesOf(db); expect(ties.length).toBeGreaterThan(5); expect(before.characters).toHaveLength(1); expect(Object.keys(before).length).toBeGreaterThan(15);
  expect(keep(db, ['keep', 'one'])).toMatchObject({ code: 0, out: expect.stringContaining('tables') }); expect(await all(db, 'kept_one')).toEqual(before);

  // Somebody plays on, somebody new comes, the old one is deleted.
  const later = await boot(db); await createHero(later.api); await sql(db, 'update characters set level = 9, deleted_at = now() where id = $1', [hero.character.id]); await later.close(); expect(await all(db, 'public')).not.toEqual(before);
  expect(keep(db, ['keep', 'one']).out).toContain('is there already'); expect(await all(db, 'kept_one')).toEqual(before);

  expect(keep(db, ['back', 'one']).code).toBe(1); expect(keep(db, ['back', 'one', '--yes'])).toMatchObject({ code: 0, out: expect.stringContaining('are as they were') }); expect(await all(db, 'public')).toEqual(before); expect(await tiesOf(db)).toEqual(ties);
  // And it can be played: everything still hangs together, and nobody gets the number of somebody else.
  const again = await boot(db), back = await play(again.url, hero); back.close(); await createHero(again.api); await again.close();
  expect(keep(db, ['look']).out).toMatch(/kept_one: \d+ tables\. .*characters 1/); expect(keep(db, ['drop', 'one', '--yes']).code).toBe(0); expect(keep(db, ['look']).out).toContain('no copy');
}, 120_000);

it('makes none where it would not fit, and stops a deploy there', async () => {
  const db = await createDatabase('keepfull'), server = await boot(db); await server.close();
  expect(keep(db, ['keep', 'big'], { KEEP_COPY_MOST_MB: '1' })).toMatchObject({ code: 1, out: expect.stringContaining('a copy is only made up to 1') }); expect(keep(db, ['look']).out).toContain('no copy'); expect(keep(db, ['keep', 'Bad Name']).code).toBe(1);
});
