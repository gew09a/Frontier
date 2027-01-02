import type { IncomingMessage } from 'node:http';
import { FRONT_ON, NEAR_ON, type ZoneId } from '@frontier/shared';
import { MAX_CHARACTERS, createCharacterSchema, deleteCharacterSchema, loginSchema, nameKey, registerSchema } from '@frontier/shared/validation';
import type { Identity } from '../auth/accounts.ts';
import { createLoginGuard } from '../auth/loginGuard.ts';
import type { Persistence } from '../db/persistence.ts';
import { createRateLimiter, type RateLimiter } from '../net/rateLimit.ts';
import { bearerToken, clientAddress, networkOf, readBody } from '../net/validate.ts';
import { ownsOneOf } from '../dev/own.ts';
import { ApiError, RENEWING, UNAVAILABLE } from './errors.ts';
import { feedbackHandler, type FeedbackOptions } from './feedback.ts';
import { sendJson, type RouteContext, type Router } from './router.ts';

export interface ApiOptions extends FeedbackOptions {
  /** Null in the sandbox, where there are no accounts. */
  persistence: Persistence | null;
  devCommands: boolean;
  /** Names nobody can take: see dev/own.ts. */
  devCharacters: readonly string[];
  /** Whether this server wants to be told how smoothly the client runs (see frameLog.ts). */
  frames: boolean;
  trustProxy: boolean;
  rateLimitScale: number;
  /** The worlds that can be reached through this server, its own first. */
  worlds: readonly string[];
  /** The Proving Ground, a server of its own somewhere else. */
  arenaUrl?: string | null;
  /** What a page has to know of this world before it is laid out (client game/worlds.ts): the art team's land, and our own bodies in spite of theirs. */
  newLand: boolean; oldBodies: boolean;
  /** Zone new characters start in. */
  startZone: ZoneId;
  /** False while the server is stopping. */
  accepting(): boolean;
  /** Remove a character from the world, or everyone who joined with a login. */
  evict(who: { characterId: string } | { session: string }, code: string, message: string): void;
}

/** Accounts and characters over HTTP. What happens in the world itself goes over the socket. */
export function addApiRoutes(router: Router, o: ApiOptions): void {
  router.add('GET', '/api/config', ({ res }) => sendJson(res, 200, { ephemeral: o.persistence === null, dev: o.devCommands, startZone: o.startZone, ...(o.worlds.length > 1 ? { worlds: o.worlds } : {}), ...(o.arenaUrl ? { arena: o.arenaUrl } : {}), ...(o.frames ? { frames: true } : {}), ...(NEAR_ON ? { near: true } : {}), ...(FRONT_ON ? { front: true } : {}), ...(o.newLand ? { land: true } : {}), ...(o.oldBodies ? { old: true } : {}) }));

  const limits = {
    register: createRateLimiter({ perMinute: 2, burst: 10 }, o.rateLimitScale),
    // A whole IPv6 /48 together; see networkOf.
    registerNetwork: createRateLimiter({ perMinute: 6, burst: 30 }, o.rateLimitScale),
    other: createRateLimiter({ perMinute: 120, burst: 60 }, o.rateLimitScale),
  };
  const logins = createLoginGuard(o.rateLimitScale);
  const refuse = (wait: number): void => { if (wait > 0) throw new ApiError('rate_limited', `Too many tries. Wait ${wait} seconds, then try again.`, wait); };
  const limit = (limiter: RateLimiter, key: string): void => refuse(limiter.take(key));
  const address = (req: IncomingMessage): string => clientAddress(req, o.trustProxy);

  /** Every route below needs the database, so they share one way of saying that it is not there. */
  const route = (method: 'GET' | 'POST' | 'DELETE', path: string, handler: (ctx: RouteContext, p: Persistence) => Promise<void>): void => {
    router.add(method, path, async (ctx) => {
      if (!o.persistence) throw new ApiError('unavailable', 'This is a sandbox without accounts. Nothing is saved here.');
      if (!o.persistence.db.up) throw new ApiError('unavailable', UNAVAILABLE);
      if (!o.accepting()) throw new ApiError('renewing', RENEWING, 2);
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
    const from = address(req), network = networkOf(from);
    limit(limits.register, from);
    if (network.endsWith('/48')) limit(limits.registerNetwork, network);
    const { username, password } = await readBody(req, registerSchema, { password: 'weak_password' });
    const signedIn = await p.accounts.register(username, password, network);
    logins.succeeded(username, from);
    sendJson(res, 201, signedIn);
  });

  route('POST', '/api/auth/login', async ({ req, res }, p) => {
    const from = address(req);
    refuse(logins.admit(from));
    const { username, password } = await readBody(req, loginSchema);
    const { wait, delayMs } = logins.attempt(username, from);
    refuse(wait);
    if (delayMs > 0) await new Promise((resolve) => { setTimeout(resolve, delayMs); });
    // Gave up in the meantime: then there is nobody to work for.
    if (res.destroyed) return;
    const signedIn = await p.accounts.login(username, password, networkOf(from));
    logins.succeeded(username, from);
    sendJson(res, 200, signedIn);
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
    // Also when he who had it has deleted it: with this name come commands nobody else should have.
    if (o.devCharacters.includes(nameKey(name)) && !ownsOneOf(o.devCharacters.filter((n) => n === nameKey(name)), await p.characters.known(accountId))) throw new ApiError('name_taken', `The name "${name}" is taken.`);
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

  route('POST', '/api/feedback', feedbackHandler(signedIn, o));
}
