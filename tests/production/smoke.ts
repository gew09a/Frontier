import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';
import { connect as dial, createServer, type AddressInfo } from 'node:net';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import pg from 'pg';
import { accountApi, createBot, type AccountApi } from '../bots/client.ts';

/**
 * The game the way it would be put online: `npm start` with the built client, NODE_ENV=production and
 * a database of its own. Needs `npm run build` first. Run by `npm run verify`, or alone:
 *
 *   npm run build
 *   npm run smoke:production
 */
const root = fileURLToPath(new URL('../..', import.meta.url));
const PORT = process.env.SMOKE_PORT || '8889', HTTP = `http://127.0.0.1:${PORT}`;
const WEAK = 'only-23-characters-long', STRONG = 'a-production-token-of-good-length';
const DB = `frontier_smoke_${process.pid}`;
const CANDIDATES = [process.env.TEST_DATABASE_URL, `postgres://frontier:frontier@127.0.0.1:${process.env.POSTGRES_PORT || 5432}/postgres`, `postgres://frontier:frontier@127.0.0.1:${process.env.EMBEDDED_PG_PORT || 54329}/postgres`].filter((u): u is string => Boolean(u));

let checks = 0;
function check(what: string, ok: boolean, saw: unknown = ''): void {
  if (!ok) throw new Error(`${what}: no. Saw: ${typeof saw === 'string' ? saw : JSON.stringify(saw)}`);
  checks++;
  console.log(`  ok  ${what}`);
}

interface Run { child: ChildProcess; output(): string; exited: Promise<number | null> }
const running = new Set<Run>();
function run(args: string[], env: Record<string, string> = {}): Run {
  const child = spawn(process.execPath, args, { cwd: root, env: { ...process.env, NODE_ENV: '', OPENAI_API_KEY: '', DM_EVERY_DAYS: '', START_ZONE: 'frontier', AUTO_MIGRATE: '', ADMIN_TOKEN: '', HOST: '127.0.0.1', PORT, DATABASE_URL: url.href, ...env }, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
  let text = '';
  for (const s of [child.stdout!, child.stderr!]) s.on('data', (d) => { text += d; });
  const r: Run = { child, output: () => text, exited: new Promise((resolve) => { child.once('exit', (code) => { running.delete(r); setTimeout(() => resolve(code), 50); }); }) };
  running.add(r);
  return r;
}
const start = (env: Record<string, string> = {}): Run => run(['scripts/start.mjs'], env);
async function up(r: Run): Promise<void> {
  for (let i = 0; i < 300; i++) {
    if (r.child.exitCode !== null) break;
    // It answers before it has the world, and says so.
    if (await fetch(`${HTTP}/api/health`).then(async (x) => x.ok && !(await x.json() as { waiting?: boolean }).waiting, () => false)) return;
    await new Promise((resolve) => { setTimeout(resolve, 200); });
  }
  throw new Error(`the server did not come up:\n${r.output()}`);
}
/** By message, because Windows has no signal that asks. */
async function stop(r: Run): Promise<void> { r.child.send('shutdown'); await r.exited; }

async function connect(): Promise<pg.Client> {
  const problems: string[] = [];
  for (const connectionString of CANDIDATES) {
    const c = new pg.Client({ connectionString, connectionTimeoutMillis: 5000 });
    try { await c.connect(); url = new URL(connectionString); url.pathname = `/${DB}`; return c; } catch (err) { problems.push((err as Error).message); }
  }
  throw new Error(`this needs PostgreSQL: npm run db:up (${problems.join('; ')})`);
}

let url: URL;
const status = async (api: AccountApi, token: string): Promise<number> => (await api.call('GET', '/api/admin/overview', undefined, token)).status;

async function refusals(): Promise<void> {
  const sandbox = run(['--import', 'tsx', 'packages/server/src/main.ts', '--ephemeral'], { NODE_ENV: 'production' });
  check('refuses to run without a database (--ephemeral)', await sandbox.exited === 1 && /--ephemeral is refused/.test(sandbox.output()), sandbox.output());
  const empty = start();
  await empty.exited;
  check('refuses a database without tables, and says what to do', /npm run db:migrate/.test(empty.output()), empty.output());
  const migrate = run(['--import', 'tsx', 'packages/server/src/db/migrateCli.ts']);
  check('npm run db:migrate prepares it', await migrate.exited === 0, migrate.output());
}

async function pages(): Promise<void> {
  const page = await fetch(`${HTTP}/`), html = await page.text();
  check('serves the built client', page.status === 200 && /<title>[^<]*Frontier/i.test(html), html.slice(0, 200));
  const script = /src="(\/assets\/[^"]+\.js)"/.exec(html)?.[1] ?? '', asset = await fetch(HTTP + script);
  check('with its script, to be kept for ever', asset.status === 200 && /javascript/.test(asset.headers.get('content-type') ?? '') && /immutable/.test(asset.headers.get('cache-control') ?? ''), script);
  const desk = await fetch(`${HTTP}/admin.html`), policy = desk.headers.get('content-security-policy') ?? '';
  check('the dashboard comes with a strict policy', desk.status === 200 && policy.startsWith("default-src 'none'; script-src 'self'") && !/unsafe|\*/.test(policy), policy);
  const config = await (await fetch(`${HTTP}/api/config`)).json();
  check('says that it saves and that there are no dev commands', config.ephemeral === false && config.dev === false, config);
}

async function inTheBrowser(): Promise<void> {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage(), said: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') said.push(m.text()); });
    page.on('pageerror', (e) => said.push(e.message));
    await page.goto(`${HTTP}/?q=low`);
    await page.getByRole('button', { name: 'Create an account' }).click();
    await page.getByLabel('Username').fill('smoke.browser');
    await page.getByLabel('Password', { exact: true }).fill('a long enough password');
    await page.keyboard.press('Enter');
    await page.locator('.class-card', { hasText: 'Mage' }).click();
    await page.getByLabel('Name').fill('Emberlyn');
    await page.keyboard.press('Enter');
    await page.locator('.pick', { hasText: 'Emberlyn' }).waitFor();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => { const d = window.__GAME_DEBUG__; return d?.ready && d.zone === 'frontier' && d.entities.every((e) => e.hasView); }, null, { timeout: 120_000 });
    check('a new player gets from the front page into the world, in a real browser', true);
    const desk = await browser.newPage();
    desk.on('console', (m) => { if (m.type() === 'error') said.push(m.text()); });
    desk.on('pageerror', (e) => said.push(e.message));
    await desk.goto(`${HTTP}/admin.html#token=${STRONG}`);
    await desk.getByRole('button', { name: 'Ask the DM now' }).waitFor({ timeout: 30_000 });
    check('the dashboard opens under its policy', !desk.url().includes(STRONG), desk.url());
    check('neither of them has anything to complain about', said.length === 0, said);
  } finally { await browser.close(); }
}

/** Bytes that go to the page, as they go over the line: whatever asked for them, a helper of the page as well. */
async function counted(): Promise<{ http: string; bytes(): number; close(): void }> {
  let n = 0;
  const s = createServer((page) => { const game = dial(Number(PORT), '127.0.0.1'); game.on('data', (d: Buffer) => { n += d.length; }); page.pipe(game).pipe(page); for (const [a, b] of [[page, game], [game, page]] as const) { a.on('error', () => b.destroy()); a.on('close', () => b.destroy()); } });
  await new Promise<void>((r) => { s.listen(0, '127.0.0.1', r); });
  return { http: `http://127.0.0.1:${(s.address() as AddressInfo).port}`, bytes: () => n, close: () => { s.close(); } };
}

/** A guest with a link: name, class, play. And the server goes and comes back while he stands there. */
async function theSecondWorld(): Promise<void> {
  const on = { AUTO_MIGRATE: '1', SECOND_WORLD: '1', FRONT: '1', DEEP: '1', LAND: 'new' }, there = async (): Promise<any> => { for (let i = 0; i < 300; i++) { const r = await fetch(`${HTTP}/frontline/api/config`).catch(() => null); if (r?.ok) return r.json(); await new Promise((d) => { setTimeout(d, 200); }); } throw new Error('the second world did not come up'); };
  let s = start(on); await up(s);
  const says = await there(), first = await (await fetch(`${HTTP}/api/config`)).json();
  check('two worlds, and what is tried is on in the second alone', first.worlds?.length === 2 && first.old === true && !first.land && says.front === true && says.land === true && !says.old, { first, says });
  const line = await counted(), browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage(), said: string[] = [], mb = (n: number): string => `${(n / 1e6).toFixed(1)} MB`; let loads = 0;
    page.on('pageerror', (e) => said.push(e.message)); page.on('domcontentloaded', () => { loads++; });
    await page.goto(`${line.http}/?world=frontline`);
    await page.getByRole('button', { name: 'Create an account' }).click();
    check('the link opens the second world, and its page is laid out as its server says', await page.evaluate(() => { const g = globalThis as unknown as { frontierWorld?: string; frontierFront?: unknown; frontierSaid?: { frontline?: { land?: boolean } } }; return g.frontierWorld === 'frontline' && g.frontierFront === true && g.frontierSaid?.frontline?.land === true; }) && loads <= 2, loads);
    console.log(`      start screen: ${mb(line.bytes())}`);
    await page.getByLabel('Username').fill('smoke.guest');
    await page.getByLabel('Password', { exact: true }).fill('a long enough password');
    await page.keyboard.press('Enter');
    await page.locator('.class-card', { hasText: 'Warrior' }).click();
    await page.getByLabel('Name').fill('Guestling');
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: /^Play/ }).click();
    const inside = (): Promise<unknown> => page.waitForFunction(() => { const d = window.__GAME_DEBUG__; return d?.ready && d.net.connected && d.zone === 'continent'; }, null, { timeout: 180_000 });
    await inside(); console.log(`      in the world: ${mb(line.bytes())}`);
    check('name, class, play: he is in the second world', true);
    await page.waitForTimeout(60_000); console.log(`      a minute later: ${mb(line.bytes())}`);
    const before = await page.evaluate(() => ({ ...window.__GAME_DEBUG__!.player! })); await stop(s); s = start(on); await up(s); await there(); await inside();
    const after = await page.evaluate(() => ({ ...window.__GAME_DEBUG__!.player! }));
    check('the server goes and comes, and he stands where he stood, without touching a key', Math.hypot(before.x - after.x, before.z - after.z) < 3, { before, after });
    await page.goto(`${line.http}/?world=aldermark`); await page.getByRole('radio', { name: /^The Aldermark/ }).waitFor();
    check('nothing broke on the page', said.length === 0, said);
  } finally { await browser.close(); line.close(); await stop(s); }
}

/** The Proving Ground as a server of its own (PROVING=1): no database, the page, two people in the pit, and the way there from the game's start screen. */
async function theProvingGround(): Promise<void> {
  const no = start({ PROVING: '1' }); const code = await no.exited; check('does not start with a database', code !== 0 && /must not be given a database/.test(no.output()), no.output());
  const s = start({ PROVING: '1', DATABASE_URL: '', START_ZONE: '', ADMIN_TOKEN: '' }); await up(s);
  const info = await (await fetch(`${HTTP}/api/config`)).json() as { ephemeral: boolean; dev: boolean; startZone: string }; check('plays the pit, saves nothing, and has no dev commands', info.ephemeral && !info.dev && info.startZone === 'proving_pit', info);
  check('answers under the name of its world too', (await (await fetch(`${HTTP}/frontline/api/config`)).json() as { startZone: string }).startZone === 'proving_pit'); check('serves the page', (await fetch(`${HTTP}/?world=frontline`).then((r) => r.text())).includes('<script'));
  const [a, b] = await Promise.all(['Anna', 'Bert'].map((name) => createBot({ url: `${HTTP.replace('http', 'ws')}/frontline/ws`, name, classId: 'warrior' })));
  a!.send({ t: 'dev', cmd: { k: 'god', on: true } }); await a!.waitFor('a no', () => a!.messages.some((m) => m.t === 'notice' && /Dev commands are disabled/.test(m.text)));
  const open = (await (await fetch(`${HTTP}/api/rooms`)).json() as { rooms: { name: string; people: number }[] }).rooms; check('says which rooms there are', open.length === 1 && open[0]!.people === 2, open);
  a!.send({ t: 'proving', do: 'start' }); await b!.waitFor('the match', () => b!.messages.some((m) => m.t === 'proving' && m.s.phase === 'countdown')); check('two people are in one match', b!.messages.some((m) => m.t === 'proving' && m.s.people.filter((q) => ['Anna', 'Bert'].includes(q.name)).length === 2));
  await a!.close(); await b!.close(); await stop(s); check('stops when asked, and speaks of no saving', /shutting down/.test(s.output()) && !/everything saved/.test(s.output()), s.output());
}

async function main(): Promise<void> {
  if (!existsSync(join(root, 'packages/client/dist/admin.html'))) throw new Error('there is no built client: npm run build');
  const admin = await connect();
  await admin.query(`create database ${DB}`);
  try {
    await refusals();

    let s = start({ ADMIN_TOKEN: WEAK });
    await up(s);
    const api = accountApi(HTTP);
    await pages();
    check('no admin API with a short token, and the log says why', await status(api, WEAK) === 404 && /the admin API stays off/.test(s.output()), s.output());
    const { token } = await api.register('smoke.bot'), hero = await api.create(token, 'Smokey', 'warrior');
    const bot = await createBot({ url: `${HTTP.replace('http', 'ws')}/ws`, token, characterId: hero.id });
    bot.send({ t: 'dev', cmd: { k: 'level', level: 20 } });
    await bot.waitFor('an answer', () => bot.messages.some((m) => m.t === 'notice' && /Dev commands are disabled/.test(m.text)));
    check('dev commands do nothing', bot.me.lvl === 1, bot.me.lvl);
    await bot.close();
    await stop(s);
    check('stops when asked, with everything saved', /everything saved, bye/.test(s.output()), s.output());

    s = start({ ADMIN_TOKEN: STRONG });
    await up(s);
    check('with a strong token there is an admin API, for whoever has it', await status(api, STRONG) === 200 && await status(api, WEAK) === 401);
    check('the character is still there', (await api.characters(token)).some((c) => c.name === 'Smokey'));
    await inTheBrowser();
    check('no key in the log', !s.output().includes(STRONG), 'the token');
    await stop(s);
    await theSecondWorld();
    await theProvingGround();
  } finally {
    for (const r of running) { r.child.kill('SIGKILL'); await r.exited; }
    await admin.query(`drop database if exists ${DB} with (force)`).catch(() => {});
    await admin.end();
  }
  console.log(`Production smoke: ${checks} checks passed`);
}

main().catch((err: unknown) => { console.error(`Production smoke FAILED after ${checks} checks. ${err instanceof Error ? err.message : String(err)}`); process.exit(1); });
