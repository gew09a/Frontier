import { describe, expect, it, vi } from 'vitest';
import { cleanup, createDatabase, sql } from './support.ts';

/** What somebody has taken out of an ancient cache, in a real database. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
describe('an ancient cache in the database', () => {
  it('an emptied cache is written down for whoever has emptied it, once a week, and one who is gone holds nothing up', async () => {
    const { worldUrl, makeSchema } = await import('../../packages/server/src/db/worldSchema.ts'), { migrate } = await import('../../packages/server/src/db/migrate.ts'), { openDatabase } = await import('../../packages/server/src/db/database.ts'), { readFront, writeFront } = await import('../../packages/server/src/db/frontline.ts'), { FRONT_PLAN, newWar, weekOf } = await import('@frontier/shared/frontline'), { changeOf } = await import('../../packages/server/src/world/frontline/war/save.ts');
    const plain = await createDatabase('frontcache'), url = worldUrl(plain)!, { execFileSync } = await import('node:child_process');
    execFileSync(process.execPath, ['--import', 'tsx', 'packages/server/src/db/migrateCli.ts'], { env: { ...process.env, WORLD: '', DATABASE_URL: plain }, stdio: 'pipe' });
    await makeSchema(url); await migrate(url);
    const db = openDatabase({ url, log: () => {} }); cleanup(() => db.close());
    const [who] = await sql<{ id: string }>(url, "with a as (insert into accounts (username, username_key, password_hash) values ('cache', 'cache', 'x') returning id) insert into characters (account_id, name, name_key, class_id, zone) select id, 'Orla', 'orla', 'ranger', 'continent' from a returning id"), week = weekOf(Date.now()), war = newWar(FRONT_PLAN, 5);
    const gone = '00000000-0000-4000-8000-000000000000', write = (w: number): Promise<void> => db.tx((q) => writeFront(q, { ...changeOf(war, null, []), caches: [{ character: who!.id, place: 'w_cache', week: w }, { character: gone, place: 'w_cache', week: w }] }));
    await write(week - 1); await write(week); const saved = (await db.tx((q) => readFront(q, () => {})))!;
    expect(saved.caches).toEqual([{ character: who!.id, place: 'w_cache', week }]);
  }, 120_000);
});
