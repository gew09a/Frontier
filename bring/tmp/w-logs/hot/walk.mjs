// node walk.mjs <name> <fixed 0|1>: walks the Abbey in the real client, turning the camera into the walls and fighting; every frame it asks which body is drawn where it does not stand.
import { spawn } from 'node:child_process'; import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { chromium } from '/home/claude/frontier/node_modules/@playwright/test/index.mjs';
const [name, fixed] = process.argv.slice(2), tree = process.env.TREE ?? '/tmp/w/hot', dir = `/tmp/w-logs/hot/${name}`, t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), ...a);
mkdirSync(dir, { recursive: true });
if (fixed === '0') { const f = `${tree}/packages/client/src/render/characters/view.ts`; writeFileSync(f, readFileSync(f, 'utf8').replace(/\n  object\.updateWorldMatrix = [^\n]*/, '')); say('without the repair'); }
const PORT = '8961', CP = '5461', env = { ...process.env, PORT, NODE_ENV: 'development', DEV_COMMANDS: '1', START_ZONE: 'briarvale', CLIENT_PORT: CP, CLIENT_NO_HMR: '1', VITE_CACHE_DIR: `/tmp/w-logs/hot/cache-${name}` };
const server = spawn(process.execPath, ['--import', 'tsx', 'packages/server/src/main.ts', '--ephemeral'], { cwd: tree, env, stdio: ['ignore', 'pipe', 'pipe'] }), vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'packages/client'], { cwd: tree, env, stdio: ['ignore', 'pipe', 'pipe'] });
for (const s of [server.stdout, server.stderr, vite.stdout, vite.stderr]) s.on('data', (d) => { if (/rror/i.test(String(d))) say('|', String(d).slice(0, 400)); });
let b, over = false; const quit = async (c) => { if (over) return; over = true; try { await b?.close(); } catch {} server.kill('SIGKILL'); vite.kill('SIGKILL'); process.exit(c); };
process.on('unhandledRejection', (e) => { say('BROKE', String(e?.stack ?? e).slice(0, 600)); void quit(1); }); setTimeout(() => { say('too long'); void quit(2); }, 780_000);
for (let i = 0; i < 300; i++) { if (await fetch(`http://127.0.0.1:${PORT}/api/health`).then((r) => r.ok, () => false) && await fetch(`http://127.0.0.1:${CP}/`).then((r) => r.ok, () => false)) break; await new Promise((r) => setTimeout(r, 400)); }
b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const page = await b.newPage({ viewport: { width: 640, height: 360 } }), wait = (ms) => page.waitForTimeout(ms), D = 'window.__GAME_DEBUG__', dev = (c) => page.evaluate((x) => window.__GAME_DEBUG__.dev(x), c);
page.on('pageerror', (e) => say('[pageerror]', (e.stack ?? e.message).slice(0, 400))); page.on('console', (m) => { if (m.type() === 'error') say('[console]', m.text().slice(0, 300)); });
const cls = process.env.CLASS ?? 'warrior';
await page.goto(`http://127.0.0.1:${CP}/?name=Una&class=${cls}&autojoin=1&q=low`);
const settled = () => page.waitForFunction(`${D}?.net?.connected && ${D}?.player && !document.querySelector('.cover:not([hidden])')`, null, { timeout: 240000 });
await settled(); say('in');
await dev({ k: 'ready', level: 14 }); await wait(6000); await settled(); await dev({ k: 'god', on: true });
await dev({ k: 'dungeon', id: 'drowned_abbey' }); await wait(6000); await settled(); say('zone', await page.evaluate(`${D}.zone`));
await page.evaluate(() => {
  const g = window.__GAME_DEBUG__; window.__log = [];
  const t = () => { const p = g.player; if (p) { const a = g.astray, c = g.camera, h = g.headOnScreen(p.id); window.__log.push([Math.round(performance.now()), +a.m.toFixed(2), a.id === p.id ? 'ME' : a.def, +c.distance.toFixed(2), h ? +h.x.toFixed(2) : null, h ? +h.y.toFixed(2) : null, +p.x.toFixed(1), +p.z.toFixed(1), p.auras.join('+'), p.state]); } requestAnimationFrame(t); };
  requestAnimationFrame(t);
});
const legs = [[20.5, 56.8, [[20.5, 46.8], [20.5, 36.8], [30.5, 35.8], [43.5, 33.8], [58.5, 33.8], [70.5, 34.8], [75.5, 41.8], [91.5, 41.8]], 45000], [-10.5, 18.8, [[-25.5, 18.8], [-34.5, 14.8], [-35.5, 4.8], [-35.5, -7.2], [-20.5, -11.2], [-5.5, -15.2], [5.5, -15.2], [3.5, -8.2], [-12.5, -8.2]], 40000]];
for (const [n, [x, z, way, ms]] of legs.entries()) {
  await dev({ k: 'teleport', x, z }); await wait(2500);
  const from = await page.evaluate('window.__log.length');
  await page.evaluate((w) => {
    const g = window.__GAME_DEBUG__, abil = Object.keys(g.bar ?? {}); let k = 0; const t1 = performance.now(); window.__stop = 0;
    const bar = Array.isArray(g.bar) ? g.bar : Object.values(g.bar ?? {}), ids = bar.map((b) => (typeof b === 'string' ? b : b?.id)).filter(Boolean); let next = 0, i = 0;
    const t = () => {
      if (window.__stop) { g.setMove(0, 0); return; } const p = g.player, q = w[k % w.length], s = (performance.now() - t1) / 1000;
      if (p && q) { const d = Math.hypot(q[0] - p.x, q[1] - p.z); if (d < 1.2) k++; g.setMove((q[0] - p.x) / d, (q[1] - p.z) / d); // The head turns meanwhile, so that the lens comes against every wall there is.
        g.look(Math.atan2(q[0] - p.x, q[1] - p.z) + Math.sin(s * 0.9) * 2.6, 0.24 + Math.sin(s * 0.5) * 0.35); }
      if (performance.now() > next) { next = performance.now() + 700; g.targetNearest(); if (ids.length) g.castAbility(ids[i++ % ids.length]); }
      requestAnimationFrame(t);
    }; t();
  }, way);
  for (let i = 0; i < 8; i++) { await wait(ms / 8); await page.screenshot({ path: `${dir}/leg${n}-${i}.jpg`, type: 'jpeg', quality: 80, timeout: 60000 }); }
  await page.evaluate('window.__stop = 1'); const log = (await page.evaluate('window.__log')).slice(from);
  writeFileSync(`${dir}/leg${n}.json`, JSON.stringify(log));
  const bad = log.filter((l) => l[1] > 0.15), mine = bad.filter((l) => l[2] === 'ME'), who = {}; for (const l of bad) who[l[2]] = (who[l[2]] ?? 0) + 1;
  const off = log.filter((l) => l[4] === null || l[4] < 0.05 || l[4] > 0.95 || l[5] < -0.2 || l[5] > 1.05);
  say(`leg ${n}: ${log.length} frames, a body drawn elsewhere in ${bad.length}, my own in ${mine.length}, furthest ${Math.max(0, ...log.map((l) => l[1]))} m, who ${JSON.stringify(who)}; my head out of the picture in ${off.length}; lens nearest ${Math.min(...log.map((l) => l[3]))} m; auras ${[...new Set(log.map((l) => l[8]))].slice(0, 12).join(' / ')}`);
}
await quit(0);
