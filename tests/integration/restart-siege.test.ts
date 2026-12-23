import { NODES, type NodeId, type WireSiege } from '@frontier/shared';
import { describe, expect, it } from 'vitest';
import type { Bot } from '../bots/client.ts';
import { dev, elder, progress, quests, questXp, returnTo, start, worldOf } from './adventure.ts';
import { createDatabase, createHero, play, sleep, sql, until, type Hero } from './support.ts';

/** The promise of M5: a siege survives the process, and ends completely or not at all. */
const ADMIN = 'a-token-for-tests-only-0123456789';
/** One game day per minute. */
const ENV = { GAME_DAYS_PER_REAL_HOUR: '60', ADMIN_TOKEN: ADMIN };
type Server = Awaited<ReturnType<typeof start>>;

const admin = async (s: Server, path: string, body?: unknown): Promise<any> => {
  const a = await s.api.call(body === undefined ? 'GET' : 'POST', `/api/admin/${path}`, body, ADMIN);
  if (a.status !== 200) throw new Error(`${path}: ${a.status} ${JSON.stringify(a.body)}`);
  return a.body;
};
const siegesOf = (b: Bot): WireSiege[] => { let all: WireSiege[] = []; for (const m of b.messages) if (m.t === 'sieges') all = m.sieges; return all; };
/** What the dashboard does not show, straight from the database. Everything that was answered is in there. */
const openQuests = (db: string, siege: string): Promise<any[]> => sql(db, "select id, def ->> 'kind' as kind from siege_quests where siege_id = $1 and open order by created_at, id", [siege]);
const details = async (db: string): Promise<any[]> => sql(db, `select s.id, node, from_node, stage, intensity, outcome, declared_by, started_day, boss_spawned, boss_killed, meter, days,
  (select count(*)::int from siege_contributions c where c.siege_id = s.id) as contributors, (select jsonb_agg(q.id order by q.id) from siege_quests q where q.siege_id = s.id and q.open) as quests
  from sieges s where ended_day is null order by started_day, id`);
const modifiers = (db: string): Promise<any[]> => sql(db, 'select id, node, kind, payload, until_day from world_modifiers order by id');
const declare = async (s: Server, node: NodeId): Promise<string> => (await admin(s, 'siege', { node, intensity: 2 })).after.id;

/** Finish one of the quests of this siege and hand it in to the elder of the besieged town. */
async function help(db: string, b: Bot, siege: string): Promise<void> {
  dev(b, { k: 'god', on: true });
  const open = await openQuests(db, siege);
  // Hard to do by hand for a bot, but handed in like any other.
  const quest = open.find((q) => q.kind === 'siege_clear') ?? open[0];
  dev(b, { k: 'quest', id: quest.id, progress: 100 });
  await b.waitFor('the siege quest', () => quests(b).some((q) => q.def.id === quest.id && q.status === 'ready'));
  await elder(b, 'stonewake');
  const before = questXp(b);
  b.send({ t: 'quest', action: 'turnin', questId: quest.id });
  await b.waitFor('the reward', () => questXp(b) === before + 1);
}

/** Only a town within two steps of a stronghold can be besieged. */
async function settleTown(b: Bot, node: NodeId): Promise<void> {
  dev(b, { k: 'setNode', node, tier: 1 });
  await b.waitFor(node, () => worldOf(b).nodes[node]?.tier === 1);
}

describe('restart: sieges', () => {
  it('kill -9 in the middle of an assault: meter, stage, deeds, quests, modifiers and the clock are as they were', async () => {
    const db = await createDatabase('restartsiege');
    const s = await start(db, ENV);
    const hero = await createHero(s.api);
    const b = await play(s.url, hero);
    // An earlier victory next door, whose blessing is still in effect.
    dev(b, { k: 'setNode', node: 'ashen_ford', stronghold: 2 });
    await settleTown(b, 'highmoor');
    await settleTown(b, 'stonewake');
    const won = await declare(s, 'highmoor');
    await admin(s, `siege/${won}/end`, { outcome: 'victory' });
    const id = await declare(s, 'stonewake');
    await admin(s, `siege/${id}/set`, { day: 3.2, meter: 12 });
    await help(db, b, id);
    const half = (await openQuests(db, id))[0];
    dev(b, { k: 'quest', id: half.id, progress: 0 });
    await b.waitFor('another siege quest', () => quests(b).some((q) => q.def.id === half.id));
    await admin(s, 'clock', { scale: 45 });
    // More than the 5 seconds between two saves of the meter.
    await sleep(5500);
    const [before, blessings, log, me] = [await details(db), await modifiers(db), quests(b), progress(b)];
    const mine = siegesOf(b).find((x) => x.id === id)!.contributed;
    expect(mine.mine).toBeGreaterThan(0);
    s.child.process.kill('SIGKILL');
    await s.child.exited;
    await sleep(2000);

    const back = await returnTo(db, hero, ENV);
    const overview = await admin(back, 'overview'), after = overview.sieges;
    expect(overview.daysPerRealHour).toBeCloseTo(45, 6);
    expect(after.map((x: any) => x.id)).toEqual(before.map((x) => x.id));
    for (const [i, was] of before.entries()) {
      const is = after[i];
      expect([is.node, is.from, is.stage, is.intensity, is.outcome]).toEqual([was.node, was.from_node, was.stage, was.intensity, was.outcome]);
      // Up to one save interval older, or a moment further on; never the two seconds without a server.
      expect(Math.abs(is.days - was.days)).toBeLessThan(0.1);
      expect(Math.abs(is.meter - was.meter)).toBeLessThan(4);
    }
    expect(overview.modifiers).toHaveLength(1);
    // And what the new server has written since is still the same.
    await sleep(5500);
    expect(await modifiers(db)).toEqual(blessings);
    const same = ({ meter: _m, days: _d, ...rest }: any): object => rest;
    expect((await details(db)).map(same)).toEqual(before.map(same));
    await back.b.waitFor('the news of the siege', () => siegesOf(back.b).some((x) => x.id === id));
    const now = siegesOf(back.b).find((x) => x.id === id)!;
    expect(now.contributed).toEqual(mine);
    expect(now.stage).toBe('assault');
    await back.b.waitFor('the quest log', () => quests(back.b).length > 0);
    expect(quests(back.b).map((q) => [q.def, q.progress, q.status])).toEqual(log.map((q) => [q.def, q.progress, q.status]));
    expect(progress(back.b)).toMatchObject({ level: me.level, xp: me.xp, inv: me.inv });
    console.log(`kill -9: siege of ${now.node} in ${now.stage}, meter ${now.meter.toFixed(1)}, day ${now.days.toFixed(2)}, ${now.contributed.mine} points by this player, 1 modifier, clock at ${overview.daysPerRealHour} days per hour`);
  }, 120_000);

  it('kill -9 after a siege that nobody fought, with things in the bank: nobody has won or lost anything, and the bank is as it was', async () => {
    const db = await createDatabase('stalemate');
    const s = await start(db, ENV);
    const hero = await createHero(s.api), id = hero.character.id;
    const put = (pos: number): Promise<any[]> => sql(db, "insert into character_items (uid, character_id, base, name, slot, rarity, ilvl, req, stats, look, location, bag_pos) values (gen_random_uuid(), $1, 'charm', 'Kept', 'trinket', 'rare', 3, 1, '{\"hp\": 5}', 'trinket/jewel/gold', 'bank', $2)", [id, pos]);
    for (let i = 0; i < 3; i++) await put(i);
    const bank = (): Promise<any[]> => sql(db, "select uid, bag_pos, stats from character_items where character_id = $1 and location = 'bank' order by bag_pos", [id]);
    const b = await play(s.url, hero);
    await settleTown(b, 'stonewake');
    dev(b, { k: 'giveItem', base: 'sword', ilvl: 5 });
    await until('the sword to be stored', async () => (await sql(db, "select 1 from character_items where character_id = $1 and location = 'bag'", [id])).length === 1);
    // Into the bank with it, at the storehouse of Dawnhold.
    const chest = () => [...b.entities.values()].find((e) => e.d === 'storehouse_chest' && Math.hypot(e.x - NODES.dawnhold.x, e.z - NODES.dawnhold.z) < 40);
    await elder(b, 'dawnhold');
    await b.waitFor('the storehouse', () => chest() !== undefined);
    dev(b, { k: 'teleport', x: chest()!.x, z: chest()!.z + 1.6 });
    await b.waitFor('standing before it', () => chest() !== undefined && Math.hypot(chest()!.x - b.server!.x, chest()!.z - b.server!.z) < 3.5);
    b.send({ t: 'interact', id: chest()!.id });
    await b.waitFor('the bank to open', () => b.messages.some((m) => m.t === 'bank' && m.items?.length === 3));
    b.send({ t: 'bank', action: 'deposit', uid: progress(b).inv.bag[0]!.uid });
    await until('the sword to be in the bank', async () => (await bank()).length === 4);
    const kept = await bank();
    const siege = await declare(s, 'stonewake');
    const look = async (): Promise<any> => (await sql(db, `select s.outcome, s.stage, s.pushed, (select stronghold from nodes where id = s.from_node) as enemy, (select tier from nodes where id = s.node) as town, (select count(*)::int from world_modifiers) as modifiers,
      (select count(*)::int from pending_rewards) as rewards from sieges s where id = $1`, [siege]))[0];
    const before = await look();
    await admin(s, `siege/${siege}/set`, { day: 6.95, meter: 0 });
    await admin(s, 'clock', { scale: 120 });
    await until('the week to be over', async () => (await look()).outcome !== null, 30_000);
    s.child.process.kill('SIGKILL');
    await s.child.exited;
    const back = await returnTo(db, hero, ENV);
    expect(await look()).toEqual({ ...before, outcome: 'stalemate', stage: 'aftermath' });
    expect((await admin(back, 'overview')).sieges).toMatchObject([{ id: siege, outcome: 'stalemate', stage: 'aftermath' }]);
    dev(back.b, { k: 'giveItem', base: 'bow', ilvl: 5 });
    await until('the next save', async () => (await sql(db, "select 1 from character_items where character_id = $1 and location = 'bag'", [id])).length === 1);
    expect(await bank()).toEqual(kept);
  }, 120_000);

  it('kill -9 in the very moment a siege is decided: siege, map, modifiers and every reward, or nothing', async () => {
    const rounds = Number(process.env.SIEGE_END_ROUNDS || 4);
    let decided = 0;
    for (let round = 0; round < rounds; round++) {
      const db = await createDatabase(`decided${round}`);
      const s = await start(db, ENV);
      const [here, away] = [await createHero(s.api), await createHero(s.api)];
      const b = await play(s.url, here);
      await settleTown(b, 'stonewake');
      const id = await declare(s, 'stonewake');
      await help(db, b, id);
      const gone = await play(s.url, away);
      await help(db, gone, id);
      await gone.close();
      await until('them to have left', async () => (await admin(s, 'overview')).online.length === 1);
      const look = async (): Promise<any> => (await sql(db, `select s.outcome, (select stronghold from nodes where id = s.from_node) as enemy, (select count(*)::int from world_modifiers) as modifiers,
        (select count(*)::int from pending_rewards where character_id = $2) as promised, (select level * 100000 + xp from characters where id = $1) as mine, (select count(*)::int from character_items where character_id = $1) as items,
        (select count(*)::int from admin_audit where action = 'siege.end') as audited from sieges s`, [here.character.id, away.character.id]))[0];
      await s.api.characters(here.token); // waits for the character's last save
      const before = await look();
      expect(before).toMatchObject({ outcome: null, modifiers: 0, promised: 0, audited: 0 });

      // Nobody waits for this answer; the process dies somewhere around it.
      const answer = admin(s, `siege/${id}/end`, { outcome: 'victory' }).then(() => true, () => false);
      // In the last round the answer does arrive, and an answer is a promise: it has to be stored by then.
      const promised = round === rounds - 1 ? await answer : void (await sleep(15 + (round % 7) * 30));
      s.child.process.kill('SIGKILL');
      await s.child.exited;
      const after = await look();
      if (promised) expect(after.outcome).toBe('victory');
      if (after.outcome === null) expect(after).toEqual(before);
      else {
        decided++;
        expect(after).toMatchObject({ outcome: 'victory', promised: 1, audited: 1 });
        expect(after.modifiers).toBeGreaterThan(0);
        expect(after.enemy).toBeLessThan(before.enemy);
        expect(after.mine).toBeGreaterThan(before.mine);
      }

      // Whoever was away is paid on their return, and only then.
      if (round === rounds - 1) await paidOnce(db, away);
    }
    expect(decided).toBeGreaterThan(0);
    console.log(`kill -9 while a siege is decided, ${rounds} times: ${decided} stored completely, ${rounds - decided} not at all, 0 in between`);
  }, 600_000);

  async function paidOnce(db: string, away: Hero): Promise<void> {
    const worth = async (): Promise<any> => (await sql(db, `select level * 100000 + xp as xp, (select count(*)::int from character_items where character_id = c.id) as items,
      (select count(*)::int from pending_rewards where character_id = c.id and claimed_at is null) as waiting from characters c where id = $1`, [away.character.id]))[0];
    const poor = await worth();
    expect(poor.waiting).toBe(1);
    let back = await returnTo(db, away, ENV);
    await until('the payment', async () => (await worth()).waiting === 0);
    const rich = await worth();
    expect(rich.xp).toBeGreaterThan(poor.xp);
    // Dead right after being paid, and back again: no second time.
    back.child.process.kill('SIGKILL');
    await back.child.exited;
    back = await returnTo(db, away, ENV);
    await sleep(400);
    expect(await worth()).toEqual(rich);
    back.child.process.kill('SIGKILL');
    await back.child.exited;
  }
});
