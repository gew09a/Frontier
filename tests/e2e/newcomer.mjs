/**
 * The first hours as somebody who knows nothing, in the real client, from the login on, with a picture at every step.
 *   node tests/e2e/newcomer.mjs out=/tmp/first class=warrior minutes=15 [steps=file.json] [every=20] [q=low] [size=1280x720] [share=0.4] [wall=330] [keep=1]
 * Who goes where the arrow goes is newcomer.ts. Here are the windows: read, pictured, and answered with the keys that stand on them.
 * steps: a list, one after the other: {"dev":{...}} {"chat":"/ready 6"} {"at":[x,z]} {"look":[yaw,pitch]} {"shot":"name"} {"key":"KeyM"} {"wait":ms} {"go":[x,z,r]} {"play":seconds} {"until":"code (gets d)","s":60} {"interact":"bram"} {"click":"words on a button"}
 * keep=1: the database stays, and the next run with the same `out` goes on with the same character. wall: seconds for everything.
 * Out: pictures, and log.txt with what stood on the screen at each, what lay on top of something else, and which text was cut off.
 */
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from '@playwright/test';

const opt = Object.fromEntries(process.argv.slice(2).map((a) => { const i = a.indexOf('='); return i < 0 ? [a, '1'] : [a.slice(0, i), a.slice(i + 1)]; }));
const root = new URL('../../', import.meta.url).pathname, out = opt.out ?? '/tmp/newcomer', cls = opt.class ?? 'warrior', [W, H] = (opt.size ?? '1280x720').split('x').map(Number), PORT = opt.port ?? '8993', CP = String(Number(PORT) - 3500), DB = `frontier_newcomer_${PORT}`;
mkdirSync(out, { recursive: true });
const t0 = Date.now(), say = (...a) => { const l = `${((Date.now() - t0) / 1000).toFixed(0).padStart(4)} ${a.join(' ')}`; console.log(l); appendFileSync(`${out}/log.txt`, `${l}\n`); };

// ── The game ──
const pg = createRequire(import.meta.url)('pg'), sql = async (...q) => { const c = new pg.Client({ connectionString: 'postgres://frontier:frontier@127.0.0.1:5432/postgres' }); await c.connect(); try { for (const s of q) await c.query(s); } finally { await c.end(); } };
const memory = `${out}/state.json`, old = opt.keep && existsSync(memory) ? JSON.parse(readFileSync(memory, 'utf8')) : null;
if (!old) await sql(`drop database if exists ${DB} with (force)`, `create database ${DB}`);
const DAY = 48 * 60000, now = (Date.now() % DAY) / DAY, SHIFT = opt.share ? Math.round(((Number(opt.share) - now + 1) % 1) * DAY) : 0;
writeFileSync(`${out}/clock.cjs`, `const real = Date.now.bind(Date); Date.now = () => real() + ${SHIFT};`);
const env = { ...process.env, PORT, CLIENT_PORT: CP, CLIENT_NO_HMR: '1', VITE_CACHE_DIR: opt.cache ?? '/tmp/newcomer-vite', NODE_ENV: 'development', DEV_COMMANDS: '1', START_ZONE: 'briarvale', DATABASE_URL: `postgres://frontier:frontier@127.0.0.1:5432/${DB}` };
const server = spawn(process.execPath, ['--require', `${out}/clock.cjs`, '--import', 'tsx', 'packages/server/src/main.ts'], { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'] });
const vite = spawn(process.execPath, [createRequire(import.meta.url).resolve('vite/package.json').replace('package.json', 'bin/vite.js'), '--config', 'vite.config.ts'], { cwd: `${root}packages/client`, env, stdio: ['ignore', 'pipe', 'pipe'] });
for (const s of [server.stdout, server.stderr, vite.stderr]) s.on('data', (c) => { if (/error|refused|fatal/i.test(String(c))) say('|', String(c).slice(0, 300)); });
let browser = null, over = false;
const quit = async (code) => {
  if (over) return; over = true;
  try { await Promise.race([browser?.close(), new Promise((r) => setTimeout(r, 4000))]); } catch { /* gone already */ }
  // An orderly goodbye: whoever plays on next time wants to have been saved.
  server.kill('SIGTERM'); vite.kill('SIGKILL');
  await Promise.race([new Promise((r) => server.once('exit', r)), new Promise((r) => setTimeout(r, 6000))]); server.kill('SIGKILL');
  if (!opt.keep) await sql(`drop database if exists ${DB} with (force)`).catch(() => {});
  process.exit(code);
};
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => void quit(3));
process.on('unhandledRejection', (e) => { say('BROKE', String(e?.stack ?? e).slice(0, 700)); void quit(1); });
const WALL = Number(opt.wall ?? 330) * 1000, late = () => Date.now() - t0 > WALL;
setTimeout(() => { say('too long'); void quit(4); }, WALL + 45_000);
for (let i = 0; i < 400; i++) { const ok = (u) => fetch(u).then((r) => r.ok, () => false); if (await ok(`http://127.0.0.1:${PORT}/api/health`) && await ok(`http://127.0.0.1:${CP}/`)) break; await new Promise((r) => setTimeout(r, 300)); }
say('the server is up');

browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: W, height: H } }), wait = (ms) => page.waitForTimeout(ms);
page.setDefaultTimeout(120_000);
if (SHIFT) await page.addInitScript(`{ const real = Date.now.bind(Date); Date.now = () => real() + ${SHIFT}; }`);
await page.addInitScript({ path: new URL('./eyesShut.js', import.meta.url).pathname });
page.on('pageerror', (e) => say('[page error]', (e.stack ?? e.message).slice(0, 400)));
page.on('console', (m) => { if (m.type() === 'error') say('[error]', m.text().slice(0, 300)); });

// ── Looking ──
/** What stands on the screen, what lies on top of what, and which words do not fit. */
const reading = () => page.evaluate(() => {
  const seen = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 3 && r.height > 3 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.15 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight && !e.closest('[hidden]'); };
  const words = (e) => (e.innerText ?? '').replace(/\s+/g, ' ').trim(), of = (q) => [...document.querySelectorAll(q)].filter(seen).map(words).filter(Boolean);
  const parts = [...document.querySelectorAll('.win, .guide__card, .quest, .compass, .prompt, .toast, .sign, .chat, .mini, .hb, .uf, .xp, .voice, .feat, .moment, .zone, .cb, .err, .np')].filter(seen).filter((e) => words(e) || e.matches('.mini, .hb')), clash = [];
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
    const a = parts[i], b = parts[j]; if (a.contains(b) || b.contains(a) || (a.matches('.np') !== b.matches('.np') && ![a, b].some((e) => e.matches('.win')))) continue;
    const p = a.getBoundingClientRect(), q = b.getBoundingClientRect(), w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
    if (w > 4 && h > 4 && (w * h) / Math.min(p.width * p.height, q.width * q.height) > 0.12) clash.push(`${a.className.split(' ').slice(0, 2).join('.')} "${words(a).slice(0, 26)}" x ${b.className.split(' ').slice(0, 2).join('.')} "${words(b).slice(0, 26)}"`);
  }
  const cut = [...document.querySelectorAll('#ui *')].filter((e) => e.children.length === 0 && e.textContent.trim() && seen(e) && (e.scrollWidth > e.clientWidth + 1) && e.clientWidth > 0 && getComputedStyle(e).overflow !== 'visible').map((e) => `${e.className}: ${words(e).slice(0, 60)}`);
  const d = window.__GAME_DEBUG__, n = window.__NEW__, p = d?.player;
  return { win: of('.win')[0]?.slice(0, 1200), quests: of('.quest'), hint: of('.guide__card')[0], prompt: of('.prompt')[0], news: of('.toast, .sign, .voice, .feat, .moment, .zone, .err'), clash, cut, who: p && `L${p.level} ${Math.round((100 * p.hp) / p.maxHp)}% at ${p.x.toFixed(0)},${p.y.toFixed(1)},${p.z.toFixed(0)} ${d.vale.area ?? ''}`, near: d?.entities?.filter((e) => e.distance < 40).length, note: n?.note, task: n?.task, played: n?.played ?? 0 };
});
const clock = (ms) => `${String(Math.floor(ms / 60000)).padStart(2, '0')}.${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
let nr = old?.nr ?? 0; const fewer = !!opt.steps;
const base = old?.played ?? 0;
async function shot(name) {
  const r = await reading(), file = `${String(++nr).padStart(3, '0')}-${clock(base + r.played)}-${name.replace(/[^\w-]+/g, '_').slice(0, 40)}.jpg`;
  const god = await page.evaluate(() => { const d = window.__GAME_DEBUG__; if (!d?.player) return false; d.dev({ k: 'god', on: true }); return true; });
  await page.evaluate(() => window.__eyes?.(true)); await wait(Number(opt.look ?? 1500));
  await page.screenshot({ path: `${out}/${file}`, type: 'jpeg', quality: 86, timeout: 120_000 }).catch((e) => say('no picture', String(e).slice(0, 120)));
  await page.evaluate(() => window.__eyes?.(false)); if (god) await page.evaluate(() => window.__GAME_DEBUG__.dev({ k: 'god', on: false }));
  say(`# ${file} ${r.who ?? ''} near ${r.near ?? ''} | ${r.note ?? ''}`);
  for (const [k, v] of [['quests', r.quests?.join(' || ')], ['hint', r.hint], ['prompt', r.prompt], ['news', r.news?.join(' || ')], ['window', r.win], ['ON TOP OF EACH OTHER', r.clash?.join('; ')], ['CUT OFF', r.cut?.join('; ')]]) if (v) say(`     ${k}: ${v}`);
}
const heading = (name) => page.getByRole('heading', { name, exact: true });

// ── In ──
await page.goto(`http://127.0.0.1:${CP}/?q=${opt.q ?? 'low'}`);
await page.getByLabel('Username').waitFor();
const me = old ?? { user: `new.${randomUUID().slice(0, 8)}`, word: randomUUID(), name: opt.name ?? (cls === 'mage' ? 'Isolde' : 'Osric'), cls };
if (!old) {
  await wait(3500); if (!fewer) await shot('login');
  await page.getByRole('button', { name: 'Create an account' }).click(); await wait(500); if (!fewer) await shot('account');
  await page.getByLabel('Username').fill(me.user); await page.getByLabel('Password', { exact: true }).fill(me.word); await page.keyboard.press('Enter');
  await heading('New character').waitFor(); await wait(900); if (!fewer) await shot('new-character');
  await page.locator('.class-card', { hasText: new RegExp(cls, 'i') }).click(); await page.getByLabel('Name').fill(me.name); await wait(900); if (!fewer) await shot('class-and-name');
  await page.keyboard.press('Enter'); await page.locator('.pick', { hasText: me.name }).waitFor(); await wait(700); if (!fewer) await shot('my-characters');
} else { await page.getByLabel('Username').fill(me.user); await page.getByLabel('Password', { exact: true }).fill(me.word); await page.keyboard.press('Enter'); await page.locator('.pick', { hasText: me.name }).waitFor(); }
await page.keyboard.press('Enter'); await wait(500); if (!old && !fewer) await shot('on-the-way-in');
const inside = () => page.waitForFunction(() => { const d = window.__GAME_DEBUG__; return d?.ready && d.player && d.entities.length > 1 && !document.querySelector('.cover:not([hidden])'); }, null, { timeout: 200_000 });
await inside(); say('in the world'); await wait(1200);
await page.evaluate(async ([at, every]) => { const m = await import(/* @vite-ignore */ at); const n = m.play(every); n.held = true; }, [`/@fs${new URL('./newcomer.ts', import.meta.url).pathname}`, Number(opt.every ?? 20) * 1000]);
if (!old && !fewer) await shot('first-sight');

// ── Playing ──
const shown = new Set();
/** A window is open: read it, look at it if it says something new, and press the key that stands on the button. */
async function answer() {
  for (let i = 0; i < 14; i++) {
    const w = await page.evaluate(() => { const e = document.querySelector('.win:not([hidden])'); return e && { id: [...e.classList].find((c) => c.startsWith('win--')), text: (e.innerText ?? '').replace(/\s+/g, ' ').trim(), big: !!e.querySelector('.btn--big:not(:disabled)'), say: !!e.querySelector('.is-answer'), mark: !!e.querySelector('.talk__list:not([hidden]) .is-ready, .talk__list:not([hidden]) .is-available') }; });
    if (!w) return;
    const key = w.text.replace(/\d+/g, '').slice(0, 260);
    if (!shown.has(key)) { shown.add(key); await shot(`${w.id.slice(5)}`); }
    // A trainer: what one can pay for, and out again.
    if (w.id === 'win--trainer') { const b = page.locator('.win--trainer .lesson button:not(:disabled)').first(); if (await b.count()) { await b.click({ timeout: 3000 }).catch(() => {}); await wait(700); continue; } await page.keyboard.press('Escape'); await wait(400); continue; }
    if (w.id === 'win--talk' || w.id === 'win--offers') {
      const teach = page.locator('.win--talk').getByRole('button', { name: /teach/i }).first();
      if (!w.big && !w.mark && !w.say && await page.evaluate(() => document.querySelector('.guide__h')?.textContent === 'Learn something') && await teach.isVisible().catch(() => false)) { await teach.click({ timeout: 3000 }).catch(() => {}); await wait(600); continue; }
      // The way goes on in the other world: the carter is asked for it, once there is nothing else to hear from him.
      const ride = page.locator('.win--talk').getByRole('button', { name: /Dawnhold Road/i }).first();
      if (!w.big && !w.mark && !w.say && await page.evaluate(() => window.__NEW__.coach) && await ride.isVisible().catch(() => false)) { await ride.click({ timeout: 3000 }).catch(() => {}); await wait(3000); await inside(); await wait(2500); await shot('arrival'); return; }
      // Whoever is to be walked home wants to hear that one is ready.
      const lead = page.locator('.win--talk').getByRole('button', { name: /I am ready/i }).first();
      if (!w.big && await lead.isVisible().catch(() => false)) { await lead.click({ timeout: 3000 }).catch(() => {}); await wait(900); continue; }
      // A decision wants its own key; the warrior takes the first, the others the second (as in tests/bots/valeHour.ts).
      if (w.say && !w.big) { await page.keyboard.press(cls === 'warrior' ? 'Digit1' : 'Digit2'); await wait(900); continue; }
      if (w.big || w.mark || w.say) { await page.keyboard.press('Enter'); await wait(650); continue; }
    }
    await page.keyboard.press('Escape'); await wait(400);
  }
  say('a window that does not close'); await shot('window-stays');
}
async function playFor(seconds) {
  const from = await page.evaluate(() => { window.__NEW__.held = false; return window.__NEW__.played; }); let task = '';
  for (;;) {
    const n = await page.evaluate(() => { const n = window.__NEW__; return { ask: n.ask, played: n.played, task: n.task.split(' | ')[0], note: n.note, wish: n.wish, win: !!document.querySelector('.win:not([hidden])'), stuck: n.stuck.splice(0), helped: n.helped.splice(0) }; });
    for (const s of n.stuck) say('     in the way:', s);
    for (const s of n.helped) say('     HELPED:', s);
    if (n.note.startsWith('BROKE')) { say(n.note); await page.evaluate(() => { window.__NEW__.note = ''; }); }
    if (n.win) await answer();
    if (n.ask) { await shot(n.ask); await page.evaluate(() => { window.__NEW__.ask = null; }); }
    else if (n.task !== task && !n.win) { task = n.task; await page.evaluate(() => { window.__NEW__.held = true; }); await wait(700); await shot('new-work'); await page.evaluate(() => { window.__NEW__.held = false; }); }
    if (n.played - from > seconds * 1000 || late() || (seconds === Infinity && !n.wish)) break;
    await wait(200);
  }
  await page.evaluate(() => { window.__NEW__.held = true; window.__GAME_DEBUG__.setMove(0, 0); });
}
const steps = opt.steps ? JSON.parse(readFileSync(opt.steps, 'utf8')) : [{ play: Number(opt.minutes ?? 15) * 60 }];
for (const s of steps) {
  if (late()) { say('no time left before', JSON.stringify(s).slice(0, 120)); break; }
  try {
    if (s.dev) for (const c of [s.dev].flat()) { await page.evaluate((x) => window.__GAME_DEBUG__.dev(x), c); await wait(s.wait ?? 400); }
    if (s.chat) { await page.keyboard.press('Enter'); await wait(250); await page.keyboard.type(s.chat); await page.keyboard.press('Enter'); await wait(1200); await inside(); }
    if (s.at) { await page.evaluate(([x, z]) => window.__GAME_DEBUG__.dev({ k: 'teleport', x, z }), s.at); await wait(1300); await inside(); }
    if (s.look) await page.evaluate(([y, p]) => window.__GAME_DEBUG__.look(y, p), s.look);
    if (s.key) for (const k of [s.key].flat()) { await page.keyboard.press(k); await wait(500); }
    // A row or a button with these words on it, in whatever window is open.
    if (s.click) { await page.locator('.win:not([hidden])').getByRole('button', { name: new RegExp(s.click, 'i') }).first().click({ timeout: 8000 }); await wait(700); }
    if (s.interact) { await page.evaluate((w) => { const d = window.__GAME_DEBUG__, e = d.entities.find((x) => x.meta.who === w); if (e) d.interact(e.id); }, s.interact); await wait(1200); }
    if (s.eval) say('=', JSON.stringify(await page.evaluate(`((d) => (${s.eval}))(window.__GAME_DEBUG__)`))?.slice(0, 900));
    if (s.until) await page.waitForFunction(`((d) => (${s.until}))(window.__GAME_DEBUG__)`, null, { timeout: (s.s ?? 60) * 1000 });
    if (s.go) { await page.evaluate(([x, z, r]) => { window.__NEW__.wish = { x, z, r: r ?? 2 }; }, s.go); await playFor(Infinity); }
    if (s.play) await playFor(s.play);
    if (s.wait && !s.dev) await wait(s.wait);
    if (s.shot) await shot(s.shot);
  } catch (e) { say('FAILED', JSON.stringify(s).slice(0, 120), String(e).slice(0, 300)); }
}
const end = await page.evaluate(() => { const d = window.__GAME_DEBUG__, n = window.__NEW__; return { played: n.played, deaths: n.deaths, level: d.player?.level, done: d.vale.done, log: d.vale.log.map((t) => `${t.id} ${t.status} ${t.parts}`) }; });
say('the end', JSON.stringify(end));
writeFileSync(memory, JSON.stringify({ ...me, nr, played: base + end.played }));
await quit(0);
