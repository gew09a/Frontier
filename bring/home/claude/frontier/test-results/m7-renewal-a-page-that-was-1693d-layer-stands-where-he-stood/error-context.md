# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: m7-renewal.spec.ts >> a page that was open during an update loads itself anew, once, and the player stands where he stood
- Location: tests/e2e/m7-renewal.spec.ts:15:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('The game was updated')
Expected: visible
Timeout: 60000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText('The game was updated') with timeout 60000ms
  - waiting for getByText('The game was updated')

```

```yaml
- text: Elder Maren Storehouse Carter Odile Waystone to the Proving Field Carter Edda Cinder Cultist Cinder Cultist Ashfang Skirmisher N NE E SE S SW W NW N NE E SE S SW W NW N NE E SE S SW W NW Dawnhold Village
- button "Map":
  - img
  - text: "N"
- log
- button "Enter Chat"
- text: Wren 98 98 120 Mana 1
- toolbar "Action bar":
  - button "Auto-attack": T
  - button "Firebolt": "1"
  - button "Arcane Blast": "2"
  - button "Frost Nova": "3"
  - button "Place 4, empty": "4"
  - button "Place 5, empty": "5"
  - button "Place 6, empty": "6"
  - button "No healing draught": "7"
  - button "Nothing to eat": "8"
  - button "Place 9, empty": "9"
  - button "Place 10, empty": "0"
  - button "Place 11, empty": "-"
  - button "Place 12, empty": =
- status:
  - button "No more hints": ×
  - text: Look around Walk with W A S D or the arrow keys. Hold the right mouse button and move the mouse to turn.
- text: 15 ms 56 fps
- button "Map": M
- button "Quests": L
- button "Character": C
- button "Bag": B
- button "Abilities": P
- button "Talents": "N"
- button "Friends": "Y"
- button "Feedback": O
- button "Settings": Esc
```

# Test source

```ts
  1  | import { randomUUID } from 'node:crypto';
  2  | import { expect, test, type Page } from '@playwright/test';
  3  | import { read } from './helpers.ts';
  4  | import { BASE_URL, startPersistentGame, type PersistentGame } from './persistent.ts';
  5  | 
  6  | /** Made up for this run and only ever sent to the server started below. */
  7  | const PASSWORD: string = randomUUID();
  8  | let game: PersistentGame;
  9  | test.beforeAll(async () => { game = await startPersistentGame(); });
  10 | test.afterAll(async () => { await game?.close(); });
  11 | test.use({ baseURL: BASE_URL });
  12 | 
  13 | const inWorld = (page: Page): Promise<unknown> => page.waitForFunction(() => window.__GAME_DEBUG__?.ready && window.__GAME_DEBUG__.net.connected, null, { timeout: 90_000 });
  14 | 
  15 | test('a page that was open during an update loads itself anew, once, and the player stands where he stood', { tag: '@smoke' }, async ({ page }) => {
  16 |   test.setTimeout(300_000);
  17 |   let loads = 0, updated = false;
  18 |   page.on('load', () => { loads++; });
  19 |   // What the new server hands out: the same page with another bundle in it. Only the question of the page is answered like that; what the browser loads is the real one.
  20 |   await page.route((url) => url.pathname === '/', async (route) => {
  21 |     if (!updated || route.request().resourceType() !== 'fetch') { await route.fallback(); return; }
  22 |     const res = await route.fetch();
  23 |     await route.fulfill({ response: res, body: (await res.text()).replace(/(<script type="module"[^>]*src=")[^"]+/, '$1/assets/the-next-one.js') });
  24 |   });
  25 |   await page.goto('/?q=low');
  26 |   await page.getByRole('button', { name: 'Create an account' }).click();
  27 |   await page.getByLabel('Username').fill('wren.renewal');
  28 |   await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  29 |   await page.keyboard.press('Enter');
  30 |   await page.locator('.class-card', { hasText: 'Mage' }).click();
  31 |   await page.getByLabel('Name').fill('Wren');
  32 |   await page.keyboard.press('Enter');
  33 |   await expect(page.locator('.pick', { hasText: 'Wren' })).toBeVisible();
  34 |   await page.keyboard.press('Enter');
  35 |   await inWorld(page);
  36 |   const before = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z, name: d.player!.name }));
  37 |   expect(loads).toBe(1);
  38 | 
  39 |   // The line breaks and nothing is new: the page stays.
  40 |   await game.stopServer(); await game.startServer(); await inWorld(page);
  41 |   await page.waitForTimeout(3000);
  42 |   expect(loads).toBe(1);
  43 | 
  44 |   updated = true;
  45 |   await game.stopServer(); await game.startServer();
> 46 |   await expect(page.getByText('The game was updated')).toBeVisible({ timeout: 60_000 });
     |                                                        ^ Error: expect(locator).toBeVisible() failed
  47 |   await expect.poll(() => loads, { timeout: 60_000 }).toBe(2);
  48 |   // No click, no password: straight back.
  49 |   await inWorld(page);
  50 |   const after = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z, name: d.player!.name }));
  51 |   expect(after.name).toBe(before.name);
  52 |   expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeLessThan(1);
  53 | 
  54 |   // The same page is handed out that did not help before: it does not load for ever.
  55 |   await game.stopServer(); await game.startServer(); await inWorld(page);
  56 |   await page.waitForTimeout(18_000);
  57 |   expect(loads).toBe(2);
  58 | });
  59 | 
```