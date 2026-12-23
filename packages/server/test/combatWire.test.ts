import type { EnemySpawn, GameEvent, ZoneDef } from '@frontier/shared';
import { afterEach, describe, expect, it } from 'vitest';
import { createBot, type Bot, type BotOptions } from '../../../tests/bots/client.ts';
import { emptyField } from '../../../tests/bots/arena.ts';
import type { StartOptions } from '../src/server.ts';
import { bootServer, sleep } from './helpers.ts';

/** Combat over real sockets: what only shows up with latency and per-client snapshots. */
const cleanup: (() => Promise<unknown>)[] = [];
afterEach(async () => { while (cleanup.length > 0) await cleanup.pop()!(); });

async function boot(zone: ZoneDef, opts: StartOptions = {}): ReturnType<typeof bootServer> {
  const server = await bootServer({ zones: [zone], ...opts });
  cleanup.push(() => server.close());
  return server;
}
async function bot(opts: BotOptions): Promise<Bot> {
  const b = await createBot(opts);
  cleanup.push(() => b.close());
  return b;
}
const field = (enemy: EnemySpawn['enemy']): ZoneDef => emptyField([{ enemy, x: 0, z: 0, roam: 0 }], 40);
const teleport = async (b: Bot, x: number, z: number): Promise<void> => {
  b.send({ t: 'dev', cmd: { k: 'teleport', x, z } });
  await b.waitFor('teleport', () => Math.hypot((b.server?.x ?? 99) - x, (b.server?.z ?? 99) - z) < 0.5);
};
const find = <E extends GameEvent['e']>(b: Bot, e: E, match: (ev: Extract<GameEvent, { e: E }>) => boolean = () => true): Extract<GameEvent, { e: E }> | undefined =>
  b.events.find((ev): ev is Extract<GameEvent, { e: E }> => ev.e === e && match(ev as Extract<GameEvent, { e: E }>));

describe('fair telegraphs at 120 ms RTT', () => {
  it('spares the bot that leaves right before the end on its own clock, hits the one that stays', async () => {
    const zone = field('brute');
    const s = await boot(zone, { simLatencyMs: 120 });
    await sleep(120);
    const brute = [...s.world.startZone.enemies.values()][0]!;
    brute.def = { ...brute.def, abilities: ['e_ground_slam'], auto: { ...brute.def.auto, range: -10 } };
    const stays = await bot({ url: s.url, zoneDef: zone, name: 'Stays' });
    const leaves = await bot({ url: s.url, zoneDef: zone, name: 'Leaves' });
    await sleep(1500);
    // Measured with server-initiated pings, close to the real one-way trip.
    const measured = [...s.world.startZone.players.values()].map((p) => p.oneWayMs);
    for (const m of measured) { expect(m).toBeGreaterThan(55); expect(m).toBeLessThan(75); }

    await teleport(stays, 0, 3.5);
    await teleport(leaves, 3.5, 0);
    await stays.waitFor('slam', () => !!find(stays, 'tele'), 15_000);
    await leaves.waitFor('slam', () => !!find(leaves, 'tele'), 2000);
    const t = find(leaves, 'tele')!;
    const r = t.shape.k === 'circle' ? t.shape.r : 0;
    // Wait just inside the edge, on the far side of the danger...
    const dx = leaves.predicted.x - t.x, dz = leaves.predicted.z - t.z, d = Math.hypot(dx, dz);
    const edge = { x: t.x + (dx / d) * (r - 0.2), z: t.z + (dz / d) * (r - 0.2) };
    while (leaves.serverNow() < t.end - 140) { leaves.moveToward(edge.x, edge.z); await sleep(5); }
    // ...and step out with a tenth of a second to spare on this bot's own screen.
    while (leaves.serverNow() < t.end + 250) { leaves.moveToward(t.x + (dx / d) * 9, t.z + (dz / d) * 9); await sleep(5); }
    leaves.stop();
    await sleep(400);
    const slam = (b: Bot) => (ev: Extract<GameEvent, { e: 'dmg' }>): boolean => ev.abil === 'e_ground_slam' && ev.dst === b.id;
    expect(find(stays, 'dmg', slam(stays))).toBeDefined();
    expect(find(leaves, 'dmg', slam(leaves))).toBeUndefined();
  });

  it('predicts Disengage to the centimetre', async () => {
    const zone = field('skirmisher');
    const s = await boot(zone, { simLatencyMs: 120, simJitterMs: 10 });
    const r = await bot({ url: s.url, zoneDef: zone, classId: 'ranger' });
    await sleep(500);
    r.resetStats();
    r.input.mx = 1; r.input.yaw = 0.7;
    await sleep(200);
    const before = { x: r.predicted.x, z: r.predicted.z };
    r.cast('disengage', null);
    await sleep(500);
    expect(Math.hypot(r.predicted.x - before.x, r.predicted.z - before.z)).toBeGreaterThan(7);
    await sleep(500);
    expect(find(r, 'dash', (e) => e.id === r.id)).toBeDefined();
    expect(r.reconcileStats().count).toBeGreaterThan(15);
    expect(r.reconcileStats().max).toBeLessThan(0.05);
  });
});

describe('personal state over the wire', () => {
  it('shows loot only to its owner, then clears it, and respawn resends the world', async () => {
    const zone = field('champion');
    const s = await boot(zone);
    const killer = await bot({ url: s.url, zoneDef: zone, name: 'Killer' });
    const watcher = await bot({ url: s.url, zoneDef: zone, name: 'Watcher', classId: 'mage' });
    await teleport(watcher, 0, 20);
    await teleport(killer, 0, 12);
    await killer.waitFor('champion', () => [...killer.entities.values()].some((e) => e.d === 'champion'));
    const boss = [...killer.entities.values()].find((e) => e.d === 'champion')!.id;
    killer.send({ t: 'dev', cmd: { k: 'kill', id: boss } });
    await killer.waitFor('loot flag', () => killer.entities.get(boss)?.loot === true);
    expect(killer.entities.get(boss)).toMatchObject({ st: 'dead', hp: 0 });
    expect(watcher.entities.get(boss)!.loot).toBeUndefined();
    expect(killer.me.lvl).toBeGreaterThan(1);
    expect(find(watcher, 'xp')).toBeUndefined();
    killer.moveToward(0, 3);
    await killer.waitFor('close enough', () => killer.server!.z < 4);
    killer.stop();
    killer.send({ t: 'loot', id: boss });
    await killer.waitFor('loot', () => !!find(killer, 'loot'));
    await killer.waitFor('flag cleared', () => killer.entities.get(boss)?.loot === false);
    expect(killer.messages.some((m) => m.t === 'inv' && m.inv.bag.length > 0)).toBe(true);
    expect(find(watcher, 'loot')).toBeUndefined();

    const p = s.world.startZone.players.get(killer.id)!;
    p.hp = 0.5;
    const { die } = await import('../src/sim/combat/death.ts');
    die(s.world.startZone, p, null);
    await killer.waitFor('death', () => killer.me.st === 'dead');
    killer.send({ t: 'respawn' });
    await killer.waitFor('zone', () => killer.messages.filter((m) => m.t === 'zone').length === 2);
    await killer.waitFor('life', () => killer.me.st === 'idle' && killer.me.hp === killer.me.mhp);
    expect(killer.me.auras.map((a) => a.id)).toEqual(['spawn_shield']);
  });
});

describe('dev commands', () => {
  it('level, giveItem, kill, god, heal and the sandbox scene do what they say', async () => {
    const s = await boot(field('brute'));
    const b = await bot({ url: s.url, zoneDef: field('brute'), classId: 'mage' });
    const p = s.world.startZone.players.get(b.id)!;
    b.send({ t: 'dev', cmd: { k: 'level', level: 4 } });
    await b.waitFor('level', () => b.me.lvl === 4 && b.me.hp === b.me.mhp && b.me.mhp > 120);
    b.send({ t: 'dev', cmd: { k: 'giveItem', base: 'staff', ilvl: 6, rarity: 'rare' } });
    b.send({ t: 'dev', cmd: { k: 'giveItem', base: 'excalibur', ilvl: 12 } });
    await b.waitFor('item', () => p.inv.bag.length === 1 && b.messages.some((m) => m.t === 'notice' && m.text.includes('excalibur')));
    const power = b.self.stats.power;
    b.send({ t: 'equip', uid: p.inv.bag[0]!.uid });
    await b.waitFor('power', () => b.self.stats.power > power);

    p.hp = 10; p.self.res = 1;
    b.send({ t: 'dev', cmd: { k: 'heal' } });
    await b.waitFor('refill', () => b.me.hp === b.me.mhp && b.self.res === b.self.mres);
    b.send({ t: 'dev', cmd: { k: 'god', on: true } });
    await b.waitFor('god', () => p.god);

    await b.waitFor('brute', () => [...b.entities.values()].some((e) => e.d === 'brute'));
    const id = [...b.entities.values()].find((e) => e.d === 'brute')!.id;
    b.send({ t: 'dev', cmd: { k: 'kill', id } });
    await b.waitFor('kill', () => b.entities.get(id)?.st === 'dead' && b.events.some((e) => e.e === 'xp'));
    b.send({ t: 'dev', cmd: { k: 'scene', id: 'combat_sandbox' } });
    await b.waitFor('fresh field', () => !b.entities.has(id) && [...b.entities.values()].some((e) => e.d === 'brute' && e.st === 'idle'));
  });
});
