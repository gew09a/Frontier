import { expect, test, type Page } from '@playwright/test';
import { join, read, watchErrors } from './helpers.ts';

/**
 * Other people's hardware. The first player's sound card ran at 48 kHz, ours at 44.1: the reverb
 * refused to start and took the loading screen with it, at "Building the world… 12%".
 */

/** Only the rate the sound card reports is changed; all rules are the browser's own. */
const soundCard = (page: Page, rate: number) => page.addInitScript((sampleRate) => {
  const Real = window.AudioContext;
  window.AudioContext = class extends Real { constructor(o?: AudioContextOptions) { super({ ...o, sampleRate }); (window as unknown as { __rate: number }).__rate = this.sampleRate; } };
}, rate);

test.describe('M7 other machines', () => {
  for (const rate of [44_100, 48_000, 96_000, 192_000]) {
    test(`a sound card at ${rate / 1000} kHz`, async ({ page }) => {
      const errors = watchErrors(page), warnings: string[] = [];
      page.on('console', (m) => { if (/no audio/.test(m.text())) warnings.push(m.text()); });
      await soundCard(page, rate);
      await join(page);
      expect(await page.evaluate(() => (window as unknown as { __rate: number }).__rate)).toBe(rate);
      expect(errors).toEqual([]);
      expect(warnings, 'sound is on').toEqual([]);
    });
  }

  test('the front door by hand, at 48 kHz: the form gives way to the world', async ({ page }) => {
    const errors = watchErrors(page);
    await soundCard(page, 48_000);
    await page.goto('/');
    await page.locator('input[name=name]').fill('Newcomer');
    await page.getByRole('button', { name: /play/i }).click();
    await expect(page.locator('form.entry')).toHaveCount(0, { timeout: 60_000 });
    expect((await read(page, (d) => d.player))?.x).toBeDefined();
    expect(errors).toEqual([]);
  });

  test('a browser that blocks site storage: nothing is remembered, everything works', async ({ page }) => {
    const errors = watchErrors(page);
    await page.addInitScript(() => { for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { get() { throw new DOMException('denied', 'SecurityError'); } }); });
    await page.goto('/');
    await page.locator('input[name=name]').fill('Private');
    await page.getByRole('button', { name: /play/i }).click();
    await expect(page.locator('form.entry')).toHaveCount(0, { timeout: 60_000 });
    expect(errors).toEqual([]);
  });

  test('sound that does not work at all costs the sound, not the game', async ({ page }) => {
    const errors = watchErrors(page);
    await page.addInitScript(() => { AudioContext.prototype.createConvolver = () => { throw new DOMException('no', 'NotSupportedError'); }; });
    await join(page);
    expect(errors).toEqual([]);
  });

  test('a part that breaks on this machine is left out, and said so in the console', async ({ page }) => {
    const errors = watchErrors(page);
    // Something nobody has thought of, deep inside the sound module.
    await page.addInitScript(() => { AudioContext.prototype.createStereoPanner = () => { throw new Error('surprise'); }; AudioContext.prototype.resume = () => { throw new Error('surprise'); }; });
    await join(page);
    expect(errors.every((e) => /surprise|left out/.test(e))).toBe(true);
  });

  test('a server that never lets anybody in: after a while the page says where it stopped', async ({ page }) => {
    test.setTimeout(120_000);
    // The socket opens and stays silent, as behind some virus scanners.
    await page.routeWebSocket(/\/ws$/, () => {});
    await page.goto('/?autojoin=1&name=Waiting&class=mage&q=low');
    const cover = page.locator('.cover:visible');
    await expect(cover).toContainText('waiting for the server', { timeout: 90_000 });
    await expect(cover.getByRole('button', { name: 'Reload the page' })).toBeVisible();
  });
});
