import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { closeWindows, read, snap, watchErrors } from './helpers.ts';
import { BASE_URL, startPersistentGame, type PersistentGame } from './persistent.ts';

/** Made up for this run and only ever sent to the server started below. */
const USER = 'rowan.e2e';
const PASSWORD: string = randomUUID();

let game: PersistentGame;
test.beforeAll(async () => { game = await startPersistentGame(); });
test.afterAll(async () => { await game?.close(); });
test.use({ baseURL: BASE_URL });

const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true });
const password = (page: Page) => page.getByLabel('Password', { exact: true });
const classCard = (page: Page, cls: string) => page.locator('.class-card', { hasText: cls });
const row = (page: Page, name: string) => page.locator('.pick', { hasText: name });
/** The browser logs every refused request; the tests that provoke them look at everything else. */
const real = (errors: string[]) => errors.filter((e) => !/Failed to load resource|WebSocket connection to/.test(e));

async function login(page: Page, user = USER, pass = PASSWORD): Promise<void> {
  await page.goto('/?q=low');
  await expect(heading(page, 'Log in')).toBeVisible();
  await page.getByLabel('Username').fill(user);
  await password(page).fill(pass);
  await page.keyboard.press('Enter');
}
async function register(page: Page, user: string): Promise<void> {
  await page.goto('/?q=low');
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Username').fill(user);
  await password(page).fill(PASSWORD);
  await page.keyboard.press('Enter');
}
async function createCharacter(page: Page, name: string, cls: string): Promise<void> {
  await expect(heading(page, 'New character')).toBeVisible();
  await classCard(page, cls).click();
  await page.getByLabel('Name').fill(name);
  await page.keyboard.press('Enter');
}
async function inWorld(page: Page): Promise<void> {
  await page.waitForFunction(() => window.__GAME_DEBUG__?.ready && window.__GAME_DEBUG__.net.connected, null, { timeout: 60_000 });
}
async function leaveWorld(page: Page): Promise<void> {
  await closeWindows(page);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Leave world' }).click();
  await expect(heading(page, 'Your characters')).toBeVisible();
}
const progress = (page: Page) => read(page, (d) => ({
  name: d.player!.name, classId: d.player!.classId, level: d.player!.level, xp: d.player!.xp,
  weapon: d.inventory!.gear.mainhand?.uid ?? null, bag: d.inventory!.bag.map((i) => i.uid).sort(),
}));

test.describe.serial('M3 accounts and characters', () => {
  test('register, create, play, leave, log in again: it is all still there', { tag: '@smoke' }, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/?q=low');
    await expect(heading(page, 'Log in')).toBeVisible();
    await expect(page.getByLabel('Username')).toHaveAttribute('autocomplete', 'username');
    await expect(password(page)).toHaveAttribute('autocomplete', 'current-password');
    await page.waitForTimeout(800);
    await snap(page, 'm3-login');

    await register(page, USER);
    await expect(heading(page, 'New character')).toBeVisible();
    await classCard(page, 'Warrior').click();
    await page.getByLabel('Name').fill('Rowan');
    await page.waitForTimeout(500);
    await snap(page, 'm3-create');
    await page.keyboard.press('Enter');
    await expect(row(page, 'Rowan')).toContainText('Level 1 Warrior');
    await expect(row(page, 'Rowan')).toContainText('New');

    // Enter plays: the chosen character is ready without touching the mouse.
    await page.keyboard.press('Enter');
    await inWorld(page);
    await expect(page.locator('.acct')).toHaveCount(0);

    await page.evaluate(() => {
      const d = window.__GAME_DEBUG__!;
      d.dev({ k: 'level', level: 4 });
      d.dev({ k: 'giveItem', base: 'sword', ilvl: 3 });
      d.dev({ k: 'giveItem', base: 'charm', ilvl: 3 });
    });
    await expect.poll(() => read(page, (d) => d.inventory!.bag.length)).toBe(2);
    await page.evaluate(() => { const d = window.__GAME_DEBUG__!; d.equip(d.inventory!.bag.find((i) => i.slot === 'mainhand')!.uid); });
    await expect.poll(() => read(page, (d) => d.inventory!.gear.mainhand?.slot)).toBe('mainhand');
    // Experience the honest way: something dies.
    await page.evaluate(() => { const d = window.__GAME_DEBUG__!; d.dev({ k: 'kill', id: d.entities.find((e) => e.def === 'skirmisher' && e.state !== 'dead')!.id }); });
    await expect.poll(() => read(page, (d) => d.player!.xp)).toBeGreaterThan(0);
    await page.evaluate(() => window.__GAME_DEBUG__!.dev({ k: 'teleport', x: 4, z: 10 }));
    await expect.poll(() => read(page, (d) => Math.hypot(d.player!.server.x - 4, d.player!.server.z - 10))).toBeLessThan(0.6);
    const before = await progress(page);

    await leaveWorld(page);
    await expect(page.locator('.hud__world')).toHaveCount(0);
    // Straight after leaving, the list already knows.
    await expect(row(page, 'Rowan')).toContainText('Level 4 Warrior');
    await expect(row(page, 'Rowan')).toContainText('Just now');

    await page.getByRole('button', { name: 'Log out' }).click();
    await expect(heading(page, 'Log in')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('frontier.session'))).toBeNull();

    await login(page);
    await page.getByRole('button', { name: /^Play/ }).click();
    await inWorld(page);
    expect(await progress(page)).toEqual(before);
    const at = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
    expect(Math.hypot(at.x - 4, at.z - 10)).toBeLessThan(1);
    expect(real(errors)).toEqual([]);
  });

  test('mistakes are answered next to the field they are in', async ({ page }) => {
    const errors = watchErrors(page);
    await login(page, USER, 'not the password');
    await expect(page.getByText('That username and password do not match.')).toBeVisible();
    await expect(password(page)).toHaveAttribute('aria-invalid', 'true');
    await expect(password(page)).toBeFocused();
    await snap(page, 'm3-wrong-password');

    await page.getByRole('button', { name: 'Create an account' }).click();
    // What was typed survives the switch.
    await expect(page.getByLabel('Username')).toHaveValue(USER);
    await expect(password(page)).toHaveAttribute('autocomplete', 'new-password');
    await password(page).fill('short');
    await page.getByRole('button', { name: 'Show password' }).click();
    await expect(password(page)).toHaveAttribute('type', 'text');
    await page.keyboard.press('Enter');
    await expect(page.getByText('Use at least 8 characters')).toBeVisible();
    await password(page).fill(PASSWORD);
    await page.keyboard.press('Enter');
    await expect(page.getByText(`"${USER}" is taken`)).toBeVisible();
    await expect(page.getByLabel('Username')).toBeFocused();

    await register(page, 'second.e2e');
    await createCharacter(page, 'rowan', 'Mage');
    await expect(page.getByText('Somebody is already called rowan')).toBeVisible();
    await createCharacter(page, 'Isolde', 'Mage');
    await expect(row(page, 'Isolde')).toContainText('Level 1 Mage');
    expect(real(errors)).toEqual([]);
  });

  test('caps lock is pointed out', async ({ page }) => {
    await page.goto('/?q=low');
    const press = (on: boolean) => password(page).evaluate((e, caps) => { e.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', modifierCapsLock: caps, bubbles: true })); }, on);
    await press(true);
    await expect(page.getByText('Caps Lock is on')).toBeVisible();
    await press(false);
    await expect(page.getByText('Caps Lock is on')).toBeHidden();
  });

  test('a reload in the middle of playing leads straight back into the world; a second window takes the character over', async ({ page, context }) => {
    await login(page);
    await row(page, 'Rowan').dblclick();
    await inWorld(page);
    // Back and Reload lie where a hand slips on some keyboards: nobody has to pick anybody afterwards.
    await page.reload();
    await inWorld(page);
    // Twice in a row, the second time while he is still on his way: that is most of the time on a slow machine.
    await page.goto('about:blank');
    await page.goBack();
    await page.waitForFunction(() => sessionStorage.getItem('frontier.back') === null, null, { timeout: 60_000, polling: 50 });
    await page.goto('about:blank');
    await page.goBack();
    await inWorld(page);

    const other = await context.newPage();
    await other.goto('/?q=low');
    await other.getByRole('button', { name: /^Play/ }).click();
    await inWorld(other);
    await page.bringToFront();
    await expect(page.getByRole('alert').filter({ hasText: 'opened somewhere else' })).toBeVisible();
    await snap(page, 'm3-taken-over');
    // And it stays that way: the first window must not grab the character back.
    await page.waitForTimeout(2500);
    expect(await read(other, (d) => d.net.connected)).toBe(true);
    await other.close();
  });

  test('the server crashes in the middle of play: the same character comes back', { tag: '@smoke' }, async ({ page }) => {
    await login(page);
    await page.getByRole('button', { name: /^Play/ }).click();
    await inWorld(page);
    const before = await progress(page);
    await game.killServer();
    await expect(page.getByText('Connection lost')).toBeVisible();
    await game.startServer();
    await expect(page.getByText('Connection lost')).toBeHidden({ timeout: 30_000 });
    await inWorld(page);
    expect(await progress(page)).toEqual(before);
    await expect(page.locator('.hud')).toHaveCount(1);
  });

  test('no server: says so, keeps trying, carries on by itself', async ({ page }) => {
    await login(page);
    await expect(heading(page, 'Your characters')).toBeVisible();
    await game.killServer();
    await page.getByRole('button', { name: /^Play/ }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'not answering' })).toBeVisible();
    await page.reload();
    await expect(heading(page, 'The server is not answering')).toBeVisible();
    await page.waitForTimeout(500);
    await snap(page, 'm3-offline');
    await game.startServer();
    await expect(heading(page, 'Your characters')).toBeVisible({ timeout: 30_000 });
  });

  test('a login that has ended leads back to the login form', async ({ page }) => {
    await login(page);
    await expect(heading(page, 'Your characters')).toBeVisible();
    // A tab has its own login as well, so that two of them can play two characters.
    await page.evaluate(() => { for (const s of [localStorage, sessionStorage]) s.setItem('frontier.session', JSON.stringify({ token: 'expired', username: 'rowan.e2e' })); });
    await page.reload();
    await expect(page.getByText('Your login has ended. Log in again.')).toBeVisible();
    await expect(page.getByLabel('Username')).toHaveValue(USER);
    await expect(password(page)).toBeFocused();
  });

  test('delete asks for the name, and only then deletes', async ({ page }) => {
    await login(page);
    await page.getByRole('button', { name: 'New character' }).click();
    await createCharacter(page, "Wren O'Dell", 'Ranger');
    await expect(row(page, "Wren O'Dell")).toBeVisible();
    await page.waitForTimeout(500);
    await snap(page, 'm3-characters');

    await page.getByRole('button', { name: "Delete Wren O'Dell" }).click();
    const confirm = page.getByRole('button', { name: "Delete Wren O'Dell" });
    await expect(confirm).toBeDisabled();
    await page.getByLabel(/to confirm/).fill('Wren');
    await page.keyboard.press('Enter');
    await expect(confirm).toBeDisabled();
    await snap(page, 'm3-delete');
    await page.keyboard.press('Escape');
    await expect(row(page, "Wren O'Dell")).toBeVisible();

    await page.getByRole('button', { name: "Delete Wren O'Dell" }).click();
    await page.getByLabel(/to confirm/).fill("wren o'dell");
    await page.keyboard.press('Enter');
    await expect(page.getByText("Wren O'Dell is gone.")).toBeVisible();
    await expect(row(page, 'Rowan')).toBeVisible();
    await page.reload();
    await expect(row(page, 'Rowan')).toBeVisible();
    await expect(page.locator('.pick')).toHaveCount(1);
  });
});
