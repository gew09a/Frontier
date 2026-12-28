// Finds holes in a dungeon: node src/preview/holes.mjs <port> <dungeon> <share> <of> <out.json> [level] [spots.json]
// ROOMS=a,b looks only from these. Several machines take a share each (share 0 of 20, 1 of 20, …); holes-list.mjs lays their finds together.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [port, hall, share, of, out, level = '3', more] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 352, height: 198 } });
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(`[${m.type()}] ${m.text().slice(0, 900)}`); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message, e.stack?.split('\n')[1] ?? ''));
page.setDefaultTimeout(600_000);
await page.goto(`http://127.0.0.1:${port}/preview.html?mode=holes&hall=${hall}&level=${level}${level === '0' ? '&graphics=potato' : ''}`, { timeout: 240_000 });
await page.waitForFunction('typeof window.__holes === "function"', null, { timeout: 600_000 });
if (more) await page.evaluate((l) => window.__extra(l), JSON.parse(readFileSync(more, 'utf8')));
if (process.env.ROOMS) await page.evaluate((l) => window.__only(l), process.env.ROOMS.split(','));
const all = []; let next = Number(share), views = 0; const t0 = Date.now(), until = t0 + Number(process.env.MINUTES ?? 22) * 60_000;
for (;;) {
  const r = await page.evaluate(([i, by]) => window.__holes(i, by, 40_000), [next, Number(of)]); all.push(...r.holes); views += r.views; next = r.next;
  console.log(`${next} of ${r.of} spots, ${views} views, ${all.length} finds, ${((Date.now() - t0) / 1000).toFixed(0)} s`); writeFileSync(out, JSON.stringify({ hall, level, views, done: next >= r.of, holes: all }));
  if (next >= r.of || Date.now() > until) break;
}
await browser.close();
