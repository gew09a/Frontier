// Headless run of audio-preview.html: saves the drawing and prints the numbers.
//   flock /tmp/pw.lock node src/audio/preview/shoot.mjs <port> name1 "query1" name2 "query2" ...
import { chromium } from '@playwright/test';

const [port, ...rest] = process.argv.slice(2);
const dir = process.env.OUT ?? '/tmp/frontier-vfx';
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const page = await browser.newPage({ viewport: { width: 1400, height: 700 } });
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(`[${m.type()}] ${m.text().slice(0, 1200)}`); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message, e.stack?.split('\n')[1] ?? ''));
for (let i = 0; i < rest.length; i += 2) {
  await page.goto(`http://127.0.0.1:${port}/audio-preview.html?${rest[i + 1]}`);
  const ok = await page.waitForFunction('window.__ready === true', null, { timeout: 240_000 }).then(() => true, () => false);
  await page.locator('#c').screenshot({ path: `${dir}/${rest[i]}.png` });
  console.log(rest[i], ok ? JSON.stringify(await page.evaluate('window.__preview')) : 'NOT READY');
}
await browser.close();
