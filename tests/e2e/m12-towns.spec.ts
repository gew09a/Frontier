import { expect, test, type Page } from '@playwright/test';
import { REGION_IDS, contSites } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { join, read, watchErrors } from './helpers.ts';

/**
 * All the towns of the land in one page, one after the other, as somebody meets them who travels. Each for itself was all right once and
 * the sixteen of them together were not: whatever gathers on the way shows only to somebody who does not begin anew in every town.
 */
installRealLand();
const TOWNS = REGION_IDS.map((region) => contSites().find((s) => s.region === region && s.kind === 'town')!).filter((s) => s !== undefined);
/** A town has far more than that round its middle; nothing but the land's own things stays below it. */
const LEAST = 60, WITHIN_M = 90;
const stands = (page: Page): Promise<number> => read(page, (d) => d.stands(90));
/** Put down there, and the cover is gone again. */
async function to(page: Page, x: number, z: number): Promise<void> {
  await page.evaluate(([a, b]) => window.__GAME_DEBUG__!.dev({ k: 'teleport', x: a!, z: b! }), [x, z] as const);
  await expect.poll(() => read(page, (d) => ({ x: d.player!.x, z: d.player!.z })).then((p) => Math.hypot(p.x - x, p.z - z)), { timeout: 60_000 }).toBeLessThan(60);
  await page.waitForFunction(() => !document.querySelector('.cover:not([hidden])'), null, { timeout: 120_000 });
}

test('all sixteen towns stand, one after the other in one page, and one that was founded', async ({ page }) => {
  test.setTimeout(900_000);
  const errors = watchErrors(page), seen: string[] = [];
  expect(TOWNS).toHaveLength(16);
  await join(page, { classId: 'mage', name: 'Wander', scene: 'briarvale' });
  await page.evaluate(() => { const d = window.__GAME_DEBUG__!; d.dev({ k: 'level', level: 50 }); d.dev({ k: 'god', on: true }); d.dev({ k: 'goto', to: 'hollowdown' }); });
  await page.waitForFunction(() => window.__GAME_DEBUG__!.zone === 'continent' && !document.querySelector('.cover:not([hidden])'), null, { timeout: 200_000 });
  for (const t of TOWNS) {
    await to(page, t.x, t.z);
    await expect.poll(() => stands(page), { message: `the town of ${t.region}`, timeout: 90_000 }).toBeGreaterThan(LEAST);
    seen.push(`${t.region} ${await stands(page)}`); expect(errors, `after ${t.region}`).toEqual([]);
  }
  // And one that players have made: the nearest place for it, raised to a town with walls.
  await page.evaluate(() => window.__GAME_DEBUG__!.dev({ k: 'town', do: 'stage', n: 6 })); await page.evaluate(() => window.__GAME_DEBUG__!.dev({ k: 'town', do: 'goto' }));
  await page.waitForFunction(() => (window.__GAME_DEBUG__!.towns.here !== null), null, { timeout: 90_000 }); await page.waitForFunction(() => !document.querySelector('.cover:not([hidden])'), null, { timeout: 120_000 });
  await expect.poll(() => stands(page), { message: 'the founded town', timeout: 90_000 }).toBeGreaterThan(LEAST);
  seen.push(`founded ${await stands(page)}`); console.log(`within ${WITHIN_M} m: ${seen.join(', ')}`);
  expect(errors).toEqual([]);
});
