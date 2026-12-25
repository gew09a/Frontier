/**
 * What snaps in the scenery while somebody rides along a road: how much of the picture changes at once, how strongly, and which part of the
 * scenery it was. Six routes, three settings. See packages/client/src/preview/pops-mode.ts for how it is measured.
 *
 *   node scripts/pops.mjs [route ...] [--level=low,auto,high] [--step=1] [--t=0.45] [--out=<folder>] [--limit] [--size=480x270] [--for=<seconds for one route and setting>] [--at=<metres,...>: only pictures of these places]
 *
 * The number to look at is `snap`: share of the picture times how strongly it changed there, in millionths, summed over a hundred metres, and
 * `worst`: the worst of them all at once. --limit: ends with an error if a part of the scenery snaps more than it may (LIMITS).
 * Browser: CHROMIUM_PATH, or what `npx playwright install chromium` has brought.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const root = fileURLToPath(new URL('../', import.meta.url)), args = process.argv.slice(2), opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const LEVELS = { low: 0, auto: 2, high: 3 }, ALL = ['farm', 'shore', 'web', 'road', 'town', 'steppe'];
/** Worst single snap and sum over a hundred metres that a part may have, in millionths of a picture changed from black to white. */
const LIMITS = { things: [400, 6000], cards: [400, 4000], grass: [300, 6000], arrivals: [400, 3000], land: [400, 4000], houses: [600, 4000], smoke: [300, 3000], light: [600, 9000] };
const routes = args.filter((a) => !a.startsWith('--')), levels = opt('level', 'auto').split(','), step = Number(opt('step', '1')), t = Number(opt('t', '0.45')), out = opt('out', ''), [w, h] = opt('size', '480x270').split('x').map(Number), port = Number(process.env.CLIENT_PORT ?? 5497);
if (out) mkdirSync(out, { recursive: true });

const most = Number(opt('for', 'Infinity')), spots = opt('at', '') ? opt('at', '').split(',').map(Number) : null;

const vite = spawn(process.execPath, [`${root}node_modules/vite/bin/vite.js`, '--host', '127.0.0.1'], { cwd: `${root}packages/client`, env: { ...process.env, CLIENT_PORT: String(port), CLIENT_NO_HMR: '1' }, stdio: ['ignore', 'ignore', 'pipe'] });
let said = ''; vite.stderr.on('data', (d) => { said += d; });
const stop = () => { vite.kill(); }; process.on('exit', stop); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(3));
for (let i = 0; ; i++) { if (await fetch(`http://127.0.0.1:${port}/preview.html`).then((r) => r.ok, () => false)) break; if (i > 150) { console.error(`no preview on port ${port}\n${said}`); process.exit(2); } await new Promise((r) => setTimeout(r, 400)); }

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const rows = []; let bad = 0;
for (const route of routes.length ? routes : ALL) {
  const page = await browser.newPage({ viewport: { width: w, height: h } }); page.setDefaultTimeout(400_000);
  page.on('pageerror', (e) => { console.log(`[page] ${(e.stack ?? e.message).slice(0, 500)}`); bad++; });
  await page.goto(`http://127.0.0.1:${port}/preview.html?mode=pops&route=${route}&look=f&raw=1`, { timeout: 400_000 }); await page.waitForFunction('window.__ready === true');
  for (const level of levels) {
    let said = 0; const t0 = Date.now(), n = await page.evaluate(([r, l, s, h, a]) => window.__pops.begin(r, l, s, h, a), [route, LEVELS[level], step, t, spots]), pops = [];
    for (;;) { const p = await page.evaluate(() => { const all = []; for (const end = performance.now() + 4000; performance.now() < end;) { const f = window.__pops.go(); if (f === null) return { all, over: true }; all.push(...f); } return { all, over: false, at: window.__pops.done() }; }); pops.push(...p.all); if (p.over) break; if (p.at > said + 20) console.log(`  .. ${route} ${level} ${said = p.at} m, ${((Date.now() - t0) / 1000).toFixed(0)} s`); if (Date.now() - t0 > most * 1000) { console.log(`  time is up after ${p.at} of ${(n - 1) * step} m`); break; } }
    const metres = Math.max(step, await page.evaluate(() => window.__pops.done())), by = new Map(); for (const p of pops) { const l = by.get(p.layer) ?? { layer: p.layer, n: 0, sum: 0, worst: 0, at: 0, share: 0, much: 0 }, s = p.share * p.much * 1e6; if (s > 40) l.n++; l.sum += s; if (s > l.worst) Object.assign(l, { worst: s, at: p.at, share: p.share, much: p.much }); by.set(p.layer, l); }
    const cost = await page.evaluate(() => window.__pops.cost());
    console.log(`\n${route} (${metres} m), ${level}: ${Math.round(cost.triangles / 1000)}k triangles, ${cost.calls} calls at its end; ${((Date.now() - t0) / 1000).toFixed(0)} s\n  part       snap per 100 m   seen per 100 m   worst at once   where    share of the picture   how strongly`);
    for (const l of [...by.values()].sort((a, b) => b.sum - a.sum)) {
      const sum = (l.sum / (l.layer === 'turning' ? 1 : metres)) * (l.layer === 'turning' ? 1 : 100), over = LIMITS[l.layer] && (l.worst > LIMITS[l.layer][0] || sum > LIMITS[l.layer][1]); if (over) bad++;
      console.log(`  ${l.layer.padEnd(10)} ${Math.round(sum).toString().padStart(14)}   ${((l.n / metres) * 100).toFixed(0).padStart(14)}   ${Math.round(l.worst).toString().padStart(13)}   ${`${Math.round(l.at)} m`.padStart(6)}   ${(l.share * 100).toFixed(2).padStart(8)} %   ${(l.much * 100).toFixed(0).padStart(17)} %${over ? '   too much' : ''}`);
      rows.push({ route, level, ...l, sum });
    }
    if (out) { const pictures = await page.evaluate(() => window.__pops.pictures()); for (const [i, p] of pictures.entries()) writeFileSync(`${out}/${route}-${level}-${String(i).padStart(2, '0')}-${p.layer}-${Math.round(p.at)}m.jpg`, Buffer.from(p.url.split(',')[1], 'base64')); writeFileSync(`${out}/pops.json`, JSON.stringify(rows)); }
  }
  await page.close();
}
await browser.close();
if (args.includes('--limit') && bad) { console.error(`\n${bad} parts snap more than they may.`); process.exit(1); }
process.exit(0);
