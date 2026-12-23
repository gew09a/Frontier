/**
 * Play by script and take pictures: for looking at things, not for judging them.
 *   PORT_CLIENT=5409 OUT=/tmp/shots node tests/e2e/play.mjs 1280x720 "class=warrior&q=high" step step ...
 * Steps: dev:{"k":"level","level":12}  chat:/dungeon drowned_abbey  key:KeyW[,ms]  wait:ms  look:yaw[,pitch]
 *        b/step does it on a second page (NAME2, CLASS2), which opens when it is first asked for.
 *        walk:x,z  shot:name  eval:code (gets d)  until:code (gets d)  interact:part of a name
 */
import { chromium } from '@playwright/test';

const [size, query, ...steps] = process.argv.slice(2), [width, height] = size.split('x').map(Number), out = process.env.OUT ?? '/tmp/frontier-art';
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const open = async (name, extra) => {
const page = await browser.newPage({ viewport: { width, height } });
page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GPU stall')) console.log(`[${m.type()}] ${m.text().slice(0, 700)}`); });
page.on('framenavigated', (f) => { if (f === page.mainFrame()) console.log('page', f.url().slice(0, 80)); });
page.on('crash', () => console.log('the page crashed'));
page.setDefaultTimeout(60_000);
page.on('pageerror', (e) => console.log('[pageerror]', e.message, e.stack?.split('\n').slice(1, 4).join(' | ') ?? ''));
await page.goto(`http://127.0.0.1:${process.env.PORT_CLIENT ?? 5409}/?autojoin=1&name=${name}&${extra}`);
await page.waitForFunction(() => window.__GAME_DEBUG__?.ready && window.__GAME_DEBUG__.entities.length > 0, null, { timeout: 180_000 });
return page;
};
const first = await open(process.env.NAME ?? 'Pilgrim', query);
let second = null, page = first;
const run = (code) => page.evaluate(`((d) => (${code}))(window.__GAME_DEBUG__)`);
for (const step of steps) {
  const s = step.replace(/^b\//, '');
  page = s === step ? first : (second ??= await open(process.env.NAME2 ?? 'Wren', process.env.QUERY2 ?? 'class=mage&q=low'));
  const [k, ...rest] = s.split(':'), v = rest.join(':');
  if (process.env.V) console.log(new Date().toISOString().slice(14, 23), s.slice(0, 60));
  try {
    if (k === 'dev') await page.evaluate((c) => window.__GAME_DEBUG__.dev(c), JSON.parse(v));
    else if (k === 'chat') { await page.keyboard.press('Enter'); await page.keyboard.type(v); await page.keyboard.press('Enter'); }
    else if (k === 'key') { const [code, ms] = v.split(','); await page.keyboard.down(code); await page.waitForTimeout(Number(ms ?? 60)); await page.keyboard.up(code); }
    else if (k === 'wait') await page.waitForTimeout(Number(v));
    else if (k === 'look') { const [y, p] = v.split(',').map(Number); await page.evaluate(([a, b]) => window.__GAME_DEBUG__.look(a, b), [y, p]); }
    else if (k === 'walk') {
      const [x, z] = v.split(',').map(Number);
      const got = await page.evaluate(async ([x1, z1]) => { const d = window.__GAME_DEBUG__, t0 = performance.now(); for (;;) { const p = d.player, dx = x1 - p.x, dz = z1 - p.z, l = Math.hypot(dx, dz); if (l < 0.5 || performance.now() - t0 > 25_000) { d.setMove(0, 0); return l; } d.setMove(dx / l, dz / l); await new Promise((r) => { setTimeout(r, 30); }); } }, [x, z]);
      if (got > 0.6) console.log(`walk ${v}: ${got.toFixed(1)} m short`);
    } else if (k === 'interact') await page.evaluate((n) => { const d = window.__GAME_DEBUG__, e = d.entities.find((q) => q.name.includes(n)); if (e) d.interact(e.id); else console.warn(`nobody called ${n}`); }, v);
    else if (k === 'shot') { await page.screenshot({ path: `${out}/${v}.png` }); console.log('shot', v); }
    else if (k === 'eval') console.log(JSON.stringify(await run(v)));
    else if (k === 'until') await page.waitForFunction(`((d) => (${v}))(window.__GAME_DEBUG__)`, null, { timeout: 120_000 });
    else console.log(`no such step: ${k}`);
  } catch (err) { console.log(`${s.slice(0, 80)}: ${String(err).split('\n')[0]}`); }
}
await browser.close();
