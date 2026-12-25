import { expect, test, type Page } from '@playwright/test';
import { PEOPLE, LESSONS } from '@frontier/shared';
import { dev, travel, walkTo } from './frontier.ts';
import { join, read } from './helpers.ts';
test('diag', async ({ browser }) => {
  test.setTimeout(600_000);
  const page: Page = await browser.newPage();
  page.on('console', (m) => { if (m.type() !== 'info') console.log('PAGE', m.type(), m.text().slice(0, 200)); });
  await join(page, { classId: 'warrior', name: 'Osric', scene: 'briarvale' });
  await page.waitForFunction(() => window.__GAME_DEBUG__!.zone === 'briarvale' && window.__GAME_DEBUG__!.entities.some((e) => e.meta.who === 'alda'), null, { timeout: 90_000 });
  await dev(page, { k: 'learnAll', rank: 0 });
  await dev(page, { k: 'level', level: Math.max(4, LESSONS.warrior.find((l) => l.rank === 1)!.level) });
  await dev(page, { k: 'coins', amount: 900 });
  const p = PEOPLE.ysolde, front = { x: p.x + Math.sin(p.yaw) * 5, z: p.z + Math.cos(p.yaw) * 5 };
  const say = async (w: string) => console.log(w.padEnd(12), JSON.stringify(await page.evaluate((c) => {
    const d = window.__GAME_DEBUG__!, me = d.player!, y = d.entities.find((e) => e.meta.who === 'ysolde');
    const f = (n: number) => Math.round(n * 100) / 100, D = (a: { x: number; z: number }, b: { x: number; z: number }) => f(Math.hypot(a.x - b.x, a.z - b.z));
    return { t: Math.round(performance.now()), toHer: D(me, c), server: D(me.server, c), she: y ? D(y, c) : null, f: d.interactId, id: y?.id, prompt: !(document.querySelector('.prompt') as HTMLElement).hidden, talk: !(document.querySelector('.win--talk') as HTMLElement).hidden, trainer: !(document.querySelector('.win--trainer') as HTMLElement).hidden, settings: !(document.querySelector('.win--settings') as HTMLElement).hidden, ping: f(d.net.ping) };
  }, { x: p.x, z: p.z })));
  for (let k = 0; k < 6; k++) {
    console.log('round', k);
    await say('before'); await travel(page, front.x, front.z); await say('travelled');
    await walkTo(page, p.x, p.z, 2); await say('walked');
    await page.keyboard.press('KeyF'); await say('pressed');
    await page.waitForTimeout(1500); await say('1.5 s later');
    if (await page.locator('.win--talk').isVisible()) {
      await page.locator('.win--talk').getByRole('button', { name: /teach/i }).click(); await page.waitForTimeout(800); await say('taught');
      if (k === 0) await page.locator('.win--trainer .lesson button').first().click();
      await page.waitForTimeout(800);
      await page.keyboard.press('Escape'); await expect(page.locator('.win--trainer')).toBeHidden(); await say('closed');
    }
  }
});
