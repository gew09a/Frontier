import { afterEach, describe, expect, it } from 'vitest';
import { DUNGEONS, SANDBOX, buildNav, groundOf, navField, wayPoint, type ServerMsg } from '@frontier/shared';
import { teleportPlayer } from '../../packages/server/src/sim/teleport.ts';
import { startServer, type RunningServer } from '../../packages/server/src/server.ts';
import { createBot, type Bot } from '../bots/client.ts';

/** Two people over real lines: they find each other, go in together, walk as they see it, and come out where they went in. */
let server: RunningServer | null = null, bots: Bot[] = [];
afterEach(async () => { for (const b of bots) await b.close(); bots = []; await server?.close(); server = null; });
const last = <T extends ServerMsg['t']>(b: Bot, t: T): Extract<ServerMsg, { t: T }> | undefined => b.messages.filter((m): m is Extract<ServerMsg, { t: T }> => m.t === t).at(-1);
const sleep = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); });

const id = 'drowned_abbey', def = DUNGEONS[id];
async function walk(b: Bot, x: number, z: number, near = 0.8, limitMs = 25_000): Promise<void> {
  const nav = buildNav(b.world, groundOf(id).inside, 0.5, true), field = navField(nav, x, z, 2400), t0 = performance.now();
  while (Math.hypot(b.predicted.x - x, b.predicted.z - z) > near) {
    if (performance.now() - t0 > limitMs) throw new Error(`never got to ${x}, ${z}: still at ${b.predicted.x.toFixed(1)}, ${b.predicted.z.toFixed(1)}`);
    const w = wayPoint(field, b.predicted.x, b.predicted.z) ?? { x, z }, dx = w.x - b.predicted.x, dz = w.z - b.predicted.z, l = Math.hypot(dx, dz) || 1;
    b.input.mx = dx / l; b.input.mz = dz / l; b.input.yaw = Math.atan2(dx, dz);
    await sleep(25);
  }
  b.stop();
}

describe('a party in a dungeon', () => {
  it('goes in together, walks as it sees itself walk, and comes out again', async () => {
    server = await startServer({ ephemeral: true, zones: [{ ...SANDBOX, spawns: [] }], devCommands: true, log: () => {} });
    const url = `ws://127.0.0.1:${server.port}/ws`, a = await createBot({ url, name: 'Anna', classId: 'warrior', latencyMs: 60 }), b = await createBot({ url, name: 'Bert', classId: 'mage', latencyMs: 60 });
    bots = [a, b];
    a.send({ t: 'party', cmd: { k: 'invite', name: 'bert' } });
    await b.waitFor('an invitation', () => last(b, 'partyInvite')?.from === 'Anna');
    b.send({ t: 'party', cmd: { k: 'accept' } });
    await a.waitFor('company', () => last(a, 'party')?.party?.members.length === 2);
    await a.waitFor('news of the other', () => (last(a, 'partyVitals')?.v.length ?? 0) > 0);
    for (const x of [a, b]) x.send({ t: 'dev', cmd: { k: 'dungeon', id } });
    for (const x of [a, b]) await x.waitFor('the abbey', () => last(x, 'zone')?.zone === id && last(x, 'dungeon')?.state?.id === id);
    await a.waitFor('each other', () => a.entities.has(b.id) && b.entities.has(a.id));
    const copies = [...server.world.zones.values()].filter((z) => z.def.id === id);
    expect(copies).toHaveLength(1);
    await sleep(700);
    expect(last(a, 'dungeon')!.state!.size).toBe(2);
    // Nobody bothers them on this walk: it is about corners, stairs and doorways.
    for (const p of copies[0]!.players.values()) p.god = true;
    a.resetStats();
    // Out of the lodge, round the four corners of the Fourteen Steps and down to where the valley opens.
    const steps = groundOf(id).height(a.predicted.x, a.predicted.z);
    await walk(a, 102.8, 118); await walk(a, 97.6, 109.4); await walk(a, 80, 100.8); await walk(a, 60, 86);
    expect(groundOf(id).roomAt(a.predicted.x, a.predicted.z)?.id).toBe('sight');
    expect(steps - a.predicted.y).toBeGreaterThan(10);
    const s = a.reconcileStats();
    expect(s.max).toBeLessThan(0.02);
    expect(a.violations).toEqual([]);
    expect(a.predicted.y).toBeCloseTo(groundOf(id).height(a.predicted.x, a.predicted.z), 1);
    // Out by the lodge: before the door there is none on this server, so back to where the coach was.
    { const out = def.fixtures.find((f) => f.id === 'exit')!; await walk(b, out.x + Math.sin(out.yaw) * 1.4, out.z + Math.cos(out.yaw) * 1.4, 1); }
    b.send({ t: 'interact', id: [...b.entities.values()].find((e) => e.d === 'fixture_exit')!.id });
    await b.waitFor('daylight', () => last(b, 'zone')?.zone === 'sandbox', 4000);
    await a.waitFor('to hear of it', () => last(a, 'party')?.party?.members.find((m) => m.name === 'Bert')?.here === false);
  }, 90_000);

  it('a fight stays what it was measured for when a line breaks in the middle of it', async () => {
    server = await startServer({ ephemeral: true, zones: [{ ...SANDBOX, spawns: [] }], devCommands: true, log: () => {} });
    const url = `ws://127.0.0.1:${server.port}/ws`, a = await createBot({ url, name: 'Anna', classId: 'warrior', latencyMs: 40 }), b = await createBot({ url, name: 'Bert', classId: 'mage', latencyMs: 40 });
    bots = [a, b];
    a.send({ t: 'party', cmd: { k: 'invite', name: 'bert' } });
    await b.waitFor('an invitation', () => last(b, 'partyInvite')?.from === 'Anna');
    b.send({ t: 'party', cmd: { k: 'accept' } });
    await a.waitFor('company', () => last(a, 'party')?.party?.members.length === 2);
    for (const x of [a, b]) x.send({ t: 'dev', cmd: { k: 'dungeon', id } });
    for (const x of [a, b]) await x.waitFor('the abbey', () => last(x, 'dungeon')?.state?.id === id);
    const zone = [...server.world.zones.values()].find((z) => z.def.id === id)!, run = zone.dungeon!.bosses.get('gudgeon')!, boss = zone.enemies.get(run.entity!)!;
    for (const p of zone.players.values()) { p.god = true; teleportPlayer(zone, p, boss.move.x + 3, boss.move.z + 2, 0); }
    await a.waitFor('the fight', () => last(a, 'dungeon')?.state?.bosses.gudgeon === 'fight');
    expect(last(a, 'dungeon')!.state!.size).toBe(2);
    const { maxHp } = boss.stats;
    await b.close(); bots = [a];
    await a.waitFor('to be the only one', () => zone.dungeon!.size === 1, 90_000);
    expect(run.state).toBe('fight');
    expect([run.fight.size, boss.measuredFor, boss.stats.maxHp]).toEqual([2, 2, maxHp]);
    expect(last(a, 'dungeon')!.state!.size).toBe(2);
  }, 120_000);
});
