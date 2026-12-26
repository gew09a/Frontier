import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';

/**
 * Do the programs that draw the land compile? A shader with a mistake in it breaks no other test: the land is simply not there. So the page for
 * pictures (packages/client/preview.html, not part of the bundle) is opened once in every style, before lava and before a waterfall, and the
 * graphics driver is asked.
 */
const PLACES = ['x=3543&z=-2831&yaw=98&h=2.5&pitch=-10', 'x=1780&z=-2383&yaw=-62&h=2.4&pitch=2'], PROGRAMS = ['ground', 'water', 'river', 'lava'];
let site: ViteDevServer;
test.beforeAll(async () => { site = await createServer({ root: fileURLToPath(new URL('../../packages/client', import.meta.url)), logLevel: 'silent', cacheDir: '/tmp/vite-shaders', server: { host: '127.0.0.1', port: 5199, hmr: false } }); await site.listen(); });
test.afterAll(async () => { await site.close(); });

for (const [style, look] of [['Classic', ''], ['Rich', '&look=p'], ['the first look', '&look=classic']] as const) test(`the land's shaders compile: ${style}`, async ({ page }) => {
  const wrong: string[] = [];
  page.on('console', (m) => { if (/shader error|WebGLProgram|VALIDATE_STATUS/i.test(m.text())) wrong.push(m.text().slice(0, 600)); });
  await page.setViewportSize({ width: 480, height: 270 });
  const view = (at: string): string => `mode=continent&${at}&d=0&hero=0&level=1${look}`;
  await page.goto(`${site.resolvedUrls!.local[0]}preview.html?${view(PLACES[0]!)}`);
  await page.waitForFunction('window.__ready === true', null, { timeout: 200_000 });
  for (const at of PLACES) await page.evaluate((q) => (window as unknown as { __again(q: string): Promise<object> }).__again(q), view(at));
  expect(wrong).toEqual([]);
  // And they were really there to be compiled.
  const made = await page.evaluate(() => (window as unknown as { __renderer: { info: { programs: { cacheKey: string }[] } } }).__renderer.info.programs.map((p) => p.cacheKey).join('\n'));
  for (const p of PROGRAMS) expect(made, p).toContain(`continent-${p}`);
});
