import { expect, test, type Page } from '@playwright/test';
import { nodePoints } from '@frontier/shared';
import { approach, dev, newPlayer, travel, walkTo } from './frontier.ts';
import { read, snap, watchErrors } from './helpers.ts';
import { BASE_URL, startPersistentGame, type PersistentGame } from './persistent.ts';

/** The storehouse, opened, used and left the way a player does it. That it survives a restart is tested in tests/integration. */
let game: PersistentGame, page: Page, errors: string[];
test.beforeAll(async ({ browser }) => {
  game = await startPersistentGame();
  page = await (await browser.newContext({ baseURL: BASE_URL, viewport: { width: 1280, height: 720 } })).newPage();
  errors = watchErrors(page);
});
test.afterAll(async () => { await page?.close(); await game?.close(); });

const stored = () => read(page, (d) => d.bank?.length ?? -1);
const carried = () => read(page, (d) => d.inventory!.bag.length);

test('the storehouse opens at the chest, takes and returns items, and closes when I leave', async () => {
  await newPlayer(page, 'bank.e2e', 'Osric', 'Warrior');
  for (const base of ['sword', 'plate']) await dev(page, { k: 'giveItem', base, ilvl: 3 });
  await expect.poll(carried).toBe(2);
  const { storehouse } = nodePoints('dawnhold');
  await travel(page, storehouse.x, storehouse.z + 4);
  await approach(page, 'storehouse_chest');
  await expect(page.locator('.prompt')).toContainText('Open your storehouse');
  await page.keyboard.press('KeyF');
  const bank = page.locator('.win--bank'), bag = page.locator('.win--bag');
  await expect(bank).toBeVisible();
  await expect(bag).toBeVisible();

  await bag.locator('.has-item').first().click();
  await expect.poll(stored).toBe(1);
  await expect.poll(carried).toBe(1);
  await expect(bank.locator('.has-item')).toHaveCount(1);

  // The second one by hand, across the gap.
  const from = (await bag.locator('.has-item').first().boundingBox())!, to = (await bank.boundingBox())!;
  await page.mouse.move(from.x + 15, from.y + 15);
  await page.mouse.down();
  await page.mouse.move(from.x - 40, from.y + 60, { steps: 4 });
  await page.mouse.move(to.x + 120, to.y + 200, { steps: 6 });
  await page.mouse.up();
  await expect.poll(stored).toBe(2);
  await bank.locator('.has-item').first().hover();
  await expect(page.locator('.tip')).toContainText('Click to take it out.');
  await snap(page, 'm7-bank');
  await bank.locator('.has-item').first().click();
  await expect.poll(carried).toBe(1);

  // Closed by hand it stays closed, and F opens it again.
  await page.keyboard.press('Escape');
  await expect(bank).toBeHidden();
  await expect(bag).toBeHidden();
  await page.waitForTimeout(400);
  await expect(bank).toBeHidden();
  await page.keyboard.press('KeyF');
  await expect(bank).toBeVisible();

  await walkTo(page, storehouse.x, storehouse.z + 11, 1);
  await expect(bank).toBeHidden();
  expect(await stored()).toBe(-1);
  expect(errors.filter((e) => !/Failed to load resource|WebSocket connection to/.test(e))).toEqual([]);
});
