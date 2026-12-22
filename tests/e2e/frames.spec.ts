import { cpus, loadavg } from 'node:os';
import { expect, test } from '@playwright/test';
import type { SceneId } from '@frontier/shared';
import { drawnFps, join, read } from './helpers.ts';

/**
 * How fast is it here? Not a check but a measurement, so it only runs when asked for:
 *
 *   E2E_FRAMES=1 npx playwright test frames          (E2E_GPU=1 as well for a real graphics card)
 *
 * Every frame counted has been drawn. The first line says by what: a software renderer on a busy
 * two-core machine is one to two orders of magnitude slower than any graphics card.
 */
test.skip(process.env.E2E_FRAMES !== '1', 'a measurement: E2E_FRAMES=1');

const SCENES: readonly [SceneId, string][] = [
  ['combat_sandbox', 'Proving Field'], ['player_town', 'inside Dawnhold'], ['frontier_skirmish', 'skirmish in the open'], ['ai_stronghold', 'before a stronghold'], ['active_siege', 'siege'],
];
/** `auto` is what players get: it lowers the resolution step by step while pictures come too slowly. */
const SETTINGS = ['auto', 'high', 'low'] as const;

test('frames per second, scene by scene', async ({ page }) => {
  test.setTimeout(900_000);
  await join(page, { quality: 'high', classId: 'warrior', name: 'Gauge' });
  await page.evaluate(() => window.__GAME_DEBUG__!.dev({ k: 'god', on: true }));
  const { card } = await drawnFps(page, 500);
  console.log(`\nDRAWN frames per second in a 1280x720 window, by ${card}\n${/swiftshader|llvmpipe/i.test(card) ? 'SOFTWARE rendering, no graphics card, ' : ''}${cpus().length} cores (${cpus()[0]!.model}), load average ${loadavg()[0]!.toFixed(1)}`);
  for (const [id, name] of SCENES) {
    await page.evaluate((s) => window.__GAME_DEBUG__!.scene(s), id);
    await expect.poll(() => read(page, (d) => d.zone)).toBe(id === 'combat_sandbox' ? 'sandbox' : 'frontier');
    const cells: string[] = [];
    for (const q of SETTINGS) {
      await page.evaluate((v) => window.__GAME_DEBUG__!.quality(v), q);
      // Shaders for a new setting, and time for `auto` to find its resolution.
      await drawnFps(page, q === 'auto' ? 15_000 : 4000);
      const r = await drawnFps(page, 10_000), d = await read(page, (g) => ({ ratio: g.pixelRatio, draws: g.drawCalls, tris: g.triangles }));
      cells.push(`${q} ${r.fps.toFixed(1)} fps (${Math.round(1280 * d.ratio)}x${Math.round(720 * d.ratio)}, ${d.draws} draws, ${(d.tris / 1000).toFixed(0)}k tris)`);
    }
    console.log(`${name.padEnd(21)} ${cells.join('   ')}`);
  }
  console.log(`load average at the end ${loadavg()[0]!.toFixed(1)}\n`);
});
