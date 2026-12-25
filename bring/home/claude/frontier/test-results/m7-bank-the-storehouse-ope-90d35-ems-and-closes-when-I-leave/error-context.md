# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: m7-bank.spec.ts >> the storehouse opens at the chest, takes and returns items, and closes when I leave
- Location: tests/e2e/m7-bank.spec.ts:19:1

# Error details

```
Error: expect(locator).toBeHidden() failed

Locator:  locator('.win--bank')
Expected: hidden
Received: visible
Timeout:  30000ms

Call log:
  - Expect "toBeHidden" locator('.win--bank') with timeout 30000ms
  - waiting for locator('.win--bank')
    62 × locator resolved to <section class="win win--bank" aria-label="Storehouse">…</section>
       - unexpected value "visible"

```

```yaml
- region "Storehouse":
  - heading "Storehouse" [level=2]
  - button "Close Storehouse"
  - button "Scrap Cuirass of the West Wind"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - button "Empty"
  - text: 1 of 64 used. Click or drag to move items. Safe here in every settlement, whatever happens to the town.
```

# Test source

```ts
  1  | import { expect, test, type Page } from '@playwright/test';
  2  | import { nodePoints } from '@frontier/shared';
  3  | import { approach, dev, newPlayer, travel, walkTo } from './frontier.ts';
  4  | import { read, snap, watchErrors } from './helpers.ts';
  5  | import { BASE_URL, startPersistentGame, type PersistentGame } from './persistent.ts';
  6  | 
  7  | /** The storehouse, opened, used and left the way a player does it. That it survives a restart is tested in tests/integration. */
  8  | let game: PersistentGame, page: Page, errors: string[];
  9  | test.beforeAll(async ({ browser }) => {
  10 |   game = await startPersistentGame();
  11 |   page = await (await browser.newContext({ baseURL: BASE_URL, viewport: { width: 1280, height: 720 } })).newPage();
  12 |   errors = watchErrors(page);
  13 | });
  14 | test.afterAll(async () => { await page?.close(); await game?.close(); });
  15 | 
  16 | const stored = () => read(page, (d) => d.bank?.length ?? -1);
  17 | const carried = () => read(page, (d) => d.inventory!.bag.length);
  18 | 
  19 | test('the storehouse opens at the chest, takes and returns items, and closes when I leave', async () => {
  20 |   await newPlayer(page, 'bank.e2e', 'Osric', 'Warrior');
  21 |   for (const base of ['sword', 'plate']) await dev(page, { k: 'giveItem', base, ilvl: 3 });
  22 |   await expect.poll(carried).toBe(2);
  23 |   const { storehouse } = nodePoints('dawnhold');
  24 |   await travel(page, storehouse.x, storehouse.z + 4);
  25 |   await approach(page, 'storehouse_chest');
  26 |   await expect(page.locator('.prompt')).toContainText('Open your storehouse');
  27 |   await page.keyboard.press('KeyF');
  28 |   const bank = page.locator('.win--bank'), bag = page.locator('.win--bag');
  29 |   await expect(bank).toBeVisible();
  30 |   await expect(bag).toBeVisible();
  31 | 
  32 |   await bag.locator('.has-item').first().click();
  33 |   await expect.poll(stored).toBe(1);
  34 |   await expect.poll(carried).toBe(1);
  35 |   await expect(bank.locator('.has-item')).toHaveCount(1);
  36 | 
  37 |   // The second one by hand, across the gap.
  38 |   const from = (await bag.locator('.has-item').first().boundingBox())!, to = (await bank.boundingBox())!;
  39 |   await page.mouse.move(from.x + 15, from.y + 15);
  40 |   await page.mouse.down();
  41 |   await page.mouse.move(from.x - 40, from.y + 60, { steps: 4 });
  42 |   await page.mouse.move(to.x + 120, to.y + 200, { steps: 6 });
  43 |   await page.mouse.up();
  44 |   await expect.poll(stored).toBe(2);
  45 |   await bank.locator('.has-item').first().hover();
  46 |   await expect(page.locator('.tip')).toContainText('Click to take it out.');
  47 |   await snap(page, 'm7-bank');
  48 |   await bank.locator('.has-item').first().click();
  49 |   await expect.poll(carried).toBe(1);
  50 | 
  51 |   // Closed by hand it stays closed, and F opens it again.
  52 |   await page.keyboard.press('Escape');
  53 |   await expect(bank).toBeHidden();
  54 |   await expect(bag).toBeHidden();
  55 |   await page.waitForTimeout(400);
> 56 |   await expect(bank).toBeHidden();
     |                      ^ Error: expect(locator).toBeHidden() failed
  57 |   await page.keyboard.press('KeyF');
  58 |   await expect(bank).toBeVisible();
  59 | 
  60 |   await walkTo(page, storehouse.x, storehouse.z + 11, 1);
  61 |   await expect(bank).toBeHidden();
  62 |   expect(await stored()).toBe(-1);
  63 |   expect(errors.filter((e) => !/Failed to load resource|WebSocket connection to/.test(e))).toEqual([]);
  64 | });
  65 | 
```