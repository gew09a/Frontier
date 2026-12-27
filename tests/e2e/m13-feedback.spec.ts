import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { NODES } from '@frontier/shared';
import pg from 'pg';
import { read, settle, snap, watchErrors } from './helpers.ts';
import { BASE_URL, startPersistentGame, type PersistentGame } from './persistent.ts';

/** Made up for this run and only ever sent to the server started below. */
const PASSWORD: string = randomUUID(), TOKEN = `${randomUUID()}-${randomUUID()}`;
const before = process.env.ADMIN_TOKEN;
let game: PersistentGame;
test.beforeAll(async () => { process.env.ADMIN_TOKEN = TOKEN; game = await startPersistentGame(); });
test.afterAll(async () => { if (before === undefined) delete process.env.ADMIN_TOKEN; else process.env.ADMIN_TOKEN = before; await game?.close(); });
test.use({ baseURL: BASE_URL });

const rows = async (): Promise<Record<string, any>[]> => {
  const c = new pg.Client({ connectionString: game.database });
  await c.connect();
  try { return (await c.query('select f.*, c.name as whose from feedback f left join characters c on c.id = f.character_id order by f.at')).rows; } finally { await c.end(); }
};
const sheet = (page: Page) => page.locator('.win--feedback');
const words = (page: Page) => page.getByLabel('Your message');
const at = (page: Page) => read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));

test('a player writes to the developer, and it arrives as it was written', { tag: '@smoke' }, async ({ page, context }) => {
  const errors = watchErrors(page);
  await page.goto('/?q=low');
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Username').fill('voice.e2e');
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.keyboard.press('Enter');
  await page.locator('.class-card', { hasText: 'Ranger' }).click();
  await page.getByLabel('Name').fill('Isolde');
  await page.keyboard.press('Enter');
  await page.locator('.pick', { hasText: 'Isolde' }).waitFor();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.ready && window.__GAME_DEBUG__.net.connected, null, { timeout: 90_000 });
  await settle(page);

  await test.step('the keys go to the text and not to the game', async () => {
    const from = await at(page), text = 'we want wolves, 1 bug: <img src=x onerror=alert(1)>';
    await page.keyboard.press('o');
    await expect(sheet(page)).toBeVisible();
    await page.keyboard.type(text, { delay: 25 });
    await page.keyboard.down('w'); await page.waitForTimeout(500); await page.keyboard.up('w');
    await expect(words(page)).toHaveValue(`${text}w`);
    // Also with the cursor on the tick or on a button of the window.
    for (const el of [sheet(page).getByRole('checkbox'), sheet(page).getByRole('button', { name: 'Send' })]) { await el.focus(); await page.keyboard.press('c'); await page.keyboard.down('w'); await page.waitForTimeout(300); await page.keyboard.up('w'); }
    expect(await at(page)).toEqual(from);
    await expect(page.locator('.win:visible')).toHaveCount(1);
    // Esc closes it, from wherever; what was written is still there, and no letter of the key that opens it.
    await words(page).focus(); await page.keyboard.press('Escape'); await expect(sheet(page)).toBeHidden();
    await page.getByRole('button', { name: 'Feedback' }).click();
    await expect(words(page)).toHaveValue(`${text}w`); await expect(words(page)).toBeFocused();
    await page.keyboard.press('Backspace');
  });

  await test.step('without a connection the text stays, and a sentence says why', async () => {
    await page.route('**/api/feedback', (r) => r.abort());
    await sheet(page).getByRole('button', { name: 'Send' }).click();
    await expect(sheet(page).getByRole('alert')).toHaveText('The server is not answering. Try again in a moment.');
    await expect(words(page)).toHaveValue(/^we want wolves/);
    await snap(page, 'm13-feedback');
    await page.unroute('**/api/feedback');
  });

  await test.step('sent, it lies in the database with who, where and how', async () => {
    await sheet(page).getByRole('button', { name: 'Send' }).click();
    await expect(sheet(page)).toContainText('The developer will read it.');
    await expect(sheet(page)).toBeHidden();
    const [row, ...more] = await rows();
    expect(more).toEqual([]);
    expect(row).toMatchObject({ kind: 'broken', text: 'we want wolves, 1 bug: <img src=x onerror=alert(1)>', name: 'Isolde', whose: 'Isolde', level: 1, class_id: 'ranger', state: 'new' });
    expect(row!.place).toMatch(/^The Frontier, .+, at -?\d+ \/ -?\d+$/);
    expect(row!.context).toMatchObject({ zone: 'frontier', width: 1280, height: 720, quality: 'low', style: 'classic', browser: expect.stringMatching(/^Chrome \d+$/), version: expect.stringMatching(/^([0-9a-f]{9,}|built .+)$/), frame: { mean: expect.any(Number), worst: expect.any(Number) }, ping: expect.any(Number) });
    await expect.poll(() => game.said().split('\n').filter((l) => l.startsWith('[feedback] ')).length).toBe(1);
    // The keys are the game's again, and the next sheet is empty.
    const from = await at(page);
    await page.keyboard.down('w'); await page.waitForTimeout(700); await page.keyboard.up('w');
    const to = await at(page);
    expect(Math.hypot(to.x - from.x, to.z - from.z)).toBeGreaterThan(1);
  });

  await test.step('from the settings, over an open map, and with nothing but the words', async () => {
    await page.keyboard.press('Escape');
    await page.locator('.win--settings').getByRole('button', { name: 'Feedback' }).click();
    await expect(page.locator('.win--settings')).toBeHidden(); await expect(words(page)).toHaveValue('');
    await page.keyboard.press('Escape'); await page.keyboard.press('m'); await expect(page.locator('.win--map')).toBeVisible();
    await page.keyboard.press('o'); await expect(words(page)).toBeFocused();
    await sheet(page).getByText('I like this').click();
    await sheet(page).getByText('Send along').click();
    await page.keyboard.type('The view from the hill');
    await page.keyboard.press('Control+Enter');
    await expect(sheet(page)).toContainText('Thank you');
    // The thanks of the last time are still in the page, only hidden: they are no sign that this one has arrived.
    await expect.poll(async () => (await rows()).length).toBe(2);
    expect((await rows())[1]).toMatchObject({ kind: 'like', text: 'The view from the hill', name: null, whose: null, level: null, class_id: null, place: null, context: null });
  });

  await test.step('the dead can write as well', async () => {
    // At level 1 among those who hold the Spire, nobody stands for long.
    await page.evaluate(({ x, z }) => window.__GAME_DEBUG__!.dev({ k: 'teleport', x, z }), { x: NODES.broken_spire.x, z: NODES.broken_spire.z });
    await expect.poll(async () => {
      await page.evaluate(() => { const d = window.__GAME_DEBUG__!, e = d.entities.filter((x) => x.hostile && x.state !== 'dead').sort((a, b) => a.distance - b.distance)[0]; if (e && e.distance > 6 && d.player!.state !== 'dead') d.dev({ k: 'teleport', x: e.x + 2, z: e.z }); });
      return read(page, (d) => d.player!.state);
    }, { timeout: 90_000, intervals: [2500] }).toBe('dead');
    await page.getByRole('button', { name: /Tell the developer/ }).click({ timeout: 20_000 });
    await expect(words(page)).toBeFocused();
    // R would raise them.
    await page.keyboard.type('Rrr');
    await expect(words(page)).toHaveValue('Rrr'); expect(await read(page, (d) => d.player!.state)).toBe('dead');
    await page.waitForTimeout(400);
    await snap(page, 'm13-feedback-dead');
    // A click proves that nothing lies over it.
    await sheet(page).getByRole('button', { name: 'Send' }).click();
    await expect(sheet(page)).toContainText('Thank you'); expect(await rows()).toHaveLength(3);
  });

  await test.step('the desk shows it as text, and keeps the state', async () => {
    const desk = await context.newPage(), wrong = watchErrors(desk);
    await desk.goto(`/admin.html#token=${encodeURIComponent(TOKEN)}`);
    await desk.getByRole('button', { name: 'Feedback' }).click();
    const list = desk.locator('.pane--feedback .rec > li');
    await expect(list).toHaveCount(3);
    await expect(list.nth(2).locator('.fbk__t')).toHaveText('we want wolves, 1 bug: <img src=x onerror=alert(1)>');
    await expect(list.locator('img')).toHaveCount(0);
    await expect(list.first()).toContainText('Rrr');
    await list.nth(2).getByLabel('State').selectOption('planned');
    await expect.poll(async () => (await rows())[0]!.state).toBe('planned');
    await desk.screenshot({ path: 'tests/e2e/screenshots/m13-desk.png' });
    expect(wrong, game.said().slice(-2500)).toEqual([]);
    await desk.close();
  });
  expect(errors.filter((e) => !/Failed to load resource/.test(e))).toEqual([]);
});
