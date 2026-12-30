import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { LAID } from '../../packages/shared/src/frontline/laid.ts';
import { approach, travel } from './frontier.ts';
import { read, watchErrors } from './helpers.ts';
import { BASE_URL, startPersistentGame, type PersistentGame } from './persistent.ts';

/** Two worlds behind one address: chosen on the start screen, one account for both, characters and places kept apart. */
const USER = 'crosser.e2e', PASSWORD: string = randomUUID();
let game: PersistentGame;
test.beforeAll(async () => { game = await startPersistentGame({ SECOND_WORLD: '1', START_ZONE: 'briarvale' }); });
test.afterAll(async () => { await game?.close(); });
test.use({ baseURL: BASE_URL });

const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true });
const world = (page: Page, name: string) => page.getByRole('radio', { name: new RegExp(`^${name}`) });
const inWorld = (page: Page) => page.waitForFunction(() => window.__GAME_DEBUG__?.ready && window.__GAME_DEBUG__.net.connected, null, { timeout: 180_000 });
const real = (errors: string[]) => errors.filter((e) => !/Failed to load resource|WebSocket connection to/.test(e));
/** The second server starts beside the first, and may need a few seconds more. */
const bothUp = () => expect.poll(async () => (await fetch(`${BASE_URL}/frontline/api/config`).catch(() => null))?.ok ?? false, { timeout: 90_000 }).toBe(true);

test('the second world: chosen, walked, kept, and the first one knows nothing of it', { tag: '@smoke' }, async ({ page }) => {
  test.setTimeout(480_000);
  const errors = watchErrors(page);
  await bothUp();
  await page.goto('/?q=low');
  await expect(heading(page, 'Log in')).toBeVisible();
  await expect(world(page, 'The Aldermark')).toBeChecked();
  await world(page, 'The Crossing').click();
  await expect(world(page, 'The Crossing')).toBeChecked({ timeout: 60_000 });

  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Username').fill(USER);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.keyboard.press('Enter');
  await expect(heading(page, 'New character')).toBeVisible();
  await page.locator('.class-card', { hasText: 'Ranger' }).click();
  await page.getByLabel('Name').fill('Wren');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: /^Play/ }).click();
  await inWorld(page);
  const first = await read(page, (d) => ({ zone: d.zone, x: d.player!.x, z: d.player!.z, level: d.player!.level, weapon: d.inventory!.gear.mainhand?.uid ?? null }));
  expect(first).toMatchObject({ zone: 'continent', level: 12 });
  expect(first.weapon).not.toBeNull();
  // On the headland, before the portal, and among people.
  expect(Math.hypot(first.x - LAID.threshold.x, first.z - LAID.threshold.z)).toBeLessThan(LAID.threshold.r + 5);
  await expect.poll(() => read(page, (d) => d.entities.length), { timeout: 60_000 }).toBeGreaterThan(3);

  // Whoever has a name there has something to say.
  const old = await read(page, (d) => { const e = d.entities.find((x) => x.name === 'Old Harbin'); return e ? { x: e.x, z: e.z } : null; });
  expect(old).not.toBeNull();
  await travel(page, old!.x - 1.5, old!.z + 1);
  await approach(page, 'folk_farmer', 'Old Harbin');
  await page.keyboard.press('KeyF');
  await expect(page.getByText('waiting for my wife')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByText('waiting for my wife')).toBeHidden();

  await page.keyboard.down('KeyW');
  await expect.poll(async () => { const now = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z })); return Math.hypot(now.x - first.x, now.z - first.z); }, { timeout: 60_000 }).toBeGreaterThan(3);
  await page.keyboard.up('KeyW');
  await page.waitForTimeout(1500);

  // Both servers go and come back: he stands where he stood, with what he had.
  await game.stopServer();
  await game.startServer();
  await bothUp();
  await inWorld(page);
  const again = await read(page, (d) => ({ zone: d.zone, x: d.player!.x, z: d.player!.z, weapon: d.inventory!.gear.mainhand?.uid ?? null }));
  expect(again.zone).toBe('continent');
  expect(again.weapon).toBe(first.weapon);
  expect(Math.hypot(again.x - first.x, again.z - first.z)).toBeGreaterThan(2);
  expect(Math.hypot(again.x - first.x, again.z - first.z)).toBeLessThan(80);

  // The same page, loaded anew, comes back to the same world. The other world has the same account, and nobody called Wren.
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Leave world' }).click();
  await expect(heading(page, 'Your characters')).toBeVisible();
  await expect(page.locator('.pick', { hasText: 'Wren' })).toBeVisible();
  await world(page, 'The Aldermark').click();
  await expect(world(page, 'The Aldermark')).toBeChecked({ timeout: 60_000 });
  await expect(heading(page, 'New character')).toBeVisible({ timeout: 60_000 });
  expect(real(errors)).toEqual([]);
});
