import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { dev } from './frontier.ts';
import { mark, photograph, pick, pull, read, settle, snap, stage, waitEvent, watchErrors } from './helpers.ts';
import { BASE_URL, startPersistentGame, type PersistentGame } from './persistent.ts';

/** Made up for this run and only ever sent to the server started below. */
const PASSWORD: string = randomUUID();
let game: PersistentGame;
test.beforeAll(async () => { game = await startPersistentGame(); });
test.afterAll(async () => { await game?.close(); });

const kept = (page: Page): Promise<string | undefined> => page.evaluate(() => (JSON.parse(localStorage.getItem('frontier.settings') ?? '{}') as { graphics?: string }).graphics);
const choice = (page: Page) => page.locator('.gfx select');
const level = (page: Page, name: string) => page.locator('.win--settings .set__look', { hasText: new RegExp(`^${name}$`) }).first();
const inWorld = async (page: Page): Promise<void> => { await page.waitForFunction(() => window.__GAME_DEBUG__?.ready && window.__GAME_DEBUG__.net.connected && window.__GAME_DEBUG__.entities.every((e) => e.hasView), null, { timeout: 150_000 }); await settle(page); };
/** Share of the picture that glows the way a warning does and nothing in a field. */
const ember = (page: Page, png: Buffer): Promise<number> => page.evaluate(async (b64) => {
  const bmp = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'image/png' })), c = new OffscreenCanvas(320, 180), g = c.getContext('2d')!;
  // Not the bars and buttons round it.
  g.drawImage(bmp, bmp.width * 0.2, bmp.height * 0.2, bmp.width * 0.55, bmp.height * 0.6, 0, 0, 320, 180);
  const px = g.getImageData(0, 0, 320, 180).data; let n = 0;
  for (let i = 0; i < px.length; i += 4) if (px[i]! > 170 && px[i]! - px[i + 2]! > 95 && px[i]! - px[i + 1]! > 45) n++;
  return n / (320 * 180);
}, png.toString('base64'));

test('a very weak machine: Potato chosen before the world, a fight with every warning in it, and back again', { tag: '@smoke' }, async ({ browser }) => {
  test.setTimeout(900_000);
  const context = await browser.newContext({ baseURL: BASE_URL, viewport: { width: 1366, height: 768 } }), page = await context.newPage(), errors = watchErrors(page);

  await test.step('it can be chosen where one logs in, and the page comes back with it', async () => {
    await page.goto('/');
    await expect(choice(page)).toHaveValue('auto');
    await Promise.all([page.waitForEvent('load'), choice(page).selectOption('potato')]);
    await expect(choice(page)).toHaveValue('potato');
    await expect(page.locator('.gfx')).toContainText('school Chromebooks');
    expect(await kept(page)).toBe('potato');
  });

  await test.step('into the world with it', async () => {
    await page.getByRole('button', { name: 'Create an account' }).click();
    await page.getByLabel('Username').fill('spud.one');
    await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
    await page.keyboard.press('Enter');
    await page.locator('.class-card', { hasText: 'Warrior' }).click();
    await page.getByLabel('Name').fill('Tuber');
    await page.keyboard.press('Enter');
    await page.locator('.pick', { hasText: 'Tuber' }).waitFor();
    await page.keyboard.press('Enter');
    await inWorld(page);
    // The corner of the login is gone, half of the points are drawn, and the page over them is as sharp as ever.
    await expect(page.locator('.gfx')).toBeHidden();
    expect(await read(page, (d) => d.pixelRatio)).toBe(0.5);
    const canvas = await page.locator('#view').evaluate((c: HTMLCanvasElement) => [c.width, c.clientWidth]);
    expect(canvas).toEqual([683, 1366]);
  });

  await test.step('the abbey under the lake opens as well', async () => {
    await dev(page, { k: 'dungeon', id: 'drowned_abbey' });
    await page.waitForFunction(() => window.__GAME_DEBUG__!.zone === 'drowned_abbey' && window.__GAME_DEBUG__!.ready && !document.querySelector('.cover:not([hidden])'), null, { timeout: 120_000 });
    await settle(page); await snap(page, 'm15-abbey');
  });

  await test.step('no more than thirty pictures a second, and a key is heard at once all the same', async () => {
    const drawn = await page.evaluate(async () => { const gl = WebGL2RenderingContext.prototype as unknown as { clear: (m: number) => void }, real = gl.clear; let n = 0; gl.clear = function (m) { n++; real.call(this, m); }; const t = performance.now(); await new Promise((r) => setTimeout(r, 4000)); gl.clear = real; return (n * 1000) / (performance.now() - t); });
    expect(drawn).toBeLessThan(33);
    await dev(page, { k: 'scene', id: 'combat_sandbox' }); await dev(page, { k: 'level', level: 10 }); await dev(page, { k: 'learnAll', rank: 9 });
    await page.waitForFunction(() => window.__GAME_DEBUG__!.zone === 'sandbox', null, { timeout: 90_000 });
    await stage(page, 2, 6, { level: 10 });
    await pick(page, 'skirmisher');
    const t = await mark(page);
    // Within the same task as the key: nobody waits for the next picture.
    const at = await page.evaluate(() => { const d = window.__GAME_DEBUG__!, n = d.events.length, was = performance.now(); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit4', key: '4', bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Digit4', key: '4', bubbles: true })); return { events: d.events.slice(n).map((e) => e.ev.e), ms: performance.now() - was }; });
    expect(at.events.some((e) => e.startsWith('local:'))).toBe(true); expect(at.ms).toBeLessThan(60);
    void t;
  });

  await test.step('a fight: blows, numbers, and the circle one has to leave', async () => {
    await stage(page, 2, 6, { level: 10, god: true });
    const self = await read(page, (d) => d.player!.id), foe = await pick(page, 'brute'), t = await mark(page);
    await snap(page, 'm15-before');
    const before = await ember(page, await page.screenshot());
    await photograph(page, 'm15-warning', 'tele', async () => { await pull(page, 'brute', 1); await page.evaluate((id) => window.__GAME_DEBUG__!.setTarget(id), foe); await page.keyboard.press('KeyT'); }, 'e_ground_slam', 900);
    await waitEvent(page, t, 'my blow', (e) => e.e === 'dmg' && e.src === self && e.dst === foe, 30_000);
    const { readFileSync } = await import('node:fs');
    expect(await ember(page, readFileSync('tests/e2e/screenshots/m15-warning.png'))).toBeGreaterThan(Math.max(0.01, before * 2));
    await dev(page, { k: 'god', on: false });
    // Predicted steps and the server's agree as well as ever.
    await page.evaluate(() => { const d = window.__GAME_DEBUG__!; d.resetNetStats(); d.setMove(0.7, 0.7); }); await page.waitForTimeout(2500); await page.evaluate(() => window.__GAME_DEBUG__!.setMove(0, 0)); await settle(page);
    expect(await read(page, (d) => d.net.corrections)).toBeLessThanOrEqual(1);
  });

  await test.step('back to Auto from the settings: it asks, builds the world, and puts one back', async () => {
    await dev(page, { k: 'heal' });
    const zone = await read(page, (d) => d.zone);
    await expect(async () => { await page.keyboard.press('Escape'); await expect(page.locator('.win--settings')).toBeVisible({ timeout: 800 }); }).toPass({ timeout: 20_000 });
    await expect(level(page, 'Potato').locator('input')).toBeChecked();
    await level(page, 'Auto').click();
    await expect(page.locator('.win--settings')).toContainText('you come back to where you stand');
    // Nothing has happened yet, and one may think better of it.
    await page.locator('.win--settings').getByRole('button', { name: 'Not now', exact: true }).first().click();
    await expect(level(page, 'Potato').locator('input')).toBeChecked(); expect(await kept(page)).toBe('potato');
    await level(page, 'Auto').click();
    await Promise.all([page.waitForEvent('load', { timeout: 60_000 }), page.locator('.win--settings').getByRole('button', { name: 'Switch', exact: true }).click()]);
    await inWorld(page);
    expect(await kept(page)).toBe('auto');
    expect(await read(page, (d) => d.player!.name)).toBe('Tuber'); expect(zone).toBeTruthy();
    expect(await read(page, (d) => d.pixelRatio)).toBeGreaterThan(0.5);
  });

  await test.step('Low changes at once', async () => {
    await page.evaluate(() => { (window as unknown as { same: number }).same = 1; });
    await expect(async () => { await page.keyboard.press('Escape'); await expect(page.locator('.win--settings')).toBeVisible({ timeout: 800 }); }).toPass({ timeout: 20_000 });
    await level(page, 'Low').click();
    await expect.poll(() => kept(page)).toBe('low');
    await expect(level(page, 'Low').locator('input')).toBeChecked();
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => (window as unknown as { same?: number }).same)).toBe(1);
  });
  expect(errors).toEqual([]);
  await context.close();
});
