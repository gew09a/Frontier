import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium, type Page } from '@playwright/test';
import { build, preview } from 'vite';
import type { GameDebug } from '../../packages/client/src/debug/types.ts';
import { layers, listen, longest } from './longest.ts';

/**
 * What a great battle costs a page: one player in the second world (--world=aldermark: in Briarvale), hundreds of soldiers before him, all of them moving. Times are those of our own
 * code on this machine's processor (nothing is painted but the pictures that are kept, see e2e/eyesShut.js); calls and triangles are what a graphics
 * card would be asked for.
 *   npx tsx tests/bots/battlePage.ts [--foes=100,200,300] [--how=stand,come] [--graphics=auto,potato] [--size=1280x720] [--settle=30] [--profile] [--trace: what lay in the longest waits] [--layers: what the browser lays over the picture] [--bare: the instruments are not painted; without a card that is most of what one waits for] [--shots: pictures; they take the painter seconds and what is measured after one of them is worth nothing] [--out=/tmp/battle] [--port=5480] [--keep]
 */
const arg = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or, has = (name: string): boolean => process.argv.includes(`--${name}`);
const ROOT = fileURLToPath(new URL('../..', import.meta.url)), OUT = arg('out', '/tmp/battle'), PORT = Number(arg('port', '5480')), GAME = PORT + 1, DIST = `${OUT}/dist`, [W = 1280, H = 720] = arg('size', '1280x720').split('x').map(Number), WORLD = arg('world', 'frontline'), wait = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); });
mkdirSync(OUT, { recursive: true });
process.env.PORT = String(GAME); process.env.CLIENT_PORT = String(PORT);
const eyes = { name: 'eyes-shut', transformIndexHtml: () => [{ tag: 'script', children: readFileSync(new URL('../e2e/eyesShut.js', import.meta.url), 'utf8'), injectTo: 'head-prepend' as const }] };
if (!has('built') || !existsSync(`${DIST}/index.html`)) await build({ root: `${ROOT}packages/client`, mode: 'e2e', logLevel: 'warn', plugins: [eyes], build: { outDir: DIST, emptyOutDir: true, minify: false } });
const web = await preview({ root: `${ROOT}packages/client`, mode: 'e2e', logLevel: 'silent', build: { outDir: DIST }, preview: { port: PORT, strictPort: true, proxy: { '/ws': { target: `ws://127.0.0.1:${GAME}`, ws: true }, '/frontline/ws': { target: `ws://127.0.0.1:${GAME}`, ws: true, rewrite: () => '/ws' }, '/frontline/api': { target: `http://127.0.0.1:${GAME}`, rewrite: (p: string) => p.replace('/frontline', '') }, '/api': { target: `http://127.0.0.1:${GAME}` } } } });
const server = spawn(process.execPath, ['--import', 'tsx', 'packages/server/src/main.ts', '--ephemeral'], { cwd: ROOT, env: { ...process.env, WORLD: WORLD === 'aldermark' ? '' : WORLD, START_ZONE: WORLD === 'aldermark' ? 'briarvale' : '', PORT: String(GAME), DATABASE_URL: '', OPENAI_API_KEY: '', NODE_ENV: '' }, stdio: ['ignore', 'pipe', 'inherit'] });
server.stdout.on('data', (d: Buffer) => { if (/fail|error/i.test(String(d))) console.log(String(d).slice(0, 400)); });
for (let i = 0; i < 120; i++) { if (await fetch(`http://127.0.0.1:${GAME}/api/health`).then((r) => r.ok, () => false)) break; await wait(500); }
const browser = await chromium.launch({ executablePath: existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : process.env.CHROMIUM_PATH, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const stop = async (): Promise<void> => { await browser.close().catch(() => {}); server.kill('SIGINT'); await web.close(); };
process.on('SIGINT', () => { void stop().then(() => process.exit(1)); });
const ask = <T>(page: Page, fn: (d: GameDebug) => T): Promise<T> => page.evaluate(`(${fn.toString()})(window.__GAME_DEBUG__)`) as Promise<T>, dev = (page: Page, cmd: object): Promise<void> => page.evaluate((c) => window.__GAME_DEBUG__!.dev(c as never), cmd);

interface Node { id: number; callFrame: { functionName: string; lineNumber: number }; children?: number[] }
function dearest(p: { nodes: Node[]; samples?: number[] }, n: number): string[] {
  const by = new Map(p.nodes.map((x) => [x.id, x])), up = new Map<number, number>(), self = new Map<string, number>(), all = new Map<string, number>(), name = (id: number): string => { const f = by.get(id)!.callFrame; return `${f.functionName || '(anonymous)'}:${f.lineNumber + 1}`; };
  for (const x of p.nodes) for (const c of x.children ?? []) up.set(c, x.id);
  let busy = 0;
  for (const id of p.samples ?? []) { const top = name(id); if (/^\((idle|program)/.test(top)) continue; busy++; self.set(top, (self.get(top) ?? 0) + 1); const seen = new Set<string>(); for (let k: number | undefined = id; k !== undefined; k = up.get(k)) seen.add(name(k)); for (const s of seen) all.set(s, (all.get(s) ?? 0) + 1); }
  return [...all].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${((100 * v) / busy).toFixed(1).padStart(5)} % ${((100 * (self.get(k) ?? 0)) / busy).toFixed(1).padStart(5)} % self  ${k}`);
}

try {
  // The nearest open ground there is in the land as it is drawn today.
  let at = arg('at', '2,70').split(',').map(Number);
  if (WORLD !== 'aldermark' && !arg('at', '')) { process.env.WORLD = WORLD; (await import('../../packages/server/src/world/land.ts')).installRealLand(); const g = (await import('./battle.ts')).openGround(); at = [g.x, g.z]; console.log(`open ground at ${at.join(', ')}`); }
  for (const graphics of arg('graphics', 'auto').split(',')) {
    const page = await browser.newPage({ viewport: { width: W, height: H } });
    page.on('pageerror', (e) => console.log('[pageerror]', e.message, e.stack?.split('\n')[1] ?? ''));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load/.test(m.text())) console.log(`[error] ${m.text().slice(0, 300)}`); });
    await page.goto(`http://127.0.0.1:${PORT}/?world=${WORLD}&autojoin=1&name=Watcher&class=warrior&q=high&graphics=${graphics}`, { timeout: 120_000 });
    await page.waitForFunction(() => window.__GAME_DEBUG__?.ready && window.__GAME_DEBUG__.entities.length > 0, null, { timeout: 240_000 });
    await dev(page, { k: 'god', on: true }); await dev(page, { k: 'teleport', x: at[0]!, z: at[1]! }); await wait(6000);
    await page.evaluate(() => { (window as unknown as { __blind(on: boolean): void }).__blind(true); window.__GAME_DEBUG__!.look(Math.PI, 0.2); });
    await page.waitForFunction(() => !document.querySelector('.cover:not([hidden])'), null, { timeout: 60_000 });
    // Until everybody who lives here has been made beforehand (game/larder.ts): nobody measures that.
    await wait(Number(arg('settle', '30')) * 1000);
    if (has('bare')) await page.addStyleTag({ content: '#ui, #ui * { visibility: hidden !important }' });
    // How quick this machine is today: the same small piece of work, the best of nine. Times of two runs are only to be compared through this.
    const yard = await page.evaluate(() => { let best = Infinity; for (let r = 0; r < 9; r++) { const t = performance.now(), m = new Map<number, number>(); let s = 0; for (let i = 0; i < 60_000; i++) { m.set(i % 977, i); s += Math.atan2(i, s + 1) * (m.get((i * 7) % 977) ?? 1); } best = Math.min(best, performance.now() - t + (s === 0.5 ? 1 : 0)); } return best; });
    console.log(`yard ${yard.toFixed(2)} ms`);
    const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable');
    for (const how of arg('how', 'stand,come').split(',')) for (const foes of [0, ...arg('foes', '100,200,300').split(',').map(Number)]) {
      if (foes === 0 && how !== arg('how', 'stand,come').split(',')[0]) continue;
      // On a machine that paints a picture for seconds the line may have gone meanwhile: then he is somebody new, at the portal.
      await page.waitForFunction(() => window.__GAME_DEBUG__!.net.connected && window.__GAME_DEBUG__!.player !== null, null, { timeout: 60_000 });
      await dev(page, { k: 'army', n: 0, how: 'away' }); await dev(page, { k: 'god', on: true }); await dev(page, { k: 'teleport', x: at[0]!, z: at[1]! });
      await page.waitForFunction(([x, z]) => { const p = window.__GAME_DEBUG__!.player; return p !== null && Math.hypot(p.x - x!, p.z - z!) < 12 && !document.querySelector('.cover:not([hidden])'); }, at, { timeout: 90_000 }); await wait(4000);
      // His face where the camera looks: there they will stand.
      await page.evaluate(() => { const d = window.__GAME_DEBUG__!; d.look(Math.PI, 0.2); d.setMove(0, -1); }); await wait(500); await ask(page, (d) => { d.setMove(0, 0); }); await wait(500);
      const t1 = Date.now(); if (foes > 0) await dev(page, { k: 'army', n: foes, how });
      const all = await page.waitForFunction((n) => { const d = window.__GAME_DEBUG__!, b = d.bodies.filter((q) => q.kind === 'enemy' && q.there === 1); return b.length >= n * 0.9; }, foes, { timeout: 60_000 }).then(() => ((Date.now() - t1) / 1000).toFixed(1), () => 'never');
      await wait(3000);
      if (has('profile')) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
      if (has('layers')) for (const l of await layers(page, 6, 24)) console.log(`   ${l}`);
      if (has('trace')) await listen(browser, page);
      await ask(page, (d) => { d.frames(); });
      const heap = async (): Promise<number> => ((await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'JSHeapUsedSize')?.value ?? 0) / 2 ** 20, bytes = await ask(page, (d) => d.net.bytesIn), t0 = Date.now(); let garbage = 0, last = await heap();
      while (Date.now() - t0 < Number(arg('seconds', '8')) * 1000) { await wait(400); const h = await heap(); if (h > last) garbage += h - last; last = h; }
      const s = (Date.now() - t0) / 1000, f = (await ask(page, (d) => d.frames())) ?? { own: {}, median: NaN, worst: NaN, longest: NaN }, kb = ((await ask(page, (d) => d.net.bytesIn)) - bytes) / 1024 / s, q = await ask(page, (d) => ({ calls: d.drawCalls, tris: d.triangles, at: [Math.round(d.player!.x), Math.round(d.player!.z)], hp: d.player!.hp, near: d.entities.length, bodies: d.bodies.length, on: d.bodies.filter((b) => b.onScreen).length, plates: document.querySelectorAll('.np:not([hidden])').length, fight: d.entities.filter((e) => e.state === 'combat').length }));
      console.log(`${graphics} ${how} ${foes}: own ${Object.values(f.own).reduce((a, b) => a + b, 0).toFixed(1)} ms a picture (${Object.entries(f.own).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}), median ${f.median} worst ${f.worst} longest ${f.longest} (${(f as { hitchIn?: string }).hitchIn} ${(f as { hitchPart?: number }).hitchPart}); ${q.calls} calls, ${(q.tris / 1000).toFixed(0)}k triangles, ${(garbage / s).toFixed(1)} MB/s garbage, ${kb.toFixed(0)} kB/s; ${q.near} near, ${q.bodies} bodies, ${q.on} on screen, ${q.plates} names, ${q.fight} fighting; at ${q.at.join(', ')}, health ${q.hp}; all there after ${all} s`);
      if (has('trace')) for (const l of await longest(browser, 8)) console.log(`   ${l}`);
      if (has('profile')) { const { profile } = await cdp.send('Profiler.stop'); for (const l of dearest(profile as never, Number(arg('lines', '45')))) console.log(`   ${l}`); }
      if (has('shots')) { await page.evaluate(() => { const w = window as unknown as { __blind(on: boolean): void; __eyes(on: boolean): void }; w.__blind(false); w.__eyes(true); }); await wait(4000); await page.screenshot({ path: `${OUT}/${arg('tag', 'battle')}-${graphics}-${how}-${foes}.jpg`, quality: 82, type: 'jpeg', timeout: 120_000 }); await page.evaluate(() => { const w = window as unknown as { __blind(on: boolean): void; __eyes(on: boolean): void }; w.__blind(true); w.__eyes(false); }); }
    }
    await page.close();
  }
} finally { await stop(); }
process.exit(0);
