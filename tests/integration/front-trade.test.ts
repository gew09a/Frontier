import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { InventoryState, ItemInstance, PersonId } from '@frontier/shared';
import { createBot } from '../bots/client.ts';
import { cleanup, createDatabase, ready, spawnServer, sql, until } from './support.ts';

/** Money and storage of the second world outlive the process, also one that is shot: what has been sold, bought and left with the carter is as it was. */
vi.hoisted(() => { process.env.WORLD = 'frontline'; });
const ENV = { WORLD: '', SECOND_WORLD: '1', START_ZONE: 'sandbox', DEV_COMMANDS: '1' };
// The one who walks here has the land under his feet, as a page has.
beforeAll(async () => { (await import('../../packages/server/src/world/land.ts')).installRealLand(); (await import('@frontier/shared/frontline')).settleFrontline(); });
describe('coins and storage at the portal', () => {
  it('kill -9: purse, goods, bag and storage are as they were', async () => {
    const { PEOPLE, GOODS, itemWorth } = await import('@frontier/shared'), db = await createDatabase('fronttrade'); let token = '', hero = '';
    const join = async () => {
      const s = spawnServer({ DATABASE_URL: db, ...ENV }), { http, api } = await ready(s), door = `${http}/frontline`; await until('the second world to answer', () => fetch(`${door}/api/config`).then((r) => r.status === 200, () => false), 90_000);
      if (!token) { token = (await api.register('fronttrade')).token; hero = ((await (await fetch(`${door}/api/characters`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Orla', classId: 'warrior' }) })).json()) as { character: { id: string } }).character.id; }
      const bot = await createBot({ url: `${door.replace('http', 'ws')}/ws`, token, characterId: hero, joinTimeoutMs: 30_000 }); cleanup(() => bot.close());
      const inv = (): InventoryState => { let now: InventoryState | undefined; for (const m of bot.messages) { if (m.t === 'inv') now = m.inv; else if (m.t === 'welcome' && 'inv' in m) now = (m as { inv: InventoryState }).inv; } return now!; };
      const bank = (): ItemInstance[] | null => { const m = bot.messages.filter((q) => q.t === 'bank').at(-1); return m && m.t === 'bank' ? m.items : null; };
      /** Beside him, and asked for what he is there for. */
      const visit = async (who: string, what: 'trade' | 'bank'): Promise<void> => {
        const d = PEOPLE[who as PersonId]; bot.send({ t: 'dev', cmd: { k: 'teleport', x: d.x + 1, z: d.z } }); let id = 0;
        await until(`${d.name} to be there`, () => { id = [...bot.entities.values()].find((e) => e.n === d.name)?.id ?? 0; return id > 0; }, 20_000);
        await until(`${d.name} to serve`, () => { bot.send({ t: 'service', npc: id, what }); return new Promise<boolean>((r) => { setTimeout(() => { r(what === 'bank' ? bank() !== null : bot.messages.some((m) => m.t === 'shop' && m.npc === id && m.vendor !== null)); }, 400); }); }, 20_000);
      };
      return { s, bot, inv, bank, visit };
    };
    const one = await join(); one.bot.send({ t: 'dev', cmd: { k: 'god', on: true } }); await until('the bag', () => one.inv() !== undefined, 20_000);
    one.bot.send({ t: 'dev', cmd: { k: 'coins', amount: 500 } }); one.bot.send({ t: 'dev', cmd: { k: 'giveItem', base: 'sword', ilvl: 14, rarity: 'uncommon' } }); one.bot.send({ t: 'dev', cmd: { k: 'giveItem', base: 'ring', ilvl: 15, rarity: 'rare' } });
    await until('what he has been given', () => one.inv().coins === 500 && one.inv().bag.some((i) => i.base === 'ring'), 20_000); const sword = one.inv().bag.find((i) => i.base === 'sword')!, ring = one.inv().bag.find((i) => i.base === 'ring')!, had = one.inv().goods.potion!;
    await one.visit('front:quartermaster', 'trade'); one.bot.send({ t: 'trade', action: 'buy', id: 'potion', n: 2 }); one.bot.send({ t: 'trade', action: 'sell', id: sword.uid });
    const coins = 500 - 2 * GOODS.potion!.price + itemWorth(sword); await until('the trade', () => one.inv().coins === coins && one.inv().goods.potion === had + 2, 20_000);
    await one.visit('front:carter', 'bank'); one.bot.send({ t: 'bank', action: 'deposit', uid: ring.uid }); await until('the ring to be with the carter', () => one.bank()?.some((i) => i.uid === ring.uid) ?? false, 20_000);
    await until('it to be written down', async () => (await sql(db, 'select coins::int as coins from frontline.characters'))[0]?.coins === coins && (await sql(db, "select uid from frontline.character_items where location = 'bank'"))[0]?.uid === ring.uid, 20_000);
    const was = one.inv(); one.s.process.kill('SIGKILL'); expect((await one.s.exited).signal).toBe('SIGKILL');
    const two = await join(); await until('the bag again', () => two.inv() !== undefined, 20_000); const now = two.inv();
    expect(now.coins).toBe(coins); expect(now.goods).toEqual(was.goods); expect(now.bag.map((i) => i.uid)).toEqual(was.bag.map((i) => i.uid)); expect(now.bag.some((i) => i.uid === sword.uid || i.uid === ring.uid)).toBe(false);
    await two.visit('front:carter', 'bank'); expect(two.bank()).toEqual([ring]);
    two.bot.send({ t: 'bank', action: 'withdraw', uid: ring.uid }); await until('the ring to be back', () => two.inv().bag.some((i) => i.uid === ring.uid), 20_000);
    expect((await sql(db, 'select count(*)::int as n from frontline.quarantine'))[0]!.n).toBe(0);
  }, 300_000);
});
