import {
  adminDirectiveApproveSchema, adminDirectiveEditSchema, adminDirectivePreviewSchema, adminDirectiveRejectSchema, adminDirectivesPageSchema, adminDmRunSchema, directiveIdSchema,
} from '@frontier/shared/validation';
import { ApiError } from '../http/errors.ts';
import { sendJson, type RouteContext } from '../http/router.ts';
import { readBody, readDirective, readQuery } from '../net/validate.ts';
import type { AdminRoute } from './api.ts';

/** The game master's side of the dungeon master. The contract is in shared/src/admin.ts. */
export function addDirectiveRoutes(route: AdminRoute): void {
  const idOf = ({ params }: RouteContext): string => {
    const id = directiveIdSchema.safeParse(params.id);
    if (!id.success) throw new ApiError('not_found', 'There is no such directive.');
    return id.data;
  };
  const one = '/api/admin/directives/:id';

  route('GET', '/api/admin/dm/status', async ({ res }, { dm }) => sendJson(res, 200, await dm.status()));
  route('POST', '/api/admin/dm/run', async ({ req, res }, { dm, who }) => {
    const { provider } = await readBody(req, adminDmRunSchema);
    sendJson(res, 201, await dm.run({ provider, trigger: 'manual', ...who }));
  });
  route('GET', '/api/admin/telemetry/latest', async ({ res }, { dm }) => sendJson(res, 200, await dm.latestSnapshot()));

  route('GET', '/api/admin/directives', async ({ res, url }, { dm }) => sendJson(res, 200, { directives: await dm.list(readQuery(url, adminDirectivesPageSchema)) }));
  route('GET', one, async (ctx, { dm }) => sendJson(ctx.res, 200, await dm.get(idOf(ctx))));
  route('PUT', one, async (ctx, { dm, who }) => {
    const id = idOf(ctx), { revision, directive } = await readDirective(ctx.req, adminDirectiveEditSchema);
    sendJson(ctx.res, 200, await dm.edit(id, revision, directive, who));
  });
  route('POST', `${one}/preview`, async (ctx, { dm }) => {
    const id = idOf(ctx), { directive } = await readDirective(ctx.req, adminDirectivePreviewSchema);
    sendJson(ctx.res, 200, await dm.preview(id, directive));
  });
  route('POST', `${one}/approve`, async (ctx, { dm, who }) => {
    const id = idOf(ctx), { revision, note } = await readBody(ctx.req, adminDirectiveApproveSchema);
    sendJson(ctx.res, 200, await dm.approve(id, revision, note ?? null, who));
  });
  route('POST', `${one}/reject`, async (ctx, { dm, who }) => {
    const id = idOf(ctx), { revision, reason } = await readBody(ctx.req, adminDirectiveRejectSchema);
    sendJson(ctx.res, 200, await dm.reject(id, revision, reason, who));
  });
}
