import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { createServer, request, type IncomingMessage } from 'node:http';
import { connect as dial } from 'node:net';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Page } from '@playwright/test';
import pg from 'pg';
import { AREAS, areaAt } from '@frontier/shared';
import { accountApi, createBot } from '../bots/client.ts';

/**
 * A new version goes online while people play: two production servers on one database, behind something
 * that does what the platform does. It starts the new server, waits for /api/health, sends everybody new
 * there, and then asks the old one to stop. Needs `npm run build` first:
 *
 *   node --import tsx tests/production/renewal.ts [folder for pictures]
 */
const root = fileURLToPath(new URL('../..', import.meta.url)), pictures = process.argv[2] ?? null;
const EDGE = Number(process.env.RENEWAL_PORT || '8960'), HTTP = `http://127.0.0.1:${EDGE}`;
const DB = `frontier_renewal_${process.pid}`, LINE = 'The world is being renewed, back in a moment';
const CANDIDATES = [process.env.TEST_DATABASE_URL, `postgres://frontier:frontier@127.0.0.1:${process.env.POSTGRES_PORT || 5432}/postgres`, `postgres://frontier:frontier@127.0.0.1:${process.env.EMBEDDED_PG_PORT || 54329}/postgres`].filter((u): u is string => Boolean(u));

let checks = 0;
function check(what: string, ok: boolean, saw: unknown = ''): void {
  if (!ok) throw new Error(`${what}: no. Saw: ${typeof saw === 'string' ? saw : JSON.stringify(saw)}`);
  checks++;
  console.log(`  ok  ${what}`);
}
const sleep = (ms: number): Promise<void> => new Promise((resolve) => { setTimeout(resolve, ms); });
async function until<T>(what: string, ask: () => T | Promise<T>, ms = 120_000): Promise<NonNullable<T>> {
  for (const limit = Date.now() + ms; Date.now() < limit; await sleep(50)) { const v = await ask(); if (v) return v; }
  throw new Error(`timed out waiting for ${what}`);
}
const seconds = (since: number): string => `${((Date.now() - since) / 1000).toFixed(1)} s`;

// ── The servers ─────────────────────────────────────────────────────────────────

interface Run { child: ChildProcess; port: number; output(): string; exited: Promise<number | null> }
const running = new Set<Run>();
let url: URL;
function start(port: number): Run {
  const env = { ...process.env, NODE_ENV: '', OPENAI_API_KEY: '', DM_EVERY_DAYS: '', START_ZONE: 'briarvale', AUTO_MIGRATE: '1', ADMIN_TOKEN: '', HOST: '127.0.0.1', PORT: String(port), DATABASE_URL: url.href };
  // A group of its own, so that it can be killed whole.
  const child = spawn(process.execPath, ['scripts/start.mjs'], { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  let text = '';
  for (const s of [child.stdout!, child.stderr!]) s.on('data', (d) => { text += d; });
  const r: Run = { child, port, output: () => text, exited: new Promise((resolve) => { child.once('exit', (code) => { running.delete(r); setTimeout(() => resolve(code), 50); }); }) };
  running.add(r);
  return r;
}
const kill = async (r: Run): Promise<void> => { try { process.kill(-r.child.pid!, 'SIGKILL'); } catch { /* gone already */ } await r.exited; };
const health = (r: Run): Promise<{ ok: boolean; waiting?: boolean } | null> => fetch(`http://127.0.0.1:${r.port}/api/health`).then(async (x) => (x.status === 200 ? await x.json() as { ok: boolean; waiting?: boolean } : null), () => null);
const up = (r: Run, waiting: boolean): Promise<unknown> => until(`the server to be ${waiting ? 'waiting' : 'up'}`, async () => {
  if (r.child.exitCode !== null) throw new Error(`the server did not come up:\n${r.output()}`);
  const h = await health(r);
  return h && (h.waiting === true) === waiting;
});

// ── What stands before them on the internet ─────────────────────────────────────

/** Where new requests go. What is connected stays where it is. */
let target = 0;
/** Pretends that the build of the server behind it has another client: its main script under another name. */
let renamed: { from: string; to: string } | null = null;
/** Says that there is a newer client, and goes on handing out the old one: a cache somewhere in between. */
let stale: string | null = null;
let pagesServed = 0;
const edge = createServer((req, res) => {
  const path = req.url ?? '/', as = stale && path === '/api/build' ? { from: renamed?.from ?? '', to: stale } : renamed;
  if (path === '/' || path.startsWith('/?')) pagesServed++;
  const up = request({ host: '127.0.0.1', port: target, method: req.method, path: as ? path.replace(as.to, as.from) : path, headers: { ...req.headers, connection: 'close' } }, (from: IncomingMessage) => {
    const type = from.headers['content-type'] ?? '';
    if (!as || from.headers['content-encoding'] || !/html|javascript|json/.test(type)) { res.writeHead(from.statusCode!, from.headers); from.pipe(res); return; }
    const parts: Buffer[] = [];
    from.on('data', (d: Buffer) => parts.push(d)).on('end', () => {
      const body = Buffer.from(Buffer.concat(parts).toString('utf8').replaceAll(as.from, as.to));
      res.writeHead(from.statusCode!, { ...from.headers, 'content-length': body.length });
      res.end(body);
    });
  });
  // Scripts have to be read as text, to be renamed.
  if (as) up.removeHeader('accept-encoding');
  up.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end(); });
  req.pipe(up);
});
edge.on('upgrade', (req, socket, head) => {
  const to = dial(target, '127.0.0.1', () => {
    to.write(`${req.method} ${req.url} HTTP/1.1\r\n${req.rawHeaders.map((v, i) => (i % 2 ? `${v}\r\n` : `${v}: `)).join('')}\r\n`);
    if (head.length > 0) to.write(head);
    to.pipe(socket); socket.pipe(to);
  });
  for (const [a, b] of [[to, socket], [socket, to]] as const) { a.on('error', () => b.destroy()); a.on('close', () => b.destroy()); }
});

// ── Somebody plays in a real browser ────────────────────────────────────────────

const inWorld = (page: Page): Promise<unknown> => page.waitForFunction(() => { const d = window.__GAME_DEBUG__; return d?.ready && d.zone === 'briarvale' && d.player && d.entities.some((e) => e.hasView); }, null, { timeout: 240_000 });
const where = (page: Page): Promise<{ name: string; x: number; z: number }> => page.evaluate(() => { const p = window.__GAME_DEBUG__!.player!; return { name: p.name, x: p.x, z: p.z }; });
const covered = (page: Page): Promise<string | null> => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.cover')].find((c) => !c.hidden)?.textContent ?? null);
const snap = async (page: Page, name: string): Promise<void> => { if (pictures) { mkdirSync(pictures, { recursive: true }); await page.screenshot({ path: join(pictures, `${name}.jpg`), type: 'jpeg', quality: 80 }).catch(() => {}); } };

async function main(): Promise<void> {
  if (!existsSync(join(root, 'packages/client/dist/index.html'))) throw new Error('there is no built client: npm run build');
  let admin: pg.Client | null = null;
  for (const connectionString of CANDIDATES) {
    const c = new pg.Client({ connectionString, connectionTimeoutMillis: 5000 });
    try { await c.connect(); url = new URL(connectionString); url.pathname = `/${DB}`; admin = c; break; } catch { /* the next one */ }
  }
  if (!admin) throw new Error('this needs PostgreSQL: npm run db:up');
  await admin.query(`create database ${DB}`);
  await new Promise<void>((resolve) => { edge.listen(EDGE, '127.0.0.1', resolve); });
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const db = new pg.Client({ connectionString: url.href });
    db.on('error', () => {});
    let a = start(EDGE + 1);
    target = a.port;
    await up(a, false);
    await db.connect();
    // One in a browser, who walks.
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    page.setDefaultTimeout(120_000);
    const said: string[] = [];
    page.on('pageerror', (e) => said.push(e.message));
    await page.goto(`${HTTP}/?q=low`);
    await page.getByRole('button', { name: 'Create an account' }).click();
    await page.getByLabel('Username').fill('renewed.browser');
    await page.getByLabel('Password', { exact: true }).fill('a long enough password');
    await page.keyboard.press('Enter');
    await page.locator('.class-card', { hasText: 'Mage' }).click();
    await page.getByLabel('Name').fill('Emberlyn');
    await page.keyboard.press('Enter');
    await page.locator('.pick', { hasText: 'Emberlyn' }).waitFor();
    await page.keyboard.press('Enter');
    await inWorld(page);
    check('somebody plays in a browser', true);

    // And one without, who is about to find a place: that is worth experience.
    const api = accountApi(HTTP), { token } = await api.register('renewed.bot'), hero = await api.create(token, 'Wayfarer', 'warrior');
    const goal = AREAS.orchard, angle = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (i * Math.PI) / 4);
    let edgeAt = 0, dir = 0;
    for (const w of angle) { let r = 0; while (areaAt(goal.x + Math.sin(w) * r, goal.z + Math.cos(w) * r) === 'orchard') r += 0.5; if (areaAt(goal.x + Math.sin(w) * (r + 4), goal.z + Math.cos(w) * (r + 4)) === null) { edgeAt = r + 4; dir = w; break; } }
    await db.query('update characters set x = $2, z = $3, yaw = 0 where id = $1', [hero.id, goal.x + Math.sin(dir) * edgeAt, goal.z + Math.cos(dir) * edgeAt]);
    const socket = { url: `${HTTP.replace('http', 'ws')}/ws`, token, characterId: hero.id, joinTimeoutMs: 60_000 };
    let bot = await createBot(socket);
    await bot.waitFor('a first look', () => bot.server !== null);

    const change = async (what: string, ask: 'politely' | 'not at all', meanwhile: () => Promise<void> = async () => {}): Promise<Run> => {
      const old = a, next = start(old.port + 1);
      if (ask === 'politely') {
        await up(next, true);
        check(`${what}: the new server answers "waiting" while the old one plays`, (await health(old))?.ok === true);
        await meanwhile();
        const since = Date.now();
        target = next.port;
        old.child.kill('SIGTERM');
        // Taken down when it happens: the browser is slow to answer on a machine without a graphics card.
        let ended = '', upAgain = '';
        void old.exited.then(() => { ended = seconds(since); });
        const back = up(next, false).then(() => { upAgain = seconds(since); });
        await page.waitForFunction((line) => [...document.querySelectorAll<HTMLElement>('.cover')].some((c) => !c.hidden && c.textContent!.includes(line)), LINE, { timeout: 30_000 }).catch(async (err: unknown) => { await snap(page, 'no-line'); throw new Error(`the player does not read it, but: ${await covered(page)}\n${old.output().slice(-900)}\n${String(err)}`); });
        check(`${what}: the player reads "${LINE}"`, true);
        await snap(page, `${what}-line`);
        check(`${what}: the old one ends by itself, with everything saved`, await old.exited === 0 && /everything saved, bye/.test(old.output()), old.output().slice(-600));
        await back;
        console.log(`      the world was away for ${upAgain}: the old one ended after ${ended}`);
      } else {
        target = next.port;
        await kill(old);
        const since = Date.now();
        await up(next, false);
        console.log(`      the world was away for ${seconds(since)}`);
        check(`${what}: the new server had it within half a minute`, Date.now() - since < 35_000);
      }
      check(`${what}: nobody took anything away from anybody`, !/taken this world over|continues on another/.test(old.output() + next.output()));
      return (a = next);
    };

    // 1. The same client. Whoever walks has the last step, whoever finds something has found it.
    await page.evaluate(() => { (window as { kept?: boolean }).kept = true; });
    await page.locator('#view').focus();
    let steps: NodeJS.Timeout | undefined;
    let atLast = { x: 0, z: 0, xp: 0 }, before = await where(page);
    await change('same client', 'politely', async () => {
      await page.keyboard.down('w');
      const xp = bot.self.xp;
      steps = setInterval(() => { if (!bot.closed) bot.moveToward(goal.x, goal.z); }, 50);
      await bot.waitFor('something found', () => bot.self.xp > xp, 60_000);
      atLast = { x: bot.server!.x, z: bot.server!.z, xp: bot.self.xp };
      before = await where(page);
      check('the one on foot has just earned something', atLast.xp > xp, atLast);
    });
    clearInterval(steps);
    // It has gone on walking until the old server said goodbye.
    Object.assign(atLast, { x: bot.server!.x, z: bot.server!.z });
    await page.keyboard.up('w').catch(() => {});
    const again = Date.now();
    await until('the picture to come back', async () => (await covered(page)) === null);
    await inWorld(page);
    console.log(`      the browser was back ${seconds(again)} after the new server was up`);
    let now = await where(page);
    check('the browser is back in the same world, without a new page and without a login', now.name === 'Emberlyn' && await page.evaluate(() => (window as { kept?: boolean }).kept === true) && pagesServed === 1, { now, pagesServed });
    check('where it was', Math.hypot(now.x - before.x, now.z - before.z) < 4, { before, now });
    await snap(page, 'same client-back');
    bot = await createBot(socket);
    await bot.waitFor('a first look', () => bot.server !== null);
    check('the other one has what it earned in the last moment', bot.self.xp === atLast.xp, { was: atLast, is: bot.self.xp });
    check('and stands where it was in the last picture from the old server', Math.hypot(bot.server!.x - atLast.x, bot.server!.z - atLast.z) < 0.5, { was: atLast, is: bot.server });

    // 2. With a newer client: the page has to be fetched anew, once.
    const main = (await (await fetch(`${HTTP}/api/build`)).json() as { build: string }).build;
    check('the server says which client it has', /^index-[\w-]+\.js$/.test(main), main);
    before = await where(page);
    await change('newer client', 'politely', async () => { renamed = { from: main, to: main.replace('index-', 'index-newer-') }; });
    await until('the newer client', () => page.evaluate(() => (window as { kept?: boolean }).kept === undefined && document.querySelector<HTMLScriptElement>('script[type="module"]')?.src.includes('newer')).catch(() => false));
    await inWorld(page);
    now = await where(page);
    check('the browser has fetched the newer client, once, and is back by itself', now.name === 'Emberlyn' && pagesServed === 2, { now, pagesServed });
    check('where it was', Math.hypot(now.x - before.x, now.z - before.z) < 1.5, { before, now });
    await snap(page, 'newer client-back');

    // 3. Killed. And something in between keeps the old page however often it is fetched.
    before = await where(page);
    stale = main.replace('index-', 'index-newest-');
    await change('killed', 'not at all');
    await until('the one more try', () => pagesServed === 3);
    await inWorld(page);
    now = await where(page);
    check('after a crash the browser comes back by itself too', now.name === 'Emberlyn' && Math.hypot(now.x - before.x, now.z - before.z) < 4, { before, now });
    await sleep(5000);
    check('and where an old page keeps coming, it is fetched once and not for ever', pagesServed === 3 && (await covered(page)) === null, pagesServed);
    check('the page has no complaints', said.length === 0, said);
    await bot.close();
    a.child.kill('SIGTERM');
    check('and the last one stops cleanly', await a.exited === 0, a.output().slice(-400));
    await db.end();
  } finally {
    await browser.close();
    for (const r of [...running]) await kill(r);
    edge.close();
    edge.closeAllConnections();
    await admin.query(`drop database if exists ${DB} with (force)`).catch(() => {});
    await admin.end();
  }
  console.log(`Renewal: ${checks} checks passed`);
}

main().then(() => process.exit(0), (err: unknown) => { console.error(`Renewal FAILED after ${checks} checks. ${err instanceof Error ? err.stack : String(err)}`); process.exit(1); });
