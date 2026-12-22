import { performance } from 'node:perf_hooks';
import { beforeAll, describe, expect, it } from 'vitest';
import { hashPassword, needsRehash, verifyPassword } from '../../packages/server/src/auth/password.ts';
import { BOT_PASSWORD } from '../bots/client.ts';
import { boot, createDatabase, createHero, play, sleep, sql } from './support.ts';

let db: string;
beforeAll(async () => { db = await createDatabase('accounts'); });

const code = (a: { status: number; body: any }): string => `${a.status} ${a.body?.error?.code}`;

describe('registering and logging in', () => {
  it('creates an account once per name, whatever the case', async () => {
    const { api } = await boot(db);
    expect(await api.call('GET', '/api/config')).toMatchObject({ status: 200, body: { ephemeral: false, dev: true } });
    const made = await api.call('POST', '/api/auth/register', { username: 'Asteria', password: BOT_PASSWORD });
    expect(made).toMatchObject({ status: 201, body: { token: expect.stringMatching(/^[\w-]{43}$/), account: { id: expect.any(String), username: 'Asteria' } } });
    const again = await api.call('POST', '/api/auth/register', { username: 'aSTERIA', password: 'something else' });
    expect(code(again)).toBe('409 username_taken');
    expect(again.body.error.message).toBe('The username "aSTERIA" is taken.');

    const login = await api.call('POST', '/api/auth/login', { username: 'asteria', password: BOT_PASSWORD });
    expect(login).toMatchObject({ status: 200, body: { account: made.body.account } });
    expect(login.body.token).not.toBe(made.body.token);
    // Both logins are good: a second device does not end the first.
    for (const token of [made.body.token, login.body.token]) expect(await api.characters(token)).toEqual([]);
  });

  it('two people asking for the same name at the same moment: one gets it', async () => {
    const { api } = await boot(db);
    const answers = await Promise.all([1, 2, 3].map(() => api.call('POST', '/api/auth/register', { username: 'Highlander', password: BOT_PASSWORD })));
    expect(answers.map(code).sort()).toEqual(['201 undefined', '409 username_taken', '409 username_taken']);
  });

  it('says what is wrong with a registration', async () => {
    const { api } = await boot(db);
    const register = (username: unknown, password: unknown, extra = {}): Promise<{ status: number; body: any }> => api.call('POST', '/api/auth/register', { username, password, ...extra });
    const short = await register('shorty', '1234567');
    expect(code(short)).toBe('400 weak_password');
    expect(short.body.error.message).toBe('Use at least 8 characters.');
    for (const [name, password] of [['ab', BOT_PASSWORD], ['has space', BOT_PASSWORD], ['<b>bold</b>', BOT_PASSWORD], [7, BOT_PASSWORD], ['x'.repeat(33), BOT_PASSWORD]] as const) {
      expect(code(await register(name, password)), String(name)).toBe('400 invalid');
    }
    expect(code(await register('sneaky', BOT_PASSWORD, { admin: true }))).toBe('400 invalid');
    expect(code(await api.call('POST', '/api/auth/register', '{"username":'))).toBe('400 invalid');
    expect(code(await api.call('POST', '/api/auth/register', { username: 'huge', password: 'x'.repeat(20_000) }))).toBe('413 too_large');
    expect(code(await api.call('PUT', '/api/auth/register', {}))).toBe('405 method_not_allowed');
    expect(code(await api.call('GET', '/api/nothing'))).toBe('404 not_found');
  });

  it('answers a wrong password and an unknown user alike, in words and in time', async () => {
    const { api } = await boot(db);
    await api.register('Timed');
    const attempt = async (username: string): Promise<{ ms: number; answer: { status: number; body: any } }> => {
      const from = performance.now();
      const answer = await api.call('POST', '/api/auth/login', { username, password: 'not the password' });
      return { ms: performance.now() - from, answer };
    };
    const known: number[] = [], unknown: number[] = [];
    for (let i = 0; i < 4; i++) {
      const a = await attempt('timed'), b = await attempt(`nobody${i}`);
      expect(code(a.answer)).toBe('401 bad_credentials');
      expect(b.answer).toEqual(a.answer);
      known.push(a.ms); unknown.push(b.ms);
    }
    const best = (v: number[]): number => Math.min(...v);
    expect(best(unknown) / best(known)).toBeGreaterThan(0.7);
    expect(best(unknown) / best(known)).toBeLessThan(1.4);
  });
});

describe('login sessions', () => {
  it('need a token everywhere, and end by logging out or by running out', async () => {
    const s = await boot(db), { api } = s;
    const hero = await createHero(api);
    const id = hero.character.id;
    for (const token of [undefined, 'nonsense', 'A'.repeat(43)]) {
      expect(code(await api.call('GET', '/api/characters', undefined, token))).toBe('401 unauthorized');
      expect(code(await api.call('POST', '/api/characters', { name: 'Nope', classId: 'mage' }, token))).toBe('401 unauthorized');
      expect(code(await api.call('DELETE', `/api/characters/${id}`, { confirmName: hero.character.name }, token))).toBe('401 unauthorized');
      await expect(play(s.url, { ...hero, token: token ?? '' })).rejects.toThrow('1008 unauthorized');
    }

    const { account, token } = await api.register('Expiring');
    await sql(db, "update sessions set expires_at = now() - interval '1 second' where account_id = $1", [account.id]);
    expect(code(await api.call('GET', '/api/characters', undefined, token))).toBe('401 unauthorized');

    const b = await play(s.url, hero);
    expect((await api.call('POST', '/api/auth/logout', undefined, hero.token)).status).toBe(204);
    await expect(b.waitFor('never', () => false)).rejects.toThrow('1008 unauthorized');
    expect(code(await api.call('GET', '/api/characters', undefined, hero.token))).toBe('401 unauthorized');
    expect(code(await api.call('POST', '/api/auth/logout', undefined, hero.token))).toBe('401 unauthorized');
  });

  it('leave nothing in the database or the log that could be used to log in', async () => {
    const s = await boot(db);
    const secret = 'hunter2 hunter2 hunter2';
    const { token } = await s.api.register('Careful', secret);
    await s.api.call('POST', '/api/auth/login', { username: 'Careful', password: `${secret}!` });
    const stored = JSON.stringify([await sql(db, 'select * from accounts'), (await sql(db, "select encode(token_hash, 'escape') as a, encode(token_hash, 'hex') as b, encode(token_hash, 'base64') as c from sessions"))]);
    expect(stored).toContain('scrypt$32768$8$3$');
    for (const where of [stored, s.logs.join('\n')]) { expect(where).not.toContain('hunter2'); expect(where).not.toContain(token); }
  });
});

describe('rate limits', () => {
  it('slow down guessing one password, without locking anyone else out', async () => {
    const { api } = await boot(db, { rateLimitScale: 1 });
    await api.register('Victim');
    const answers: string[] = [];
    for (let i = 0; i < 12; i++) answers.push(code(await api.call('POST', '/api/auth/login', { username: i % 2 ? 'victim' : 'VICTIM', password: 'guess number 1' })));
    expect(answers.slice(0, 10).every((a) => a === '401 bad_credentials')).toBe(true);
    expect(answers.slice(10)).toEqual(['429 rate_limited', '429 rate_limited']);
    const refused = await api.call('POST', '/api/auth/login', { username: 'victim', password: BOT_PASSWORD });
    expect(refused).toMatchObject({ status: 429, retryAfter: expect.any(Number), body: { error: { code: 'rate_limited' } } });
    expect(refused.retryAfter).toBeGreaterThan(0);
    expect(code(await api.call('POST', '/api/auth/login', { username: 'someone', password: 'guess number 1' }))).toBe('401 bad_credentials');
  });

  /** As it comes from a proxy that knows who is asking. */
  const from = async (http: string, ip: string, username: string, password: string): Promise<number> => {
    const res = await fetch(`${http}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify({ username, password }) });
    await res.text();
    return res.status;
  };

  it('do not let a stranger keep the owner of an account out, from one address or from many', async () => {
    const s = await boot(db, { rateLimitScale: 1, trustProxy: true });
    await s.api.register('Besieged');
    expect(await from(s.http, '10.0.0.1', 'besieged', BOT_PASSWORD)).toBe(200);
    // One stranger, as fast as he can: he is stopped, and only he.
    const one: number[] = [];
    for (let i = 0; i < 14; i++) one.push(await from(s.http, '10.9.9.9', 'besieged', 'a wrong guess'));
    expect(one.slice(10)).toEqual([429, 429, 429, 429]);
    // Then many more, from everywhere. All the while the owner gets in, and without waiting.
    for (let i = 0; i < 5; i++) {
      await Promise.all(Array.from({ length: 7 }, (_, k) => from(s.http, `10.${i + 20}.${k}.1`, 'besieged', 'a wrong guess')));
      const started = performance.now();
      expect(await from(s.http, '10.0.0.1', 'besieged', BOT_PASSWORD), `round ${i}`).toBe(200);
      expect(performance.now() - started).toBeLessThan(2500);
    }
    // At a new computer, in the middle of it: slower, but not shut out.
    const crowd = Array.from({ length: 7 }, (_, k) => from(s.http, `10.99.${k}.1`, 'besieged', 'a wrong guess'));
    await sleep(50);
    const started = performance.now();
    expect(await from(s.http, '10.200.0.1', 'besieged', BOT_PASSWORD)).toBe(200);
    expect(performance.now() - started).toBeGreaterThan(2900);
    await Promise.all(crowd);
  }, 90_000);

  it('keep a place for others when one network floods the login', async () => {
    const s = await boot(db, { rateLimitScale: 1, trustProxy: true });
    await s.api.register('Bystander');
    let over = false, n = 0;
    const flood = Array.from({ length: 50 }, async () => { while (!over) await from(s.http, `2001:db8:7:${(n++ % 256).toString(16)}::1`, `nobody${n}`, 'a wrong guess'); });
    await sleep(500);
    const answers: number[] = [];
    for (let i = 0; i < 6; i++) { answers.push(await from(s.http, '10.0.0.77', 'bystander', BOT_PASSWORD)); await sleep(300); }
    over = true;
    await Promise.all(flood);
    expect(answers).toEqual([200, 200, 200, 200, 200, 200]);
  }, 90_000);

  it('stop one address from creating accounts in bulk', async () => {
    const { api } = await boot(db, { rateLimitScale: 1 });
    const answers = await Promise.all(Array.from({ length: 12 }, () => api.call('POST', '/api/auth/register', { username: '!', password: BOT_PASSWORD })));
    expect(answers.map(code).filter((a) => a === '429 rate_limited')).toHaveLength(2);
  });
});

describe('password hashes', () => {
  it('are salted, carry their own cost, and are replaced when the cost has gone up', async () => {
    const weak = await hashPassword(BOT_PASSWORD, { N: 1024, r: 8, p: 1 });
    expect(await hashPassword(BOT_PASSWORD, { N: 1024, r: 8, p: 1 })).not.toBe(weak);
    expect(await verifyPassword(BOT_PASSWORD, weak)).toBe(true);
    expect(await verifyPassword('something else', weak)).toBe(false);
    expect(await verifyPassword(BOT_PASSWORD, 'damaged')).toBe(false);
    expect(needsRehash(weak)).toBe(true);

    const { api } = await boot(db);
    const { account } = await api.register('Veteran');
    await sql(db, 'update accounts set password_hash = $2 where id = $1', [account.id, weak]);
    await api.login('Veteran');
    const [row] = await sql(db, 'select password_hash from accounts where id = $1', [account.id]);
    expect(needsRehash(row!.password_hash)).toBe(false);
    await api.login('Veteran');
  });
});
