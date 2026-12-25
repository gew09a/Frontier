# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: m12-towns.spec.ts >> all sixteen towns stand, one after the other in one page, and one that was founded
- Location: tests/e2e/m12-towns.spec.ts:20:1

# Error details

```
Error: expect(received).toHaveLength(expected)

Expected length: 16
Received length: 1
Received array:  [{"id": "hollowdown_town", "kind": "town", "r": 60, "region": "hollowdown", "x": -2200, "yaw": 0, "z": 1300}]
```

# Test source

```ts
  1  | import { expect, test, type Page } from '@playwright/test';
  2  | import { REGION_IDS, contSites } from '@frontier/shared';
  3  | import { join, read, watchErrors } from './helpers.ts';
  4  | 
  5  | /**
  6  |  * All the towns of the land in one page, one after the other, as somebody meets them who travels. Each for itself was all right once and
  7  |  * the sixteen of them together were not: whatever gathers on the way shows only to somebody who does not begin anew in every town.
  8  |  */
  9  | const TOWNS = REGION_IDS.map((region) => contSites().find((s) => s.region === region && s.kind === 'town')!).filter((s) => s !== undefined);
  10 | /** A town has far more than that round its middle; nothing but the land's own things stays below it. */
  11 | const LEAST = 60, WITHIN_M = 90;
  12 | const stands = (page: Page): Promise<number> => read(page, (d) => d.stands(90));
  13 | /** Put down there, and the cover is gone again. */
  14 | async function to(page: Page, x: number, z: number): Promise<void> {
  15 |   await page.evaluate(([a, b]) => window.__GAME_DEBUG__!.dev({ k: 'teleport', x: a!, z: b! }), [x, z] as const);
  16 |   await expect.poll(() => read(page, (d) => ({ x: d.player!.x, z: d.player!.z })).then((p) => Math.hypot(p.x - x, p.z - z)), { timeout: 60_000 }).toBeLessThan(60);
  17 |   await page.waitForFunction(() => !document.querySelector('.cover:not([hidden])'), null, { timeout: 120_000 });
  18 | }
  19 | 
  20 | test('all sixteen towns stand, one after the other in one page, and one that was founded', async ({ page }) => {
  21 |   test.setTimeout(900_000);
  22 |   const errors = watchErrors(page), seen: string[] = [];
> 23 |   expect(TOWNS).toHaveLength(16);
     |                 ^ Error: expect(received).toHaveLength(expected)
  24 |   await join(page, { classId: 'mage', name: 'Wander', scene: 'briarvale' });
  25 |   await page.evaluate(() => { const d = window.__GAME_DEBUG__!; d.dev({ k: 'level', level: 50 }); d.dev({ k: 'god', on: true }); d.dev({ k: 'goto', to: 'hollowdown' }); });
  26 |   await page.waitForFunction(() => window.__GAME_DEBUG__!.zone === 'continent' && !document.querySelector('.cover:not([hidden])'), null, { timeout: 200_000 });
  27 |   for (const t of TOWNS) {
  28 |     await to(page, t.x, t.z);
  29 |     await expect.poll(() => stands(page), { message: `the town of ${t.region}`, timeout: 90_000 }).toBeGreaterThan(LEAST);
  30 |     seen.push(`${t.region} ${await stands(page)}`); expect(errors, `after ${t.region}`).toEqual([]);
  31 |   }
  32 |   // And one that players have made: the nearest place for it, raised to a town with walls.
  33 |   await page.evaluate(() => window.__GAME_DEBUG__!.dev({ k: 'town', do: 'stage', n: 6 })); await page.evaluate(() => window.__GAME_DEBUG__!.dev({ k: 'town', do: 'goto' }));
  34 |   await page.waitForFunction(() => (window.__GAME_DEBUG__!.towns.here !== null), null, { timeout: 90_000 }); await page.waitForFunction(() => !document.querySelector('.cover:not([hidden])'), null, { timeout: 120_000 });
  35 |   await expect.poll(() => stands(page), { message: 'the founded town', timeout: 90_000 }).toBeGreaterThan(LEAST);
  36 |   seen.push(`founded ${await stands(page)}`); console.log(`within ${WITHIN_M} m: ${seen.join(', ')}`);
  37 |   expect(errors).toEqual([]);
  38 | });
  39 | 
```