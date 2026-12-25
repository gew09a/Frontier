/**
 * Does a browser make the same towns, hills and woods as the server? `node scripts/realm/same.mjs <port of the client's dev server>`. Opens the page
 * `?mode=print`, takes its fingerprints, and holds them against those of scripts/realm/print.ts. Says how the browser's own sines differ, too, so that one
 * knows whether there was anything to notice.
 */
import { execFileSync } from 'node:child_process';
import { chromium } from '@playwright/test';

const [port = '5173'] = process.argv.slice(2);
const here = new Map(execFileSync(process.execPath, ['--import', 'tsx', 'scripts/realm/print.ts'], { encoding: 'utf8', maxBuffer: 1 << 24 }).trim().split('\n').map((l) => l.split(' = ')));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage();
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.goto(`http://127.0.0.1:${port}/preview.html?mode=print`);
await page.waitForFunction('window.__print !== undefined', null, { timeout: 300_000 });
/** The language's own functions, one by one: added up, a distance would swallow the last digit of a sine. */
const OWN = () => Object.fromEntries([['sin', (i) => Math.sin(i * 0.37)], ['cos', (i) => Math.cos(i * 0.73)], ['tan', (i) => Math.tan(i * 0.11)], ['atan2', (i) => Math.atan2(i * 0.31, 77.7)], ['hypot', (i) => Math.hypot(i * 0.013, 3.7)], ['exp', (i) => Math.exp(-i * 0.0011)], ['log', (i) => Math.log(i * 0.77 + 1)], ['pow', (i) => (i * 0.017) ** 1.7]].map(([k, f]) => [k, Array.from({ length: 20000 }, (_, i) => f(i))]));
const { all, ms, towns } = await page.evaluate('window.__print'), theirs = await page.evaluate(OWN), ours = OWN();
const own = Object.keys(ours).map((k) => `${k} ${ours[k].filter((v, i) => v !== theirs[k][i]).length}`).join(', '), off = Object.entries(all).filter(([k, v]) => here.get(k) !== v).map(([k]) => k), missing = [...here.keys()].filter((k) => !(k in all));
console.log(`${await browser.version()}, Node ${process.versions.node}: ${towns} towns in ${ms} ms, ${Object.keys(all).length} fingerprints. Of 20000 each, the language's own functions differ in: ${own}.`);
console.log(off.length || missing.length ? `NOT THE SAME: ${[...off, ...missing].slice(0, 12).join(', ')} (${off.length + missing.length})` : 'All the same.');
await browser.close(); process.exit(off.length || missing.length ? 1 : 0);
