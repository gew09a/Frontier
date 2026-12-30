import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { JOBS } from '@frontier/shared/frontline';
import { approach, dev, walkTo } from './frontier.ts';
import { read, snap, watchErrors, withEyesOpen } from './helpers.ts';
import { BASE_URL, startPersistentGame, type PersistentGame } from './persistent.ts';

/** Cages, fires, somebody on the road, a spot that is held and tracks, as somebody sees them who plays: F, the bar, the tracker, the arrow. */
const PASSWORD: string = randomUUID();
let game: PersistentGame;
test.beforeAll(async () => { game = await startPersistentGame({ SECOND_WORLD: '1', START_ZONE: 'briarvale' }); });
test.afterAll(async () => { await game?.close(); });
test.use({ baseURL: BASE_URL });

const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true });
const real = (errors: string[]) => errors.filter((e) => !/Failed to load resource|WebSocket connection to/.test(e));
const parts = (page: Page, quest: string): Promise<readonly number[] | null> => page.evaluate((id) => window.__GAME_DEBUG__!.vale.log.find((t) => t.id === `tale:shore:${id}`)?.parts ?? null, quest);
/** With the quest, before the first thing of the job. */
async function before(page: Page, job: string, name: string): Promise<void> {
  await dev(page, { k: 'front', do: 'job', n: JOBS.findIndex((j) => j.id === job) + 1 });
  await page.waitForFunction((n) => window.__GAME_DEBUG__?.entities.some((e) => e.name.includes(n) && e.state !== 'dead' && e.distance < 9), name, { timeout: 60_000 });
  await page.waitForTimeout(3000);
}
/** A picture of this very moment; `snap` takes seconds, as it changes the quality first. */
const shot = (page: Page, name: string): Promise<unknown> => withEyesOpen(page, () => page.screenshot({ path: `tests/e2e/screenshots/${name}.png` }));
const sign = (page: Page, quest: string): Promise<void> => expect(page.locator('.sign--event', { hasText: quest })).toBeVisible({ timeout: 20_000 });
async function clear(page: Page): Promise<void> {
  for (const id of await read(page, (d) => d.entities.filter((e) => e.kind === 'enemy' && e.state !== 'dead' && e.distance < 45).map((e) => e.id))) await dev(page, { k: 'kill', id });
  await page.waitForTimeout(600);
}
const near = (page: Page, name: string): Promise<{ id: number; def: string; x: number; z: number; name: string } | null> => page.evaluate((n) => { const e = window.__GAME_DEBUG__!.entities.find((x) => x.name.includes(n) && x.state !== 'dead'); return e ? { id: e.id, def: e.def, x: e.x, z: e.z, name: e.name } : null; }, name);
/** Up to it, and F. */
async function use(page: Page, name: string): Promise<void> {
  await expect.poll(() => near(page, name), { timeout: 60_000, message: `a ${name}` }).not.toBeNull();
  await approach(page, (await near(page, name))!.def, name); await page.keyboard.press('KeyF');
}

const foesNear = (page: Page) => (): Promise<number> => read(page, (d) => d.entities.filter((e) => e.kind === 'enemy' && e.state !== 'dead' && e.distance < 30).length);

test('people let out, ladders burnt, a family walked home, a grave light held, tracks followed', async ({ page }) => {
  test.setTimeout(900_000);
  const errors = watchErrors(page);
  await expect.poll(async () => (await fetch(`${BASE_URL}/frontline/api/config`).catch(() => null))?.ok ?? false, { timeout: 90_000 }).toBe(true);
  await page.goto('/?q=low');
  await page.getByRole('radio', { name: /^The Crossing/ }).click();
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Username').fill('jobs.e2e');
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
  await page.keyboard.press('Enter');
  await expect(heading(page, 'New character')).toBeVisible();
  await page.locator('.class-card', { hasText: 'Warrior' }).click();
  await page.getByLabel('Name').fill('Wren');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: /^Play/ }).click();
  await page.waitForFunction(() => window.__GAME_DEBUG__?.ready && window.__GAME_DEBUG__.net.connected, null, { timeout: 180_000 });
  await dev(page, { k: 'god', on: true });

  await before(page, 'mill_hands', 'Cage'); await clear(page);
  await use(page, 'Cage'); await shot(page, 'jobs-cage');
  await expect.poll(() => parts(page, 'mill_hands'), { timeout: 20_000 }).toEqual([1]);
  await snap(page, 'jobs-freed');

  await before(page, 'ladders', 'Siege Ladders'); await clear(page);
  await use(page, 'Siege Ladders'); await shot(page, 'jobs-torch');
  await expect.poll(() => parts(page, 'ladders'), { timeout: 20_000 }).toEqual([1]);
  await page.waitForTimeout(3000); await snap(page, 'jobs-fire');

  // A trail: read the first tracks, and the arrow goes on to the next.
  await before(page, 'horse', 'Tracks'); await clear(page);
  await use(page, 'Tracks');
  await expect.poll(async () => (await parts(page, 'horse'))?.[0], { timeout: 20_000 }).toBe(1);
  await snap(page, 'jobs-tracks');

  // Somebody on the road: he sets out when he is asked, walks, and is set upon.
  await before(page, 'refugees', 'Marta Hale');
  await use(page, 'Marta Hale');
  await sign(page, 'Refugees on the North Road');
  const from = (await near(page, 'Marta Hale'))!;
  await expect.poll(async () => { const now = await near(page, 'Marta Hale'); return now ? Math.hypot(now.x - from.x, now.z - from.z) : 0; }, { timeout: 60_000 }).toBeGreaterThan(8);
  await shot(page, 'jobs-walk');
  const beside = async (): Promise<void> => { const m = await near(page, 'Marta Hale'); if (m) await walkTo(page, m.x + 1.5, m.z + 1.5, 3).catch(() => undefined); };
  const foes = (): Promise<number> => read(page, (d) => d.entities.filter((e) => e.kind === 'enemy' && e.state !== 'dead' && e.name.startsWith('Vhar') && e.distance < 40).length);
  for (let i = 0; i < 40 && (await foes()) === 0; i++) { await beside(); await page.waitForTimeout(1000); }
  expect(await foes()).toBeGreaterThan(0);
  await page.waitForTimeout(2500); await shot(page, 'jobs-raid');
  await page.keyboard.press('KeyM'); await page.waitForTimeout(1500); await shot(page, 'jobs-map'); await page.keyboard.press('KeyM');
  for (let i = 0; i < 150 && (await parts(page, 'refugees'))?.[0] === 0; i++) { await clear(page); await beside(); await page.waitForTimeout(1500); }
  expect(await parts(page, 'refugees')).toEqual([1]);

  await before(page, 'blessing', 'Grave Light'); await clear(page);
  await use(page, 'Grave Light'); await sign(page, 'Bless the Burial Ground');
  await expect.poll(foesNear(page), { timeout: 60_000 }).toBeGreaterThan(0);
  await page.waitForTimeout(2500); await shot(page, 'jobs-hold');
  await expect(page.locator('.sign--event', { hasText: 'Wave' })).toBeVisible();
  expect(real(errors)).toEqual([]);
});
