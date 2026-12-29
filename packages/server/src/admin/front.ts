import { councilAskSchema, type CouncilAsk } from '@frontier/shared/frontline/orders';
import { ApiError } from '../http/errors.ts';
import { sendJson, type RouteContext } from '../http/router.ts';
import { readBody } from '../net/validate.ts';
import type { CouncilAnswer } from '../world/frontline/master/desk.ts';

/**
 * The second world's game master at the owner's desk (shared/src/frontline/master). That world is a process of its own, which knows nothing of the admin
 * token and offers nothing of this to anybody from outside: this server, which has checked the token, asks it over the line between the two (neighbour.ts).
 */
export type AskCouncil = (ask: CouncilAsk) => Promise<CouncilAnswer>;
type Route = (method: 'GET' | 'POST', path: string, handler: (ctx: RouteContext, note: (action: string, target: string | null, request: object, refused: string | null) => void) => Promise<void>) => void;

export function addFrontRoutes(route: Route, council: AskCouncil | null): void {
  const ask = async (a: CouncilAsk): Promise<CouncilAnswer> => { if (!council) throw new ApiError('not_found', 'There is no second world on this server.'); return council(a); };
  route('GET', '/api/admin/front', async ({ res }) => { const r = await ask({ do: 'look' }); if (!r.ok) throw new ApiError('unavailable', r.reason); sendJson(res, 200, r.view); });
  route('POST', '/api/admin/front', async ({ req, res }, note) => {
    const body = await readBody(req, councilAskSchema), r = await ask(body);
    if (body.do !== 'look') note(`front.${body.do}`, 'id' in body ? body.id : r.ok ? r.id ?? null : null, body, r.ok ? null : r.reason);
    if (!r.ok) throw new ApiError('conflict', r.reason);
    sendJson(res, 200, { ...r.view, id: r.id ?? null });
  });
}
