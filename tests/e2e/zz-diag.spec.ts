import { expect, test, type Page } from '@playwright/test';
import { AREAS, LESSONS, PEOPLE, STARTING_ABILITIES, TALES, THINGS, TOWN, vendorGear, type PersonId } from '@frontier/shared';
import { dev, photographFrom, travel, walkTo } from './frontier.ts';
import { join, read, snap, watchErrors } from './helpers.ts';

/** The first hour in the starting zone, with keys and clicks: a quest, a merchant, a trainer, the map. */
test.describe.serial('M8 Briarvale', () => {
  let page: Page, errors: string[];
  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage();
    errors = watchErrors(page);
    await join(page, { classId: 'warrior', name: 'Osric', scene: 'briarvale' });
    await page.waitForFunction(() => window.__GAME_DEBUG__!.zone === 'briarvale' && window.__GAME_DEBUG__!.entities.some((e) => e.meta.who === 'alda'), null, { timeout: 90_000 });
    // As somebody who has just been made here, not as a visitor from the training ground.
    await dev(page, { k: 'learnAll', rank: 0 });
    await expect.poll(() => read(page, (d) => Object.keys(d.vale.known))).toEqual(STARTING_ABILITIES.warrior);
  });
  test.afterAll(async () => { expect(errors).toEqual([]); await page.close(); });

  const vale = () => read(page, (d) => d.vale);
  const purse = () => read(page, (d) => d.inventory!.coins);
  /** Up to somebody on foot, and speak to them. */
  const speak = async (who: PersonId): Promise<void> => {
    const p = PEOPLE[who];
    // On the side they are facing: walls and counters are behind them.
    const front = { x: p.x + Math.sin(p.yaw) * 5, z: p.z + Math.cos(p.yaw) * 5 };
    await travel(page, front.x, front.z);
    await walkTo(page, p.x, p.z, 2);
    await expect(page.locator('.prompt')).toContainText(p.name);
    await page.keyboard.press('KeyF');
    await expect(page.locator('.win--talk')).toBeVisible();
    await expect(page.locator('.win--talk')).toContainText(p.name);
  };

  /** Esc goes back a page, then closes. Once more would open the settings. */
  const goodbye = async (): Promise<void> => {
    await expect(async () => {
      if (await page.locator('.win--talk').isVisible()) await page.keyboard.press('Escape');
      await expect(page.locator('.win--talk')).toBeHidden({ timeout: 400 });
    }).toPass({ timeout: 10_000 });
    await expect(page.locator('.win--settings')).toBeHidden();
  };

  test('a town full of people, and somebody who wants something', { tag: '@smoke' }, async () => {
    const who = await read(page, (d) => d.entities.map((e) => e.meta.who).filter(Boolean));
    expect(who).toEqual(expect.arrayContaining(['alda', 'hobb', 'pip', 'posy']));
    await expect(page.locator('#ui')).toContainText('Larkwell');
    await page.waitForTimeout(500);
    await snap(page, 'm8-town');
    await speak('alda');
    await expect(page.locator('.win--talk')).toContainText(TALES['tale:welcome']!.name);
    await snap(page, 'm8-quest');
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await vale()).log.map((t) => t.id)).toEqual(['tale:welcome']);
    await goodbye();
    await speak('hobb');
    const before = await purse();
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await vale()).done).toEqual(['tale:welcome']);
    expect(await purse()).toBe(before + TALES['tale:welcome']!.rewards.coins);
    await goodbye();
  });

  test('a merchant: buy, wear, sell, change your mind', async () => {
    await dev(page, { k: 'level', level: 3 });
    await dev(page, { k: 'coins', amount: 900 });
    await dev(page, { k: 'giveGood', id: 'pelt', n: 4 });
    await speak('borin');
    await page.locator('.win--talk').getByRole('button', { name: /wares|goods|buy|sell/i }).first().click();
    const shop = page.locator('.win--shop');
    await expect(shop).toBeVisible();
    // A page of the wall at a time, so that the number keys reach all of it.
    await expect(shop.locator('.ware').first()).toBeVisible();
    expect(await shop.locator('.ware').count()).toBeLessThanOrEqual(Math.min(9, vendorGear('weapons', 'warrior').length));
    await snap(page, 'm8-merchant');
    const had = await read(page, (d) => d.inventory!.bag.length), coins = await purse();
    await shop.locator('.ware__buy').first().click();
    await expect.poll(() => read(page, (d) => d.inventory!.bag.length)).toBe(had + 1);
    expect(await purse()).toBeLessThan(coins);
    // Everything nobody needs, in one go.
    const poorer = await purse();
    await shop.locator('.wares__junk').click();
    await expect.poll(() => read(page, (d) => d.inventory!.goods.pelt ?? 0)).toBe(0);
    expect(await purse()).toBeGreaterThan(poorer);
    await page.locator('.win--bag .has-item').first().click();
    // Better than the nothing I am wearing: it asks first.
    await page.locator('.win--bag').getByRole('button', { name: /^Sell for/ }).click();
    await expect.poll(() => read(page, (d) => d.inventory!.bag.length)).toBe(had);
    await shop.locator('.regret .has-item').first().click();
    await expect.poll(() => read(page, (d) => d.inventory!.bag.length)).toBe(had + 1);
    await page.keyboard.press('Escape');
    await expect(shop).toBeHidden();
  });

  test.afterEach(async () => { console.log('REC', ((await page.evaluate(() => (window as unknown as { rec?: string[] }).rec?.splice(0) ?? [])) as string[]).slice(-90).join('\nREC ')); });
  test('a trainer teaches, and the lesson is on the bar', async () => {
    await page.evaluate((c) => {
      const d = window.__GAME_DEBUG__!, rec: string[] = (window as unknown as { rec: string[] }).rec = []; let last = '', t0 = performance.now();
      const f = (n: number) => n.toFixed(1), put = (s: string) => rec.push(`${Math.round(performance.now())} ${s}`);
      const dev = d.dev.bind(d); Object.defineProperty(d, 'dev', { configurable: true, value: (x: Parameters<typeof dev>[0]) => { put(`DEV ${JSON.stringify(x)}`); return dev(x); } });
      addEventListener('keydown', (e) => put(`KEY ${e.code}`), true);
      const tick = () => {
        const me = d.player!, now = performance.now(); if (now - t0 > 120) put(`frame of ${Math.round(now - t0)} ms`); t0 = now;
        const open = [...document.querySelectorAll<HTMLElement>('.win')].filter((e) => !e.hidden).map((e) => e.className.replace('win win--', ''));
        const s = `her ${f(Math.hypot(me.x - c.x, me.z - c.z))} server ${f(Math.hypot(me.server.x - c.x, me.server.z - c.z))} f ${d.interactId} prompt ${!(document.querySelector('.prompt') as HTMLElement).hidden} open ${open}`;
        if (s !== last) { last = s; put(s); } requestAnimationFrame(tick);
      }; tick();
    }, { x: PEOPLE.ysolde.x, z: PEOPLE.ysolde.z });
    const lesson = LESSONS.warrior.find((l) => l.rank === 1)!;
    await dev(page, { k: 'level', level: Math.max(4, lesson.level) });
    await speak('ysolde');
    await page.locator('.win--talk').getByRole('button', { name: /teach/i }).click();
    const win = page.locator('.win--trainer');
    await expect(win).toBeVisible();
    await snap(page, 'm8-trainer');
    await win.locator('.lesson button').first().click();
    await expect.poll(async () => Object.keys((await vale()).known).length).toBe(STARTING_ABILITIES.warrior.length + 1);
    await page.keyboard.press('Escape');
    await expect(win).toBeHidden();
    // Closed, but still at their side: asking again opens it again.
    await speak('ysolde');
    await page.locator('.win--talk').getByRole('button', { name: /teach/i }).click();
    await expect(win).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(win).toBeHidden();
  });

  test('the farm: found, on the map, and work to do', async () => {
    for (const id of ['tale:boars', 'tale:seed']) await dev(page, { k: 'tale', id, state: 'active' });
    await travel(page, AREAS.goldmeadow.x + 3, AREAS.goldmeadow.z - 30);
    await expect.poll(async () => (await vale()).area).toBe('goldmeadow');
    await expect.poll(async () => (await vale()).seen).toContain('goldmeadow');
    await expect(page.locator('#ui')).toContainText('Goldmeadow Farms');
    await snap(page, 'm8-farm');
    await page.keyboard.press('KeyM');
    await expect(page.locator('.win--vale')).toBeVisible();
    await expect(page.locator('.win--vale')).toContainText(TALES['tale:boars']!.name);
    await snap(page, 'm8-map');
    await page.keyboard.press('KeyM');

    await dev(page, { k: 'god', on: true });
    const goal = (await vale()).log.find((t) => t.id === 'tale:seed')!.goals[0]!;
    await travel(page, goal.x + 1.2, goal.z + 1.2);
    await expect(page.locator('.prompt')).toContainText(THINGS.seed_sack.verb);
    await page.keyboard.press('KeyF');
    await expect.poll(async () => (await vale()).log.find((t) => t.id === 'tale:seed')!.parts[0], { timeout: 10_000 }).toBe(1);
  });

  test('a boar: fought, looted, counted', async () => {
    const boar = await read(page, (d) => d.entities.filter((e) => e.def === 'boar' && e.state !== 'dead').map((e) => ({ id: e.id, x: e.x, z: e.z, r: Math.hypot(e.x - d.player!.x, e.z - d.player!.z) })).sort((a, b) => a.r - b.r)[0]!);
    await travel(page, boar.x + 5, boar.z);
    await dev(page, { k: 'level', level: 8 });
    await page.keyboard.press('Tab');
    await page.keyboard.press('KeyT');
    await expect(async () => {
      const t = await read(page, (d) => (d.target ? { x: d.target.x, z: d.target.z, id: d.target.id } : null));
      if (!t) { await page.keyboard.press('Tab'); await page.keyboard.press('KeyT'); } else { await walkTo(page, t.x, t.z, 2.2, 4000); await page.evaluate((g) => { const d = window.__GAME_DEBUG__!; d.look(Math.atan2(g.x - d.player!.x, g.z - d.player!.z)); }, t); }
      await page.keyboard.press('Digit1');
      expect((await vale()).log.find((x) => x.id === 'tale:boars')?.parts[0] ?? 0).toBeGreaterThan(0);
    }).toPass({ timeout: 60_000, intervals: [500] });
  });

  test('places worth a picture', async () => {
    const look = (id: 'stillmere' | 'thornkeep' | 'candlepit', x: number, z: number, pitch: number) => ({ from: { x: AREAS[id].x + x, z: AREAS[id].z + z }, at: { x: AREAS[id].x, z: AREAS[id].z }, pitch });
    await photographFrom(page, look('stillmere', -48, 24, 0.16), 'm8-lake');
    await photographFrom(page, look('candlepit', 44, 10, 0.3), 'm8-quarry');
    await photographFrom(page, look('thornkeep', 0, 62, 0.05), 'm8-keep');
    await travel(page, TOWN.x, TOWN.z + 10);
  });
});
