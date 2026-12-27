// Headless capture for the preview page. One browser, many frames:
//   flock /tmp/pw.lock node src/preview/shoot.mjs <port> <WxH> name1 "query1" name2 "query2" ...
import { chromium } from '@playwright/test';

const [port, size, ...rest] = process.argv.slice(2);
const [width, height] = size.split('x').map(Number);
const dir = process.env.OUT ?? '/tmp/frontier-art';
/** jpg where many of them have to travel. */
const ext = process.env.EXT ?? 'png';
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width, height } });
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(`[${m.type()}] ${m.text().slice(0, 1500)}`); });
page.on('pageerror', (e) => console.log('[pageerror]', e.message, e.stack?.split('\n')[1] ?? ''));
for (let i = 0; i < rest.length; i += 2) {
  // A page that can move its camera is not built again for every picture.
  if (i > 0 && /^mode=(vale|wild|continent|hall|abbey|cave|deep)&/.test(rest[i + 1]) && (await page.evaluate('typeof window.__again === "function"'))) {
    const info = await page.evaluate((q) => window.__again(q), rest[i + 1]);
    await page.screenshot({ path: `${dir}/${rest[i]}.${ext}`, timeout: 240_000 });
    console.log(rest[i], JSON.stringify(info));
    continue;
  }
  await page.goto(`http://127.0.0.1:${port}/preview.html?${rest[i + 1]}`, { timeout: 240_000 });
  const ok = await page.waitForFunction('window.__ready === true', null, { timeout: 300_000 }).then(() => true, () => false);
  await page.screenshot({ path: `${dir}/${rest[i]}.${ext}`, timeout: 240_000 });
  console.log(rest[i], ok ? JSON.stringify(await page.evaluate('window.__preview')) : 'NOT READY');
}
await browser.close();
