// Does the continent keep what it no longer needs? Jumps round the land, then flies, and says after every stretch what the page holds.
//   heavy flock /tmp/pw.lock node src/preview/leak.mjs <port> [jumps=12] [seconds of flight=300]
import { execSync } from 'node:child_process';
import { chromium } from '@playwright/test';

const [port, jumps = '12', seconds = '300'] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
const PLACES = ['hollowdown', 'elderwood', 'sallowfen', 'skerrow', 'dawnreach', 'gloamwood', 'frostmere', 'palewaste', 'cinderlands', 'riven', 'amberveldt', 'sunscar', 'jadewater', 'highmarch', 'stormcrown', 'wyrmspine'];
const pids = () => execSync('pgrep -f "type=renderer|type=gpu-process"').toString().trim().split('\n');
const before = new Set((() => { try { return pids(); } catch { return []; } })());
/** Megabytes in memory of this browser's own processes. */
const rss = () => { let r = 0, g = 0; for (const p of pids()) { if (before.has(p)) continue; try { const a = execSync(`tr '\\0' ' ' < /proc/${p}/cmdline`).toString(), kb = Number(/VmRSS:\s+(\d+)/.exec(execSync(`cat /proc/${p}/status`).toString())?.[1] ?? 0); if (a.includes('type=gpu')) g += kb; else r += kb; } catch { /* gone */ } } return { page: Math.round(r / 1024), gpu: Math.round(g / 1024) }; };
const held = () => page.evaluate(async () => {
  for (let i = 0; i < 3; i++) { window.gc?.(); await new Promise((r) => setTimeout(r, 60)); }
  const { memory: m, programs } = window.__renderer.info, e = window.__env;
  return { heap: Math.round(performance.memory.usedJSHeapSize / 1e6), geometries: m.geometries, textures: m.textures, programs: programs.length, things: e.models.items.size, kinds: e.models.stats.kinds, vertices: e.models.stats.vertices, cards: e.woods.stats.cards, slots: e.terrain.stats.slots };
});
await page.goto(`http://127.0.0.1:${port}/preview.html?mode=continent&land=real&at=hollowdown_town&hero=0&h=4`);
await page.waitForFunction('window.__ready === true', null, { timeout: 600_000 });
/** Shader programs by what they are for. */
const programs = () => page.evaluate(() => { const by = {}; for (const p of window.__renderer.info.programs) { const n = /frontier-[a-z-]+|continent-[a-z-]+/.exec(p.cacheKey)?.[0] ?? p.name; by[n] = (by[n] ?? 0) + 1; } return by; });
console.log('programs', JSON.stringify(await programs()));
console.log('start', JSON.stringify({ ...await held(), ...rss() }));
for (let i = 1; i <= Number(jumps); i++) {
  const at = PLACES[i % PLACES.length];
  await page.evaluate((a) => window.__again(`mode=continent&land=real&at=${a}_town&hero=0&h=4&d=9&pitch=-4`), at);
  console.log('jump', i, at, JSON.stringify({ ...await held(), ...rss() }));
}
for (let part = 1; part <= 5; part++) {
  const ms = await page.evaluate(async ([frames, part]) => {
    // 120 m/s, 60 pictures a second, a wide circle over many countries; one picture in 400 is really drawn.
    const env = window.__env, took = []; let k = (part - 1) * frames;
    const cam = window.__camera, focus = cam.position.clone(), rest = new MessageChannel(), breathe = () => new Promise((r) => { rest.port1.onmessage = r; rest.port2.postMessage(0); });
    for (let i = 0; i < frames; i++, k++) {
      const a = k * 0.00055; focus.set(Math.sin(a) * 3300, 0, Math.cos(a) * 3300); focus.y = Math.max(0, window.__height(focus.x, focus.z)) + 75;
      cam.position.set(focus.x - Math.cos(a) * 9, focus.y + 3, focus.z + Math.sin(a) * 9); cam.lookAt(focus.x + Math.cos(a) * 50, focus.y - 6, focus.z - Math.sin(a) * 50); cam.updateMatrixWorld();
      const t = performance.now(); env.update(1 / 60, k / 60, focus, cam); took.push(performance.now() - t);
      if (i % 400 === 399) window.__draw(); 
      await breathe(); if (i % 4 === 3) await new Promise((r) => setTimeout(r, 4));
    }
    took.sort((a, b) => a - b); return { median: +took[took.length >> 1].toFixed(2), p99: +took[Math.floor(took.length * 0.99)].toFixed(1) };
  }, [Math.round((Number(seconds) * 60) / 5), part]);
  console.log('flown', Math.round((Number(seconds) / 5) * part), 's', JSON.stringify({ ...await held(), ...rss(), update: ms }));
}
console.log('programs', JSON.stringify(await programs()));
await browser.close();
