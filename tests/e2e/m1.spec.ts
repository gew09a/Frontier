import { expect, test } from '@playwright/test';
import { PLAYER_SPEED } from '@frontier/shared';
import { createBot } from '../bots/client.ts';
import { analysePaths, join, pictureStats, read, recordPaths, settle, watchErrors, withEyesOpen } from './helpers.ts';

const SHOTS = 'tests/e2e/screenshots';

test.describe('M1 sandbox', () => {
  test('entry screen leads into the world', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/?q=high');
    await expect(page.getByRole('heading', { name: 'Frontier' })).toBeVisible();
    await expect(page.getByRole('radio')).toHaveCount(3);
    await page.getByText('Mage', { exact: true }).click();
    await page.waitForTimeout(1500);
    await withEyesOpen(page, () => page.screenshot({ path: `${SHOTS}/m1-entry.png` }));

    await page.getByLabel('Name').fill('7');
    await page.keyboard.press('Enter');
    await expect(page.locator('.entry__message')).toContainText('2 to 16 letters');
    await page.getByLabel('Name').fill('Isolde');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__GAME_DEBUG__?.ready, null, { timeout: 60_000 });
    expect(await read(page, (d) => [d.player!.name, d.player!.classId])).toEqual(['Isolde', 'mage']);
    await expect(page.getByRole('heading', { name: 'Frontier' })).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('the field renders with all four archetypes', async ({ page }) => {
    const errors = watchErrors(page);
    await join(page, { quality: 'high', name: 'Rowan', classId: 'warrior' });
    await page.waitForTimeout(2500);
    const png = await withEyesOpen(page, () => page.screenshot({ path: `${SHOTS}/m1-world.png` }));
    const pic = await pictureStats(page, png);
    expect(pic.colours).toBeGreaterThan(60);
    expect(pic.spread).toBeGreaterThan(80);
    const d = await read(page, (g) => ({ draws: g.drawCalls, tris: g.triangles, defs: [...new Set(g.entities.filter((e) => e.hostile).map((e) => e.def))].sort(), node: g.node, siege: g.siege, fps: g.fps }));
    expect(d.draws).toBeGreaterThan(0);
    expect(d.tris).toBeGreaterThan(1000);
    expect(d.defs).toEqual(['brute', 'champion', 'cultist', 'skirmisher']);
    expect(d).toMatchObject({ node: null, siege: null });
    expect(d.fps).toBeGreaterThan(0);

    await page.keyboard.press('Tab');
    await expect.poll(() => read(page, (g) => g.target?.hostile ?? false)).toBe(true);
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(700);
    await withEyesOpen(page, () => page.screenshot({ path: `${SHOTS}/m1-target.png` }));
    await page.keyboard.up('KeyW');
    expect(errors).toEqual([]);
  });

  test('W moves the character within two frames of the key press', async ({ page }) => {
    await join(page);
    await page.evaluate(() => {
      const w = window as unknown as { probe: { z0: number; frames: number; moved: number } };
      const d = window.__GAME_DEBUG__!;
      addEventListener('keydown', (e) => {
        if (e.code !== 'KeyW' || w.probe) return;
        w.probe = { z0: d.player!.z, frames: 0, moved: -1 };
        const watch = () => {
          w.probe.frames++;
          if (d.player!.z !== w.probe.z0) w.probe.moved = w.probe.frames; else requestAnimationFrame(watch);
        };
        requestAnimationFrame(watch);
      }, true);
    });
    await page.keyboard.down('KeyW');
    await expect.poll(() => page.evaluate(() => (window as unknown as { probe?: { moved: number } }).probe?.moved ?? -1)).toBeGreaterThan(0);
    const frames = await page.evaluate(() => (window as unknown as { probe: { moved: number } }).probe.moved);
    expect(frames).toBeLessThanOrEqual(2);
    await page.keyboard.up('KeyW');
  });

  test('runs where the camera looks and ends up exactly where the server says', async ({ page }) => {
    await join(page);
    const from = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(900);
    await page.keyboard.up('KeyW');
    await page.keyboard.down('KeyD');
    await page.waitForTimeout(500);
    await page.keyboard.up('KeyD');
    await settle(page);
    const at = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z, server: d.player!.server, recon: d.net.reconError }));
    // The spawn looks north (-z): W goes north, D goes east (+x).
    expect(at.z).toBeLessThan(from.z - 2);
    expect(at.x).toBeGreaterThan(from.x + 0.8);
    expect(Math.hypot(at.x - at.server.x, at.z - at.server.z)).toBeLessThan(0.005);
  });

  test('left-drag orbits, right-drag steers, arrow keys turn', async ({ page }) => {
    await join(page);
    const look = () => read(page, (d) => ({ cam: d.camera.yaw, body: d.player!.yaw }));
    const drag = async (button: 'left' | 'right') => {
      await page.mouse.move(640, 300);
      await page.mouse.down({ button });
      await page.mouse.move(760, 320, { steps: 6 });
      await page.waitForTimeout(600);
      const seen = await look();
      await page.mouse.up({ button });
      return seen;
    };
    const a = await look();
    const left = await drag('left');
    expect(Math.abs(left.cam - a.cam)).toBeGreaterThan(0.2);
    expect(left.body).toBeCloseTo(a.body, 3);
    const right = await drag('right');
    expect(Math.abs(right.cam - left.cam)).toBeGreaterThan(0.2);
    expect(Math.abs(Math.atan2(Math.sin(right.body - right.cam), Math.cos(right.body - right.cam)))).toBeLessThan(0.05);
    const before = await look();
    await page.keyboard.down('Shift');
    await page.keyboard.down('ArrowLeft');
    await page.waitForTimeout(500);
    await page.keyboard.up('ArrowLeft');
    await page.keyboard.up('Shift');
    expect((await look()).cam).toBeGreaterThan(before.cam + 0.3);
    // On the run, the left button looks around and nothing else: same heading, straight on.
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(400);
    const running = await look();
    const aside = await drag('left');
    expect(Math.abs(aside.cam - running.cam)).toBeGreaterThan(0.2);
    expect(Math.abs(Math.atan2(Math.sin(aside.body - running.body), Math.cos(aside.body - running.body)))).toBeLessThan(0.02);
    // Let go, and the camera comes back behind.
    await expect.poll(async () => { const l = await look(); return Math.abs(Math.atan2(Math.sin(l.cam - l.body), Math.cos(l.cam - l.body))); }).toBeLessThan(0.05);
    await page.keyboard.up('KeyW');
    // Without Shift the same key walks, like A.
    const at = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
    await page.keyboard.down('ArrowUp');
    await page.waitForTimeout(600);
    await page.keyboard.up('ArrowUp');
    const now = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z }));
    expect(Math.hypot(now.x - at.x, now.z - at.z)).toBeGreaterThan(1);
  });

  test('losing focus releases every key', async ({ page }) => {
    await join(page);
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(300);
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await settle(page);
    await page.keyboard.up('KeyW');
  });

  for (const ms of [300, 700, 1300]) {
    test(`a ${ms} ms freeze in the middle of a run does not rubber-band`, async ({ page }) => {
      await join(page);
      await page.evaluate(() => {
        let a = 0;
        setInterval(() => { a += 0.35; window.__GAME_DEBUG__!.setMove(Math.sin(a), Math.cos(a)); }, 100);
      });
      await page.waitForTimeout(800);
      await page.evaluate((freeze) => {
        window.__GAME_DEBUG__!.resetNetStats();
        const t = performance.now();
        while (performance.now() - t < freeze) { /* hold the main thread */ }
      }, ms);
      await page.waitForTimeout(2500);
      const net = await read(page, (d) => d.net);
      console.log(`    freeze ${ms} ms: recon max ${(net.reconError.max * 100).toFixed(2)} cm, corrections ${net.corrections}`);
      expect(net.reconError.max).toBeLessThan(0.05);
    });
  }

  test('Space jumps and lands', async ({ page }) => {
    await join(page);
    await page.keyboard.press('Space');
    await expect.poll(() => read(page, (d) => d.events.map((e) => e.ev.e).filter((e) => e === 'local:jump' || e === 'local:land'))).toEqual(['local:jump', 'local:land']);
    await settle(page);
    expect((await read(page, (d) => d.net.reconError)).max).toBeLessThan(0.05);
  });

  test('enemies roam and never step backwards', async ({ page }) => {
    await join(page);
    const paths = await recordPaths(page, 'enemy', 14_000);
    const report = analysePaths(paths);
    console.log('    roaming:', JSON.stringify(report));
    expect(report.moved).toBeGreaterThanOrEqual(3);
    expect(report.reversals).toBe(0);
    expect(report.tooFast).toBe(0);

    // Would we have noticed? A walker with one 15 cm snap-back and one 1 m skip.
    const along = [0, 0.1, 0.2, 0.05, 0.3, 1.3].map((x, i) => ({ t: i * 33, x, z: 0, delay: 0 }));
    const marked = analysePaths([{ def: 'skirmisher', p: along }]);
    expect(marked.reversals).toBe(1);
    expect(marked.tooFast).toBe(1);
  });

  test('another player at full sprint is drawn smoothly, and leaves cleanly', async ({ page, baseURL }) => {
    await join(page);
    const bot = await createBot({ url: `${baseURL!.replace('http', 'ws')}/ws`, name: 'Sprinter', classId: 'warrior' });
    try {
      await expect.poll(() => read(page, (d) => d.entities.some((e) => e.name === 'Sprinter' && e.hasView))).toBe(true);
      let a = 0;
      const TURN = 0.12;
      const steer = setInterval(() => { a += TURN; bot.input.mx = Math.sin(a); bot.input.mz = Math.cos(a); bot.input.yaw = a; }, 50);
      await page.waitForTimeout(800);
      const paths = await recordPaths(page, 'player', 6000);
      clearInterval(steer);
      const report = analysePaths(paths);
      const { p } = paths[0]!;
      let metres = 0;
      for (let i = 1; i < p.length; i++) {
        // They run in a circle, and few pictures a second cut its corners.
        const half = (TURN * (p[i]!.t - p[i - 1]!.t)) / 50 / 2;
        metres += Math.hypot(p[i]!.x - p[i - 1]!.x, p[i]!.z - p[i - 1]!.z) * (half < 1 ? half / Math.sin(half) : 1);
      }
      // Against the clock they are drawn by: how far that one is behind changes with the line and the machine.
      const first = p[0]!, last = p[p.length - 1]!;
      const speed = (metres * 1000) / (last.t - last.delay - (first.t - first.delay));
      console.log(`    remote sprint: ${JSON.stringify(report)}, drawn at ${speed.toFixed(2)} m/s`);
      expect(report).toMatchObject({ moved: 1, reversals: 0, tooFast: 0 });
      expect(speed).toBeGreaterThan(PLAYER_SPEED * 0.92);
      expect(speed).toBeLessThan(PLAYER_SPEED * 1.08);
    } finally { await bot.close(); }
    await expect.poll(() => read(page, (d) => d.entities.some((e) => e.name === 'Sprinter'))).toBe(false);
  });

  test('Tab, click and Escape control the target', async ({ page }) => {
    await join(page);
    await page.keyboard.press('Tab');
    await expect.poll(() => read(page, (d) => d.target?.hostile ?? false)).toBe(true);
    const first = await read(page, (d) => d.target!.id);
    await page.keyboard.press('Tab');
    await expect.poll(() => read(page, (d) => d.target!.id)).not.toBe(first);
    await page.keyboard.press('Shift+Tab');
    await expect.poll(() => read(page, (d) => d.target!.id)).toBe(first);
    await page.keyboard.press('Escape');
    await expect.poll(() => read(page, (d) => d.target)).toBeNull();

    // The champion hardly wanders, so it is still there when the click arrives.
    const id = await read(page, (d) => d.entities.find((e) => e.def === 'champion')!.id);
    const at = (await page.evaluate((i) => window.__GAME_DEBUG__!.screenPos(i), id))!;
    await page.mouse.click(at.x, at.y);
    await expect.poll(() => read(page, (d) => d.target?.id ?? null)).toBe(id);
    await page.keyboard.press('F1');
    await expect.poll(() => read(page, (d) => d.target?.id === d.player!.id)).toBe(true);
  });

  test('an ability answers inside the key event, not after the server', async ({ page }) => {
    await join(page, { classId: 'ranger' });
    const r = await page.evaluate(() => {
      const d = window.__GAME_DEBUG__!;
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit1', bubbles: true }));
      return { events: d.events.map((e) => e.ev.e), gcd: d.gcdRemaining };
    });
    expect(r.events).toContain('local:cast');
    expect(r.gcd).toBeGreaterThan(900);
  });
});
