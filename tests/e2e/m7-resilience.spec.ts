import { expect, test, type Page } from '@playwright/test';
import { NODES } from '@frontier/shared';
import { approach, inFrontier, newPlayer } from './frontier.ts';
import { join, mark, pictureStats, read, settle, since, watchErrors, withEyesOpen } from './helpers.ts';
import { BASE_URL, startPersistentGame, type PersistentGame } from './persistent.ts';

/** What goes wrong on other people's machines. The game carries on, or says clearly why it cannot. */

const cover = (page: Page) => page.locator('.cover:visible');
/** Is the message really on top, or does a name plate or a window lie across it? */
const onTop = (page: Page): Promise<boolean> => page.evaluate(() => {
  const el = [...document.querySelectorAll<HTMLElement>('.cover')].find((e) => !e.hidden)!, b = el.querySelector('strong')!.getBoundingClientRect();
  return el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)) && Number(getComputedStyle(el).zIndex) > 0;
});

/** Walk with the real key and report how far that went. */
async function step(page: Page, key: string, ms = 700): Promise<number> {
  const at = () => read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
  const a = await at();
  await page.keyboard.down(key);
  await page.waitForTimeout(ms);
  // Without a graphics card the first minute of a page can stand still for a second or two; the key stays down until it has gone on.
  for (let i = 0; i < 30; i++) { const c = await at(); if (Math.hypot(c.x - a.x, c.z - a.z) > 1.2) break; await page.waitForTimeout(200); }
  await page.keyboard.up(key);
  await settle(page);
  const b = await at();
  return Math.hypot(b.x - a.x, b.z - a.z);
}

test.describe('M7 when things go wrong', () => {
  test('a browser without WebGL 2 is told so', async ({ page }) => {
    await page.addInitScript(() => {
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
        return kind === 'webgl2' ? null : (real as (...a: unknown[]) => unknown).call(this, kind, ...rest);
      } as typeof real;
    });
    await page.goto('/');
    await expect(cover(page)).toContainText('cannot draw the game');
    await expect(cover(page)).toContainText('WebGL 2');
    await expect(cover(page).getByRole('button', { name: 'Reload the page' })).toBeVisible();
    await page.screenshot({ path: 'tests/e2e/screenshots/m7-no-webgl.png' });
  });

  test('a graphics driver reset: says so, and the picture comes back by itself', async ({ page }) => {
    const errors = watchErrors(page);
    await join(page, { classId: 'warrior' });
    const before = await pictureStats(page, await withEyesOpen(page, () => page.screenshot()));
    await page.evaluate(() => {
      const gl = document.querySelector<HTMLCanvasElement>('#view')!.getContext('webgl2')!;
      const x = gl.getExtension('WEBGL_lose_context')!;
      (window as unknown as { __back: () => void }).__back = () => x.restoreContext();
      x.loseContext();
    });
    await expect(cover(page)).toContainText('graphics driver was reset');
    expect(await onTop(page)).toBe(true);
    // The game goes on without a picture: keys still walk, the server still answers.
    expect(await step(page, 'KeyS')).toBeGreaterThan(1);
    // Nobody waits in front of a dead picture without a way out.
    await expect(cover(page).getByRole('button', { name: 'Reload the page' })).toBeVisible();
    await page.screenshot({ path: 'tests/e2e/screenshots/m7-context-lost.png' });
    await page.evaluate(() => (window as unknown as { __back: () => void }).__back());
    await expect(cover(page)).toHaveCount(0);
    await page.waitForTimeout(1500);
    const after = await pictureStats(page, await withEyesOpen(page, () => page.screenshot({ path: 'tests/e2e/screenshots/m7-context-back.png' })));
    expect(after.colours).toBeGreaterThan(before.colours * 0.5);
    expect(after.spread).toBeGreaterThan(before.spread * 0.6);
    expect(errors.filter((e) => !/context lost/i.test(e))).toEqual([]);
  });

  test('half a minute in another tab: no backlog, no jump, keys still work', async ({ page }) => {
    const errors = watchErrors(page);
    // What a browser does to a hidden tab: no frames at all, and timers once a second.
    await page.addInitScript(() => {
      const w = window as unknown as { __away: (on: boolean) => void };
      const frame = window.requestAnimationFrame.bind(window), timer = window.setTimeout.bind(window);
      let away = false, waiting: FrameRequestCallback[] = [];
      window.requestAnimationFrame = (f) => frame((t) => { if (away) waiting.push(f); else f(t); });
      window.setTimeout = ((f: TimerHandler, ms = 0, ...a: unknown[]) => timer(f, away ? Math.max(1000, ms) : ms, ...a)) as typeof window.setTimeout;
      w.__away = (on) => {
        away = on;
        if (on) window.dispatchEvent(new Event('blur'));
        else { const list = waiting; waiting = []; for (const f of list) window.requestAnimationFrame(f); }
      };
    });
    await join(page, { classId: 'ranger' });
    // The world does not wait, and whoever is away may well be found by a raider. Not the point here.
    await page.evaluate(() => window.__GAME_DEBUG__!.dev({ k: 'god', on: true }));
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(400);
    await page.evaluate(() => (window as unknown as { __away: (on: boolean) => void }).__away(true));
    await page.keyboard.up('KeyW');
    await page.waitForTimeout(1000);
    const left = await read(page, (d) => ({ x: d.player!.server.x, z: d.player!.server.z }));
    await page.waitForTimeout(30_000);
    const t = await mark(page);
    await page.evaluate(() => (window as unknown as { __away: (on: boolean) => void }).__away(false));
    await page.waitForTimeout(1500);
    const back = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z, connected: d.net.connected, pending: d.net.pendingCommands }));
    expect(back.connected).toBe(true);
    // The key was let go of when the tab went away, so I am where I was.
    expect(Math.hypot(back.x - left.x, back.z - left.z)).toBeLessThan(1);
    expect(back.pending).toBeLessThan(90);
    // Half a minute of swings and hits must not all play at once.
    expect((await since(page, t)).filter((e) => !e.ev.e.startsWith('local:')).length).toBeLessThan(60);
    await page.evaluate(() => window.__GAME_DEBUG__!.resetNetStats());
    expect(await step(page, 'KeyS')).toBeGreaterThan(1);
    expect((await read(page, (d) => d.net.reconError)).max).toBeLessThan(0.05);
    expect(errors).toEqual([]);
  });

  test('the window changes size', async ({ page }) => {
    await join(page, { classId: 'mage' });
    for (const size of [{ width: 900, height: 600 }, { width: 1900, height: 960 }, { width: 1280, height: 720 }]) {
      await page.setViewportSize(size);
      await expect.poll(() => page.evaluate(() => {
        const c = document.querySelector<HTMLCanvasElement>('#view')!, r = window.__GAME_DEBUG__!.pixelRatio;
        return Math.abs(c.clientWidth - innerWidth) + Math.abs(c.clientHeight - innerHeight) < 1 && Math.abs(c.width - innerWidth * r) <= 1 && Math.abs(c.height - innerHeight * r) <= 1;
      }), { message: `the picture fills ${size.width}x${size.height}` }).toBe(true);
      const outside = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.hb__slot, .hud button')].filter((e) => {
        const b = e.getBoundingClientRect();
        return b.width > 0 && getComputedStyle(e).visibility !== 'hidden' && (b.left < -1 || b.top < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1);
      }).map((e) => e.className));
      expect(outside, `controls outside ${size.width}x${size.height}`).toEqual([]);
    }
  });
});

test.describe('M7 the server is restarted', () => {
  let game: PersistentGame;
  test.beforeAll(async () => { game = await startPersistentGame(); });
  test.afterAll(async () => { await game?.close(); });
  test.use({ baseURL: BASE_URL });

  test('an update in the middle of the evening: the player waits, and is back where they were', { tag: '@smoke' }, async ({ page }) => {
    await newPlayer(page, 'hester.e2e', 'Hester', 'Mage');
    await approach(page, 'elder');
    await page.keyboard.press('KeyF');
    await page.locator('.offer').first().click();
    await page.keyboard.press('Enter');
    await expect.poll(() => read(page, (d) => d.quests.log.length)).toBe(1);
    await page.keyboard.press('Escape');
    const keep = () => read(page, (d) => ({ x: d.player!.x, z: d.player!.z, level: d.player!.level, quests: d.quests.log.map((q) => q.def.id), gear: d.inventory!.gear.mainhand?.uid }));
    // Backwards, the way he came: to the side the waystone can stand in the way.
    expect(await step(page, 'KeyS')).toBeGreaterThan(1);
    const before = await keep();

    await game.stopServer();
    await expect(cover(page)).toContainText('Connection lost');
    expect(await onTop(page)).toBe(true);
    // Keys pressed now are not saved up for later.
    await page.keyboard.press('KeyW');
    await page.keyboard.press('Digit1');
    await page.waitForTimeout(6000);
    await expect(cover(page)).toContainText('Still trying');
    await page.screenshot({ path: 'tests/e2e/screenshots/m7-restart.png' });
    await game.startServer();
    await expect(cover(page)).toHaveCount(0);
    await inFrontier(page);

    // The log comes with the first step after the welcome, not with it.
    await expect.poll(async () => (await keep()).quests, { timeout: 15_000 }).toEqual(before.quests);
    const after = await keep();
    expect(Math.hypot(after.x - before.x, after.z - before.z), 'metres from where I was').toBeLessThan(1);
    expect({ ...after, x: 0, z: 0 }).toEqual({ ...before, x: 0, z: 0 });
    expect(Math.hypot(after.x - NODES.dawnhold.x, after.z - NODES.dawnhold.z)).toBeLessThan(NODES.dawnhold.influence);
    expect(await step(page, 'KeyD')).toBeGreaterThan(1);
    await expect(page.locator('.hud')).toHaveCount(1);
  });
});
