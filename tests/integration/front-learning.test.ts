import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { cp, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { cleanup, createDatabase, sql } from './support.ts';

/** Somebody from the days of ranks, brought up to date by the real migration, read, told and saved by the real code. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });

describe('somebody from before one learned things one by one', () => {
  it('keeps what he knows of weapons and marks, has no deeds any more, and is still to be told how it goes', async () => {
    const [{ MIGRATIONS_DIR, migrate }, { makeSchema, worldUrl }, { openDatabase }, { readFrontPerson, writeFrontPerson }] = await Promise.all([import('../../packages/server/src/db/migrate.ts'), import('../../packages/server/src/db/worldSchema.ts'), import('../../packages/server/src/db/database.ts'), import('../../packages/server/src/db/frontline.ts')]);
    const plain = await createDatabase('frontlearning'), url = worldUrl(plain)!, dir = await mkdtemp(join(tmpdir(), 'frontier-504-'));
    cleanup(() => rm(dir, { recursive: true, force: true }));
    for (const from of [MIGRATIONS_DIR, join(MIGRATIONS_DIR, 'frontline')]) for (const f of (await readdir(from)).filter((n) => n.endsWith('.sql') && Number(n.slice(0, 3)) <= 504)) await cp(join(from, f), join(dir, f));
    execFileSync(process.execPath, ['--import', 'tsx', 'packages/server/src/db/migrateCli.ts'], { env: { ...process.env, WORLD: '', DATABASE_URL: plain }, stdio: 'pipe' });
    await makeSchema(url); await migrate(url, { dir });

    const account = randomUUID(), old = randomUUID();
    await sql(plain, "insert into public.accounts (id, username, username_key, password_hash) values ($1, 'before', 'before', 'x')", [account]);
    await sql(url, "insert into characters (id, account_id, name, name_key, class_id, level, xp, zone, crafts) values ($1, $2, 'Halda', 'halda', 'warrior', 14, 2310, 'continent', $3)", [old, account, JSON.stringify({ now: ['smith'], trades: { smith: 90 }, made: ['smith:ring/strand_iron'], taken: {} })]);
    await sql(url, 'insert into front_people (character_id, deeds, mastery) values ($1, 2310, $2)', [old, JSON.stringify({ shield: 5000, 'mark:spill': 1, 'kept:strand_iron': 4 })]);

    expect(await migrate(url)).toContain('505_learning.sql');
    expect((await sql(url, 'select xp, crafts from characters'))[0]).toEqual({ xp: 0, crafts: { now: ['smith'], made: ['smith:ring/strand_iron'], taken: {} } });
    const db = openDatabase({ url, log: () => {} }); cleanup(() => db.close());
    const him = await db.tx((q) => readFrontPerson(q, old));
    expect(him).toEqual({ front: { did: {}, learned: null, mastery: { shield: 5000, 'mark:spill': 1 } }, kept: { strand_iron: 4 } });
    // Once he has been told he is like everybody else, and stays so.
    const now = { did: { hall: 1, 'hall:tally': 1 }, learned: ['put_down'], mastery: him.front.mastery };
    await db.tx((q) => writeFrontPerson(q, old, now, { strand_iron: 4 }));
    expect(await db.tx((q) => readFrontPerson(q, old))).toEqual({ front: now, kept: { strand_iron: 4 } });
    // And whoever has never been here begins with nothing done and nothing to be told.
    expect((await db.tx((q) => readFrontPerson(q, randomUUID()))).front).toEqual({ did: {}, learned: [], mastery: {} });
  }, 120_000);
});
