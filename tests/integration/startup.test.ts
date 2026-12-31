import { describe, expect, it } from 'vitest';
import { migrate } from '../../packages/server/src/db/migrate.ts';
import { createDatabase, ready, spawnServer, sql } from './support.ts';

/** The one line a person sees, and that the process really ends with a failure. */
async function refusal(env: Record<string, string>, args: string[] = []): Promise<string> {
  const child = spawnServer(env, args);
  const { code } = await child.exited;
  expect(code, child.output()).toBe(1);
  const lines = child.output().trim().split('\n');
  expect(lines, child.output()).toHaveLength(1);
  return lines[0]!;
}

/** Every case starts whole server processes, which takes seconds each on a busy machine. */
describe('the server refuses to start when it could not save', { timeout: 90_000 }, () => {
  it('without a database configured', async () => {
    expect(await refusal({})).toMatch(/refusing to start: DATABASE_URL is not set/);
    expect(await refusal({ NODE_ENV: 'production' })).toMatch(/refusing to start: DATABASE_URL is not set/);
  });

  it('with a database that is not there, does not exist, or does not know us, without printing the password', async () => {
    const url = await createDatabase('startup');
    const line = await refusal({ DATABASE_URL: 'postgres://frontier:s3cret@127.0.0.1:1/frontier' });
    expect(line).toBe('[server] refusing to start: cannot reach the database at 127.0.0.1:1/frontier: connect ECONNREFUSED 127.0.0.1:1');
    expect(await refusal({ DATABASE_URL: `${url}_nope` })).toMatch(/cannot reach the database at .*does not exist/);
    const wrong = new URL(url);
    wrong.password = 's3cret';
    const denied = await refusal({ DATABASE_URL: wrong.href });
    expect(denied).toMatch(/password authentication failed/);
    expect(denied).not.toContain('s3cret');
    // Not reachable by any name either: "localhost" may be two addresses that fail together.
    expect(await refusal({ DATABASE_URL: 'postgres://frontier:s3cret@localhost:1/frontier' })).toMatch(/localhost:1\/frontier: connect ECONNREFUSED/);
  });

  it('with an outdated schema in production, unless told to migrate; in development it just migrates', async () => {
    const url = await createDatabase('outdated');
    const env = { DATABASE_URL: url, NODE_ENV: 'production', HOST: '127.0.0.1' };
    expect(await refusal(env)).toMatch(/is not up to date \(missing 001_accounts_characters\.sql.*npm run db:migrate/);
    expect(await sql(url, "select to_regclass('accounts') as t")).toEqual([{ t: null }]);
    const told = spawnServer({ ...env, AUTO_MIGRATE: '1' });
    const { api } = await ready(told);
    // Production has no dev commands and is strict about logins by default.
    expect((await api.call('GET', '/api/config')).body).toEqual({ ephemeral: false, dev: false, startZone: 'frontier', old: true });
    told.process.kill('SIGKILL');
    await told.exited;
    // Up to date now, so no permission is needed.
    await ready(spawnServer(env));

    await ready(spawnServer({ DATABASE_URL: await createDatabase('dev') }));
    const tampered = await createDatabase('tampered');
    await migrate(tampered);
    await sql(tampered, "update schema_migrations set checksum = 'x' where version = 1");
    expect(await refusal({ DATABASE_URL: tampered })).toMatch(/was changed after it had been applied/);
  });

  it('as a sandbox, in production or where saving is the point', async () => {
    expect(await refusal({ NODE_ENV: 'production', REQUIRE_PERSISTENCE: '' }, ['--ephemeral'])).toMatch(/--ephemeral is refused when NODE_ENV=production/);
    expect(await refusal({}, ['--ephemeral'])).toMatch(/--ephemeral is refused because REQUIRE_PERSISTENCE is on/);
  });
});
