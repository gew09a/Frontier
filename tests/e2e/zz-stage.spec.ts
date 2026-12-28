import { test } from '@playwright/test';
import { join } from './helpers.ts';
test('what does stage wait for', async ({ page }) => {
  test.setTimeout(200_000);
  page.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text().slice(0, 300)); }); page.on('pageerror', (e) => console.log('PAGEERR', String(e).slice(0, 400)));
  await join(page, { classId: 'warrior', name: 'Hale', lag: true });
  await page.evaluate(() => { const d = window.__GAME_DEBUG__!; d.setMove(0, 0); d.dev({ k: 'level', level: 10 }); d.dev({ k: 'resetZone' }); d.dev({ k: 'god', on: false }); d.dev({ k: 'heal' }); d.dev({ k: 'teleport', x: 0, z: 7 }); });
  for (let i = 0; i < 12; i++) { await page.waitForTimeout(2500); console.log(JSON.stringify(await page.evaluate(() => { const d = window.__GAME_DEBUG__!; return { p: d.player && [d.player.x, d.player.z, d.player.level], host: d.entities.filter((e) => e.hostile && e.state !== 'dead').length, noView: d.entities.filter((e) => !e.hasView).map((e) => [e.kind, e.def, Math.round(e.x), Math.round(e.z)]).slice(0, 5), n: d.entities.length }; }))); }
});
