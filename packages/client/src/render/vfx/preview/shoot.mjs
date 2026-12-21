// Headless capture of vfx-preview.html. One browser, many frames:
//   flock /tmp/pw.lock node src/render/vfx/preview/shoot.mjs <port> <WxH> name1 "query1" name2 "query2" ...
import { chromium } from '@playwright/test';

const [port, size, ...rest] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const dir = process.env.OUT ?? '/tmp/frontier-vfx';
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width, height } });
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(`[${m.type()}] ${m.text().slice(0, 1800)}`); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message, e.stack?.split('\n')[1] ?? ''));
for (let i = 0; i < rest.length; i += 2) {
  await page.goto(`http://127.0.0.1:${port}/vfx-preview.html?${rest[i + 1]}`);
  const ok = await page.waitForFunction('window.__ready === true', null, { timeout: 90_000 }).then(() => true, () => false);
  await page.screenshot({ path: `${dir}/${rest[i]}.png` });
  console.log(rest[i], ok ? JSON.stringify(await page.evaluate('window.__preview')) : 'NOT READY');
}
await browser.close();
