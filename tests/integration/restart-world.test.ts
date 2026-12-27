import { type NodeId, type WireNode } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import { dev, elder, progress, quests, questXp, returnTo, shapeTheWorld, start, worldOf } from './adventure.ts';
import { createDatabase, createHero, play, sleep, sql, until } from './support.ts';

/** The promise of M4: the living world and everyone's quests survive the process as well. */
let db: string;
beforeAll(async () => { db = await createDatabase('restartworld'); });

describe('restart: the living world', () => {
  /** One game day per minute: fast enough to see time pass, slow enough for the map to hold still. */
  const CLOCK = { GAME_DAYS_PER_REAL_HOUR: '60' };
  const shape = (n: WireNode): unknown => [n.id, n.owner, n.tier, n.stronghold, n.ruined, n.cap, n.capBy];

  it('kill -9: the map, the game clock and quests are as they were, and no time has passed', async () => {
    const s = await start(db, CLOCK);
    const hero = await createHero(s.api);
    const b = await play(s.url, hero);
    await shapeTheWorld(b);
    await sleep(1000);
    const [world, log, me] = [worldOf(b), quests(b), progress(b)];
    s.child.process.kill('SIGKILL');
    await s.child.exited;
    // Eight seconds would be more than an eighth of a day.
    await sleep(8000);

    const since = performance.now(), back = await returnTo(db, hero, CLOCK);
    const joined = Date.now();
    await back.b.waitFor('the map', () => Object.keys(worldOf(back.b).nodes).length === 9);
    const after = worldOf(back.b);
    expect(Object.values(after.nodes).map(shape)).toEqual(Object.values(world.nodes).map(shape));
    for (const id of Object.keys(world.nodes) as NodeId[]) {
      expect(after.nodes[id].xp, id).toBe(world.nodes[id].xp);
      // The enemy creeps on while the server runs: at most by what a few seconds are worth.
      expect(Math.abs(after.nodes[id].growth - world.nodes[id].growth), id).toBeLessThan(2);
      expect(Math.abs(after.nodes[id].pressure - world.nodes[id].pressure), id).toBeLessThan(2);
    }
    expect(world.nodes.dawnhold.xp).toBeGreaterThan(0);
    // At most the last few seconds are repeated, and the time without a server never happened.
    expect(after.day).toBeGreaterThan(world.day - 7 / 60);
    expect(after.day - world.day).toBeLessThan((performance.now() - since) / 60_000 + 2 / 60); // It runs from when the new server stands, however long a busy machine takes to walk in; the eight seconds before are more than that.

    expect(progress(back.b)).toMatchObject({ level: me.level, xp: me.xp, inv: me.inv });
    await back.b.waitFor('the quest log', () => quests(back.b).length > 0);
    expect(quests(back.b).map((q) => [q.def, q.progress, q.status])).toEqual(log.map((q) => [q.def, q.progress, q.status]));
    expect(quests(back.b)).toMatchObject([{ def: { id: 'cull:amberfield' }, progress: 3, status: 'active' }]);

    // The quest that was paid cannot be handed in again, and is still on its cooldown.
    back.b.send({ t: 'interact', id: await elder(back.b) });
    await back.b.waitFor('the offers', () => back.b.messages.some((m) => m.t === 'offers'));
    const offers = back.b.messages.findLast((m) => m.t === 'offers')!;
    const cull = offers.quests.find((q) => q.def.id === 'cull:dawnhold')!;
    expect(cull).toMatchObject({ status: 'cooldown', waitSec: expect.any(Number) });
    expect(cull.waitSec!).toBeGreaterThan(300 - 10 - (Date.now() - joined) / 1000);
    back.b.send({ t: 'quest', action: 'turnin', questId: 'cull:dawnhold' });
    await sleep(300);
    expect(questXp(back.b)).toBe(0);

    // The rules hold for a map that came out of the database: next to a City nothing grows past a Town.
    dev(back.b, { k: 'addNodeXp', node: 'highmoor', amount: 100_000 });
    await back.b.waitFor('Highmoor to grow', () => worldOf(back.b).nodes.highmoor.tier > 0);
    await sleep(300);
    expect(worldOf(back.b).nodes.highmoor).toMatchObject({ tier: 2, cap: 2, capBy: 'stonewake' });
    console.log(`kill -9: 9 nodes, day ${after.day.toFixed(3)} (was ${world.day.toFixed(3)}, 3 s down), quest at ${quests(back.b)[0]!.progress}/6, turned-in quest on cooldown for ${cull.waitSec} s`);
  }, 90_000);

  it('kill -9 in the very moment a quest is turned in: player, quest and town always agree', async () => {
    const rounds = Number(process.env.TURN_IN_ROUNDS || 6);
    let s = await start(db, CLOCK);
    const hero = await createHero(s.api);
    let b = await play(s.url, hero);
    /** Straight from the database, while no server is running or everything has settled. */
    const stored = async (): Promise<{ player: number; quest: string; town: number }> => (await sql(db, `select c.xp as player, n.xp as town, q.status as quest
      from characters c join character_quests q on q.character_id = c.id and q.quest_id = 'cull:dawnhold', nodes n where c.id = $1 and n.id = 'dawnhold'`, [hero.character.id]))[0] as never;
    let paid = 0, unpaid = 0;
    for (let round = 0; round < rounds; round++) {
      await b.waitFor('the map', () => Object.keys(worldOf(b).nodes).length === 9);
      dev(b, { k: 'god', on: true });
      await elder(b);
      dev(b, { k: 'level', level: 5 });
      dev(b, { k: 'quest', id: 'cull:dawnhold', progress: 6 });
      dev(b, { k: 'setNode', node: 'dawnhold', tier: 1, xp: 0 });
      // Node experience is stored within seconds, a new tier at once, and with it everything that is waiting.
      dev(b, { k: 'setNode', node: 'highmoor', tier: round % 2 ? 1 : 0 });
      dev(b, { k: 'setNode', node: 'highmoor', tier: round % 2 ? 0 : 1 });
      await until('the starting point to be stored', async () => { const d = await stored(); return d?.player === 0 && d.town === 0 && d.quest === 'ready'; });
      // The blow falls somewhere between "not yet" and "long done".
      b.send({ t: 'quest', action: 'turnin', questId: 'cull:dawnhold' });
      await sleep((round % 8) * 12);
      s.child.process.kill('SIGKILL');
      await s.child.exited;
      const left = await stored();
      expect([{ player: 0, town: 0, quest: 'ready' }, { player: expect.any(Number), town: expect.any(Number), quest: 'cooldown' }]).toContainEqual(left);
      expect(left.town > 0, JSON.stringify(left)).toBe(left.player > 0);
      expect(left.quest, JSON.stringify(left)).toBe(left.player > 0 ? 'cooldown' : 'ready');
      if (left.player > 0) paid++; else unpaid++;
      s = await start(db, CLOCK);
      b = await play(s.url, hero);
      expect(b.self.xp).toBe(left.player);
      expect(quests(b).some((q) => q.def.id === 'cull:dawnhold') || (await b.waitFor('the log', () => b.messages.some((m) => m.t === 'quests')).then(() => quests(b).some((q) => q.def.id === 'cull:dawnhold'), () => false))).toBe(left.player === 0);
    }
    console.log(`kill -9 while turning in a quest, ${rounds} times: ${paid} stored completely, ${unpaid} not at all, 0 in between`);
  }, 600_000);

  it('graceful: the map is stored to the last point of experience', async () => {
    const s = await start(db, CLOCK);
    const hero = await createHero(s.api);
    const b = await play(s.url, hero);
    await b.waitFor('the map', () => Object.keys(worldOf(b).nodes).length === 9);
    const xp = worldOf(b).nodes.dawnhold.xp;
    dev(b, { k: 'addNodeXp', node: 'dawnhold', amount: 40 });
    await b.waitFor('more experience', () => worldOf(b).nodes.dawnhold.xp !== xp);
    const before = worldOf(b), since = performance.now();
    s.child.process.send!('shutdown');
    expect(await s.child.exited).toEqual({ code: 0, signal: null });
    const back = await returnTo(db, hero, CLOCK);
    await back.b.waitFor('the map', () => Object.keys(worldOf(back.b).nodes).length === 9);
    const after = worldOf(back.b);
    expect(Object.values(after.nodes).map((n) => [shape(n), n.xp])).toEqual(Object.values(before.nodes).map((n) => [shape(n), n.xp]));
    // One game day per minute. A busy machine takes its time, so what counts is that the clock has not gone faster than ours, nor back.
    expect(after.day).toBeGreaterThanOrEqual(before.day);
    expect(after.day - before.day).toBeLessThan((performance.now() - since) / 60_000 + 1 / 60);
  }, 60_000);
});
