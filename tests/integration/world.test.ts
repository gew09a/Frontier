import { FRONTIER, NODES, SANDBOX, type NodeId } from '@frontier/shared';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Bot } from '../bots/client.ts';
import { boot, createDatabase, createHero, play, sql, until } from './support.ts';

/** The living world on a real server, seen from the database. Restarts: restart.test.ts. The store alone: world-store.test.ts. */
let db: string;
beforeAll(async () => { db = await createDatabase('living'); });

const BOTH = { zones: [SANDBOX, FRONTIER], saveEveryMs: 300, flushCountersMs: 300 };
const node = async (id: NodeId): Promise<any> => (await sql(db, 'select * from nodes where id = $1', [id]))[0];
const dev = (b: Bot, cmd: Extract<Parameters<Bot['send']>[0], { t: 'dev' }>['cmd']): void => b.send({ t: 'dev', cmd });

describe('the living world', () => {
  it('stores a real quest from the elder to the last row, and counts it', async () => {
    const s = await boot(db, BOTH);
    const hero = await createHero(s.api);
    expect(hero.character.zone).toBe('frontier');
    const b = await play(s.url, hero);
    dev(b, { k: 'god', on: true });
    const { x, z } = NODES.dawnhold;
    const elder = () => [...b.entities.values()].find((e) => e.d === 'elder' && Math.hypot(e.x - x, e.z - z) < NODES.dawnhold.radius);
    await b.waitFor('the elder', () => elder() !== undefined);
    const at = { x: elder()!.x, z: elder()!.z };
    dev(b, { k: 'teleport', x: at.x, z: at.z + 2 });
    await b.waitFor('the elder up close', () => elder() !== undefined && Math.hypot(b.server!.x - at.x, b.server!.z - at.z) < 4);
    b.send({ t: 'quest', action: 'accept', questId: 'cull:dawnhold' });
    await until('the accepted quest', async () => (await sql(db, 'select * from character_quests where character_id = $1', [hero.character.id])).length === 1);
    expect((await sql(db, 'select * from character_quests where character_id = $1', [hero.character.id]))[0]).toMatchObject({ quest_id: 'cull:dawnhold', status: 'active', progress: 0, def: { kind: 'cull', node: 'dawnhold' } });

    dev(b, { k: 'quest', id: 'cull:dawnhold', progress: 6 });
    b.send({ t: 'quest', action: 'turnin', questId: 'cull:dawnhold' });
    await b.waitFor('the reward', () => b.events.some((e) => e.e === 'xp' && e.reason === 'quest'));
    await until('everything', async () => (await node('dawnhold')).xp > 0);
    const [row] = await sql(db, `select c.xp, c.level, q.status, q.cooldown_until, w.clock_ms from characters c join character_quests q on q.character_id = c.id, world_state w where c.id = $1`, [hero.character.id]);
    expect(row).toMatchObject({ level: b.me.lvl, xp: b.self.xp, status: 'cooldown' });
    expect(row!.cooldown_until - row!.clock_ms).toBeGreaterThan(290_000);
    const counted = () => sql(db, "select counter, node, detail, value from world_counters where counter like 'quest%' order by counter");
    await until('the counters', async () => (await counted()).length === 2);
    expect(await counted()).toEqual([
      { counter: 'quest_accepts', node: 'dawnhold', detail: 'cull', value: 1 },
      { counter: 'quest_completions', node: 'dawnhold', detail: 'cull', value: 1 },
    ]);
  });

  it('stores tiers and strongholds at once, and never a map that breaks its own rules', async () => {
    const s = await boot(db, BOTH);
    const b = await play(s.url, await createHero(s.api));
    dev(b, { k: 'setNode', node: 'amberfield', tier: 2 });
    dev(b, { k: 'setNode', node: 'grimwatch', stronghold: 1 });
    // Wishes that must not come true.
    dev(b, { k: 'setNode', node: 'cinder_throne', owner: 'player', tier: 4 });
    dev(b, { k: 'setNode', node: 'millbrook', owner: 'ai', stronghold: 3 });
    await until('the changes', async () => (await node('amberfield')).tier === 2 && (await node('grimwatch')).stronghold === 1, 1500);
    dev(b, { k: 'advanceDays', days: 60 });
    await until('a much later day', async () => (await sql(db, 'select day from world_state'))[0]!.day >= 60);
    expect(await node('cinder_throne')).toMatchObject({ owner: 'ai', stronghold: 3, tier: 0 });
    expect((await node('millbrook')).owner).not.toBe('ai');
    expect(s.logs.filter((l) => l.includes('refused'))).toEqual([]);
    expect((await s.api.call('GET', '/api/health')).body).toMatchObject({ ok: true, db: true });
  });

  it('remembers in which zone someone was', async () => {
    const s = await boot(db, BOTH);
    const hero = await createHero(s.api);
    let b = await play(s.url, hero);
    dev(b, { k: 'scene', id: 'combat_sandbox' });
    await b.waitFor('the sandbox', () => b.messages.some((m) => m.t === 'zone' && m.zone === 'sandbox'));
    await b.close();
    await until('leaving', () => [...s.world.zones.values()].every((zone) => zone.players.size === 0));
    expect((await s.api.characters(hero.token))[0]!.zone).toBe('sandbox');
    b = await play(s.url, hero);
    expect(b.messages.find((m) => m.t === 'welcome')).toMatchObject({ zone: 'sandbox' });
  });

  it('has one server: when a second one starts, the first says so and stops', async () => {
    let stopped: readonly string[] | null = null;
    const old = await boot(db, { ...BOTH, onGiveUp: (unsaved) => { stopped = unsaved; } });
    const b = await play(old.url, await createHero(old.api));
    await boot(db, BOTH);
    await expect(b.waitFor('never', () => false, 15_000)).rejects.toThrow('connection closed (1001');
    expect(b.messages.some((m) => m.t === 'notice' && m.text.includes('continues on another server'))).toBe(true);
    await until('the old server to stop', () => stopped !== null);
    expect(stopped).toEqual([]);
  }, 30_000);
});
