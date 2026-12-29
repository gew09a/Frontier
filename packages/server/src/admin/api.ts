import { createHash, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { AdminOverview, AuditEntry, Json } from '@frontier/shared/admin';
import { adminClockSchema, adminFeedbackStateSchema, adminPageSchema, adminSiegeEndSchema, adminSiegeSchema, adminSiegeSetSchema, feedbackIdSchema, siegeIdSchema } from '@frontier/shared/validation';
import type { NodeId, SiegeOutcome } from '@frontier/shared';
import type { Persistence } from '../db/persistence.ts';
import type { AuditRecord } from '../db/sieges.ts';
import type { DungeonMaster, Who } from '../dm/dungeonMaster.ts';
import { ApiError, UNAVAILABLE } from '../http/errors.ts';
import { sendJson, type RouteContext, type Router } from '../http/router.ts';
import { createRateLimiter } from '../net/rateLimit.ts';
import { bearerToken, clientAddress, readBody, readQuery } from '../net/validate.ts';
import { addDirectiveRoutes } from './directives.ts';
import { addFrontRoutes, type AskCouncil } from './front.ts';

/** Refusals say why in a sentence for the person who asked. */
export type Outcome = { ok: true; id?: string } | { ok: false; reason: string };

/**
 * What an administrator can do to the world. Bound in server.ts to the very functions the dev
 * commands use: this file knows about HTTP, permission and the record, and nothing about sieges.
 * All of them run between two ticks.
 */
export interface WorldControl {
  overview(): AdminOverview;
  /** Null when there is no such siege running. */
  siege(id: string): object | null;
  clock(): object;
  declare(node: NodeId, intensity: 1 | 2 | 3): Outcome;
  set(id: string, change: { meter?: number; day?: number }): Outcome;
  end(id: string, outcome: SiegeOutcome): Outcome;
  /** Game days per real hour; null for the configured pace. */
  setScale(perHour: number | null): Outcome;
  advanceDays(days: number): Outcome;
  /** Sees to it that the next tick hands the world over for saving. */
  saveNext(): void;
}

export interface AdminOptions {
  /** Null: the admin API does not exist. */
  token: string | null;
  persistence: Persistence | null;
  control: WorldControl | null;
  dm: DungeonMaster | null;
  /** The game master of the second world; null: there is none. */ council: AskCouncil | null;
  trustProxy: boolean;
  rateLimitScale: number;
  accepting(): boolean;
  log(line: string): void;
}

/** What a handler of the admin API gets, once the caller has proved to be an administrator. */
export interface Admin { p: Persistence; control: WorldControl; dm: DungeonMaster; who: Who }
export type AdminRoute = (method: 'GET' | 'POST' | 'PUT', path: string, handler: (ctx: RouteContext, a: Admin) => Promise<void> | void) => void;

const digest = (s: string): Buffer => createHash('sha256').update(s).digest();
/** As it is now, not as it will be: the world goes on changing the original. */
const snapshot = (v: unknown): unknown => JSON.parse(JSON.stringify(v ?? null)) as unknown;

export function addAdminRoutes(router: Router, o: AdminOptions): void {
  const secret = o.token === null ? null : digest(o.token);
  const requests = createRateLimiter({ perMinute: 240, burst: 120 }, o.rateLimitScale);
  const failures = createRateLimiter({ perMinute: 6, burst: 10 }, o.rateLimitScale);
  const refuse = (wait: number): void => { if (wait > 0) throw new ApiError('rate_limited', `Too many tries. Wait ${wait} seconds, then try again.`, wait); };

  /** Returns the address of whoever proved to have the token. */
  const authorize = (req: IncomingMessage): string => {
    if (!secret) throw new ApiError('not_found', 'The admin API is not enabled on this server.');
    const address = clientAddress(req, o.trustProxy);
    // Someone who has been guessing waits, even if the next guess is right.
    refuse(failures.peek(address));
    refuse(requests.take(address));
    // Digests have the same length whatever was sent, so the comparison tells nothing by how long it takes.
    if (!timingSafeEqual(digest(bearerToken(req) ?? ''), secret)) {
      failures.take(address);
      o.log(`admin API: wrong or missing token from ${address}`);
      throw new ApiError('unauthorized', 'This needs the admin token.');
    }
    return address;
  };

  const route: AdminRoute = (method, path, handler) => {
    router.add(method, path, async (ctx) => {
      const address = authorize(ctx.req);
      if (!o.persistence || !o.control || !o.dm) throw new ApiError('unavailable', 'There is no living world on this server.');
      if (!o.persistence.db.up || !o.accepting()) throw new ApiError('unavailable', UNAVAILABLE);
      await handler(ctx, { p: o.persistence, control: o.control, dm: o.dm, who: { actor: 'admin', address } });
    });
  };

  /**
   * Do it, write down what was asked and what it changed, and answer when both are in the database.
   * The entry travels with the change in one transaction: there is never one without the other.
   */
  const perform = async (res: ServerResponse, a: Admin, action: string, target: string | null, request: object, look: (id?: string) => unknown, act: () => Outcome): Promise<void> => {
    const before = snapshot(look());
    const r = act();
    const after = r.ok ? snapshot(look(r.id)) : null;
    const audit = { ...a.who, action, target, request, ok: r.ok, before, after, message: r.ok ? null : r.reason };
    if (r.ok) { a.p.world.attach({ audit }); a.control.saveNext(); } else a.p.world.audit(audit);
    o.log(`admin ${a.who.address}: ${action} ${JSON.stringify(request)}${r.ok ? '' : `, refused: ${r.reason}`}`);
    await a.p.world.settled();
    if (!r.ok) throw new ApiError('conflict', r.reason);
    sendJson(res, 200, { ok: true, before, after });
  };
  const siegeId = (ctx: RouteContext, a: Admin): string => {
    const id = siegeIdSchema.safeParse(ctx.params.id);
    if (!id.success || !a.control.siege(id.data)) throw new ApiError('not_found', 'There is no such siege running.');
    return id.data;
  };

  route('GET', '/api/admin/overview', ({ res }, a) => sendJson(res, 200, a.control.overview()));

  route('POST', '/api/admin/siege', async ({ req, res }, a) => {
    const body = await readBody(req, adminSiegeSchema);
    await perform(res, a, 'siege.declare', body.node, body, (id) => (id ? a.control.siege(id) : null), () => a.control.declare(body.node, body.intensity));
  });
  route('POST', '/api/admin/siege/:id/set', async (ctx, a) => {
    const body = await readBody(ctx.req, adminSiegeSetSchema), id = siegeId(ctx, a);
    await perform(ctx.res, a, 'siege.set', id, { id, ...body }, () => a.control.siege(id), () => a.control.set(id, body));
  });
  route('POST', '/api/admin/siege/:id/end', async (ctx, a) => {
    const body = await readBody(ctx.req, adminSiegeEndSchema), id = siegeId(ctx, a);
    await perform(ctx.res, a, 'siege.end', id, { id, ...body }, () => a.control.siege(id), () => a.control.end(id, body.outcome));
  });
  route('POST', '/api/admin/clock', async ({ req, res }, a) => {
    const body = await readBody(req, adminClockSchema);
    await perform(res, a, 'clock', null, body, () => a.control.clock(), () => {
      const scaled: Outcome = body.scale === undefined ? { ok: true } : a.control.setScale(body.scale);
      return scaled.ok && body.advanceDays !== undefined ? a.control.advanceDays(body.advanceDays) : scaled;
    });
  });

  route('GET', '/api/admin/audit', async ({ res, url }, a) => {
    sendJson(res, 200, { entries: (await a.p.directives.audits(readQuery(url, adminPageSchema))).map(wireAudit) });
  });
  // Reading, and a note on what was read. Nothing in the world hears of either.
  route('GET', '/api/admin/feedback', async ({ res, url }, a) => sendJson(res, 200, { feedback: await a.p.feedback.list(readQuery(url, adminPageSchema)) }));
  route('POST', '/api/admin/feedback/:id/state', async ({ req, res, params }, a) => {
    const { state } = await readBody(req, adminFeedbackStateSchema), id = feedbackIdSchema.safeParse(params.id);
    if (!id.success || !await a.p.feedback.setState(id.data, state)) throw new ApiError('not_found', 'There is no such feedback.');
    o.log(`admin ${a.who.address}: feedback ${id.data} is ${state}`);
    sendJson(res, 200, { ok: true });
  });
  route('GET', '/api/admin/trades', async ({ res, url }, a) => sendJson(res, 200, { trades: await a.p.trades.list(readQuery(url, adminPageSchema)) }));
  addDirectiveRoutes(route);
  // The other world needs nothing of this one's but the token, and a line in the audit log of whichever has one.
  addFrontRoutes((method, path, handler) => { router.add(method, path, async (ctx) => {
    const address = authorize(ctx.req);
    if (!o.accepting()) throw new ApiError('unavailable', UNAVAILABLE);
    await handler(ctx, (action, target, request, refused) => { o.persistence?.world.audit({ actor: 'admin', address, action, target, request, ok: refused === null, before: null, after: null, message: refused }); o.log(`admin ${address}: ${action} ${JSON.stringify(request)}${refused === null ? '' : `, refused: ${refused}`}`); });
  }); }, o.council);
}

/** A request that was refused changed nothing, and says so instead of leaving `after` empty. */
const wireAudit = (r: AuditRecord): AuditEntry => ({
  id: r.id, at: new Date(r.at).toISOString(), actor: r.actor, action: r.action, target: r.target, before: r.before as Json, after: r.ok ? r.after as Json : { refused: r.message },
});
