import { readFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import { ApiError, RENEWING } from './errors.ts';
import { sendJson } from './router.ts';
import { serveStatic } from './static.ts';

/**
 * Which build of the client this server hands out: the name of its main script, which Vite makes from
 * what is in it. Null where the client is served by somebody else (development, tests).
 */
export function clientBuild(staticDir: string | null): string | null {
  if (!staticDir) return null;
  try { return /src="\/assets\/([\w.-]+\.js)"/.exec(readFileSync(join(staticDir, 'index.html'), 'utf8'))?.[1] ?? null; } catch { return null; }
}

/**
 * The door of a server that does not have the world yet, because another one is still playing it.
 * It is well, and says so: only then does the platform ask the other one to stop. The client can be
 * fetched here already; whatever needs the world gets a word that it will not be long.
 */
export function waitingRoom(staticDir: string | null, build: string | null): (req: IncomingMessage, res: ServerResponse, path: string) => Promise<void> {
  const since = performance.now();
  return async (req, res, path) => {
    if (path === '/api/health') return sendJson(res, 200, { ok: true, waiting: true, uptime: Math.round(performance.now() - since) / 1000 });
    if (path === '/api/build') return sendJson(res, 200, { build, ready: false });
    if (path.startsWith('/api/') || path === '/ws') throw new ApiError('renewing', RENEWING, 2);
    if (staticDir && await serveStatic(staticDir, req, res, path)) return;
    throw new ApiError('not_found', 'There is nothing here.');
  };
}
