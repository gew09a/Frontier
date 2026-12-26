# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: m14-friends.spec.ts >> two players become friends, see each other come and go, and whisper
- Location: tests/e2e/m14-friends.spec.ts:39:1

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: locator('.asked')
Expected substring: "Isolde would like you to join their party."
Error: strict mode violation: locator('.asked') resolved to 2 elements:
    1) <div hidden="" class="asked asked--barter">…</div> aka getByText('TradeNot now')
    2) <div class="asked">…</div> aka getByText('Isolde would like you to join their party.JoinNot now')

Call log:
  - Expect "toContainText" locator('.asked') with timeout 30000ms
  - waiting for locator('.asked')

```

# Page snapshot

```yaml
- alert [ref=e163]:
  - strong [ref=e164]: Connection lost
  - generic [ref=e165]: Reconnecting…
```

# Test source

```ts
  1   | import { randomUUID } from 'node:crypto';
  2   | import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
  3   | import { read, settle, snap, watchErrors } from './helpers.ts';
  4   | import { BASE_URL, startPersistentGame, type PersistentGame } from './persistent.ts';
  5   | 
  6   | /** Made up for this run and only ever sent to the server started below. */
  7   | const PASSWORD: string = randomUUID();
  8   | let game: PersistentGame;
  9   | test.beforeAll(async () => { game = await startPersistentGame(); });
  10  | test.afterAll(async () => { await game?.close(); });
  11  | 
  12  | const sheet = (page: Page) => page.locator('.win--friends');
  13  | const row = (page: Page, name: string) => sheet(page).locator(`.friend[data-name="${name}"]`);
  14  | const button = (page: Page, of: string, name: string) => row(page, of).getByRole('button', { name, exact: true });
  15  | const line = (page: Page, text: string) => page.locator('.chat__line', { hasText: text });
  16  | const at = (page: Page) => read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
  17  | 
  18  | /** Somebody with a computer of his own: registers, makes a character, and is in the world. */
  19  | async function player(browser: Browser, user: string, cls: string, name: string): Promise<{ context: BrowserContext; page: Page; errors: string[] }> {
  20  |   const context = await browser.newContext({ baseURL: BASE_URL }), page = await context.newPage(), errors = watchErrors(page);
  21  |   await page.goto('/?q=low');
  22  |   await page.getByRole('button', { name: 'Create an account' }).click();
  23  |   await page.getByLabel('Username').fill(user);
  24  |   await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  25  |   await page.keyboard.press('Enter');
  26  |   await page.locator('.class-card', { hasText: cls }).click();
  27  |   await page.getByLabel('Name').fill(name);
  28  |   await page.keyboard.press('Enter');
  29  |   await page.locator('.pick', { hasText: name }).waitFor();
  30  |   await enter(page);
  31  |   return { context, page, errors };
  32  | }
  33  | async function enter(page: Page): Promise<void> {
  34  |   await page.keyboard.press('Enter');
  35  |   await page.waitForFunction(() => window.__GAME_DEBUG__?.ready && window.__GAME_DEBUG__.net.connected, null, { timeout: 120_000 });
  36  |   await settle(page);
  37  | }
  38  | 
  39  | test('two players become friends, see each other come and go, and whisper', { tag: '@smoke' }, async ({ browser }) => {
  40  |   test.setTimeout(600_000);
  41  |   const one = await player(browser, 'friends.one', 'Warrior', 'Rowan'), two = await player(browser, 'friends.two', 'Mage', 'Isolde');
  42  | 
  43  |   await test.step('the keys go to the name and not to the feet', async () => {
  44  |     const page = one.page, from = await at(page);
  45  |     await page.keyboard.press('y');
  46  |     await expect(sheet(page)).toBeVisible();
  47  |     await expect(sheet(page)).toContainText('Nobody yet.');
  48  |     const field = sheet(page).getByLabel('Name of a character');
  49  |     await field.click();
  50  |     await page.keyboard.type('wasd yob', { delay: 40 });
  51  |     await page.keyboard.down('w'); await page.waitForTimeout(400); await page.keyboard.up('w');
  52  |     await expect(field).toHaveValue('wasd yobw');
  53  |     expect(await at(page)).toEqual(from);
  54  |     await expect(page.locator('.win:visible')).toHaveCount(1);
  55  |     await field.fill('Isolda');
  56  |     await page.keyboard.press('Enter');
  57  |     await expect(sheet(page)).toContainText('Nobody goes by the name of Isolda.');
  58  |   });
  59  | 
  60  |   await test.step('found among those who are playing, asked, and accepted', async () => {
  61  |     await sheet(one.page).getByRole('button', { name: 'In the world now' }).click();
  62  |     await expect(row(one.page, 'Isolde')).toContainText('mage');
  63  |     await expect(row(one.page, 'Isolde')).toContainText('The Frontier');
  64  |     await snap(one.page, 'm14-world');
  65  |     await button(one.page, 'Isolde', 'Befriend').click();
  66  |     await expect(sheet(one.page)).toContainText('You have asked Isolde to be your friend.');
  67  |     await expect(row(one.page, 'Isolde')).toContainText('Asked');
  68  |     await expect(line(two.page, 'Rowan would like to be your friend. Press Y to answer.')).toHaveCount(1);
  69  |     await expect(two.page.getByRole('button', { name: 'Friends', exact: true }).locator('.menu__badge')).toHaveText('1');
  70  |     await two.page.getByRole('button', { name: 'Friends', exact: true }).click();
  71  |     await snap(two.page, 'm14-asked');
  72  |     await button(two.page, 'Rowan', 'Accept').click();
  73  |     await expect(sheet(two.page)).toContainText('You and Rowan are friends now.');
  74  |     await expect(row(two.page, 'Rowan')).toHaveClass(/is-on/);
  75  |     await sheet(one.page).getByRole('button', { name: /^Friends/ }).click();
  76  |     await expect(sheet(one.page)).toContainText('Friends, 1 of 1 here');
  77  |     await expect(row(one.page, 'Isolde')).toHaveClass(/is-on/);
  78  |   });
  79  | 
  80  |   await test.step('a whisper by a click, and the answer with /r', async () => {
  81  |     await button(one.page, 'Isolde', 'Whisper').click();
  82  |     await expect(one.page.getByLabel('Chat message')).toHaveValue('/w Isolde ');
  83  |     await one.page.keyboard.type('are you coming?');
  84  |     await one.page.keyboard.press('Enter');
  85  |     await expect(line(one.page, 'To Isolde: are you coming?')).toHaveCount(1);
  86  |     await expect(line(two.page, 'Rowan whispers: are you coming?')).toHaveCount(1);
  87  |     await two.page.keyboard.press('Enter');
  88  |     await two.page.keyboard.type('/r in a moment');
  89  |     await two.page.keyboard.press('Enter');
  90  |     await expect(line(one.page, 'Isolde whispers: in a moment')).toHaveCount(1);
  91  |     await snap(one.page, 'm14-friends');
  92  |   });
  93  | 
  94  |   await test.step('an invitation to the party from the list', async () => {
  95  |     await button(two.page, 'Rowan', 'Invite').click();
> 96  |     await expect(one.page.locator('.asked')).toContainText('Isolde would like you to join their party.');
      |                                              ^ Error: expect(locator).toContainText(expected) failed
  97  |     await one.page.locator('.asked').getByRole('button', { name: 'Not now' }).click();
  98  |   });
  99  | 
  100 |   await test.step('the way there from the settings', async () => {
  101 |     const page = two.page;
  102 |     await page.keyboard.press('y');
  103 |     await expect(sheet(page)).toBeHidden();
  104 |     await page.keyboard.press('Escape');
  105 |     await snap(page, 'm14-settings');
  106 |     await page.locator('.win--settings').getByRole('button', { name: 'Friends', exact: true }).click();
  107 |     await expect(sheet(page)).toBeVisible();
  108 |   });
  109 | 
  110 |   await test.step('one goes, and comes back', async () => {
  111 |     await two.page.close();
  112 |     await expect(line(one.page, 'Isolde has gone.')).toHaveCount(1, { timeout: 60_000 });
  113 |     await expect(row(one.page, 'Isolde')).toHaveClass(/is-off/);
  114 |     await expect(row(one.page, 'Isolde')).toContainText('A moment ago');
  115 |     const again = await two.context.newPage();
  116 |     await again.goto('/?q=low');
  117 |     await again.locator('.pick', { hasText: 'Isolde' }).waitFor();
  118 |     await enter(again);
  119 |     await expect(line(one.page, 'Isolde has come on.')).toHaveCount(1);
  120 |     await expect(row(one.page, 'Isolde')).toHaveClass(/is-on/);
  121 |   });
  122 | 
  123 |   // The browser logs a refused favicon and the like; what the game says is what counts.
  124 |   expect([...one.errors, ...two.errors].filter((e) => !/Failed to load resource|WebSocket/.test(e))).toEqual([]);
  125 |   await one.context.close(); await two.context.close();
  126 | });
  127 | 
```