import { randomUUID } from 'node:crypto';
import { CLASSES, GEAR_SLOTS, INVENTORY_SIZE, playerStats, rollItem, type ItemInstance } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { createCharacterStore } from '../../packages/server/src/db/characters.ts';
import { openDatabase } from '../../packages/server/src/db/database.ts';
import { itemRow, type ItemChanges } from '../../packages/server/src/db/state.ts';
import { die } from '../../packages/server/src/sim/combat/death.ts';
import type { PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import { boot, cleanup, createDatabase, createHero, play, sleep, sql, until, type Hero, type TestServer } from './support.ts';

let db: string;
beforeAll(async () => { db = await createDatabase('saving'); });

const item = (base: string, ilvl = 5): ItemInstance => rollItem(base, ilvl, 'rare', Math.random, randomUUID());
const entity = (s: TestServer, h: Hero): PlayerEntity => {
  const p = [...s.world.startZone.players.values()].find((e) => e.characterId === h.character.id);
  if (!p) throw new Error('not in the world');
  return p;
};
const give = (p: PlayerEntity, ...items: ItemInstance[]): void => { p.inv = { ...p.inv, bag: [...p.inv.bag, ...items] }; };
const row = async (h: Hero): Promise<any> => (await sql(db, 'select * from characters where id = $1', [h.character.id]))[0];
const itemRows = (h: Hero): Promise<any[]> => sql(db, "select uid, location, slot, bag_pos, gear_place, bound from character_items where character_id = $1 order by location, bag_pos, gear_place", [h.character.id]);

/** The database must say exactly what the entity says. */
async function expectStored(h: Hero, p: PlayerEntity): Promise<void> {
  const want = [
    ...p.inv.bag.map((i, n) => ({ uid: i.uid, location: 'bag', slot: i.slot, bag_pos: n, gear_place: null, bound: i.bound ?? false })),
    ...[...GEAR_SLOTS].sort().flatMap((place) => { const i = p.inv.gear[place]; return i ? [{ uid: i.uid, location: 'gear', slot: i.slot, bag_pos: null, gear_place: place, bound: i.bound ?? false }] : []; }),
  ];
  expect(await itemRows(h)).toEqual(want);
  expect(await row(h)).toMatchObject({ level: p.level, xp: p.self.xp });
}

describe('save and load', () => {
  it('brings back everything exactly: level, experience, gear, bag order, place, health, resource', async () => {
    // "In a fight" is only pretended below; nobody has to stand around for it.
    const s = await boot(db, { lingerMs: 0 });
    const hero = await createHero(s.api, 'mage');
    let b = await play(s.url, hero);
    expect(b.messages[0]).toMatchObject({ t: 'welcome', ephemeral: false, you: { n: hero.character.name, d: 'mage', lvl: 1 } });
    const items = [item('staff'), item('robe', 9), item('ember'), item('charm'), item('staff', 2)];
    let p = entity(s, hero);
    give(p, ...items);
    // Everything here asks for a level.
    b.send({ t: 'dev', cmd: { k: 'level', level: 7 } });
    await b.waitFor('the level', () => p.level === 7);
    for (const i of [0, 1, 2]) b.send({ t: 'equip', uid: items[i]!.uid });
    b.send({ t: 'dev', cmd: { k: 'teleport', x: 3.25, z: 7.5 } });
    await b.waitFor('gear', () => p.inv.gear.trinket1 !== null && p.level === 7);
    p.self.xp = 123;
    p.hp = 50.5;
    p.self.res = 41;
    b.input.yaw = 1.25;
    await b.waitFor('turned', () => p.move.yaw === 1.25);
    p.lastCombatAt = Infinity; // no regeneration while we look
    const before = { inv: p.inv, x: p.move.x, z: p.move.z, stats: p.stats };
    await b.close();
    await until('the last save', () => s.world.startZone.players.size === 0);

    b = await play(s.url, hero);
    p = entity(s, hero);
    expect(p.inv).toEqual(before.inv);
    expect(p.inv.bag.map((i) => i.uid)).toEqual([items[3]!.uid, items[4]!.uid]);
    expect(p.stats).toEqual(before.stats);
    expect(p.stats).toEqual(playerStats('mage', 7, { gear: [items[0], items[1], items[2]] }));
    expect(b.messages[0]).toMatchObject({ t: 'welcome', self: { xp: 123 }, you: { lvl: 7, x: 3.25, z: 7.5, yaw: 1.25, mhp: Math.round(before.stats.maxHp) } });
    const welcome = b.messages[0] as Extract<(typeof b.messages)[number], { t: 'welcome' }>;
    expect(welcome.you.hp).toBeGreaterThanOrEqual(50);
    expect(welcome.you.hp).toBeLessThan(60);
    expect(welcome.self.res).toBeGreaterThanOrEqual(41);
    expect(welcome.self.res).toBeLessThan(45);
    expect(welcome.inv.gear.mainhand).toEqual({ ...items[0], bound: true });
    expect((await s.api.characters(hero.token))[0]).toMatchObject({ level: 7, lastPlayedAt: expect.any(String) });
  });

  it('puts the dead, and those whose place is gone, at the spawn', async () => {
    const s = await boot(db);
    const hero = await createHero(s.api);
    const spawn = s.world.startZone.def.spawn;
    const fromSpawn = (p: PlayerEntity): number => Math.hypot(p.move.x - spawn.x, p.move.z - spawn.z);
    let b = await play(s.url, hero);
    b.send({ t: 'dev', cmd: { k: 'teleport', x: 0, z: -4 } });
    await b.waitFor('teleport', () => entity(s, hero).move.z === -4);
    die(s.world.startZone, entity(s, hero), null);
    await b.waitFor('death', () => b.me.st === 'dead');
    await b.close();
    await until('leaving', () => s.world.startZone.players.size === 0);
    b = await play(s.url, hero);
    let p = entity(s, hero);
    expect(p).toMatchObject({ state: 'idle', hp: p.stats.maxHp });
    expect(fromSpawn(p)).toBeLessThan(2);

    // A boulder, outside the field, and a zone that no longer exists.
    for (const [x, z, zone] of [[-6.5, 3.4, 'sandbox'], [500, 500, 'sandbox'], [3, 3, 'atlantis']] as const) {
      await b.close();
      await until('leaving', () => s.world.startZone.players.size === 0);
      await s.api.characters(hero.token); // waits for the save
      await sql(db, 'update characters set x = $2, z = $3, zone = $4 where id = $1', [hero.character.id, x, z, zone]);
      b = await play(s.url, hero);
      p = entity(s, hero);
      expect(fromSpawn(p), `${x} ${z} ${zone}`).toBeLessThan(2);
    }
  });

  it('saves experience and position every few seconds, and nothing at all while nothing happens', async () => {
    const s = await boot(db, { saveEveryMs: 300 });
    const hero = await createHero(s.api);
    const b = await play(s.url, hero);
    b.input.mz = -1;
    await sleep(500);
    b.stop();
    entity(s, hero).self.xp = 77;
    await until('the periodic save', async () => (await row(hero)).xp === 77);
    // Standing still takes a moment to arrive in the database, longer on a busy machine.
    let still = await row(hero);
    await until('the last movement to be stored', async () => { const before = still.save_version; await sleep(700); still = await row(hero); return still.save_version === before; }, 15_000);
    expect(Math.hypot(still.x - b.server!.x, still.z - b.server!.z)).toBeLessThan(0.02);
    expect(still.z).toBeLessThan(11.5);
    await sleep(1000);
    expect((await row(hero)).save_version).toBe(still.save_version);
  });
});

describe('order', () => {
  it('survives a storm of changes: the database ends up with the last state, without losing or copying an item', async () => {
    const s = await boot(db);
    const hero = await createHero(s.api, 'ranger');
    const b = await play(s.url, hero);
    const p = entity(s, hero);
    const kit = [item('bow'), item('bow'), item('leather'), item('charm'), item('ember'), item('leather'), item('ring'), item('ring'), item('quiver')];
    give(p, ...kit);
    let looted = kit.length, destroyed = 0;
    for (let i = 0; i < 160; i++) {
      const pick = p.inv.bag[Math.floor(Math.random() * p.inv.bag.length)];
      if (i % 4 === 0) b.send({ t: 'unequip', slot: (['mainhand', 'chest', 'trinket1', 'finger2', 'offhand'] as const)[(i / 4) % 5]! });
      else if (i % 11 === 0 && pick && p.inv.bag.length > 3) { b.send({ t: 'destroyItem', uid: pick.uid }); destroyed++; }
      else if (i % 7 === 0 && p.inv.bag.length < INVENTORY_SIZE) { give(p, item('charm')); looted++; }
      else if (pick) b.send({ t: 'equip', uid: pick.uid });
      if (i === 80) b.send({ t: 'dev', cmd: { k: 'level', level: 3 } });
      // Slower than the message limits, faster than a tick.
      await sleep(i % 5 === 0 ? 40 : 200 / 8);
    }
    await sleep(100);
    await s.api.characters(hero.token);
    await expectStored(hero, p);
    const owned = p.inv.bag.length + Object.values(p.inv.gear).filter(Boolean).length;
    expect(destroyed).toBeGreaterThan(3);
    expect(looted - destroyed).toBeLessThanOrEqual(owned);
    expect(owned).toBeGreaterThan(3);
    expect(Number((await row(hero)).save_version)).toBeGreaterThan(30);
    expect(s.logs.filter((l) => /refused|unreachable/.test(l))).toEqual([]);
    await b.close();
  });

  it('has an item in the database within a second of telling the player about it', async () => {
    const s = await boot(db);
    const hero = await createHero(s.api);
    const b = await play(s.url, hero);
    const delays: number[] = [];
    for (let n = 1; n <= 5; n++) {
      b.send({ t: 'dev', cmd: { k: 'giveItem', base: 'charm', ilvl: 4 } });
      await b.waitFor('loot', () => b.events.filter((e) => e.e === 'loot').length === n);
      const told = performance.now();
      await until('the row', async () => (await itemRows(hero)).length === n);
      delays.push(performance.now() - told);
    }
    expect(Math.max(...delays)).toBeLessThan(1000);
  });

  it('refuses writes that are older, come from an earlier visit, or copy an item', async () => {
    const s = await boot(db);
    const [hero, other] = [await createHero(s.api), await createHero(s.api)];
    await s.close();
    const database = openDatabase({ url: db, log: () => {} });
    cleanup(() => database.close());
    const store = createCharacterStore(database);
    const accountOf = async (h: Hero): Promise<string> => (await row(h)).account_id;
    const first = (await store.open(await accountOf(hero), hero.character.id))!;
    const sword = item('sword');
    const at = (xp: number): typeof first.state => ({ ...first.state, xp, at: { x: 1, z: 1, yaw: 0 } });
    const none = { remove: [], put: [] }, quests = none, claims: string[] = [], all: ItemChanges = { remove: 'all', put: [] };
    const bag = (i: ItemInstance): ItemChanges => ({ remove: [], put: [itemRow(i, { location: 'bag', bag_pos: 0, gear_place: null })] });
    expect(await store.save({ ...first, version: 6, state: at(60), items: bag(sword), quests, tales: none, claims })).toBe(true);
    // The late one also carries an item change, which must not get through either.
    expect(await store.save({ ...first, version: 5, state: at(50), items: all, quests: { remove: 'others', put: [] }, tales: { remove: 'others', put: [] }, claims })).toBe(false);
    expect(await store.save({ ...first, version: 6, state: at(50), items: none, quests, tales: none, claims })).toBe(false);
    expect(await row(hero)).toMatchObject({ xp: 60, save_version: '6' });
    expect(await itemRows(hero)).toHaveLength(1);

    const second = (await store.open(await accountOf(hero), hero.character.id))!;
    expect(second.version).toBe(6);
    expect(await store.save({ ...first, version: 99, state: at(990), items: all, quests: { remove: 'others', put: [] }, tales: { remove: 'others', put: [] }, claims })).toBe(false);
    expect(await store.save({ ...second, version: 7, state: at(70), items: none, quests, tales: none, claims })).toBe(true);

    const thief = (await store.open(await accountOf(other), other.character.id))!;
    await expect(store.save({ ...thief, version: 1, state: at(5), items: bag(sword), quests, tales: none, claims })).rejects.toThrow(/character_items_pkey/);
    // All or nothing: the row did not change either.
    expect(await row(other)).toMatchObject({ xp: 0, save_version: '0' });
    expect(await itemRows(other)).toEqual([]);
  });

  it('puts someone out whose saves the database keeps refusing, instead of letting them play on', async () => {
    const s = await boot(db, { dbDownLimitMs: 600 });
    const hero = await createHero(s.api);
    const b = await play(s.url, hero);
    give(entity(s, hero), { ...item('sword'), slot: 'nonsense' as 'head' });
    await expect(b.waitFor('never', () => false, 6000)).rejects.toThrow('1008 unavailable');
    expect(s.logs.some((l) => l.includes('was refused'))).toBe(true);
    // One bad character is not an outage.
    expect((await s.api.call('GET', '/api/health')).body).toMatchObject({ ok: true, db: true, unsaved: 0 });
    await play(s.url, hero);
  });
});

describe('one character, several connections', () => {
  it('the newest wins and takes over the living character, with nothing reloaded or lost', async () => {
    const s = await boot(db);
    const hero = await createHero(s.api);
    const first = await play(s.url, hero);
    const p = entity(s, hero);
    give(p, item('sword'));
    first.input.mz = -1;
    await sleep(400);
    p.self.xp = 42;
    p.hp = 99;
    p.lastCombatAt = Infinity;
    const second = await play(s.url, hero);
    await until('the old connection to close', () => first.closed !== null);
    expect(first.closed).toEqual({ code: 1008, reason: 'replaced' });
    expect(first.messages.at(-1)).toMatchObject({ t: 'error', code: 'replaced' });
    expect(entity(s, hero)).toBe(p);
    expect(second.id).toBe(first.id);
    expect(second.messages[0]).toMatchObject({ t: 'welcome', self: { xp: 42 }, inv: { bag: [{ base: 'sword' }] }, you: { hp: 99, tgt: null, cast: null } });
    // The new client starts counting from one, and is obeyed.
    const z = second.server!.z;
    second.input.mz = 1;
    await second.waitFor('moving', () => second.server!.z > z + 1);
    second.stop();
    expect(second.reconcileStats().max).toBeLessThan(0.05);
    expect(s.world.startZone.players.size).toBe(1);
    await s.api.characters(hero.token);
    await until('the takeover to be saved', async () => (await row(hero)).xp === 42);
  });

  it('a storm of joins ends with one player and one connection', async () => {
    const s = await boot(db);
    const hero = await createHero(s.api);
    const all = await Promise.allSettled(Array.from({ length: 6 }, () => play(s.url, hero)));
    const bots = all.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    await until('all but one to be closed', () => bots.filter((b) => b.closed === null).length === 1);
    expect(s.world.startZone.players.size).toBe(1);
  });

  it('a dead character is back at the spawn after a reconnect', async () => {
    const s = await boot(db);
    const hero = await createHero(s.api);
    const b = await play(s.url, hero);
    die(s.world.startZone, entity(s, hero), null);
    await b.waitFor('death', () => b.me.st === 'dead');
    const again = await play(s.url, hero);
    expect(again.messages[0]).toMatchObject({ t: 'welcome', you: { st: 'idle', hp: CLASSES.warrior.hp.base } });
    expect(again.messages.filter((m) => m.t === 'zone')).toEqual([]);
  });

  it('leaving and coming back at once, or asking for the list, never shows an older save', async () => {
    const s = await boot(db);
    const hero = await createHero(s.api);
    for (let level = 2; level <= 9; level++) {
      const b = await play(s.url, hero);
      expect(b.me.lvl).toBe(level - 1);
      b.send({ t: 'dev', cmd: { k: 'level', level } });
      await b.waitFor('level', () => b.me.lvl === level);
      void b.close();
      if (level % 2) expect((await s.api.characters(hero.token))[0]!.level).toBe(level);
    }
  });

  it('a second server takes the character over, and the first one stops saving it', async () => {
    const a = await boot(db), hero = await createHero(a.api);
    const onA = await play(a.url, hero);
    const b = await boot(db), onB = await play(b.url, hero);
    entity(b, hero).self.xp = 5;
    give(entity(a, hero), item('sword'));
    await expect(onA.waitFor('never', () => false)).rejects.toThrow('connection closed (1001');
    expect(await itemRows(hero)).toEqual([]);
    await onB.close();
    await until('the save', async () => (await row(hero)).xp === 5);
  });
});
