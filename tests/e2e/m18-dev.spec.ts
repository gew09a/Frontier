import { randomUUID } from 'node:crypto';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { read, settle, snap, watchErrors } from './helpers.ts';
import { BASE_URL, startPersistentGame, type PersistentGame } from './persistent.ts';

/** Made up for this run and only ever sent to the server started below. */
const PASSWORD: string = randomUUID();
/** As it is online: nobody has dev commands, but whoever's account owns this character. */
const OWNER = 'Rowan';
let game: PersistentGame;
test.beforeAll(async () => { game = await startPersistentGame({ DEV_COMMANDS: '0', DEV_CHARACTERS: OWNER, START_ZONE: 'briarvale' }); });
test.afterAll(async () => { await game?.close(); });

declare global { interface Window { __wire?: { ws: WebSocket | null; heard: Set<string>; welcome: string } } }

async function player(browser: Browser, user: string, cls: string, name: string): Promise<{ page: Page; errors: string[] }> {
  const context = await browser.newContext({ baseURL: BASE_URL, viewport: { width: 1366, height: 650 } }), page = await context.newPage(), errors = watchErrors(page);
  // The line itself: what the server really says, and a way to say to it what this client never would.
  await page.addInitScript(() => {
    const wire = window.__wire = { ws: null as WebSocket | null, heard: new Set<string>(), welcome: '' }, Plain = window.WebSocket;
    window.WebSocket = class extends Plain {
      constructor(url: string | URL, protocols?: string | string[]) {
        super(url, protocols);
        wire.ws = this;
        this.addEventListener('message', (e) => { const t = /^\{"t":"(\w+)"/.exec(String(e.data))?.[1]; if (t) wire.heard.add(t); if (t === 'welcome') wire.welcome = String(e.data); });
      }
    };
  });
  await page.goto('/?q=low');
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Username').fill(user);
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.keyboard.press('Enter');
  await page.locator('.class-card', { hasText: cls }).click();
  await page.getByLabel('Name').fill(name);
  await page.keyboard.press('Enter');
  await page.locator('.pick', { hasText: name }).waitFor();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__GAME_DEBUG__?.ready && window.__GAME_DEBUG__.net.connected, null, { timeout: 120_000 });
  await settle(page);
  return { page, errors };
}
const at = (page: Page) => read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
const sees = (page: Page, name: string) => page.evaluate((n) => window.__GAME_DEBUG__!.entities.some((e) => e.kind === 'player' && e.name === n), name);
const panel = (page: Page) => page.locator('.win--dev');

test('the one who runs the game sees everybody, goes to them and helps; nobody else hears of it', { tag: '@smoke' }, async ({ browser }) => {
  test.setTimeout(600_000);
  const one = await player(browser, 'dev.one', 'Warrior', OWNER), two = await player(browser, 'dev.two', 'Mage', 'Isolde'), his = one.page, hers = two.page;
  const gap = async (): Promise<number> => { const a = await at(his), b = await at(hers); return Math.hypot(a.x - b.x, a.z - b.z); };
  const row = panel(his).locator('.dman[data-name="Isolde"]'), press = (name: string) => row.getByRole('button', { name, exact: true }).click();
  const herId = await read(hers, (d) => d.player!.id), hisId = await read(his, (d) => d.player!.id);

  await test.step('she has no panel, no button, no key for it, and the line says nothing', async () => {
    await hers.keyboard.press('F10');
    await expect(panel(hers)).toHaveCount(0);
    await expect(hers.getByRole('button', { name: 'Developer', exact: true })).toHaveCount(0);
    await hers.keyboard.press('Escape');
    await expect(hers.locator('.win--settings')).toBeVisible();
    await expect(hers.locator('.win--settings').getByText('Developer', { exact: true }).locator('visible=true')).toHaveCount(0);
    await expect(hers.locator('.win--settings').getByText('(dev)').locator('visible=true')).toHaveCount(0);
    await hers.keyboard.press('Escape');
    const wire = await hers.evaluate(() => ({ heard: [...window.__wire!.heard], welcome: window.__wire!.welcome }));
    expect(wire.heard.filter((t) => t.startsWith('dev'))).toEqual([]);
    expect(JSON.parse(wire.welcome)).not.toHaveProperty('dev');
  });

  await test.step('what she forges is refused without a word', async () => {
    const before = await at(his);
    await hers.evaluate(({ id }) => {
      for (const cmd of [{ k: 'person', do: 'kick', id }, { k: 'person', do: 'bring', id }, { k: 'mute', id, minutes: 60 }, { k: 'people', on: true }, { k: 'self', what: 'unseen', on: true }, { k: 'person', do: 'goto', id }]) window.__wire!.ws!.send(JSON.stringify({ t: 'dev', cmd }));
    }, { id: hisId });
    await hers.waitForTimeout(1500);
    expect(await read(his, (d) => d.net.connected)).toBe(true);
    expect(await at(his)).toEqual(before);
    expect(await hers.evaluate(() => [...window.__wire!.heard].filter((t) => t.startsWith('dev')))).toEqual([]);
    expect(await sees(his, 'Isolde')).toBe(true);
  });

  await test.step('he has her on the list, and on the map without a party', async () => {
    await his.keyboard.press('F10');
    await expect(row).toContainText('mage, level 1');
    await expect(row).toContainText('Briarvale');
    await snap(his, 'm18-people');
    await his.keyboard.press('F10');
    await expect(panel(his)).toBeHidden();
    await expect(his.locator('.mini .mini__mate.is-other:not([hidden])')).toHaveCount(1);
    await his.keyboard.press('m');
    await expect(his.locator('.map__sheet--vale .mate--other:not([hidden])')).toContainText('Isolde, mage 1');
    await snap(his, 'm18-map');
  });

  await test.step('a click on the map with Ctrl held takes him there', async () => {
    const me = (await his.locator('.map__sheet--vale .map__me').boundingBox())!;
    await his.mouse.move(me.x + 60, me.y - 40);
    await his.keyboard.down('Control'); await his.mouse.down(); await his.mouse.up(); await his.keyboard.up('Control');
    await expect.poll(gap).toBeGreaterThan(30);
    await his.keyboard.press('m');
  });

  await test.step('he goes there, and nobody sees him if he likes', async () => {
    await his.keyboard.press('F10');
    await panel(his).getByRole('button', { name: 'Myself' }).click();
    await snap(his, 'm18-myself');
    await panel(his).getByText('Players do not see me').click();
    await expect.poll(() => sees(hers, OWNER)).toBe(false);
    await panel(his).getByRole('button', { name: 'Players' }).click();
    await press('Go there');
    await expect.poll(gap).toBeLessThan(4);
    await his.waitForTimeout(700);
    expect(await sees(his, 'Isolde')).toBe(true);
    expect(await sees(hers, OWNER)).toBe(false);
  });

  await test.step('he looks over her shoulder, and finds himself where he was', async () => {
    const stood = await at(his);
    await his.keyboard.press('F10');
    await press('Watch');
    await expect(his.locator('.watching')).toContainText('Watching Isolde');
    await hers.keyboard.down('w'); await hers.waitForTimeout(1500); await hers.keyboard.up('w');
    await settle(hers);
    await expect.poll(gap).toBeLessThan(2);
    await snap(his, 'm18-watching');
    await his.locator('.watching').getByRole('button').click();
    await expect(his.locator('.watching')).toBeHidden();
    await expect.poll(async () => { const a = await at(his); return Math.hypot(a.x - stood.x, a.z - stood.z); }).toBeLessThan(1);
  });

  await test.step('he brings her, with every page of the panel looked at, and sends her out', async () => {
    await his.keyboard.press('F10');
    for (const [tab, name] of [['Level and gear', 'gear'], ['Places', 'places']] as const) { await panel(his).getByRole('button', { name: tab }).click(); if (name === 'places') await expect(panel(his).getByText('A dungeon', { exact: true })).toBeVisible({ timeout: 60_000 }); await snap(his, `m18-${name}`); }
    await panel(his).getByRole('button', { name: 'Players' }).click();
    await press('Bring here');
    await expect.poll(gap).toBeLessThan(5);
    await press('Kick');
    expect(await read(hers, (d) => d.net.connected)).toBe(true);
    await row.getByRole('button', { name: 'Really?' }).click();
    await expect(row).toHaveCount(0);
    await expect(hers.getByText('You have been sent out of the world for now.')).toBeVisible();
    expect(game.said()).toContain(`person do=kick id=${herId}`);
  });
  expect(one.errors).toEqual([]);
  expect(two.errors).toEqual([]);
});
