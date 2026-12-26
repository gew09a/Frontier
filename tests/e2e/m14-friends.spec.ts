import { randomUUID } from 'node:crypto';
import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { read, settle, snap, watchErrors } from './helpers.ts';
import { BASE_URL, startPersistentGame, type PersistentGame } from './persistent.ts';

/** Made up for this run and only ever sent to the server started below. */
const PASSWORD: string = randomUUID();
let game: PersistentGame;
test.beforeAll(async () => { game = await startPersistentGame(); });
test.afterAll(async () => { await game?.close(); });

const sheet = (page: Page) => page.locator('.win--friends');
const row = (page: Page, name: string) => sheet(page).locator(`.friend[data-name="${name}"]`);
const button = (page: Page, of: string, name: string) => row(page, of).getByRole('button', { name, exact: true });
const line = (page: Page, text: string) => page.locator('.chat__line', { hasText: text });
const at = (page: Page) => read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));

/** Somebody with a computer of his own: registers, makes a character, and is in the world. */
async function player(browser: Browser, user: string, cls: string, name: string): Promise<{ context: BrowserContext; page: Page; errors: string[] }> {
  const context = await browser.newContext({ baseURL: BASE_URL }), page = await context.newPage(), errors = watchErrors(page);
  await page.goto('/?q=low');
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Username').fill(user);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.keyboard.press('Enter');
  await page.locator('.class-card', { hasText: cls }).click();
  await page.getByLabel('Name').fill(name);
  await page.keyboard.press('Enter');
  await page.locator('.pick', { hasText: name }).waitFor();
  await enter(page);
  return { context, page, errors };
}
async function enter(page: Page): Promise<void> {
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.ready && window.__GAME_DEBUG__.net.connected, null, { timeout: 120_000 });
  await settle(page);
}

test('two players become friends, see each other come and go, and whisper', { tag: '@smoke' }, async ({ browser }) => {
  test.setTimeout(600_000);
  const one = await player(browser, 'friends.one', 'Warrior', 'Rowan'), two = await player(browser, 'friends.two', 'Mage', 'Isolde');

  await test.step('the keys go to the name and not to the feet', async () => {
    const page = one.page, from = await at(page);
    await page.keyboard.press('y');
    await expect(sheet(page)).toBeVisible();
    await expect(sheet(page)).toContainText('Nobody yet.');
    const field = sheet(page).getByLabel('Name of a character');
    await field.click();
    await page.keyboard.type('wasd yob', { delay: 40 });
    await page.keyboard.down('w'); await page.waitForTimeout(400); await page.keyboard.up('w');
    await expect(field).toHaveValue('wasd yobw');
    expect(await at(page)).toEqual(from);
    await expect(page.locator('.win:visible')).toHaveCount(1);
    await field.fill('Isolda');
    await page.keyboard.press('Enter');
    await expect(sheet(page)).toContainText('Nobody goes by the name of Isolda.');
  });

  await test.step('found among those who are playing, asked, and accepted', async () => {
    await sheet(one.page).getByRole('button', { name: 'In the world now' }).click();
    await expect(row(one.page, 'Isolde')).toContainText('mage');
    await expect(row(one.page, 'Isolde')).toContainText('The Frontier');
    await snap(one.page, 'm14-world');
    await button(one.page, 'Isolde', 'Befriend').click();
    await expect(sheet(one.page)).toContainText('You have asked Isolde to be your friend.');
    await expect(row(one.page, 'Isolde')).toContainText('Asked');
    await expect(line(two.page, 'Rowan would like to be your friend. Press Y to answer.')).toHaveCount(1);
    await expect(two.page.getByRole('button', { name: 'Friends', exact: true }).locator('.menu__badge')).toHaveText('1');
    await two.page.getByRole('button', { name: 'Friends', exact: true }).click();
    await snap(two.page, 'm14-asked');
    await button(two.page, 'Rowan', 'Accept').click();
    await expect(sheet(two.page)).toContainText('You and Rowan are friends now.');
    await expect(row(two.page, 'Rowan')).toHaveClass(/is-on/);
    await sheet(one.page).getByRole('button', { name: /^Friends/ }).click();
    await expect(sheet(one.page)).toContainText('Friends, 1 of 1 here');
    await expect(row(one.page, 'Isolde')).toHaveClass(/is-on/);
  });

  await test.step('a whisper by a click, and the answer with /r', async () => {
    await button(one.page, 'Isolde', 'Whisper').click();
    await expect(one.page.getByLabel('Chat message')).toHaveValue('/w Isolde ');
    await one.page.keyboard.type('are you coming?');
    await one.page.keyboard.press('Enter');
    await expect(line(one.page, 'To Isolde: are you coming?')).toHaveCount(1);
    await expect(line(two.page, 'Rowan whispers: are you coming?')).toHaveCount(1);
    await two.page.keyboard.press('Enter');
    await two.page.keyboard.type('/r in a moment');
    await two.page.keyboard.press('Enter');
    await expect(line(one.page, 'Isolde whispers: in a moment')).toHaveCount(1);
    await snap(one.page, 'm14-friends');
  });

  await test.step('an invitation to the party from the list', async () => {
    await button(two.page, 'Rowan', 'Invite').click();
    await expect(one.page.locator('.asked')).toContainText('Isolde would like you to join their party.');
    await one.page.locator('.asked').getByRole('button', { name: 'Not now' }).click();
  });

  await test.step('the way there from the settings', async () => {
    const page = two.page;
    await page.keyboard.press('y');
    await expect(sheet(page)).toBeHidden();
    await page.keyboard.press('Escape');
    await snap(page, 'm14-settings');
    await page.locator('.win--settings').getByRole('button', { name: 'Friends', exact: true }).click();
    await expect(sheet(page)).toBeVisible();
  });

  await test.step('one goes, and comes back', async () => {
    await two.page.close();
    await expect(line(one.page, 'Isolde has gone.')).toHaveCount(1, { timeout: 60_000 });
    await expect(row(one.page, 'Isolde')).toHaveClass(/is-off/);
    await expect(row(one.page, 'Isolde')).toContainText('A moment ago');
    const again = await two.context.newPage();
    await again.goto('/?q=low');
    await again.locator('.pick', { hasText: 'Isolde' }).waitFor();
    await enter(again);
    await expect(line(one.page, 'Isolde has come on.')).toHaveCount(1);
    await expect(row(one.page, 'Isolde')).toHaveClass(/is-on/);
  });

  // The browser logs a refused favicon and the like; what the game says is what counts.
  expect([...one.errors, ...two.errors].filter((e) => !/Failed to load resource|WebSocket/.test(e))).toEqual([]);
  await one.context.close(); await two.context.close();
});
