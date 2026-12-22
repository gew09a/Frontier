import { expect, test } from '@playwright/test';
import { NODES, roadExits } from '@frontier/shared';
import { dev, inFrontier, photographFrom, setNode, travel, viewOf } from './frontier.ts';
import { join, read, snap, watchErrors } from './helpers.ts';

/** What the places look like, always from the same spot, plus the scenes used to get anywhere quickly. */
test('every tier of a town has its own silhouette', async ({ page }) => {
  const errors = watchErrors(page);
  await join(page, { classId: 'ranger', name: 'Viewer', scene: 'player_town' });
  await inFrontier(page);
  await dev(page, { k: 'god', on: true });
  const view = viewOf('millbrook', 58, roadExits.millbrook[0]! + 0.25, 0.1);
  await setNode(page, 'millbrook', { tier: 0 });
  await photographFrom(page, view, 'm4-tier0', true);
  for (const tier of [1, 2, 3, 4] as const) {
    await setNode(page, 'millbrook', { tier });
    await photographFrom(page, view, `m4-tier${tier}`, true);
  }
  await setNode(page, 'millbrook', { tier: 0, ruined: true });
  await photographFrom(page, view, 'm4-ruined', true);
  expect(errors).toEqual([]);
});

test('every stronghold level has its own silhouette', async ({ page }) => {
  const errors = watchErrors(page);
  await join(page, { classId: 'ranger', name: 'Spy', scene: 'ai_stronghold' });
  await inFrontier(page);
  await dev(page, { k: 'god', on: true });
  const view = viewOf('broken_spire', 62, roadExits.broken_spire[0]! + 0.15, 0.1);
  for (const stronghold of [1, 2, 3] as const) {
    await setNode(page, 'broken_spire', { owner: 'ai', stronghold });
    await photographFrom(page, view, `m4-stronghold${stronghold}`, true);
  }
  await setNode(page, 'broken_spire', { owner: 'neutral' });
  await photographFrom(page, view, 'm4-stronghold0', true);
  await photographFrom(page, viewOf('cinder_throne', 78, 0.12, 0.06), 'm4-heartland', true);
  await dev(page, { k: 'resetZone' });
  expect(errors).toEqual([]);
});

test('the scenes put you where they say', async ({ page }) => {
  await join(page, { classId: 'warrior', name: 'Tourist', scene: 'player_town' });
  await inFrontier(page);
  expect(await read(page, (d) => d.node?.tier)).toBeGreaterThanOrEqual(2);
  await page.waitForTimeout(600);
  await snap(page, 'm4-scene-player-town');

  await page.evaluate(() => window.__GAME_DEBUG__!.scene('frontier_skirmish'));
  await expect.poll(() => read(page, (d) => d.entities.some((e) => e.hostile && e.distance < 26 && e.hasView))).toBe(true);
  await page.waitForTimeout(900);
  await snap(page, 'm4-scene-frontier-skirmish');

  await page.evaluate(() => window.__GAME_DEBUG__!.scene('ai_stronghold'));
  const spire = NODES.broken_spire;
  await expect.poll(() => read(page, (d) => ({ x: d.player!.x, z: d.player!.z })).then((p) => Math.hypot(p.x - spire.x, p.z - spire.z))).toBeLessThan(50);
  expect(await read(page, (d) => d.node?.owner)).toBe('ai');
  await page.waitForTimeout(900);
  await snap(page, 'm4-scene-ai-stronghold');

  await page.evaluate(() => window.__GAME_DEBUG__!.scene('combat_sandbox'));
  await expect.poll(() => read(page, (d) => d.zone)).toBe('sandbox');
  expect(await read(page, (d) => ({ node: d.node, world: d.world }))).toEqual({ node: null, world: null });
  await expect.poll(() => read(page, (d) => d.entities.some((e) => e.def === 'champion' && e.hasView))).toBe(true);

  // And back: the map must still be there, although the server never sent it a second time.
  await page.evaluate(() => window.__GAME_DEBUG__!.scene('player_town'));
  await inFrontier(page);
  await expect.poll(() => read(page, (d) => d.node?.id)).toBe('dawnhold');
});

test('walls open up instead of pushing the camera into my back', async ({ page }) => {
  await join(page, { classId: 'warrior', name: 'Lurker', scene: 'player_town' });
  await inFrontier(page);
  await setNode(page, 'dawnhold', { tier: 3 });
  const { x, z } = NODES.dawnhold;
  // Close to the inside of the wall, looking inward: the camera hangs outside, over the ditch.
  const a = roadExits.dawnhold[0]! + 0.45;
  await travel(page, x + Math.sin(a) * 27, z + Math.cos(a) * 27);
  await page.evaluate((yaw) => window.__GAME_DEBUG__!.look(yaw, 0.3), a + Math.PI);
  await page.waitForTimeout(900);
  const c = await read(page, (d) => d.camera);
  expect(c.distance).toBeGreaterThan(8);
  expect(c.blocked).toBeGreaterThan(0.9);
  await snap(page, 'm4-wall-open');
});
