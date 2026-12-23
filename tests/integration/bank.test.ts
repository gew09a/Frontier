import { randomUUID } from 'node:crypto';
import { BANK_SIZE, rollItem, type ItemInstance } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import type { PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import { enter, open, type Rig } from './rig.ts';
import { createDatabase, createProxy, sleep, sql } from './support.ts';

/** The bank in the database: the same promises as for the bag, and nothing is ever in both. */
let db: string;
beforeAll(async () => { db = await createDatabase('bank'); });

const item = (): ItemInstance => rollItem('charm', 3, 'rare', Math.random, randomUUID());
const rows = async (url: string, id: string): Promise<string[]> => (await sql(url, 'select uid, location, bag_pos from character_items where character_id = $1 order by location, bag_pos', [id])).map((r) => `${r.location} ${r.bag_pos} ${r.uid}`);
const should = (p: PlayerEntity): string[] => [...p.inv.bag.map((i, n) => `bag ${n} ${i.uid}`), ...p.bank.map((i, n) => `bank ${n} ${i.uid}`)];
/** What the simulation does: both lists are replaced in one tick. */
function move(p: PlayerEntity, to: 'bank' | 'bag', n: number): void {
  const from = to === 'bank' ? p.inv.bag : p.bank, moved = from[n];
  if (!moved || (to === 'bank' && p.bank.length >= BANK_SIZE)) return;
  const left = from.filter((i) => i !== moved);
  if (to === 'bank') { p.inv = { ...p.inv, bag: left }; p.bank = [...p.bank, moved]; } else { p.bank = left; p.inv = { ...p.inv, bag: [...p.inv.bag, moved] }; }
}
const stored = async (r: Rig, p: PlayerEntity): Promise<void> => { r.p.saver.afterTick(); await r.p.saver.settled(p.characterId!); };

describe('the bank', () => {
  it('keeps things in order, across logins, and holds as many as it should', async () => {
    let r = await open(db);
    const { player, account } = await enter(r.p, db), id = player.characterId!;
    expect(player.bank).toEqual([]);
    player.inv = { ...player.inv, bag: Array.from({ length: 5 }, item) };
    for (const n of [1, 3, 0]) { move(player, 'bank', n); await stored(r, player); expect(await rows(db, id)).toEqual(should(player)); }
    move(player, 'bag', 1);
    player.bank = [...player.bank, ...Array.from({ length: BANK_SIZE - 2 }, item)];
    await stored(r, player);
    expect(player.bank).toHaveLength(BANK_SIZE);
    const [bank, bag] = [player.bank, player.inv.bag];
    await r.close();
    r = await open(db);
    const back = (await enter(r.p, db, id, account)).player;
    expect(back.bank).toEqual(bank);
    expect(back.inv.bag).toEqual(bag);
    // One more than there are places is a defect of the game, and the database says no.
    await expect(sql(db, "insert into character_items (uid, character_id, base, name, slot, rarity, ilvl, req, stats, look, location, bag_pos) values ($1, $2, 'charm', 'x', 'trinket', 'rare', 1, 1, '{}', 'trinket/jewel/gold', 'bank', $3)", [randomUUID(), id, BANK_SIZE])).rejects.toThrow(/character_items_fits/);
    await expect(sql(db, "insert into character_items (uid, character_id, base, name, slot, rarity, ilvl, req, stats, look, location, bag_pos) values ($1, $2, 'charm', 'x', 'trinket', 'rare', 1, 1, '{}', 'trinket/jewel/gold', 'bank', 0)", [randomUUID(), id])).rejects.toThrow(/one_per_bank_place/);
  });

  it('never has an item twice, nor loses one, whatever the connection does while things are moved', async () => {
    const proxy = await createProxy(db), r = await open(proxy.url);
    const { player } = await enter(r.p, db), id = player.characterId!;
    player.inv = { ...player.inv, bag: Array.from({ length: 8 }, item) };
    await stored(r, player);
    let watching = true, looks = 0;
    const wrong: number[] = [];
    // The number of items never changes, so no moment may show another one.
    const watcher = (async () => { while (watching) { const n = (await rows(db, id)).length; looks++; if (n !== 8) wrong.push(n); } })();
    for (let i = 0; i < 160; i++) {
      if (Math.random() < 0.5) move(player, 'bank', Math.floor(Math.random() * player.inv.bag.length)); else move(player, 'bag', Math.floor(Math.random() * player.bank.length));
      r.p.saver.afterTick();
      if (i % 20 === 10) { await proxy.cut(i % 40 === 10 ? 'refuse' : 'silent'); await sleep(40); await proxy.restore(); }
      await sleep(8);
    }
    const end = Date.now() + 20_000;
    for (;;) { r.p.saver.afterTick(); try { await r.p.saver.settled(id); break; } catch (err) { if (Date.now() > end) throw err; await sleep(100); } }
    watching = false;
    await watcher;
    expect(wrong).toEqual([]);
    expect(looks).toBeGreaterThan(20);
    expect(await rows(db, id)).toEqual(should(player));
  }, 90_000);
});
