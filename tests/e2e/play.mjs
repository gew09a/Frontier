/**
 * Play by script and take pictures: for looking at things, not for judging them.
 *   PORT_CLIENT=5409 OUT=/tmp/shots node tests/e2e/play.mjs 1280x720 "class=warrior&q=high" step step ...
 * Steps: dev:{"k":"level","level":12}  chat:/dungeon drowned_abbey  key:KeyW[,ms]  wait:ms  look:yaw[,pitch]
 *        b/step does it on a second page (NAME2, CLASS2), which opens when it is first asked for.
 *        EYES=shut: nothing is drawn but for pictures (eyesShut.js), for machines without a graphics card.
 *        walk:x,z  shot:name  eval:code (gets d)  until:code (gets d)  interact:part of a name
 */
import { chromium } from '@playwright/test';

const [size, query, ...steps] = process.argv.slice(2), [width, height] = size.split('x').map(Number), out = process.env.OUT ?? '/tmp/frontier-art';
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const open = async (name, extra) => {
const page = await browser.newPage({ viewport: { width, height } });
if (process.env.EYES === 'shut') await page.addInitScript({ path: new URL('./eyesShut.js', import.meta.url).pathname });
page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GPU stall')) console.log(`[${m.type()}] ${m.text().slice(0, 700)}`); });
page.on('framenavigated', (f) => { if (f === page.mainFrame()) console.log('page', f.url().slice(0, 80)); });
page.on('crash', () => console.log('the page crashed'));
page.setDefaultTimeout(60_000);
page.on('pageerror', (e) => console.log('[pageerror]', e.message, e.stack?.split('\n').slice(1, 4).join(' | ') ?? ''));
await page.goto(`http://127.0.0.1:${process.env.PORT_CLIENT ?? 5409}/?autojoin=1&name=${name}&${extra}`);
await page.waitForFunction(() => window.__GAME_DEBUG__?.ready && window.__GAME_DEBUG__.entities.length > 0, null, { timeout: 180_000 });
return page;
};
/** Eyes open for a moment. A few pictures go by before everything that was left out is there. */
async function picture(name) {
  await page.evaluate(() => window.__eyes?.(true)).catch(() => {});
  if (process.env.EYES === 'shut') await page.waitForTimeout(Number(process.env.LOOK_MS ?? 2500));
  await page.screenshot({ path: `${out}/${name}.png` }).then(() => console.log('shot', name), (e) => console.log('no picture', name, String(e).split('\n')[0]));
  await page.evaluate(() => window.__eyes?.(false)).catch(() => {});
}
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
    else if (k === 'shot') await picture(v);
    else if (k === 'eval') console.log(JSON.stringify(await run(v)));
    else if (k === 'until') await page.waitForFunction(`((d) => (${v}))(window.__GAME_DEBUG__)`, null, { timeout: 120_000 });
    else if (k === 'pilot' || k === 'hike') {
      // pilot:minutes : somebody plays the dungeon one stands in, to its end, with a picture of every boss. pilot:minutes;goal;goal : along these (tests/bots/routes.ts), with a picture at each. hike:site : on foot across the land to it.
      const [mins, ...line] = k === 'pilot' ? v.split(';') : [], minutes = k === 'hike' ? 25 : Number(mins || 30), t0 = Date.now(), pictured = new Set();
      await page.evaluate(async ([at, what, arg, line, help]) => { const m = await import(/* @vite-ignore */ at), d = window.__GAME_DEBUG__; if (what === 'hike') m.hike(d, arg); else m.delve(d, { ...(line.length ? { route: line } : {}), ...(help ? { help: true } : {}) }); }, [`/@fs${new URL('./pilot.ts', import.meta.url).pathname}`, k, v, line, process.env.HELP === '1']);
      for (let last = '';;) {
        await page.waitForTimeout(4000);
        const f = await page.evaluate(() => { const q = window.__PILOT__, d = window.__GAME_DEBUG__, p = d.player; return { goal: q.goal, done: q.done, deaths: q.deaths, note: q.note, legs: q.legs, hp: p ? Math.round((p.hp / p.maxHp) * 100) : 0, at: p ? [Math.round(p.x), Math.round(p.z)] : null, fps: Math.round(d.fps * 10) / 10, fight: Object.entries(d.dungeon?.bosses ?? {}).find(([, s]) => s === 'fight')?.[0] }; });
        if (f.goal !== last) { last = f.goal; const l = f.legs.at(-1); if (l) console.log(`  ${l.goal.padEnd(18)} ${String(l.seconds).padStart(4)} s  low ${Math.round(l.low * 100)} %${l.deaths ? `  ${l.deaths} deaths` : ''}${l.helps ? `  ${l.helps} helps` : ''}  ${Object.entries(l.hurt ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, q]) => `${n} ${q}`).join(', ')}`); if (l && line.length) await picture(`line_${f.legs.length}`); }
        if (process.env.V) console.log(`    ${((Date.now() - t0) / 1000).toFixed(0)} s ${f.goal} ${f.note} hp ${f.hp} at ${f.at} fps ${f.fps}`);
        if (f.fight && !pictured.has(f.fight)) { pictured.add(f.fight); await page.waitForTimeout(9000); await picture(`pilot_${f.fight}`); }
        if (f.done || Date.now() - t0 > minutes * 60_000) { console.log(f.done ? `THROUGH after ${((Date.now() - t0) / 60_000).toFixed(1)} min, ${f.deaths} deaths` : `not through: ${f.goal}, ${f.note}`); break; }
      }
    } else console.log(`no such step: ${k}`);
  } catch (err) { console.log(`${s.slice(0, 80)}: ${String(err).split('\n')[0]}`); }
}
await browser.close();
