import type { IncomingMessage, ServerResponse } from 'node:http';
import { ApiError } from './errors.ts';

export interface RouteContext {
  req: IncomingMessage;
  res: ServerResponse;
  url: URL;
  /** Values of `:name` segments, URI-decoded. */
  params: Record<string, string>;
}
export type RouteHandler = (ctx: RouteContext) => void | Promise<void>;

interface Route { method: string; segments: string[]; handler: RouteHandler }

export interface Router {
  add(method: 'GET' | 'POST' | 'PUT' | 'DELETE', pattern: string, handler: RouteHandler): void;
  /** Resolves to false when nothing matched, so the caller can fall through to static files. */
  handle(req: IncomingMessage, res: ServerResponse, url: URL): Promise<boolean>;
}

export function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const text = JSON.stringify(body);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(text), 'cache-control': 'no-store' });
  res.end(text);
}

/** Every failure has this one shape: { error: { code, message } }, with details for the few that have any. */
export function sendError(res: ServerResponse, err: ApiError): void {
  if (err.retryAfterS !== null) res.setHeader('retry-after', String(err.retryAfterS));
  // The rest of the body is still coming and nobody is going to read it.
  if (err.code === 'too_large') res.setHeader('connection', 'close');
  sendJson(res, err.status, { error: { ...err.details, code: err.code, message: err.message } });
}

function match(route: Route, parts: readonly string[]): Record<string, string> | null {
  if (route.segments.length !== parts.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < parts.length; i++) {
    const want = route.segments[i]!, got = parts[i]!;
    if (!want.startsWith(':')) { if (want !== got) return null; continue; }
    try { params[want.slice(1)] = decodeURIComponent(got); } catch { return null; }
  }
  return params;
}

export function createRouter(): Router {
  const routes: Route[] = [];
  const split = (path: string): string[] => path.split('/').filter(Boolean);
  return {
    add(method, pattern, handler) { routes.push({ method, segments: split(pattern), handler }); },
    async handle(req, res, url) {
      const parts = split(url.pathname);
      let pathKnown = false;
      for (const route of routes) {
        const params = match(route, parts);
        if (!params) continue;
        pathKnown = true;
        if (route.method !== req.method) continue;
        await route.handler({ req, res, url, params });
        return true;
      }
      if (pathKnown) sendError(res, new ApiError('method_not_allowed', `${req.method} is not possible here.`));
      return pathKnown;
    },
  };
}
