import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { read } from './helpers.ts';
import { BASE_URL, startPersistentGame, type PersistentGame } from './persistent.ts';

/** Made up for this run and only ever sent to the server started below. */
const PASSWORD: string = randomUUID();
let game: PersistentGame;
test.beforeAll(async () => { game = await startPersistentGame(); });
test.afterAll(async () => { await game?.close(); });
test.use({ baseURL: BASE_URL });

const inWorld = (page: Page): Promise<unknown> => page.waitForFunction(() => window.__GAME_DEBUG__?.ready && window.__GAME_DEBUG__.net.connected, null, { timeout: 90_000 });

test('a page that was open during an update loads itself anew, once, and the player stands where he stood', { tag: '@smoke' }, async ({ page }) => {
  test.setTimeout(300_000);
  let loads = 0, updated = false;
  page.on('load', () => { loads++; });
  // What the new server hands out: the same page with another bundle in it. Only the question of the page is answered like that; what the browser loads is the real one.
  await page.route((url) => url.pathname === '/', async (route) => {
    if (!updated || route.request().resourceType() !== 'fetch') { await route.fallback(); return; }
    const res = await route.fetch();
    await route.fulfill({ response: res, body: (await res.text()).replace(/(<script type="module"[^>]*src=")[^"]+/, '$1/assets/the-next-one.js') });
  });
  await page.goto('/?q=low');
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Username').fill('wren.renewal');
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.keyboard.press('Enter');
  await page.locator('.class-card', { hasText: 'Mage' }).click();
  await page.getByLabel('Name').fill('Wren');
  await page.keyboard.press('Enter');
  await expect(page.locator('.pick', { hasText: 'Wren' })).toBeVisible();
  await page.keyboard.press('Enter');
  await inWorld(page);
  const before = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z, name: d.player!.name }));
  expect(loads).toBe(1);

  // The line breaks and nothing is new: the page stays.
  await game.stopServer(); await game.startServer(); await inWorld(page);
  await page.waitForTimeout(3000);
  expect(loads).toBe(1);

  updated = true;
  await game.stopServer(); await game.startServer();
  // It says so for a second, too short to wait for in here.
  await expect.poll(() => loads, { timeout: 90_000 }).toBe(2);
  // And the new server goes once more while the page is on its way in: that is no reason to stop and ask him for his character.
  await game.stopServer(); await game.startServer();
  // No click, no password: straight back.
  await inWorld(page);
  const after = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z, name: d.player!.name }));
  expect(after.name).toBe(before.name);
  expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeLessThan(1);

  // The same page is handed out that did not help before: it does not load for ever.
  await game.stopServer(); await game.startServer(); await inWorld(page);
  await page.waitForTimeout(18_000);
  expect(loads).toBe(2);
});

test('a page that arrives without its script asks for it again, and says so', async ({ page }) => {
  let refused = 0;
  await page.route(/\/assets\/index-[\w-]+\.js$/, async (route) => { if (refused++ < 2) await route.fulfill({ status: 502, body: '' }); else await route.fallback(); });
  await page.goto('/?q=low');
  await expect(page.locator('#boot')).toContainText('Trying again');
  await expect(page.getByRole('button', { name: 'Create an account' })).toBeVisible({ timeout: 60_000 });
  expect(refused).toBe(3);
});
