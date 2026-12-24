// Screenshots of the HUD preview. One browser, many scenes:
//   flock /tmp/pw.lock node src/ui/preview/shoot.mjs <port> <WxH> name1 "scene=pull" name2 "scene=bags&tip=.cell" ...
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [port, size, ...rest] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const dir = process.env.OUT ?? '/tmp/frontier-ui';
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium' });
const page = await browser.newPage({ viewport: { width, height } });
// Somebody saving a file meanwhile must not reload the page under the camera.
page.setDefaultTimeout(120_000);
await page.routeWebSocket(/.*/, () => {});
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(`[${m.type()}] ${m.text().slice(0, 800)}`); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message, e.stack?.split('\n')[1] ?? ''));
for (let i = 0; i < rest.length; i += 2) {
  await page.goto(`http://127.0.0.1:${port}/ui-preview.html?${rest[i + 1]}`);
  const ok = await page.waitForFunction('window.__ready === true', null, { timeout: 30_000 }).then(() => true, () => false);
  await page.screenshot({ path: `${dir}/${rest[i]}.png`, timeout: 240_000 });
  console.log(rest[i], ok ? JSON.stringify(await page.evaluate('window.__preview')) : 'NOT READY');
}
await browser.close();
