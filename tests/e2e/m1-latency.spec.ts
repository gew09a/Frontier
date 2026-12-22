import { expect, test } from '@playwright/test';
import { join, read, settle } from './helpers.ts';

/** Same client against the server that adds 120 ms of round trip. */
test.describe('M1 at 120 ms round trip', () => {
  test('steady running stays within 5 cm of the server', async ({ page }) => {
    await join(page, { lag: true });
    await page.waitForFunction(() => window.__GAME_DEBUG__!.net.ping >= 118);

    // Nobody may interfere: a slow that lands mid-run is learned a round trip late, which is a
    // correction of its own (about 40 cm here) and not what "steady" is about.
    await page.evaluate(() => { const d = window.__GAME_DEBUG__!; for (const e of d.entities) if (e.hostile) d.dev({ k: 'kill', id: e.id }); });
    await page.waitForFunction(() => window.__GAME_DEBUG__!.entities.every((e) => !e.hostile || e.state === 'dead'));

    // Laps around the open southern half, turning every half second.
    await page.evaluate(() => {
      let a = 0;
      const turn = () => { a += Math.PI / 4; window.__GAME_DEBUG__!.setMove(Math.sin(a), Math.cos(a)); };
      turn();
      setInterval(turn, 500);
    });
    await page.waitForTimeout(1500);
    await page.evaluate(() => window.__GAME_DEBUG__!.resetNetStats());
    await page.waitForTimeout(8000);
    const net = await read(page, (d) => d.net);
    console.log(`    ping ${net.ping.toFixed(0)} ms, recon avg ${(net.reconError.avg * 100).toFixed(3)} cm, max ${(net.reconError.max * 100).toFixed(3)} cm, corrections ${net.corrections}, interp ${net.interpDelay.toFixed(0)} ms`);
    expect(net.reconError.avg).toBeLessThan(0.05);
    // At this distance some steps are always under way. Right after a slow frame there are fewer for a moment.
    await expect.poll(() => read(page, (d) => d.net.pendingCommands), { intervals: [30] }).toBeGreaterThan(5);
  });

  test('the first step does not wait for the round trip', async ({ page }) => {
    await join(page, { lag: true });
    const ms = await page.evaluate(() => new Promise<{ local: number; server: number }>((done) => {
      const d = window.__GAME_DEBUG__!;
      const z = d.player!.z, sz = d.player!.server.z;
      const t0 = performance.now();
      let local = -1;
      d.setMove(0, -1);
      const watch = () => {
        const now = performance.now() - t0;
        if (local < 0 && d.player!.z < z - 0.001) local = now;
        if (d.player!.server.z < sz - 0.001) { d.setMove(0, 0); done({ local, server: now }); } else requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    }));
    console.log(`    moved locally after ${ms.local.toFixed(0)} ms, server confirmed after ${ms.server.toFixed(0)} ms`);
    expect(ms.local).toBeGreaterThanOrEqual(0);
    expect(ms.server).toBeGreaterThan(115);
    expect(ms.local).toBeLessThan(ms.server);
    await settle(page);
    const p = await read(page, (d) => d.player!);
    expect(Math.hypot(p.x - p.server.x, p.z - p.server.z)).toBeLessThan(0.005);
  });
});
