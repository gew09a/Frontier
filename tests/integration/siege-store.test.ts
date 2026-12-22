import { randomUUID } from 'node:crypto';
import { createSiege, rollItem, siegeQuest, type NodeState } from '@frontier/shared';
import pg from 'pg';
import { beforeAll, describe, expect, it } from 'vitest';
import type { WaitingReward } from '../../packages/server/src/db/state.ts';
import type { PlayerEntity } from '../../packages/server/src/sim/entities.ts';
import type { ModifierRecord, RewardRecord, SiegeRecord, WorldSnapshot } from '../../packages/server/src/world/types.ts';
import { copy, enter, open } from './rig.ts';
import { createDatabase, createProxy, sleep, sql, until } from './support.ts';

/** Sieges in the database, without a simulation. On a real server: siege.test.ts and restart-world.test.ts. */
let db: string;
beforeAll(async () => { db = await createDatabase('siegestore'); });

const change = (over: Partial<WorldSnapshot>): WorldSnapshot => ({ day: 1, clockMs: 1, nodes: [], ...over });
const siege = (id: string, over: Partial<SiegeRecord> = {}): SiegeRecord => ({ ...createSiege(id, 'dawnhold', 'broken_spire', 2), declaredBy: 'system', startedDay: 1, endedDay: null, ...over });
const reward = (characterId: string, bracket: 1 | 2 | 3): RewardRecord => ({ id: randomUUID(), characterId, siegeId: null, payload: { siegeId: 'gone', node: 'dawnhold', outcome: 'victory', bracket } }) as RewardRecord;
const bonus = (id: string, over: Partial<ModifierRecord> = {}): ModifierRecord => ({ id, node: 'dawnhold', kind: 'counter_offensive', payload: { label: 'Counter-offensive', nodeXpMult: 1.5 }, untilDay: 900, ...over }) as ModifierRecord;

describe('sieges in the database', () => {
  it('come back as they were, with quests, contributions, modifiers and the clock', async () => {
    const url = await createDatabase('siegeload');
    let r = await open(url);
    const { player } = await enter(r.p, url);
    const s = siege('siege_1', { stage: 'assault', meter: -41.25, days: 3.5, declaredBy: 'dm' });
    const quests = [{ def: siegeQuest('siege_1', 1, 'supply', 'dawnhold'), source: 'system' as const, open: true }, { def: siegeQuest('siege_1', 2, 'clear', 'dawnhold', { title: 'Hold the Ford', flavor: 'They come at dusk.' }), source: 'dm' as const, open: false }];
    const contribution = { siegeId: 'siege_1', characterId: player.characterId!, kills: 2.45, quests: 8, boss: 0, effort: 13 };
    const modifiers = [bonus('m1'), bonus('m2', { node: null, kind: 'loot' })];
    r.p.world.save(change({ day: 4.5, clockMs: 77, dayMs: 60_000, sieges: [s], siegeQuests: quests, contributions: [contribution], modifiers }));
    r.p.saver.afterTick();
    // Not mentioned means unchanged, for the clock's pace as for everything else.
    r.p.world.save(change({ day: 4.75, clockMs: 78 }));
    r.p.saver.afterTick();
    await r.close();
    r = await open(url);
    expect(await r.p.world.load()).toMatchObject({ day: 4.75, clockMs: 78, dayMs: 60_000, sieges: [s], siegeQuests: quests, contributions: [contribution], modifiers });

    // Over: nothing of it is loaded any more, and all of it is still on record. Null is a pace too: the configured one.
    const over = { ...s, stage: 'aftermath' as const, outcome: 'victory' as const, meter: 63, days: 9, resolvedAtDays: 7, endedDay: 10 };
    r.p.world.save(change({ day: 10, dayMs: null, sieges: [over], modifiers: [modifiers[1]!] }));
    r.p.saver.afterTick();
    await r.close();
    r = await open(url);
    expect(await r.p.world.load()).toMatchObject({ dayMs: null, sieges: [], siegeQuests: [], contributions: [], modifiers: [{ id: 'm2' }] });
    expect(await sql(url, 'select id, outcome, meter, ended_day, declared_by, resolved_at is not null as r, ended_at is not null as e from sieges')).toEqual([{ id: 'siege_1', outcome: 'victory', meter: 63, ended_day: 10, declared_by: 'dm', r: true, e: true }]);
    expect(await sql(url, 'select effort from siege_contributions')).toEqual([{ effort: 13 }]);
  });

  it('cannot be impossible, nor two undecided ones in one town; calling one off is possible', async () => {
    const url = await createDatabase('siegechecks');
    const r = await open(url);
    const save = async (sieges: SiegeRecord[]): Promise<void> => { r.p.world.save(change({ sieges })); r.p.saver.afterTick(); await r.p.world.settled(); };
    await save([siege('a')]);
    const bad = ['meter = -101', 'intensity = 4', "stage = 'aftermath'", "outcome = 'victory'", "outcome = 'defeat', stage = 'aftermath'", 'resolved_at_days = 0', 'ended_day = 0.5', 'boss_killed = true', "node = 'cinder_throne'", 'from_node = node', "stage = 'lunch'", "meter = 'NaN'"];
    for (const b of bad) await expect(sql(url, `update sieges set ${b}`), b).rejects.toThrow(/check constraint/);
    const second = "insert into sieges (id, node, from_node, stage, meter, intensity, days, boss_spawned, boss_killed, declared_by, started_day) values ('b', 'dawnhold', 'broken_spire', 'buildup', 0, 1, 0, false, false, 'x', 1)";
    await expect(sql(url, second)).rejects.toThrow(/sieges_one_undecided_per_node/);
    // The next one may begin in the very save that decides the last one, whatever order they are named in.
    await save([siege('b'), siege('a', { stage: 'aftermath', outcome: 'defeat', resolvedAtDays: 0 })]);
    await save([siege('b', { stage: 'skirmish', endedDay: 3 })]);
    await save([siege('c')]);
    expect(await sql(url, 'select id, outcome, ended_day from sieges order by id')).toEqual([{ id: 'a', outcome: 'defeat', ended_day: null }, { id: 'b', outcome: null, ended_day: 3 }, { id: 'c', outcome: null, ended_day: null }]);
    expect((await r.p.world.load())!.sieges).toEqual([]);
  });

  it('may end undecided, and remember what was pushed, who was cut off, and what everybody did that day', async () => {
    const url = await createDatabase('siegestalemate');
    let r = await open(url);
    const { player } = await enter(r.p, url);
    const running = siege('w', { stage: 'climax', days: 6.9, bossSpawned: true, pushed: 7.5, cutOff: true });
    const deed = { siegeId: 'w', characterId: player.characterId!, kills: 1, quests: 2, boss: 0, effort: 9, day: 6, today: 4.25 };
    r.p.world.save(change({ day: 7.9, sieges: [running], contributions: [deed] }));
    r.p.saver.afterTick();
    await r.close();
    r = await open(url);
    expect(await r.p.world.load()).toMatchObject({ sieges: [running], contributions: [deed] });
    const over = { ...running, stage: 'aftermath' as const, outcome: 'stalemate' as const, days: 7, resolvedAtDays: 7 };
    r.p.world.save(change({ day: 8, sieges: [over] }));
    r.p.saver.afterTick();
    await r.close();
    r = await open(url);
    // Its aftermath goes on, so it is still loaded.
    expect(await r.p.world.load()).toMatchObject({ sieges: [over] });
    for (const bad of ['pushed = -1', "outcome = 'draw'"]) await expect(sql(url, `update sieges set ${bad}`), bad).rejects.toThrow(/check constraint/);
  });

  it('a request and what it changed arrive together, even if there is an occasion to save in between', async () => {
    const url = await createDatabase('siegeattach');
    const r = await open(url);
    const audit = { actor: 'admin', address: 'test', action: 'siege.declare', target: 'dawnhold', request: {}, ok: true, before: null, after: null, message: null };
    const look = async (): Promise<string> => (await sql(url, "select (select count(*) from sieges) || ' ' || (select count(*) from admin_audit where ok) || ' ' || (select count(*) from admin_audit where not ok) as seen"))[0]!.seen;
    r.p.world.attach({ audit });
    let answered = false;
    const answer = r.p.world.settled().then(() => { answered = true; });
    // Something else is stored first: a request that was refused, and with it goes a transaction that knows nothing of the siege.
    r.p.world.audit({ ...audit, ok: false, message: 'No.' });
    r.p.saver.afterTick();
    await until('the refusal', async () => (await look()) === '0 0 1');
    await sleep(100);
    expect([await look(), answered]).toEqual(['0 0 1', false]);
    r.p.world.save(change({ sieges: [siege('a')] }));
    r.p.saver.afterTick();
    await answer;
    expect(await look()).toBe('1 1 1');
  });

  it('outlive the accounts of those who fought in them, and history is only ever told once', async () => {
    const url = await createDatabase('siegegone');
    const r = await open(url);
    const { player } = await enter(r.p, url);
    const ghost = randomUUID(), id = player.characterId!;
    const history = [{ id: randomUUID(), day: 1, kind: 'siege_declared' as const, node: 'dawnhold' as const, siegeId: 'a', text: 'Dawnhold is under siege.' }];
    for (let i = 0; i < 2; i++) {
      r.p.world.save(change({ sieges: [siege('a')], history, contributions: [ghost, id].map((characterId) => ({ siegeId: 'a', characterId, kills: 1, quests: 0, boss: 0, effort: 1 })), rewards: [reward(ghost, 1), reward(id, 1)] }));
      r.p.saver.afterTick();
      await r.p.world.settled();
    }
    expect(await sql(url, 'select character_id from siege_contributions')).toEqual([{ character_id: id }]);
    expect(await sql(url, 'select distinct character_id from pending_rewards')).toEqual([{ character_id: id }]);
    expect(await sql(url, 'select text, kind from world_history')).toEqual([{ text: 'Dawnhold is under siege.', kind: 'siege_declared' }]);
    expect(r.p.world.stuckForMs).toBe(0);
  });
});

describe('the end of a siege', () => {
  /**
   * Whatever is committed is what a crash would leave behind. One siege after the other is decided,
   * with everything that follows from it, while connections break and somebody looks at the database
   * all the time: each time they see either all of it or nothing.
   */
  it('is one moment for siege, town, modifiers, and players both present and absent', async () => {
    const url = await createDatabase('siegeend');
    const proxy = await createProxy(url);
    const r = await open(proxy.url);
    const [here, away] = [(await enter(r.p, url)).player, (await enter(r.p, url)).player];
    r.p.saver.detach(away);
    const town: NodeState = r.nodes.dawnhold;
    const eye = new pg.Client({ connectionString: url });
    await eye.connect();
    const look = async (): Promise<Record<string, number>> => (await eye.query(`select
      (select count(*) from sieges where outcome is not null)::int as decided, (select xp from nodes where id = 'dawnhold')::int as town, (select count(*) from world_modifiers)::int as modifiers,
      (select count(*) from pending_rewards)::int as promised, (select xp from characters where id = $1)::int as paid`, [here.characterId])).rows[0];
    let running = true, looks = 0;
    const seen = new Set<number>();
    const watcher = (async () => {
      while (running) {
        const s = await look(), n = s.decided!;
        expect(s).toEqual({ decided: n, town: n, modifiers: n, promised: n, paid: n });
        looks++; seen.add(n);
      }
    })();
    const list: ModifierRecord[] = [];
    let n = 0, cutAt = Date.now() + 300;
    for (const limit = Date.now() + 30_000; Date.now() < limit && (n < 60 || seen.size < 25);) {
      const s = siege(`e${++n}`);
      r.p.world.save(change({ day: n, clockMs: n, sieges: [s] }));
      r.p.saver.afterTick();
      await sleep(5);
      here.self.xp = town.xp = n;
      list.push(bonus(`m${n}`));
      r.p.world.save(change({ day: n, clockMs: n, sieges: [{ ...s, stage: 'aftermath', outcome: 'victory', meter: 100, days: 1, resolvedAtDays: 1 }], nodes: [copy(town)], modifiers: [...list], rewards: [reward(away.characterId!, 1)] }), [here.characterId!]);
      r.p.saver.afterTick();
      if (Date.now() > cutAt) { cutAt = Date.now() + 1200; await proxy.cut('refuse'); await sleep(20); await proxy.restore(); }
      await sleep(15);
    }
    expect(await r.close()).toEqual([]);
    running = false;
    await watcher;
    expect(await look()).toEqual({ decided: n, town: n, modifiers: n, promised: n, paid: n });
    await eye.end();
    expect(seen.size).toBeGreaterThanOrEqual(25);
    console.log(`${n} sieges decided, the database looked at ${looks} times`);
  }, 60_000);
});

describe('rewards for people who were away', () => {
  /** What they are worth is decided when they are collected: 50 experience and one item per bracket here. */
  const claim = (p: PlayerEntity, rewards: readonly WaitingReward[]): void => {
    for (const w of rewards) {
      const { bracket } = w.payload as { bracket: number };
      p.self.xp += 50 * bracket;
      p.inv = { ...p.inv, bag: [...p.inv.bag, ...Array.from({ length: bracket }, () => rollItem('charm', 4, 'rare', Math.random, randomUUID()))] };
      p.claimedRewards = [...p.claimedRewards, w.id];
    }
  };
  const state = async (url: string, id: string): Promise<any> => (await sql(url, `select c.xp, (select count(*)::int from character_items i where i.character_id = c.id) as items,
    (select count(*)::int from pending_rewards r where r.character_id = c.id and claimed_at is null) as waiting from characters c where id = $1`, [id]))[0];

  it('are paid once, together with being marked as paid, however often the connection breaks', async () => {
    const url = await createDatabase('rewards');
    const proxy = await createProxy(url);
    const r = await open(proxy.url);
    let { player, account } = await enter(r.p, url);
    const id = player.characterId!;
    r.p.saver.detach(player);
    for (let round = 1; round <= 6; round++) {
      const promised = [reward(id, 1), reward(id, 2)];
      r.p.world.save(change({ day: round, rewards: promised }));
      r.p.saver.afterTick();
      // At once: entering waits for a promise that is still on its way to the database.
      const loaded = (await r.p.characters.open(account, id))!;
      expect(loaded.rewards.map((w) => w.id).sort()).toEqual(promised.map((w) => w.id).sort());
      expect(loaded.rewards[0]!.payload).toMatchObject({ node: 'dawnhold', outcome: 'victory' });
      ({ player } = await enter(r.p, url, id, account));
      if (round % 2 === 0) { await proxy.cut('refuse'); setTimeout(() => void proxy.restore(), 100); }
      claim(player, loaded.rewards);
      r.p.saver.afterTick();
      await until('the payment', async () => { r.p.saver.afterTick(); return (await state(url, id)).waiting === 0; }, 10_000);
      expect(await state(url, id)).toEqual({ xp: round * 150, items: round * 3, waiting: 0 });
      r.p.saver.detach(player);
      await until('leaving', () => r.p.saver.unsaved === 0);
    }
    expect((await r.p.characters.open(account, id))!.rewards).toEqual([]);
  }, 60_000);

  it('stay where they are until somebody takes them', async () => {
    const r = await open(db);
    const { player, account } = await enter(r.p, db);
    const id = player.characterId!;
    r.p.world.save(change({ rewards: [reward(id, 1), reward(id, 1)] }));
    r.p.saver.afterTick();
    r.p.saver.detach(player);
    const first = (await r.p.characters.open(account, id))!;
    const again = (await enter(r.p, db, id, account)).player;
    // The bag had room for one of them only.
    claim(again, first.rewards.slice(0, 1));
    r.p.saver.afterTick();
    await r.p.saver.settled(id);
    r.p.saver.detach(again);
    expect((await r.p.characters.open(account, id))!.rewards).toEqual([first.rewards[1]]);
  });
});
