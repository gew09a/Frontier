import type { IncomingMessage } from 'node:http';
import type { ZoneId } from '@frontier/shared';
import { MAX_CHARACTERS, createCharacterSchema, deleteCharacterSchema, loginSchema, nameKey, registerSchema } from '@frontier/shared/validation';
import type { Identity } from '../auth/accounts.ts';
import type { Persistence } from '../db/persistence.ts';
import { createRateLimiter, type RateLimiter } from '../net/rateLimit.ts';
import { bearerToken, clientAddress, readBody } from '../net/validate.ts';
import { ApiError, UNAVAILABLE } from './errors.ts';
import { sendJson, type RouteContext, type Router } from './router.ts';

export interface ApiOptions {
  /** Null in the sandbox, where there are no accounts. */
  persistence: Persistence | null;
  devCommands: boolean;
  trustProxy: boolean;
  rateLimitScale: number;
  /** Zone new characters start in. */
  startZone: ZoneId;
  /** False while the server is stopping. */
  accepting(): boolean;
  /** Remove a character from the world, or everyone who joined with a login. */
  evict(who: { characterId: string } | { session: string }, code: string, message: string): void;
}

/** Accounts and characters over HTTP. What happens in the world itself goes over the socket. */
export function addApiRoutes(router: Router, o: ApiOptions): void {
  router.add('GET', '/api/config', ({ res }) => sendJson(res, 200, { ephemeral: o.persistence === null, dev: o.devCommands }));

  const limits = {
    // Guessing one person's password, from however many addresses.
    username: createRateLimiter({ perMinute: 4, burst: 10 }, o.rateLimitScale),
    // Guessing everyone's from one address. Also what a full classroom behind one router needs.
    login: createRateLimiter({ perMinute: 20, burst: 30 }, o.rateLimitScale),
    register: createRateLimiter({ perMinute: 2, burst: 10 }, o.rateLimitScale),
    other: createRateLimiter({ perMinute: 120, burst: 60 }, o.rateLimitScale),
  };
  const limit = (limiter: RateLimiter, key: string): void => {
    const wait = limiter.take(key);
    if (wait > 0) throw new ApiError('rate_limited', `Too many tries. Wait ${wait} seconds, then try again.`, wait);
  };
  const address = (req: IncomingMessage): string => clientAddress(req, o.trustProxy);

  /** Every route below needs the database, so they share one way of saying that it is not there. */
  const route = (method: 'GET' | 'POST' | 'DELETE', path: string, handler: (ctx: RouteContext, p: Persistence) => Promise<void>): void => {
    router.add(method, path, async (ctx) => {
      if (!o.persistence) throw new ApiError('unavailable', 'This is a sandbox without accounts. Nothing is saved here.');
      if (!o.persistence.db.up || !o.accepting()) throw new ApiError('unavailable', UNAVAILABLE);
      await handler(ctx, o.persistence);
    });
  };
  const signedIn = async (req: IncomingMessage, p: Persistence): Promise<Identity> => {
    limit(limits.other, address(req));
    const who = await p.accounts.authenticate(bearerToken(req));
    if (!who) throw new ApiError('unauthorized', 'Please log in again.');
    return who;
  };

  route('POST', '/api/auth/register', async ({ req, res }, p) => {
    limit(limits.register, address(req));
    const { username, password } = await readBody(req, registerSchema, { password: 'weak_password' });
    sendJson(res, 201, await p.accounts.register(username, password));
  });

  route('POST', '/api/auth/login', async ({ req, res }, p) => {
    limit(limits.login, address(req));
    const { username, password } = await readBody(req, loginSchema);
    limit(limits.username, username.toLowerCase());
    sendJson(res, 200, await p.accounts.login(username, password));
  });

  route('POST', '/api/auth/logout', async ({ req, res }, p) => {
    limit(limits.other, address(req));
    const token = bearerToken(req);
    const ended = token ? await p.accounts.logout(token) : null;
    if (!ended) throw new ApiError('unauthorized', 'You are not logged in.');
    o.evict({ session: ended.session }, 'unauthorized', 'You logged out.');
    res.writeHead(204).end();
  });

  route('GET', '/api/characters', async ({ req, res }, p) => {
    const { accountId } = await signedIn(req, p);
    // Someone who has just left the world wants to see what they achieved in it, not the save before that.
    await Promise.all((await p.characters.ids(accountId)).map((id) => p.saver.settled(id)));
    sendJson(res, 200, { characters: await p.characters.list(accountId), max: MAX_CHARACTERS });
  });

  route('POST', '/api/characters', async ({ req, res }, p) => {
    const { accountId } = await signedIn(req, p);
    const { name, classId } = await readBody(req, createCharacterSchema);
    sendJson(res, 201, { character: await p.characters.create(accountId, name, classId, o.startZone) });
  });

  route('DELETE', '/api/characters/:id', async ({ req, res, params }, p) => {
    const { accountId } = await signedIn(req, p);
    const { confirmName } = await readBody(req, deleteCharacterSchema);
    const id = params.id!;
    await p.exclusive(id, async () => {
      const c = await p.characters.find(accountId, id);
      if (!c) throw new ApiError('not_found', 'That character does not exist.');
      if (nameKey(confirmName) !== nameKey(c.name)) throw new ApiError('invalid', 'The name does not match. Nothing was deleted.');
      o.evict({ characterId: id }, 'not_found', 'This character was deleted.');
      await p.saver.settled(id);
      await p.characters.remove(accountId, id);
    });
    res.writeHead(204).end();
  });
}
