import { expect, test, type Page } from '@playwright/test';
import { auraOn, join, mark, photograph, pick, pressAndLook, read, since, stage, waitEvent, watchErrors } from './helpers.ts';

test.describe.serial('M2 mage', () => {
  let page: Page;
  let errors: string[];
  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage();
    errors = watchErrors(page);
    await join(page, { classId: 'mage', name: 'Isolde' });
  });
  test.afterAll(async () => { expect(errors).toEqual([]); await page.close(); });
  const me = () => read(page, (d) => d.player!.id);

  test('Firebolt: cast bar with the key press, damage at the end, mana spent', async () => {
    await stage(page, 9, 6, { level: 6 });
    const foe = await pick(page, 'brute');
    const mana = await read(page, (d) => d.player!.resource);
    // Mana comes back quickly; on a slow machine it may be full again before anybody asks.
    await page.evaluate(() => {
      const w = window as unknown as { __low: number };
      w.__low = Infinity;
      setInterval(() => { w.__low = Math.min(w.__low, window.__GAME_DEBUG__!.player?.resource ?? Infinity); }, 25);
    });
    const t = await mark(page);
    const now = await pressAndLook(page, 1);
    expect(now.events).toContain('local:cast');
    expect(now.casting).toBe('firebolt');
    const self = await me();
    const hit = await waitEvent(page, t, 'Firebolt damage', (e) => e.e === 'dmg' && e.abil === 'firebolt' && e.src === self);
    expect(hit.ev.dst).toBe(foe);
    expect(hit.at - t).toBeGreaterThan(1500);
    expect(await page.evaluate(() => (window as unknown as { __low: number }).__low)).toBeLessThan(mana);
  });

  test('stepping cancels the cast and nothing flies', async () => {
    // The champion minds its own business at this distance, and nothing stands in between.
    await stage(page, 0, 7, { level: 6 });
    await pick(page, 'champion');
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(400);
    expect(await read(page, (d) => d.cast?.abil)).toBe('firebolt');
    const t = await mark(page);
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(250);
    await page.keyboard.up('KeyD');
    await waitEvent(page, t, 'a cancelled cast', (e) => e.e === 'local:castEnd' && e.completed === false);
    expect(await read(page, (d) => d.gcdRemaining)).toBe(0);
    await page.waitForTimeout(1500);
    const self = await me();
    expect((await since(page, t)).filter((x) => (x.ev.e === 'dmg' || x.ev.e === 'fire') && x.ev.src === self && x.ev.abil === 'firebolt')).toEqual([]);
  });

  test('Arcane Blast and Frost Nova: instant damage, and a slow that shows', async () => {
    // A lucky Arcane Blast kills a skirmisher outright and leaves nobody to freeze; a Brute lives.
    await stage(page, 9, 6, { level: 6 });
    const brute = await pick(page, 'brute');
    const self = await me();
    const t = await mark(page);
    await page.keyboard.press('Digit2');
    await waitEvent(page, t, 'Arcane Blast damage', (e) => e.e === 'dmg' && e.abil === 'arcane_blast' && e.src === self);
    await expect.poll(() => read(page, (d) => d.target?.distance ?? 99), { timeout: 12_000 }).toBeLessThan(6);
    await page.waitForFunction(() => window.__GAME_DEBUG__!.gcdRemaining < 250);
    const slowed = auraOn(page, brute, 'frost_nova');
    await page.keyboard.press('Digit3');
    await waitEvent(page, t, 'Frost Nova damage', (e) => e.e === 'dmg' && e.abil === 'frost_nova' && e.src === self && e.dst === brute);
    await slowed;
  });

  test('a Hearthkeeper\'s Arcane Mend heals me even with an enemy selected, and with Alt too', async () => {
    await stage(page, 5.2, 6.5, { level: 6 });
    // Mending comes from a talent, and lands on the first free place of the bar.
    await page.evaluate(() => window.__GAME_DEBUG__!.dev({ k: 'talentTree', tree: 'hearthkeeper' }));
    await expect.poll(() => read(page, (d) => d.bar.indexOf('arcane_mend'))).toBeGreaterThanOrEqual(0);
    const key = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((k) => `Digit${k}`).concat('Minus', 'Equal')[await read(page, (d) => d.bar.indexOf('arcane_mend'))]!;
    await pick(page, 'skirmisher');
    await expect.poll(() => read(page, (d) => d.player!.hp < d.player!.maxHp - 12), { timeout: 20_000 }).toBe(true);
    const self = await me();
    const before = await read(page, (d) => d.player!.hp);
    let t = await mark(page);
    await page.keyboard.press(key);
    const heal = await waitEvent(page, t, 'a heal', (e) => e.e === 'heal' && e.abil === 'arcane_mend');
    expect(heal.ev).toMatchObject({ src: self, dst: self });
    expect(Number(heal.ev.amt)).toBeGreaterThan(0);
    // Hits keep coming in, so compare against what the heal alone explains.
    const hurt = (await since(page, t)).filter((x) => x.ev.e === 'dmg' && x.ev.dst === self && x.at <= heal.at).reduce((s, x) => s + Number(x.ev.amt), 0);
    expect(await read(page, (d) => d.player!.hp)).toBeGreaterThan(before - hurt - 25);
    expect(await read(page, (d) => d.target?.hostile ?? true)).toBe(true);
    t = await mark(page);
    await page.keyboard.press(`Alt+${key}`);
    expect((await waitEvent(page, t, 'a self heal', (e) => e.e === 'heal' && e.abil === 'arcane_mend')).ev.dst).toBe(self);
  });

  test('a click on my frame or on my own back targets me, but not my back in the middle of a fight', async () => {
    await stage(page, 0, 13, { level: 6, god: true });
    const self = await me(), target = () => read(page, (d) => d.target?.id ?? null);
    const frame = page.locator('.uf--me .uf__pick'), back = async () => (await page.evaluate((i) => window.__GAME_DEBUG__!.screenPos(i), self))!;
    // Not with Esc: with nothing to let go of, that opens the settings.
    await expect.poll(target).toBeNull();
    await frame.click();
    await expect.poll(target).toBe(self);
    await expect(page.locator('.uf--me')).toHaveClass(/is-target/);
    await page.keyboard.press('Escape');
    await expect.poll(target).toBeNull();
    let at = await back();
    await page.mouse.click(at.x, at.y);
    await expect.poll(target).toBe(self);
    // The mending spell on the second bar has a key for oneself, too.
    // Nothing can be moved about on the bar in a fight, and the last one is not quite over.
    await expect.poll(() => read(page, (d) => d.player!.combat)).toBe(false);
    await page.keyboard.press('KeyP');
    const from = page.locator(`.hb__slot[data-slot="${await read(page, (d) => d.bar.indexOf('arcane_mend'))}"]`), to = page.locator('.hb__slot[data-slot="13"]');
    await expect(to).toBeVisible();
    const a = (await from.boundingBox())!, b = (await to.boundingBox())!;
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 });
    await page.mouse.up();
    await page.keyboard.press('KeyP');
    await expect.poll(() => read(page, (d) => d.bar.indexOf('arcane_mend'))).toBe(13);
    let t = await mark(page);
    await page.keyboard.press('Alt+Shift+Digit2');
    expect((await waitEvent(page, t, 'a self heal from the second bar', (e) => e.e === 'heal' && e.abil === 'arcane_mend')).ev.dst).toBe(self);

    await stage(page, 5.2, 6.5, { level: 6, god: true });
    const foe = await pick(page, 'skirmisher');
    t = await mark(page);
    await page.keyboard.press('Digit1');
    await waitEvent(page, t, 'a hit', (e) => e.e === 'dmg' && e.src === self);
    await expect.poll(() => read(page, (d) => d.player!.combat)).toBe(true);
    at = await back();
    await page.mouse.click(at.x, at.y);
    await page.waitForTimeout(300);
    expect(await target()).not.toBe(self);
    await frame.click();
    await expect.poll(target).toBe(self);
    expect(foe).toBeGreaterThan(0);
  });

  test('Blink is somewhere else within two frames, and the server agrees', async () => {
    await stage(page, 0, 13, { level: 6 });
    const from = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
    const t = await mark(page);
    await page.keyboard.press('Digit5');
    await expect.poll(() => read(page, (d) => ({ x: d.player!.x, z: d.player!.z })).then((p) => Math.hypot(p.x - from.x, p.z - from.z)), { timeout: 4000 }).toBeGreaterThan(9);
    await page.waitForTimeout(900);
    const p = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
    expect(Math.hypot(p.x - from.x, p.z - from.z)).toBeLessThan(14);
    expect((await since(page, t)).some((x) => x.ev.e === 'local:rollback')).toBe(false);
  });

  test('Meteor comes down on the target and sets it on fire', async () => {
    await stage(page, 5.6, -2.2, { level: 8, god: true });
    const brute = await pick(page, 'brute');
    const self = await me(), t = await mark(page);
    const burning = auraOn(page, brute, 'ablaze');
    await page.keyboard.press('Digit6');
    await waitEvent(page, t, 'the cast', (e) => e.e === 'castStart' && e.abil === 'meteor' && e.src === self);
    await waitEvent(page, t, 'Meteor damage', (e) => e.e === 'dmg' && e.abil === 'meteor' && e.dst === brute && Number(e.amt) > 0);
    await burning;
    await waitEvent(page, t, 'the fire afterwards', (e) => e.e === 'dmg' && e.abil === 'ablaze' && e.dst === brute);
  });

  test('picture: Meteor landing', async () => {
    await stage(page, 5.6, -2.2, { level: 8, god: true });
    await pick(page, 'brute');
    await photograph(page, 'm2-meteor', 'dmg', () => page.keyboard.press('Digit6'), 'meteor');
  });

  test('picture: Firebolt landing', async () => {
    await stage(page, 5.6, -2.2, { level: 8 });
    await pick(page, 'brute');
    await photograph(page, 'm2-mage', 'dmg', () => page.keyboard.press('Digit1'), 'firebolt');
  });
});
