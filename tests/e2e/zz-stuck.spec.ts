import { test } from '@playwright/test';
import { approach, newPlayer } from './frontier.ts';
import { read } from './helpers.ts';
import { BASE_URL, startPersistentGame, type PersistentGame } from './persistent.ts';
let game: PersistentGame;
test.beforeAll(async () => { game = await startPersistentGame(); });
test.afterAll(async () => { await game?.close(); });
test.use({ baseURL: BASE_URL });
for (let n = 0; n < 6; n++) test(`stuck ${n}`, async ({ page }) => {
  await newPlayer(page, `hester${'abcdef'[n]}.e2e`, `Hester${'abcdef'[n]}`, 'Mage');
  await approach(page, 'elder');
  await page.keyboard.press('KeyF');
  await page.locator('.offer').first().click();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__GAME_DEBUG__!.quests.log.length === 1);
  await page.keyboard.press('Escape');
  const say = async (w: string) => console.log(n, w, JSON.stringify(await page.evaluate(() => { const d = window.__GAME_DEBUG__! as any; return { x: +d.player.x.toFixed(2), z: +d.player.z.toFixed(2), st: d.player.state, active: document.activeElement?.className || document.activeElement?.tagName, wins: [...document.querySelectorAll('.win')].filter((w) => (w as HTMLElement).offsetParent !== null).map((w) => w.className), near: d.entities.filter((e: any) => Math.hypot(e.x - d.player.x, e.z - d.player.z) < 3.2).map((e: any) => `${e.def}${e.name ? ':' + e.name : ''} ${(e.x - d.player.x).toFixed(1)}/${(e.z - d.player.z).toFixed(1)}`) }; })));
  await say('after esc');
  await page.keyboard.down('KeyS');
  for (let i = 0; i < 8; i++) { await page.waitForTimeout(200); await say(`S ${i * 200 + 200}`); }
  await page.keyboard.up('KeyS'); await page.keyboard.down('KeyA');
  for (let i = 0; i < 4; i++) { await page.waitForTimeout(300); await say(`A ${i * 300 + 300}`); }
  await page.keyboard.up('KeyA'); void read;
});
