import { expect, test } from '@playwright/test';
import type { ServerMsg } from '@frontier/shared';
import { createBot, type Bot } from '../bots/client.ts';
import { join, read, settle, snap, watchErrors, wsUrl } from './helpers.ts';

type Msg<T extends ServerMsg['t']> = Extract<ServerMsg, { t: T }>;
const last = <T extends ServerMsg['t']>(bot: Bot, t: T): Msg<T> | undefined => bot.messages.filter((m): m is Msg<T> => m.t === t).at(-1);

/** One in the browser, one a bot in the same world: what either of them shows on the map, the other one sees there. */
test('a party points at places on the map, and sees each other\'s waypoints', async ({ page, baseURL }) => {
  const errors = watchErrors(page);
  await join(page, { classId: 'warrior', name: 'Rowan', scene: 'briarvale' });
  await page.waitForFunction(() => window.__GAME_DEBUG__!.zone === 'briarvale');
  await settle(page);
  const bot = await createBot({ url: wsUrl(baseURL), name: 'Isolde', classId: 'mage' });
  try {
    bot.send({ t: 'dev', cmd: { k: 'scene', id: 'briarvale' } });
    await bot.waitFor('Briarvale', () => last(bot, 'zone')?.zone === 'briarvale');
    bot.send({ t: 'party', cmd: { k: 'invite', name: 'Rowan' } });
    await page.locator('.asked').getByRole('button', { name: 'Join' }).click();
    await bot.waitFor('the party', () => last(bot, 'party')?.party?.members.length === 2);

    const me = await read(page, (d) => ({ x: d.player!.x, z: d.player!.z })), at = { zone: 'briarvale', x: Math.round(me.x) + 30, z: Math.round(me.z) - 20 } as const;
    await page.keyboard.press('m');
    const sheet = page.locator('.map__sheet--vale'), ping = sheet.locator('.pmark--ping:not([hidden])'), way = sheet.locator('.pmark--way:not([hidden])');
    await expect(sheet.locator('.pmark__note')).toBeVisible();

    await test.step('she shows me something: there it is on both maps, and it goes by itself', async () => {
      bot.send({ t: 'partyMark', cmd: { k: 'ping', ...at } });
      bot.send({ t: 'partyMark', cmd: { k: 'way', ...at, x: at.x + 40 } });
      await expect(ping).toContainText('Isolde');
      await expect(way).toContainText("Isolde's waypoint");
      await expect(page.locator('.mini .pmark--ping:not([hidden])')).toHaveCount(1);
      await snap(page, 'm17-marks');
      await expect(ping).toHaveCount(0, { timeout: 12_000 });
      await expect(way).toHaveCount(1);
    });

    await test.step('I show her something: she hears of the place under my mouse', async () => {
      const box = (await sheet.boundingBox())!, mine = (await sheet.locator('.map__me').boundingBox())!, k = box.width / 640, spot = { x: mine.x + 50 * k, y: mine.y - 35 * k };
      await page.mouse.click(spot.x, spot.y, { button: 'right' });
      await expect(ping).toContainText('Rowan');
      await bot.waitFor('the ping', () => last(bot, 'partyPing') !== undefined);
      const heard = last(bot, 'partyPing')!;
      expect(Math.hypot(heard.x - (me.x + 50), heard.z - (me.z - 35))).toBeLessThan(3);

      const mineNow = () => last(bot, 'party')!.party!.members.find((m) => m.name === 'Rowan')!.way;
      await page.mouse.dblclick(spot.x, spot.y);
      await bot.waitFor('my waypoint', () => mineNow() !== undefined);
      expect(Math.hypot(mineNow()!.x - (me.x + 50), mineNow()!.z - (me.z - 35))).toBeLessThan(3);
      await expect(way).toHaveCount(2);
      await page.waitForTimeout(800);
      await page.mouse.dblclick(spot.x, spot.y);
      await bot.waitFor('it is gone', () => mineNow() === undefined);
      await expect(way).toHaveCount(1);
    });

    await test.step('she leaves, and takes her waypoint with her', async () => {
      bot.send({ t: 'party', cmd: { k: 'leave' } });
      await expect(way).toHaveCount(0);
      await expect(sheet.locator('.pmark__note')).toBeHidden();
    });
  } finally { await bot.close(); }
  expect(errors).toEqual([]);
});
