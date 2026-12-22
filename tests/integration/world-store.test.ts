import { randomUUID } from 'node:crypto';
import { FRONTIER, NODE_IDS, collisionForZone, initialNodeStates, nodeQuests, rollItem, type NodeState, type NodeStates, type QuestDef } from '@frontier/shared';
import pg from 'pg';
import { beforeAll, describe, expect, it } from 'vitest';
import { openPersistence, type Persistence, type PersistenceOptions } from '../../packages/server/src/db/persistence.ts';
import { createWorldRows } from '../../packages/server/src/db/world.ts';
import { createPlayer, type PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import type { QuestEntry, QuestLogState } from '../../packages/server/src/world/types.ts';
import { cleanup, createDatabase, createProxy, freshName, sleep, sql, until } from './support.ts';

/**
 * The store behind the living world, driven directly: "ticks" happen when the test says so.
 * What the simulation does with it is tested in world.test.ts and restart.test.ts.
 */
let db: string;
beforeAll(async () => { db = await createDatabase('world'); });

interface Rig { p: Persistence; logs: string[]; nodes: NodeStates; close(): Promise<string[]> }
async function open(url: string, over: Partial<PersistenceOptions> = {}): Promise<Rig> {
  const logs: string[] = [];
  const p = await openPersistence({ databaseUrl: url, autoMigrate: true, giveUpMs: 60_000, flushCountersMs: 200, log: (l) => logs.push(l), ...over });
  let closed: Promise<string[]> | undefined;
  const close = (): Promise<string[]> => closed ??= p.close(10_000);
  cleanup(close);
  const loaded = (await p.world.load())!;
  return { p, logs, nodes: Object.fromEntries(loaded.nodes.map((n) => [n.id, { ...n }])) as NodeStates, close };
}
const copy = (n: NodeState): NodeState => ({ ...n });
const collision = collisionForZone(FRONTIER);

let ids = 0;
async function enter(p: Persistence, url: string, id?: string, account?: string): Promise<{ player: PlayerEntity; account: string }> {
  account ??= (await sql(url, 'insert into accounts (username, username_key, password_hash) values ($1, $1, $2) returning id', [`w${process.pid}x${++ids}`, 'x']))[0]!.id as string;
  id ??= (await p.characters.create(account, freshName('Hero'), 'warrior', 'frontier')).id;
  const c = (await p.characters.open(account, id))!;
  const player = createPlayer(++ids, c.name, c.classId, c.state.level, 0, 200, 0, collision);
  player.characterId = id;
  player.zoneId = 'frontier';
  player.self.xp = c.state.xp;
  player.inv = c.state.inv;
  player.quests = c.state.quests;
  p.saver.attach(player, c);
  return { player, account };
}

const cull = nodeQuests('dawnhold', { ruined: false, owner: 'player' })[0]!;
const entry = (progress: number, status: QuestEntry['status'] = 'active', def: QuestDef = cull): QuestEntry => ({ def, progress, status });
const log = (active: QuestEntry[], cooldowns: Record<string, number> = {}): QuestLogState => ({ active, cooldowns });
const nodeRow = async (url: string, id: string): Promise<any> => (await sql(url, 'select * from nodes where id = $1', [id]))[0];

describe('the world in the database', () => {
  it('is created once, and continues where it stopped', async () => {
    const url = await createDatabase('seed');
    let r = await open(url);
    expect(r.nodes).toEqual(initialNodeStates());
    expect(await r.p.world.load()).toMatchObject({ day: 0, clockMs: 0 });
    Object.assign(r.nodes.millbrook, { tier: 2, xp: 12.5, pressure: 3.25 });
    r.p.world.save({ day: 3.75, clockMs: 90_000, nodes: [copy(r.nodes.millbrook)] });
    r.p.saver.afterTick();
    expect(await r.close()).toEqual([]);

    // Time does not pass while nobody runs the world.
    await sleep(300);
    r = await open(url);
    expect(await r.p.world.load()).toMatchObject({ day: 3.75, clockMs: 90_000 });
    expect(r.nodes).toEqual({ ...initialNodeStates(), millbrook: { ...initialNodeStates().millbrook, tier: 2, xp: 12.5, pressure: 3.25 } });
  });

  it('is never patched up: a partly or completely missing map stops the server', async () => {
    const url = await createDatabase('damaged');
    let r = await open(url);
    r.p.world.save({ day: 1, clockMs: 1, nodes: [] });
    r.p.saver.afterTick();
    await r.close();
    await sql(url, "delete from nodes where id in ('stonewake', 'grimwatch')");
    await expect(open(url)).rejects.toThrow(/2 of 9 nodes are missing \(grimwatch, stonewake\)|2 of 9 nodes are missing \(stonewake, grimwatch\)/);
    expect(await sql(url, 'select id from nodes')).toHaveLength(7);
    await sql(url, 'delete from nodes');
    await expect(open(url)).rejects.toThrow(/9 of 9 nodes are missing/);
    expect(await sql(url, 'select id from nodes')).toHaveLength(0);
    // The way out that the message offers.
    await sql(url, 'delete from world_state');
    r = await open(url);
    expect(r.nodes).toEqual(initialNodeStates());
  });

  it('cannot hold an impossible node', async () => {
    const url = await createDatabase('checks');
    await open(url);
    const bad: [string, string][] = [
      ['cinder_throne', 'stronghold = 2'], ['cinder_throne', "owner = 'neutral', stronghold = 0"], ['cinder_throne', "owner = 'player', stronghold = 0"], ['cinder_throne', 'ruined = true'],
      ['ashen_ford', "owner = 'ai'"], ['broken_spire', 'stronghold = 0'], ['broken_spire', 'tier = 1'], ['broken_spire', 'stronghold = 4'],
      ['millbrook', "owner = 'ai', stronghold = 1"], ['dawnhold', 'tier = 5'], ['dawnhold', 'ruined = true'], ['ashen_ford', 'tier = 1'],
      ['dawnhold', 'xp = -1'], ['dawnhold', "xp = 'NaN'"], ['ashen_ford', 'pressure = 101'], ['broken_spire', 'stronghold_growth = -1'], ['dawnhold', "id = 'atlantis'"],
    ];
    for (const [id, change] of bad) await expect(sql(url, `update nodes set ${change} where id = $1`, [id]), `${id}: ${change}`).rejects.toThrow(/check constraint/);
    await expect(sql(url, 'insert into world_state (id) values (false)')).rejects.toThrow(/check constraint/);
    await expect(sql(url, 'insert into world_state (id) values (true)')).rejects.toThrow(/duplicate key/);
    expect((await sql(url, 'select bool_or(pvp_enabled) as any from nodes'))[0]).toEqual({ any: false });
  });

  it('belongs to one server: a second one takes it over, and the first one notices and writes nothing more', async () => {
    const url = await createDatabase('takeover');
    const a = await open(url), b = await open(url);
    Object.assign(b.nodes.amberfield, { tier: 1 });
    b.p.world.save({ day: 2, clockMs: 2, nodes: [copy(b.nodes.amberfield)] });
    b.p.saver.afterTick();
    await until('the new owner to save', async () => (await nodeRow(url, 'amberfield')).tier === 1);
    Object.assign(a.nodes.amberfield, { tier: 3 });
    const hero = await enter(a.p, url);
    hero.player.self.xp = 40;
    a.p.world.save({ day: 9, clockMs: 9, nodes: [copy(a.nodes.amberfield)] }, [hero.player.characterId!]);
    a.p.saver.afterTick();
    await until('the old owner to notice', () => a.p.world.lost);
    expect((await nodeRow(url, 'amberfield')).tier).toBe(1);
    // Its players are still its players, though.
    await until('the character', async () => (await sql(url, 'select xp from characters where id = $1', [hero.player.characterId]))[0]!.xp === 40);
    expect(await a.close()).toEqual([]);
  });

  it('refuses late writes, whoever sends them', async () => {
    const url = await createDatabase('late');
    const { p } = await open(url);
    const rows = createWorldRows(p.db), w = await rows.open();
    const save = (version: number, xp: number, lease = w.lease) => rows.save({ lease, version, day: version, clockMs: version, nodes: [{ ...initialNodeStates().dawnhold, xp }], characters: [] });
    expect(await save(2, 20)).toMatchObject({ world: true });
    expect(await save(1, 10)).toMatchObject({ world: false });
    expect(await save(3, 30, randomUUID())).toMatchObject({ world: false });
    expect((await nodeRow(url, 'dawnhold')).xp).toBe(20);
  });
});

describe('quests', () => {
  it('are stored with their definition, through every stage, and read back the same', async () => {
    const r = await open(db);
    let { player, account } = await enter(r.p, db);
    const id = player.characterId!;
    const rows = (): Promise<any[]> => sql(db, 'select quest_id, status, progress, def, cooldown_until, accepted_at from character_quests where character_id = $1 order by quest_id', [id]);
    const step = async (quests: QuestLogState): Promise<void> => { player.quests = quests; r.p.saver.afterTick(); await r.p.saver.settled(id); };
    const changed: QuestDef = { ...cull, name: 'A name nobody uses any more', rewards: { xp: 1, nodeXp: 2, item: true } };
    await step(log([entry(2, 'active', changed)], { 'supply:dawnhold': 5000.5 }));
    const [first] = await rows();
    expect(first).toMatchObject({ quest_id: 'cull:dawnhold', status: 'active', progress: 2, def: changed, cooldown_until: null, accepted_at: expect.any(Date) });
    expect(await rows()).toHaveLength(2);

    r.p.saver.detach(player);
    ({ player } = await enter(r.p, db, id, account));
    expect(player.quests).toEqual(log([entry(2, 'active', changed)], { 'supply:dawnhold': 5000.5 }));

    await step(log([entry(6, 'ready', changed)], { 'supply:dawnhold': 5000.5 }));
    expect((await rows())[0]).toMatchObject({ status: 'ready', progress: 6, accepted_at: first.accepted_at });
    await step(log([], { 'cull:dawnhold': 9000 }));
    expect(await rows()).toMatchObject([{ quest_id: 'cull:dawnhold', status: 'cooldown', def: null, progress: null, cooldown_until: 9000, accepted_at: null }]);
    await step(log([entry(0)], { 'cull:dawnhold': 9000 }));
    expect(await rows()).toMatchObject([{ status: 'active', progress: 0 }]);
    await step(log([]));
    expect(await rows()).toEqual([]);
  });
});

describe('a player and the world, in one moment', () => {
  const NODE_XP = 60, REWARD = 100;

  /**
   * Whatever is committed is what a crash would leave behind. So: many players turn in quests while
   * other things keep happening to them, somebody watches the database the whole time, and in every
   * single state they see, the town has been given exactly as much as its players were paid for.
   */
  async function storm(url: string, serverUrl: string, rounds: number, wanted: number, disturb: (i: number) => Promise<void>): Promise<void> {
    const r = await open(serverUrl);
    const heroes = await Promise.all(Array.from({ length: 8 }, () => enter(r.p, url)));
    const mine = heroes.map((h) => h.player.characterId!);
    const town = r.nodes.dawnhold;
    town.xp = 0;
    // One connection that stays open: the more often somebody looks, the harder it is to hide.
    const eye = new pg.Client({ connectionString: url });
    await eye.connect();
    const look = async (): Promise<{ town: number; paid: number; done: number }> => {
      const [s] = (await eye.query(`select (select xp from nodes where id = 'dawnhold') / ${NODE_XP} as town, (select sum(xp) from characters where id = any($1)) / ${REWARD}.0 as paid,
        (select coalesce(sum((def ->> 'turnedIn')::int), 0) from character_quests where character_id = any($1)) as done`, [mine])).rows;
      return { town: Number(s.town), paid: Number(s.paid), done: Number(s.done) };
    };
    let playing = true, states = 0;
    const seen = new Set<number>();
    const watcher = (async () => {
      while (playing) {
        const s = await look();
        expect(s.town, JSON.stringify(s)).toBe(s.paid);
        expect(s.done, JSON.stringify(s)).toBe(s.paid);
        states++; seen.add(s.town);
      }
    })();
    const turnedIn = new Map<string, number>();
    const limit = Date.now() + 40_000;
    // Goes on until enough different states have been seen: a busy machine looks less often.
    for (let i = 0; i < rounds || (seen.size < wanted && Date.now() < limit); i++) {
      const linked: string[] = [];
      for (const { player } of heroes) {
        const id = player.characterId!;
        // Things that are saved on their own, all the time, right around the turn-ins.
        if (Math.random() < 0.3) player.inv = { ...player.inv, bag: player.inv.bag.length > 5 ? [] : [...player.inv.bag, rollItem('charm', 2, 'common', Math.random, randomUUID())] };
        if (Math.random() < 0.15) {
          const n = (turnedIn.get(id) ?? 0) + 1;
          turnedIn.set(id, n);
          player.self.xp += REWARD;
          town.xp += NODE_XP;
          // The number of rewards, kept where a quest keeps its definition.
          player.quests = log([entry(0, 'active', { ...cull, turnedIn: n } as QuestDef)]);
          linked.push(id);
        }
      }
      if (linked.length > 0) r.p.world.save({ day: i, clockMs: i, nodes: [copy(town)] }, linked);
      // The regular save of the map, which already contains rewards whose players may not be stored yet.
      else if (i % 5 === 0) r.p.world.save({ day: i, clockMs: i, nodes: [copy(town)] });
      r.p.saver.afterTick();
      await disturb(i);
      await sleep(4);
    }
    expect(await r.close()).toEqual([]);
    playing = false;
    await watcher;
    const total = [...turnedIn.values()].reduce((a, b) => a + b, 0);
    expect(await look()).toEqual({ town: total, paid: total, done: total });
    await eye.end();
    console.log(`${total} quests turned in, the database looked at ${states} times`);
    expect(seen.size).toBeGreaterThanOrEqual(wanted);
  }

  it('are stored together: no state of the database ever shows one without the other', async () => {
    await storm(db, db, 240, 40, async () => {});
  }, 60_000);

  it('also when the connection breaks in the middle, over and over', async () => {
    const url = await createDatabase('storm');
    const proxy = await createProxy(url);
    // By the clock, not by the round: the store needs a moment in between to get anything done at all.
    let next = Date.now() + 200;
    await storm(url, proxy.url, 700, 8, async () => { if (Date.now() > next) { next = Date.now() + 1500; await proxy.cut('refuse'); await sleep(Math.random() * 30); await proxy.restore(); } });
  }, 60_000);

  it('a player who leaves right after turning in is not saved ahead of the town', async () => {
    const url = await createDatabase('leaving');
    const proxy = await createProxy(url);
    const r = await open(proxy.url);
    const { player } = await enter(r.p, url);
    await proxy.cut('refuse');
    player.self.xp = REWARD;
    r.nodes.dawnhold.xp = NODE_XP;
    r.p.world.save({ day: 1, clockMs: 1, nodes: [copy(r.nodes.dawnhold)] }, [player.characterId!]);
    r.p.saver.afterTick();
    r.p.saver.detach(player);
    await expect(r.p.saver.settled(player.characterId!)).rejects.toThrow();
    expect(r.p.saver.unsaved).toBe(1);
    await proxy.restore();
    await until('both', async () => (await nodeRow(url, 'dawnhold')).xp === NODE_XP, 10_000);
    expect((await sql(url, 'select xp from characters where id = $1', [player.characterId]))[0]).toEqual({ xp: REWARD });
    await until('nothing left to do', () => r.p.saver.unsaved === 0);
  });

  it('a defect on one side does not take the other side down with it', async () => {
    const url = await createDatabase('defects');
    const r = await open(url);
    const [good, bad] = [(await enter(r.p, url)).player, (await enter(r.p, url)).player];
    const xpOf = async (p: PlayerEntity): Promise<number> => (await sql(url, 'select xp from characters where id = $1', [p.characterId]))[0]!.xp;
    good.self.xp = 10;
    bad.self.xp = 10;
    bad.inv = { ...bad.inv, bag: [{ ...rollItem('charm', 2, 'common', () => 0.5, randomUUID()), slot: 'nonsense' as 'trinket' }] };
    r.nodes.dawnhold.xp = 5;
    r.p.world.save({ day: 1, clockMs: 1, nodes: [copy(r.nodes.dawnhold)] }, [good.characterId!, bad.characterId!]);
    r.p.saver.afterTick();
    await until('the good part', async () => (await nodeRow(url, 'dawnhold')).xp === 5 && (await xpOf(good)) === 10);
    expect(await xpOf(bad)).toBe(0);
    expect(r.p.world.stuckForMs).toBe(0);
    bad.inv = { ...bad.inv, bag: [] };

    // Now the map is wrong, which must not cost anybody their reward.
    good.self.xp = 20;
    r.p.world.save({ day: 2, clockMs: 2, nodes: [{ ...r.nodes.cinder_throne, stronghold: 0 }] }, [good.characterId!]);
    r.p.saver.afterTick();
    await until('the player', async () => (await xpOf(good)) === 20);
    expect(await nodeRow(url, 'cinder_throne')).toMatchObject({ stronghold: 3 });
    await until('it to count as a failure', () => r.p.failingForMs > 0);
    expect(r.logs.some((l) => l.includes('saving the world was refused'))).toBe(true);
    // Corrected by whoever is responsible, and all is well again.
    r.p.world.save({ day: 3, clockMs: 3, nodes: [copy(r.nodes.cinder_throne)] });
    await until('the recovery', () => { r.p.saver.afterTick(); return r.p.failingForMs === 0; });
  });
});

describe('counters', () => {
  const totals = (url: string): Promise<any[]> => sql(url, 'select counter, node, detail, sum(value)::float as n from world_counters where counter <> $1 group by 1, 2, 3 order by 1, 2, 3', ['player_minutes']);

  it('add up over flushes, servers and outages, exactly once', async () => {
    const url = await createDatabase('counters');
    const proxy = await createProxy(url);
    let r = await open(proxy.url);
    const tick = (): void => r.p.saver.afterTick();
    for (let round = 0; round < 30; round++) {
      for (let i = 0; i < 10; i++) r.p.world.count('kills', 'dawnhold', 'normal');
      r.p.world.count('kills', null, 'elite', 2);
      r.p.world.count('quest_completions', 'millbrook', 'cull');
      r.p.world.count('deaths', 'dawnhold');
      tick();
      if (round % 10 === 5) { await proxy.cut('refuse'); await sleep(60); await proxy.restore(); }
      await sleep(30);
    }
    expect(await r.close()).toEqual([]);
    r = await open(url);
    r.p.world.count('kills', 'dawnhold', 'normal');
    expect(await r.close()).toEqual([]);
    expect(await totals(url)).toEqual([
      { counter: 'deaths', node: 'dawnhold', detail: '', n: 30 },
      { counter: 'kills', node: '', detail: 'elite', n: 60 },
      { counter: 'kills', node: 'dawnhold', detail: 'normal', n: 301 },
      { counter: 'quest_completions', node: 'millbrook', detail: 'cull', n: 30 },
    ]);
    expect((await sql(url, "select sum(value)::float as n from world_counters_daily where counter = 'kills' and node = 'dawnhold'"))[0]).toEqual({ n: 301 });
  }, 30_000);

  it('recognise a batch whose confirmation got lost', async () => {
    const url = await createDatabase('batches');
    const { p } = await open(url);
    const rows = createWorldRows(p.db), w = await rows.open();
    const batch = { lease: w.lease, batch: w.counterBatch + 1, rows: [{ hour: 3_600_000, counter: 'kills', node: '', detail: '', value: 5 }], active: [] };
    expect([await rows.count(batch), await rows.count(batch), await rows.count(batch)]).toEqual([true, true, true]);
    expect((await totals(url))[0]).toMatchObject({ n: 5 });
    expect(await rows.count({ ...batch, lease: randomUUID(), batch: batch.batch + 1 })).toBe(false);
  });

  it('know who was there, for how long, and where', async () => {
    const url = await createDatabase('presence');
    const r = await open(url);
    const [a, b] = [(await enter(r.p, url)).player, (await enter(r.p, url)).player];
    a.move.x = 0; a.move.z = 210;
    b.move.x = 125; b.move.z = 135;
    const from = performance.now();
    while (performance.now() - from < 1500) { r.p.saver.afterTick(); await sleep(20); }
    r.p.saver.detach(b);
    expect(await r.close()).toEqual([]);
    const minutes = Object.fromEntries((await sql(url, "select node, sum(value)::float as m from world_counters where counter = 'player_minutes' group by 1")).map((x) => [x.node, x.m * 60]));
    expect(Object.keys(minutes).sort()).toEqual(['amberfield', 'dawnhold']);
    for (const seconds of Object.values(minutes)) { expect(seconds).toBeGreaterThan(1.1); expect(seconds).toBeLessThan(1.6); }
    expect((await totals(url)).find((t) => t.counter === 'sessions')).toMatchObject({ n: 2 });
    expect((await sql(url, 'select count(distinct character_id)::int as n from active_characters'))[0]).toEqual({ n: 2 });
  });

  it('do not hold up a shutdown for long after an outage, and are not mistaken for the map', async () => {
    const url = await createDatabase('hurry');
    const proxy = await createProxy(url);
    const r = await open(proxy.url);
    await proxy.cut('refuse');
    r.p.world.save({ day: 1, clockMs: 1, nodes: [{ ...copy(r.nodes.dawnhold), xp: 7 }] });
    r.p.saver.afterTick();
    await until('the outage to be noticed', () => !r.p.db.up);
    setTimeout(() => void proxy.restore(), 600);
    const from = performance.now();
    expect(await r.close()).toEqual([]);
    // The database check runs every 2 s at worst; the saves must not add their own waiting on top.
    expect(performance.now() - from).toBeLessThan(4000);
    expect((await nodeRow(url, 'dawnhold')).xp).toBe(7);
  }, 20_000);

  it('cost the game loop next to nothing', async () => {
    const r = await open(db);
    const from = performance.now();
    for (let i = 0; i < 200_000; i++) r.p.world.count('kills', NODE_IDS[i % 9]!, 'normal');
    expect((performance.now() - from) / 200_000).toBeLessThan(0.01);
  });
});
