import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { basename, extname, join, sep } from 'node:path';

const MIME: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.map': 'application/json', '.txt': 'text/plain; charset=utf-8',
};

/**
 * Map a URL path to a real file inside `root`, or null. The realpath comparison is the actual
 * guard: it holds for `..`, encoded separators and symlinks alike.
 */
export async function resolveStatic(root: string, pathname: string): Promise<string | null> {
  let path: string;
  try { path = decodeURIComponent(pathname); } catch { return null; }
  // Colons are for drives and hidden streams of files on Windows, and in no name of ours.
  if (/[\0\\:]/.test(path)) return null;
  if (path.split('/').some((part) => part.startsWith('.'))) return null;
  if (path.endsWith('/')) path += 'index.html';
  try {
    const base = await realpath(root);
    const file = await realpath(join(base, path));
    if (!file.startsWith(base + sep)) return null;
    return (await stat(file)).isFile() ? file : null;
  } catch {
    return null;
  }
}

/**
 * The dashboard holds the key to the world, so nothing may run on its page that did not come with it,
 * nothing may leave it except to this server, and no other page may show it in a frame.
 */
const DASHBOARD = {
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY', 'cross-origin-opener-policy': 'same-origin',
};
const isDashboard = (file: string): boolean => basename(file).toLowerCase() === 'admin.html';

/** What `npm run build` has packed (scripts/squeeze.mjs), in the order in which it is wanted. A server that goes without looks for nothing. */
const PACKED = [['br', '.br'], ['gzip', '.gz']] as const, MAY_BE_PACKED = new Set(['.html', '.js', '.css', '.json', '.svg']);
/** Does this header want it? `br;q=0` is a no. */
const takes = (header: string, coding: string): boolean => header.split(',').some((part) => { const [name, ...rest] = part.trim().toLowerCase().split(/\s*;\s*/); return name === coding && !rest.some((r) => /^q=0(\.0*)?$/.test(r)); });

/** Resolves to false when there is no such file. */
export async function serveStatic(root: string, req: IncomingMessage, res: ServerResponse, pathname: string): Promise<boolean> {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;
  const file = await resolveStatic(root, pathname);
  if (!file) return false;
  const type = extname(file).toLowerCase(), accepts = String(req.headers['accept-encoding'] ?? ''), whole = await stat(file);
  let body = file, { size } = whole, coding: string | null = null;
  if (MAY_BE_PACKED.has(type)) for (const [name, end] of PACKED) {
    if (coding !== null || !takes(accepts, name)) continue;
    const small = await stat(file + end).catch(() => null);
    // Older than what it was made of: then it says something else.
    if (small?.isFile() && small.mtimeMs >= whole.mtimeMs) { body = file + end; ({ size } = small); coding = name; }
  }
  res.writeHead(200, {
    'content-type': MIME[type] ?? 'application/octet-stream',
    'content-length': size,
    ...(MAY_BE_PACKED.has(type) ? { vary: 'accept-encoding' } : {}), ...(coding ? { 'content-encoding': coding } : {}),
    'x-content-type-options': 'nosniff',
    // Vite puts a content hash in everything under /assets; the rest must revalidate.
    'cache-control': pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    // By the file, not the address: there are several ways to write one.
    ...(isDashboard(file) ? DASHBOARD : {}),
  });
  if (req.method === 'HEAD') { res.end(); return true; }
  createReadStream(body).on('error', () => res.destroy()).pipe(res);
  return true;
}
