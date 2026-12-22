import { expect, test, type Page } from '@playwright/test';
import { join, mark, photograph, pick, pressAndLook, pull, read, since, stage, waitEvent, watchErrors } from './helpers.ts';

test.describe.serial('M2 ranger', () => {
  let page: Page;
  let errors: string[];
  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage();
    errors = watchErrors(page);
    await join(page, { classId: 'ranger', name: 'Tess' });
  });
  test.afterAll(async () => { expect(errors).toEqual([]); await page.close(); });
  const me = () => read(page, (d) => d.player!.id);

  test('Quick Shot on the run builds focus', async () => {
    await stage(page, 9, 7, { level: 6 });
    const foe = await pick(page, 'brute');
    const self = await me();
    // Spend first, so there is room to build.
    await page.keyboard.press('Digit3');
    await page.waitForTimeout(1100);
    const focus = await read(page, (d) => d.player!.resource);
    // To the right: on the left a boulder comes between us and the brute, and the server rightly refuses.
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(150);
    const t = await mark(page);
    const now = await pressAndLook(page, 1);
    expect(now.events).toEqual(expect.arrayContaining(['local:cast', 'fire']));
    await waitEvent(page, t, 'Quick Shot damage', (e) => e.e === 'dmg' && e.abil === 'quick_shot' && e.src === self && e.dst === foe);
    await page.keyboard.up('KeyD');
    expect(await read(page, (d) => d.player!.resource)).toBeGreaterThan(focus);
  });

  test('Aimed Shot takes its time and hits hard', async () => {
    await stage(page, 9, 7, { level: 6 });
    await pick(page, 'brute');
    const self = await me();
    const t = await mark(page);
    await page.keyboard.press('Digit2');
    const hit = await waitEvent(page, t, 'Aimed Shot damage', (e) => e.e === 'dmg' && e.abil === 'aimed_shot' && e.src === self);
    expect(hit.at - t).toBeGreaterThan(1400);
  });

  test('Poison Arrow keeps ticking', async () => {
    await stage(page, 9, 7, { level: 6 });
    const foe = await pick(page, 'brute');
    const t = await mark(page);
    await page.keyboard.press('Digit3');
    await expect.poll(() => read(page, (d) => d.target!.auras)).toContain('poison_arrow');
    await expect.poll(async () => (await since(page, t)).filter((x) => x.ev.e === 'dmg' && x.ev.kind === 'dot' && x.ev.dst === foe).length, { timeout: 12_000 }).toBeGreaterThanOrEqual(3);
  });

  test('Volley rains on a group', async () => {
    await stage(page, 0, 4, { level: 6, god: true });
    await pull(page, 'skirmisher', 2);
    const self = await me();
    await expect(async () => {
      await pick(page, 'skirmisher');
      const t = await mark(page);
      await page.keyboard.press('Digit4');
      await page.waitForTimeout(1300);
      const hits = (await since(page, t)).filter((x) => x.ev.e === 'dmg' && x.ev.abil === 'volley' && x.ev.src === self);
      expect(new Set(hits.map((h) => h.ev.dst)).size).toBeGreaterThanOrEqual(2);
      // One impact, one frame.
      expect(Math.max(...hits.map((h) => h.at)) - Math.min(...hits.map((h) => h.at))).toBeLessThan(30);
    }).toPass({ timeout: 25_000, intervals: [500] });
  });

  test('Disengage leaps about 9 m away from what I face', async () => {
    await stage(page, 0, 3, { level: 6, god: true });
    await page.evaluate(() => { const d = window.__GAME_DEBUG__!; d.setTarget(null); d.look(Math.PI); d.setMove(0, -0.02); });
    await page.waitForTimeout(200);
    await page.evaluate(() => { window.__GAME_DEBUG__!.setMove(0, 0); window.__GAME_DEBUG__!.resetNetStats(); });
    const from = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
    const t = await mark(page);
    const now = await pressAndLook(page, 5);
    expect(now.events).toContain('local:cast');
    await expect.poll(() => read(page, (d) => d.player!.z), { timeout: 5000 }).toBeGreaterThan(from.z + 8.4);
    await page.waitForTimeout(700);
    const to = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z, server: d.player!.server, recon: d.net.reconError.max }));
    expect(to.z - from.z).toBeLessThan(10);
    expect(Math.hypot(to.x - to.server.x, to.z - to.server.z)).toBeLessThan(0.01);
    expect(to.recon).toBeLessThan(0.05);
    expect((await since(page, t)).some((x) => x.ev.e === 'local:rollback')).toBe(false);
  });

  test('picture: Volley landing', async () => {
    await stage(page, 0, 4, { level: 6, god: true });
    await pull(page, 'skirmisher', 2);
    await pick(page, 'skirmisher');
    await photograph(page, 'm2-ranger', 'dmg', () => page.keyboard.press('Digit4'), 'volley');
  });
});
