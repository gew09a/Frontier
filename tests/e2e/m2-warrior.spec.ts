import { expect, test, type Page } from '@playwright/test';
import { createBot } from '../bots/client.ts';
import { auraOn, join, mark, photograph, pick, pressAndLook, pull, read, since, stage, waitEvent, watchErrors, wsUrl } from './helpers.ts';

/** One warrior, one page, every button. Effects are asserted from what the server says happened. */
test.describe.serial('M2 warrior', () => {
  let page: Page;
  let errors: string[];
  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage();
    errors = watchErrors(page);
    await join(page, { classId: 'warrior', name: 'Brakka' });
  });
  test.afterAll(async () => { expect(errors).toEqual([]); await page.close(); });
  const me = () => read(page, (d) => d.player!.id);

  test('Savage Strike: answers inside the key event, then hurts, bleeds and builds rage', { tag: '@smoke' }, async () => {
    await stage(page, 5.2, 7, { level: 6 });
    const foe = await pick(page, 'skirmisher');
    await expect.poll(() => read(page, (d) => d.target!.distance)).toBeLessThan(3.6);
    const hp = await read(page, (d) => d.target!.hp);
    const rage = await read(page, (d) => d.player!.resource);
    const t = await mark(page);
    const now = await pressAndLook(page, 1);
    expect(now.events).toContain('local:cast');
    expect(now.events).toContain('fire');
    expect(now.gcd).toBeGreaterThan(900);
    expect(now.hotbar.some((c) => c.includes('is-sweeping'))).toBe(true);
    const self = await me();
    await waitEvent(page, t, 'Savage Strike damage', (e) => e.e === 'dmg' && e.abil === 'savage_strike' && e.src === self && e.dst === foe && Number(e.amt) > 0);
    expect(await read(page, (d) => d.target?.hp ?? 0)).toBeLessThan(hp);
    await expect.poll(() => read(page, (d) => d.player!.resource)).toBeGreaterThan(rage);
    await waitEvent(page, t, 'the wound bleeding', (e) => e.e === 'dmg' && e.abil === 'deep_wound' && e.dst === foe);
    expect((await since(page, t)).some((x) => x.ev.e === 'local:rollback')).toBe(false);
  });

  test('Cleave hits everything in front', { tag: '@smoke' }, async () => {
    // Between the eastern and the western skirmisher. They wander, so call them over.
    await stage(page, 0, 3, { level: 6 });
    await pull(page, 'skirmisher', 2);
    // Step back so that both are on the same side, then turn on them.
    await page.evaluate(() => window.__GAME_DEBUG__!.setMove(0, 1));
    await page.waitForTimeout(900);
    await page.evaluate(() => window.__GAME_DEBUG__!.setMove(0, 0));
    await page.waitForTimeout(700);
    const self = await me();
    const t = await mark(page);
    await expect(async () => {
      await pick(page, 'skirmisher');
      await page.keyboard.press((await read(page, (d) => d.player!.resource)) >= 20 ? 'Digit2' : 'Digit1');
      await page.waitForTimeout(700);
      const hits = (await since(page, t)).filter((x) => x.ev.e === 'dmg' && x.ev.abil === 'cleave' && x.ev.src === self);
      const sameSwing = hits.some((a) => hits.some((b) => b.ev.dst !== a.ev.dst && Math.abs(a.at - b.at) < 30));
      expect(sameSwing).toBe(true);
    }).toPass({ timeout: 25_000, intervals: [100] });
  });

  test('Shield Bash interrupts the Cultist and stuns it', async () => {
    await stage(page, 11, 4.6, { level: 6 });
    const cultist = await pick(page, 'cultist');
    // Taunt and not my sword starts the fight: on a slow machine the sword would end it before the first spell.
    await page.keyboard.press('Digit5');
    await page.waitForFunction((id) => {
      const d = window.__GAME_DEBUG__!;
      const e = d.entities.find((x) => x.id === id);
      if (!e) return false;
      const l = e.distance;
      d.setMove(l > 2.6 ? (e.x - d.player!.x) / l : 0, l > 2.6 ? (e.z - d.player!.z) / l : 0);
      return l <= 3 && e.cast !== null;
    }, cultist, { timeout: 25_000, polling: 'raf' });
    await page.evaluate(() => window.__GAME_DEBUG__!.setMove(0, 0));
    const self = await me();
    const t = await mark(page);
    const stunned = auraOn(page, cultist, 'shield_bash_stun');
    await page.keyboard.press('Digit3');
    const stop = await waitEvent(page, t, 'an interrupt', (e) => e.e === 'castStop' && e.src === cultist);
    expect(stop.ev).toMatchObject({ reason: 'interrupted', by: self });
    await stunned;
    // The bolt it was casting never arrives.
    await page.waitForTimeout(1200);
    expect((await since(page, t)).some((x) => x.ev.e === 'dmg' && x.ev.abil === 'e_ash_bolt')).toBe(false);
  });

  test('Taunt pulls an enemy off a friend', async ({ baseURL }) => {
    await stage(page, 5, 8, { level: 6 });
    const bot = await createBot({ url: wsUrl(baseURL), name: 'Fenn', classId: 'ranger' });
    try {
      bot.send({ t: 'dev', cmd: { k: 'god', on: true } });
      bot.send({ t: 'dev', cmd: { k: 'teleport', x: 4, z: 10 } });
      const brute = await read(page, (d) => d.entities.find((e) => e.def === 'brute')!.id);
      await expect(async () => {
        bot.send({ t: 'target', id: brute });
        bot.send({ t: 'cast', req: 1, abil: 'quick_shot', target: brute, seq: bot.lastSeq });
        bot.moveToward(4, 4);
        expect(await read(page, (d) => d.entities.find((e) => e.def === 'brute')!.target)).toBe(bot.id);
      }).toPass({ timeout: 12_000, intervals: [400] });
      bot.stop();
      await pick(page, 'brute');
      const self = await me();
      const t = await mark(page);
      // The boulder may still be between us; a refusal says so and costs nothing.
      await expect(async () => {
        await page.keyboard.press('Digit5');
        await page.waitForTimeout(350);
        const heard = (await since(page, t)).map((x) => x.ev).filter((e) => e.abil === 'taunt');
        expect(await read(page, (d) => d.target!.auras), JSON.stringify(heard)).toContain('taunted');
      }).toPass({ timeout: 12_000, intervals: [100] });
      await expect.poll(() => read(page, (d) => d.target!.target), { timeout: 2500 }).toBe(self);
    } finally { await bot.close(); }
  });

  test('Defensive Stance switches on and off', async () => {
    await stage(page, 0, 13, { level: 6 });
    await page.keyboard.press('Digit6');
    await expect.poll(() => read(page, (d) => d.player!.auras)).toContain('defensive_stance');
    await page.waitForTimeout(1700);
    await page.keyboard.press('Digit6');
    await expect.poll(() => read(page, (d) => d.player!.auras)).not.toContain('defensive_stance');
  });

  test('picture: the blow, the number and the flash share one frame', async () => {
    await stage(page, 9.2, -4.4, { level: 6, god: true });
    await pick(page, 'brute');
    await page.evaluate(() => window.__GAME_DEBUG__!.setMove(0, -1));
    await page.waitForTimeout(150);
    await page.evaluate(() => window.__GAME_DEBUG__!.setMove(0, 0));
    await page.waitForTimeout(900);
    await photograph(page, 'm2-warrior', 'dmg', () => page.keyboard.press('Digit1'), 'savage_strike');
  });
});
