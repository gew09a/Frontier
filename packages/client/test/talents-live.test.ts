import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { resolveAbility, TREES, fillTree, moved, talentPoints, type ClassId, type TreeId } from '@frontier/shared';
import { join, startServers, type Player, type TestServer } from './headless.ts';

/**
 * Talents against the real server: what the client shows before the answer is what the server does.
 * Every scenario ends with the same sentence: nothing had to be taken back.
 */
async function begin(p: Player, tree: TreeId, rtt: number): Promise<void> {
  p.dev({ k: 'level', level: 50 }); p.dev({ k: 'learnAll', rank: 5 }); p.dev({ k: 'talentTree', tree }); p.dev({ k: 'god', on: true });
  p.dev({ k: 'resetZone' }); p.dev({ k: 'teleport', x: 0, z: 4 });
  await p.run(700 + rtt);
  p.core.intents.setTarget([...p.core.state.entities.values()].find((e) => e.def === 'champion')!.id);
  p.camera.yaw = Math.PI;
  await p.run(250 + rtt);
  p.events.length = 0;
}
const dealt = (p: Player, abil: string) => p.of('dmg').filter((d) => d.src === p.core.state.selfId && d.abil === abil && d.kind === 'direct');
const agreed = (p: Player): void => { expect(p.of('local:rollback'), 'taken back').toEqual([]); expect(p.of('local:castFail'), 'refused').toEqual([]); };

type Play = (p: Player, rtt: number) => Promise<void>;
const PLAYS: readonly (readonly [string, ClassId, TreeId, Play])[] = [
  ['stoked fire needs no cast bar, twice, and then it does again', 'mage', 'cinderwright', async (p, rtt) => {
    const { intents, state } = p.core;
    intents.castAbility('stoke');
    await p.until('the boon', () => state.me!.auras.some((a) => a.id === 'stoked'));
    for (let i = 0; i < 2; i++) {
      await p.until('a free moment', () => state.gcdEnd <= state.serverNow());
      expect(state.ability('firebolt')!.castMs).toBe(0);
      intents.castAbility('firebolt');
      expect(state.cast, 'no bar').toBeNull();
      await p.run(60);
    }
    // Both are spent before the server has said so.
    expect(state.ability('firebolt')!.castMs).toBeGreaterThan(500);
    await p.until('both hits', () => dealt(p, 'firebolt').length >= 2);
    await p.until('a free moment', () => state.gcdEnd <= state.serverNow());
    intents.castAbility('firebolt');
    expect(state.cast?.abil).toBe('firebolt');
    await p.until('the third', () => dealt(p, 'firebolt').length >= 3);
  }],
  ['prices, cooldowns and cast times are those of my talents on both sides', 'mage', 'cinderwright', async (p, rtt) => {
    const { intents, state } = p.core, meteor = resolveAbility('meteor', state.build!)!, res = state.self!.res;
    expect(meteor.cooldownMs).toBeLessThan(14_000);
    expect(meteor.cost).toBeLessThan(30);
    intents.castAbility('meteor');
    expect(state.cast!.end - state.cast!.start).toBeCloseTo(meteor.castMs, -1);
    await p.until('it goes off', () => state.cast === null);
    const mine = state.cooldownEnd('meteor');
    expect(mine - state.serverNow()).toBeGreaterThan(meteor.cooldownMs - 800);
    await p.until('the rock', () => dealt(p, 'meteor').length > 0);
    await p.run(300 + rtt);
    expect(Math.abs(state.cooldownEnd('meteor') - mine)).toBeLessThan(150 + rtt);
    expect(state.self!.res).toBeLessThanOrEqual(res);
  }],
  ['a rush at the target lands where the server says', 'warrior', 'red_harvest', async (p, rtt) => {
    const { intents, state } = p.core, foe = state.target!, from = Math.hypot(foe.x - state.me!.x, foe.z - state.me!.z);
    p.core.prediction.resetStats();
    expect(from).toBeGreaterThan(8);
    intents.castAbility('rush');
    await p.run(160);
    expect(Math.hypot(foe.x - state.me!.x, foe.z - state.me!.z), 'on the way before the answer').toBeLessThan(from - 1.5);
    await p.run(900 + rtt);
    expect(Math.hypot(foe.x - state.me!.x, foe.z - state.me!.z)).toBeLessThan(foe.view === null ? 4.5 : 9);
    expect(p.core.prediction.errorStats().max).toBeLessThan(0.05);
    expect(dealt(p, 'rush')).toHaveLength(1);
  }],
  ['a held breath makes the next aimed shot instant, and only that one', 'ranger', 'deadeye', async (p) => {
    const { intents, state } = p.core;
    intents.castAbility('held_breath');
    await p.until('the boon', () => state.me!.auras.some((a) => a.id === 'held_breath'));
    await p.until('a free moment', () => state.gcdEnd <= state.serverNow());
    const cost = state.ability('aimed_shot')!.cost;
    expect(state.self!.res).toBeGreaterThanOrEqual(cost);
    intents.castAbility('aimed_shot');
    expect(state.cast).toBeNull();
    await p.until('the arrow', () => dealt(p, 'aimed_shot').length === 1);
    expect(state.ability('aimed_shot')!.castMs).toBeGreaterThan(500);
  }],
  ['the hound comes, bites for me, and leaps when told', 'ranger', 'packbond', async (p) => {
    const { intents, state } = p.core;
    await p.until('the hound', () => state.self!.pet !== null && state.entities.has(state.self!.pet));
    const hound = state.entities.get(state.self!.pet!)!;
    expect(hound.meta.owner).toBe(state.selfId);
    intents.castAbility('sic_em');
    await p.until('the leap', () => p.of('dmg').some((d) => d.src === hound.id && d.abil === 'sic_em'));
    await p.until('teeth', () => p.of('dmg').some((d) => d.src === hound.id && d.abil === null), 8000);
  }],
  ['talents learned and a bar laid out come back from the server as they were sent', 'warrior', 'bulwark', async (p, rtt) => {
    const { intents, state } = p.core;
    // Nobody learns anything in the middle of a fight.
    p.dev({ k: 'resetZone' }); p.dev({ k: 'teleport', x: 0, z: 22 }); p.dev({ k: 'respec' });
    await p.run(200 + rtt);
    await p.until('peace', () => !state.self!.combat, 9000);
    expect(state.build!.talents).toEqual({});
    const want = fillTree(TREES.warrior[2]!, talentPoints(50));
    intents.learnTalents(want);
    await p.until('the new build', () => state.build!.known.hail !== undefined);
    expect(state.build!.talents).toEqual(want);
    // New abilities have found a place by themselves.
    expect(state.bar).toContain('hail');
    const at = state.bar.indexOf('hail'), next = moved(state.bar, 'hail', at, 3), before = state.bar[3];
    intents.setBar(next);
    expect(state.bar[3], 'at once').toBe('hail');
    await p.run(2200 + rtt);
    expect(state.self!.bar[3], 'and for good').toBe('hail');
    expect(state.self!.bar[at]).toBe(before);
    // More than there are points for: refused, and nothing changes.
    intents.learnTalents({ ...want, ...fillTree(TREES.warrior[1]!, 40) });
    await p.run(300 + rtt);
    expect(state.build!.talents).toEqual(want);
    expect(p.of('local:notice').some((n) => n.kind === 'error')).toBe(true);
  }],
];

const RUNS = [0, 140].flatMap((rtt) => PLAYS.map(([name, c, tree, play]) => [name, rtt, c, tree, play] as const));
describe('talents, client and server', () => {
  let servers: Map<string, TestServer>;
  beforeAll(async () => { servers = await startServers(RUNS.map(([name, rtt]) => ({ key: `${name}|${rtt}`, simLatencyMs: rtt, simJitterMs: rtt > 0 ? 6 : 0 }))); }, 120_000);
  afterAll(async () => { for (const s of servers.values()) await s.close(); });
  it.concurrent.each(RUNS)('%s (%d ms)', async (name, rtt, classId, tree, play) => {
    const p = await join(servers.get(`${name}|${rtt}`)!, classId, `Try ${classId}`);
    try {
      await begin(p, tree, rtt);
      await play(p, rtt);
      agreed(p);
    } catch (err) { throw new Error(`${err instanceof Error ? err.message : String(err)}\n${p.wire.slice(-16).join('\n')}`, { cause: err }); } finally { p.close(); }
  }, 60_000);
});
