import { createHash, randomBytes } from 'node:crypto';
import { tokenSchema } from '@frontier/shared/validation';
import type { Database } from '../db/database.ts';
import { ApiError } from '../http/errors.ts';
import { Overloaded } from './fairQueue.ts';
import { hashPassword, needsRehash, verifyPassword } from './password.ts';

export interface Account { id: string; username: string }
export interface SignedIn { token: string; account: Account }
/** Who a token belongs to. `session` identifies the login without being able to log in. */
export interface Identity { accountId: string; session: string }

export interface Accounts {
  /** `from`: the network of whoever asks. When many do at once, networks take turns. */
  register(username: string, password: string, from?: string): Promise<SignedIn>;
  login(username: string, password: string, from?: string): Promise<SignedIn>;
  /** Ends the login and returns it, or null when it had already ended. */
  logout(token: string): Promise<Identity | null>;
  /** Null for tokens that are malformed, unknown, signed out or expired. */
  authenticate(token: string | null | undefined): Promise<Identity | null>;
  /** Housekeeping: forget logins that have run out. */
  sweep(): Promise<void>;
}

const SESSION_DAYS = 30;

/** What is stored. A fast hash is right here: 32 random bytes cannot be guessed, unlike a password. */
const digest = (token: string): Buffer => createHash('sha256').update(token).digest();

export function createAccounts(db: Database): Accounts {
  const openSession = async (account: Account): Promise<SignedIn> => {
    const token = randomBytes(32).toString('base64url');
    await db.query("insert into sessions (token_hash, account_id, expires_at) values ($1, $2, now() + $3 * interval '1 day')", [digest(token), account.id, SESSION_DAYS]);
    return { token, account };
  };
  const hashing = <T>(work: Promise<T>): Promise<T> => work.catch((err: unknown) => {
    if (err instanceof Overloaded) throw new ApiError('rate_limited', 'Many people are logging in right now. Try again in a moment.', 5);
    throw err;
  });
  const taken = (username: string): ApiError => new ApiError('username_taken', `The username "${username}" is taken.`);

  return {
    async register(username, password, from) {
      const key = username.toLowerCase();
      // Saves the expensive hash in the common case; the unique key below is what decides.
      if ((await db.query('select 1 from accounts where username_key = $1', [key])).count > 0) throw taken(username);
      const hash = await hashing(hashPassword(password, undefined, from));
      const made = await db.query<Account>(
        'insert into accounts (username, username_key, password_hash, last_login_at) values ($1, $2, $3, now()) on conflict (username_key) do nothing returning id, username',
        [username, key, hash],
      );
      const account = made.rows[0];
      if (!account) throw taken(username);
      return openSession(account);
    },

    async login(username, password, from) {
      const found = await db.query<Account & { password_hash: string }>('select id, username, password_hash from accounts where username_key = $1', [username.toLowerCase()]);
      const row = found.rows[0];
      const ok = await hashing(verifyPassword(password, row?.password_hash ?? null, from));
      // One answer for both cases: which usernames exist is nobody's business.
      if (!row || !ok) throw new ApiError('bad_credentials', 'That username and password do not match.');
      const fresh = needsRehash(row.password_hash) ? await hashing(hashPassword(password, undefined, from)) : null;
      await db.query('update accounts set last_login_at = now(), password_hash = coalesce($2, password_hash) where id = $1', [row.id, fresh]);
      return openSession({ id: row.id, username: row.username });
    },

    async logout(token) {
      if (!tokenSchema.safeParse(token).success) return null;
      const hash = digest(token);
      const gone = await db.query<{ account_id: string }>('delete from sessions where token_hash = $1 returning account_id', [hash]);
      return gone.rows[0] ? { accountId: gone.rows[0].account_id, session: hash.toString('hex') } : null;
    },

    async authenticate(token) {
      if (!token || !tokenSchema.safeParse(token).success) return null;
      const hash = digest(token);
      const found = await db.query<{ account_id: string }>('select account_id from sessions where token_hash = $1 and expires_at > now()', [hash]);
      return found.rows[0] ? { accountId: found.rows[0].account_id, session: hash.toString('hex') } : null;
    },

    async sweep() { await db.query('delete from sessions where expires_at <= now()'); },
  };
}
