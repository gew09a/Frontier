import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vite';

const serverPort = Number(process.env.PORT ?? 8787);
/** Second game server with simulated latency; only the netcode tests start one. */
const lagPort = Number(process.env.LAG_PORT ?? 8788);
/** Tests must not reload because someone saved a file. */
const frozen = process.env.CLIENT_NO_HMR === '1';

/** `npm run proving`: that server stands alone, with nobody before it who would show the way to it. */
const alone = process.env.SERVER_ALONE === '1';

/** The game server behind the page's own address, for the dev server and for a served bundle alike. */
const proxy = {
  '/ws-lag': { target: `ws://127.0.0.1:${lagPort}`, ws: true, rewrite: () => '/ws' },
  '/ws': { target: `ws://127.0.0.1:${serverPort}`, ws: true },
  // The second world: a server behind the first one (server neighbour.ts).
  '/frontline/ws': { target: `ws://127.0.0.1:${serverPort}`, ws: true, ...(alone ? { rewrite: () => '/ws' } : {}) },
  '/frontline/api': { target: `http://127.0.0.1:${serverPort}`, ...(alone ? { rewrite: (path: string) => path.replace('/frontline', '') } : {}) },
  '/api': { target: `http://127.0.0.1:${serverPort}` },
};
const port = Number(process.env.CLIENT_PORT ?? 5173);

/** What feedback says about which game somebody has played: the commit, or when there is none around, the minute it was built. */
function version(): string {
  // Built from a branch that scripts/online-branch.sh has made: then it is that commit of ours it was made from.
  try { const from = readFileSync(join(import.meta.dirname, '..', '..', '.made-from'), 'utf8').trim(); if (/^[0-9a-f]{40}$/.test(from)) return from.slice(0, 9); } catch { /* from the sources themselves */ }
  const told = process.env.RAILWAY_GIT_COMMIT_SHA;
  if (told && /^[0-9a-f]{9,40}$/i.test(told)) return told.slice(0, 9);
  try { return execFileSync('git', ['rev-parse', '--short=9', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true }).trim(); } catch { return `built ${new Date().toISOString().slice(0, 16)}`; }
}

/** Models made by hand, if somebody has packed them (npm run art): the address of their list. Empty: there are none, and the client never asks. */
function art(): string {
  // Tests are about the game without them, also where somebody has some.
  if (process.env.VITEST) return '';
  const at = 'assets/art';
  try { const list = readdirSync(join(import.meta.dirname, 'public', at)).filter((f) => /^index-[0-9a-f]+\.json$/.test(f)); return list.length === 1 ? `/${at}/${list[0]}` : ''; } catch { return ''; }
}

/** Icons painted for us, out of the same folder: `icon.ab.cleave-<print>.webp` is what the ability `cleave` looks like. */
function artIcons(): Record<string, string> {
  if (process.env.VITEST) return {};
  try { return Object.fromEntries(readdirSync(join(import.meta.dirname, 'public', 'assets/art')).flatMap((f) => { const m = /^icon\.(\w+)\.(\w+)-[0-9a-f]+\.webp$/.exec(f); return m ? [[`${m[1]}-${m[2]}`, `/assets/art/${f}`]] : []; })); } catch { return {}; }
}

export default defineConfig({
  define: { __GAME_VERSION__: JSON.stringify(version()), __ART__: JSON.stringify(art()), __ART_ICONS__: JSON.stringify(artIcons()) },
  // Vite allows one dev server per cache directory. Tests bring their own, so they can run next to `npm run dev`.
  cacheDir: process.env.VITE_CACHE_DIR || 'node_modules/.vite',
  server: {
    host: process.env.CLIENT_HOST || '127.0.0.1',
    port,
    strictPort: true,
    hmr: frozen ? false : undefined,
    watch: frozen ? null : undefined,
    proxy,
  },
  // So that a worker can fetch a part of itself (render/env/continent/helpers.worker.ts).
  worker: { format: 'es' },
  preview: { host: '127.0.0.1', port, strictPort: true, proxy },
  // Two pages: the game, and the game master's desk, which must not drag the game along.
  build: { target: 'es2023', chunkSizeWarningLimit: 1200, rolldownOptions: { input: ['index.html', 'admin.html'] } },
});
