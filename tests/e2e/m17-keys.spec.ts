import { expect, test, type Page } from '@playwright/test';
import { closeWindows, join, mark, pick, read, since, stage, waitEvent, watchErrors } from './helpers.ts';

/** Somebody who plays with the second bar on Ctrl and jumps with the wheel sets it up in the settings, plays, and comes back. */
test.describe.serial('M17 keys of one\'s own', () => {
  let page: Page;
  let errors: string[];
  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage();
    errors = watchErrors(page);
    await join(page, { classId: 'mage', name: 'Isolde' });
  });
  test.afterAll(async () => { expect(errors).toEqual([]); await page.close(); });

  const settings = () => page.locator('.win--settings'), says = () => page.locator('.keys__say');
  const cap = (name: string) => settings().getByRole('button', { name, exact: true });
  const open = async () => { await closeWindows(page); if (await read(page, (d) => d.target !== null)) await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await expect(settings()).toBeVisible(); };
  const wheelJumps = async () => {
    await page.mouse.move(640, 300);
    const far = await read(page, (d) => d.camera.distance), y = await read(page, (d) => d.player!.y);
    await page.evaluate(() => { const w = window as unknown as { __top: number }; w.__top = -Infinity; const timer = setInterval(() => { w.__top = Math.max(w.__top, window.__GAME_DEBUG__!.player!.y); }, 15); setTimeout(() => clearInterval(timer), 1500); });
    await page.mouse.wheel(0, -100);
    await expect.poll(() => page.evaluate(() => (window as unknown as { __top: number }).__top)).toBeGreaterThan(y + 0.5);
    await page.waitForTimeout(900);
    expect(await read(page, (d) => d.camera.distance)).toBeCloseTo(far, 1);
  };

  test('the wheel zooms until somebody wants it for something else', async () => {
    await stage(page, 0, 13, { level: 8, god: true });
    await page.mouse.move(640, 300);
    const far = await read(page, (d) => d.camera.distance);
    await page.mouse.wheel(0, -100);
    await expect.poll(() => read(page, (d) => d.camera.distance)).toBeLessThan(far - 0.2);
    await page.waitForTimeout(400);
    const near = await read(page, (d) => d.camera.distance);
    await page.mouse.wheel(0, 100);
    await expect.poll(() => read(page, (d) => d.camera.distance)).toBeGreaterThan(near + 0.2);
  });

  test('a second key for jumping, caught from the wheel', async () => {
    await open();
    await cap('Jump, fly or swim up: one more key').click();
    await expect(says()).toContainText('turn the wheel');
    await page.mouse.wheel(0, -100);
    await expect(says()).toContainText('Wheel up');
    await expect(says()).toContainText('"Camera closer", which now has Page up');
    await expect(cap('Jump, fly or swim up: Space. Change')).toBeVisible();
    await expect(cap('Jump, fly or swim up: Wheel up. Change')).toBeVisible();
    await closeWindows(page);
    await wheelJumps();
    const y = await read(page, (d) => d.player!.y);
    await page.keyboard.press('Space');
    await expect.poll(() => read(page, (d) => d.player!.y)).toBeGreaterThan(y + 0.3);
    const far = await read(page, (d) => d.camera.distance);
    await page.keyboard.press('PageUp');
    await expect.poll(() => read(page, (d) => d.camera.distance)).toBeLessThan(far - 0.2);
  });

  test('the second bar on Ctrl, all twelve at once, and said so on the bar', async () => {
    await open();
    await settings().locator('.set__look', { hasText: 'Ctrl 1 to =' }).first().click();
    await expect(says()).toContainText('Ctrl with W, T, N or Tab stays with the browser');
    await closeWindows(page);
    await expect.poll(() => read(page, (d) => d.player!.combat)).toBe(false);
    // Firebolt goes up to the second row.
    await page.keyboard.press('KeyP');
    const a = (await page.locator('.hb__slot[data-slot="0"]').boundingBox())!, to = page.locator('.hb__slot[data-slot="13"]');
    await expect(to).toBeVisible();
    await expect(to.locator('.hb__key')).toHaveText('^2');
    const b = (await to.boundingBox())!;
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 });
    await page.mouse.up();
    await page.keyboard.press('KeyP');
    await expect.poll(() => read(page, (d) => d.bar.indexOf('firebolt'))).toBe(13);
    await stage(page, 9, 6, { level: 8, god: true });
    await pick(page, 'brute');
    let t = await mark(page);
    await page.keyboard.press('Shift+Digit2');
    await page.waitForTimeout(300);
    expect((await since(page, t)).filter((x) => x.ev.e === 'local:cast' && x.ev.abil === 'firebolt')).toEqual([]);
    await page.waitForFunction(() => window.__GAME_DEBUG__!.gcdRemaining === 0);
    t = await mark(page);
    await page.keyboard.press('Control+Digit2');
    await waitEvent(page, t, 'Firebolt from the second bar', (e) => e.e === 'local:cast' && e.abil === 'firebolt');
  });

  test('one can run with Ctrl held', async () => {
    await stage(page, 0, 13, { level: 8, god: true });
    const x = await read(page, (d) => d.player!.x);
    await page.keyboard.down('Control');
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(500);
    await page.keyboard.up('KeyD');
    await page.keyboard.up('Control');
    expect(Math.abs((await read(page, (d) => d.player!.x)) - x)).toBeGreaterThan(1);
  });

  test('a window on another key, and Esc, Delete and a refusal while choosing', async () => {
    await open();
    await cap('Bag: B. Change').click();
    await page.keyboard.press('Escape');
    // Only the question is gone, not the window.
    await expect(settings()).toBeVisible();
    await cap('Bag: B. Change').click();
    await page.keyboard.press('Control+Tab');
    await expect(says()).toContainText('the browser keeps that one');
    await page.keyboard.press('KeyV');
    await cap('Bag: I. Change').click();
    await page.keyboard.press('Delete');
    await expect(cap('Bag: one more key')).toBeVisible();
    await closeWindows(page);
    await expect(page.locator('.menu__b[aria-label=Bag] .menu__key')).toHaveText('V');
    await page.keyboard.press('KeyB');
    await page.keyboard.press('KeyI');
    await page.waitForTimeout(200);
    await expect(page.locator('.win--bag')).toBeHidden();
    await page.keyboard.press('KeyV');
    await expect(page.locator('.win--bag')).toBeVisible();
    await page.keyboard.press('KeyV');
    await expect(page.locator('.win--bag')).toBeHidden();
  });

  test('all of it is still there after loading the page, until one wants the standard keys', async () => {
    await join(page, { classId: 'mage', name: 'Isolde' });
    await stage(page, 0, 13, { level: 8, god: true });
    await wheelJumps();
    await expect(page.locator('.menu__b[aria-label=Bag] .menu__key')).toHaveText('V');
    await expect(page.locator('.hb__slot[data-slot="13"] .hb__key')).toHaveText('^2');
    await open();
    await cap('Standard keys').click();
    await cap('Yes, all of them').click();
    await expect(cap('Bag: B. Change')).toBeVisible();
    await closeWindows(page);
    await expect(page.locator('.hb__slot[data-slot="13"] .hb__key')).toHaveText('⇧2');
    await page.mouse.move(640, 300);
    const far = await read(page, (d) => d.camera.distance);
    await page.mouse.wheel(0, -100);
    await expect.poll(() => read(page, (d) => d.camera.distance)).toBeLessThan(far - 0.2);
  });
});
