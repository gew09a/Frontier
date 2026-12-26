import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import type { DevCommand } from '@frontier/shared';
import { dev, inFrontier, newPlayer } from './frontier.ts';
import { read, settle, snap, watchErrors } from './helpers.ts';
import { BASE_URL, startPersistentGame, type PersistentGame } from './persistent.ts';

/** Two players at two computers: one asks, both offer, one changes his mind at the last moment, and in the end both have what they agreed to. */
let game: PersistentGame;
test.beforeAll(async () => { game = await startPersistentGame(); });
test.afterAll(async () => { await game?.close(); });

const deal = (page: Page) => page.locator('.win--barter');
const mine = (page: Page) => page.locator('.deal__half--mine'), theirs = (page: Page) => page.locator('.deal__half--theirs');
const go = (page: Page) => page.locator('.deal__go');
const inBag = (page: Page) => page.locator('.win--bag .bag:not(.bag--goods) .cell.has-item'), good = (page: Page, id: string) => page.locator(`.win--bag [data-good="${id}"]`);
const line = (page: Page, text: string) => page.locator('.chat__line', { hasText: text });
const owns = (page: Page) => read(page, (d) => ({ bag: d.inventory!.bag.map((i) => i.uid), coins: d.inventory!.coins, goods: { ...d.inventory!.goods } }));

/** Both windows are in the picture whole, and neither hides anything of the other. */
async function apart(page: Page): Promise<void> {
  const [t, g] = [(await deal(page).boundingBox())!, (await page.locator('.win--bag').boundingBox())!], { width, height } = page.viewportSize()!;
  for (const r of [t, g]) { expect(r.x).toBeGreaterThanOrEqual(0); expect(r.y).toBeGreaterThanOrEqual(0); expect(r.x + r.width).toBeLessThanOrEqual(width); expect(r.y + r.height).toBeLessThanOrEqual(height); }
  expect(t.x + t.width <= g.x || g.x + g.width <= t.x, `trade ${JSON.stringify(t)}, bag ${JSON.stringify(g)}`).toBe(true);
}

async function player(browser: Browser, user: string, cls: 'Warrior' | 'Mage', name: string, has: DevCommand[]): Promise<{ context: BrowserContext; page: Page; errors: string[] }> {
  const context = await browser.newContext({ baseURL: BASE_URL, viewport: { width: 1366, height: 768 } }), page = await context.newPage(), errors = watchErrors(page);
  await newPlayer(page, user, name, cls);
  await settle(page);
  for (const cmd of has) await dev(page, cmd);
  return { context, page, errors };
}

test('two players trade: ask, offer, change, accept, and both still have it after a new login', { tag: '@smoke' }, async ({ browser }) => {
  test.setTimeout(600_000);
  const one = await player(browser, 'trade.one', 'Warrior', 'Rowan', [{ k: 'level', level: 12 }, { k: 'coins', amount: 25_000 }, { k: 'giveItem', base: 'sword', ilvl: 14, rarity: 'rare' }, { k: 'giveItem', base: 'charm', ilvl: 3, rarity: 'common' }, { k: 'giveGood', id: 'potion', n: 7 }]);
  const two = await player(browser, 'trade.two', 'Mage', 'Isolde', [{ k: 'level', level: 9 }, { k: 'coins', amount: 40_000 }, { k: 'giveItem', base: 'staff', ilvl: 11, rarity: 'uncommon' }, { k: 'giveGood', id: 'thin_hide', n: 30 }]);
  const a = one.page, b = two.page;
  await expect.poll(async () => (await owns(a)).goods.potion ?? 0).toBeGreaterThanOrEqual(7);
  await expect.poll(async () => (await owns(b)).goods.thin_hide ?? 0).toBe(30);
  const before = [await owns(a), await owns(b)] as const, [sword, charm] = before[0].bag.slice(-2) as [string, string], staff = before[1].bag.at(-1)!;

  await test.step('they stand before each other, and a right click asks', async () => {
    const at = await read(a, (d) => ({ x: d.player!.x, z: d.player!.z }));
    await dev(b, { k: 'teleport', x: at.x + 1.5, z: at.z - 3 });
    const id = await read(b, (d) => d.player!.id);
    await a.waitForFunction((id) => window.__GAME_DEBUG__!.entities.some((e) => e.id === id && e.hasView), id);
    await a.evaluate((id) => { const d = window.__GAME_DEBUG__!, e = d.entities.find((x) => x.id === id)!, p = d.player!; d.look(Math.atan2(-(e.x - p.x), -(e.z - p.z)), 0.25); }, id);
    await a.waitForTimeout(700);
    const spot = await a.evaluate((id) => window.__GAME_DEBUG__!.screenPos(id), id);
    if (spot) await a.mouse.click(spot.x, spot.y, { button: 'right' });
    const menu = a.locator('.person');
    if (await menu.isVisible().catch(() => false)) { await snap(a, 'm16-menu'); await menu.getByRole('button', { name: 'Trade' }).click(); } else {
      // The camera may have somebody else in the way; the chat always works.
      test.info().annotations.push({ type: 'note', description: 'asked by the chat, the right click did not find her' });
      await a.keyboard.press('Enter'); await a.keyboard.type('/trade isolde'); await a.keyboard.press('Enter');
    }
    await expect(b.locator('.wants')).toContainText('Rowan would like to trade with you.');
    await snap(b, 'm16-asked');
    await b.locator('.wants').getByRole('button', { name: 'Trade' }).click();
    for (const p of [a, b]) { await expect(deal(p)).toBeVisible(); await expect(p.locator('.win--bag')).toBeVisible(); }
    await expect(deal(a)).toContainText('Trade with Isolde');
    for (const p of [a, b]) await apart(p);
    await expect(b.locator('.wants')).toBeHidden();
  });

  await test.step('both put something down, and the other one sees it', async () => {
    await a.locator(`.win--bag [data-uid="${sword}"]`).click();
    await expect(theirs(b).locator('.deal__row.has-thing')).toHaveCount(1);
    await good(a, 'potion').click(); await good(a, 'potion').click();
    await expect(theirs(b)).toContainText('× 2');
    await b.locator(`.win--bag [data-uid="${staff}"]`).click();
    // Materials come out of the stores for this.
    await good(b, 'thin_hide').click({ modifiers: ['Shift'] });
    await expect(theirs(a)).toContainText('× 30');
    // Typing belongs to the field, and nobody walks off.
    const from = await read(b, (d) => ({ x: d.player!.x, z: d.player!.z }));
    await mine(b).getByLabel('gold to give').click();
    await b.keyboard.type('1');
    await mine(b).getByLabel('silver to give').click();
    await b.keyboard.type('5w0');
    await b.keyboard.press('Enter');
    await expect(theirs(a).locator('.coins')).toHaveAttribute('aria-label', '1 gold 50 silver');
    expect(await read(b, (d) => ({ x: d.player!.x, z: d.player!.z }))).toEqual(from);
    await expect.poll(async () => (await owns(a)).bag).toEqual(before[0].bag);
    await snap(a, 'm16-offers');
    // The full card, as everywhere.
    await theirs(a).locator('.deal__row.has-thing .cell').first().hover();
    await expect(a.locator('.tip')).toContainText('item level 11');
    await expect(a.locator('.tip')).toContainText('Your class cannot use this');
    await snap(a, 'm16-card');
    await a.mouse.move(5, 5);
  });

  await test.step('locked by both, accepted by one, and changed at the last moment: the yes is gone, and what changed is marked', async () => {
    await go(a).click();
    await expect(theirs(b)).toHaveClass(/is-locked/);
    await b.keyboard.press('g');
    await expect(theirs(a)).toHaveClass(/is-locked/);
    await expect(go(b)).toContainText('Accept the trade');
    await expect(go(b)).toBeEnabled();
    await b.keyboard.press('g');
    await expect(theirs(a)).toHaveClass(/is-accepted/);
    await snap(a, 'm16-accepted');
    // The sword goes, the charm comes.
    await mine(a).locator(`[data-uid="${sword}"]`).click();
    await a.locator(`.win--bag [data-uid="${charm}"]`).click();
    await expect(mine(b)).not.toHaveClass(/is-accepted/);
    await expect(theirs(b).locator('.deal__row.is-changed')).not.toHaveCount(0);
    await expect(theirs(b)).not.toHaveClass(/is-locked/);
    // One out and one in: both are said, also when it goes quickly.
    await expect(deal(b).locator('.deal__word')).toContainText(/Rowan has taken back .* and put in /);
    await expect(deal(b).locator('.deal__word')).toHaveClass(/is-bad/);
    await snap(b, 'm16-changed');
    await go(a).click();
    await expect(go(b)).toBeDisabled();
    expect([(await owns(a)).bag, (await owns(b)).bag]).toEqual([before[0].bag, before[1].bag]);
    await expect(go(b)).toBeEnabled({ timeout: 5000 });
  });

  await test.step('put right again, and done', async () => {
    await mine(a).locator(`[data-uid="${charm}"]`).click();
    await a.locator(`.win--bag [data-uid="${sword}"]`).click();
    await expect(theirs(b).locator(`[data-uid="${sword}"]`)).toBeVisible();
    await go(a).click();
    for (const p of [a, b]) { await expect(go(p)).toContainText('Accept the trade'); await expect(go(p)).toBeEnabled(); }
    await go(a).click(); await go(b).click();
    for (const p of [a, b]) await expect(deal(p)).toBeHidden();
    await expect(line(a, 'You traded with Isolde.')).toHaveCount(1);
    await expect(line(b, 'You traded with Rowan.')).toHaveCount(1);
    await expect.poll(async () => (await owns(a)).bag).toContain(staff);
    await snap(a, 'm16-done');
    const now = [await owns(a), await owns(b)] as const;
    expect(now[1].bag).toContain(sword);
    expect([now[0].coins - before[0].coins, now[1].coins - before[1].coins]).toEqual([15_000, -15_000]);
    expect([now[0].goods.thin_hide, now[1].goods.thin_hide ?? 0]).toEqual([30, 0]);
    expect((now[1].goods.potion ?? 0) - (before[1].goods.potion ?? 0)).toBe(2);
    for (const [p, had] of [[a, now[0]], [b, now[1]]] as const) {
      // The second time with the largest letters there are.
      await p.evaluate(() => localStorage.setItem('frontier.ui', JSON.stringify({ scale: 1.4 })));
      await p.reload();
      await p.locator('.pick').first().waitFor();
      await p.keyboard.press('Enter');
      await inFrontier(p);
      expect(await owns(p)).toEqual(had);
    }
  });

  await test.step('Esc ends it, and so do a few steps', async () => {
    await b.keyboard.press('Enter'); await b.keyboard.type('/trade rowan'); await b.keyboard.press('Enter');
    await expect(a.locator('.wants')).toContainText('Isolde would like to trade with you.');
    await a.keyboard.press('Enter'); await a.keyboard.type('/trade'); await a.keyboard.press('Enter');
    for (const p of [a, b]) await expect(deal(p)).toBeVisible();
    await apart(a);
    await snap(a, 'm16-large');
    await a.keyboard.press('Escape');
    for (const p of [a, b]) { await expect(deal(p)).toBeHidden(); await expect(p.locator('.win--bag')).toBeHidden(); }
    await expect(line(b, 'Rowan has ended the trade.')).toHaveCount(1);
  });

  expect([...one.errors, ...two.errors].filter((e) => !/Failed to load resource|WebSocket/.test(e))).toEqual([]);
  await one.context.close(); await two.context.close();
});
