import { CONTRIBUTION, FRONTIER, NODES, SANDBOX, type ServerMsg, type WireSiege } from '@frontier/shared';
import { afterEach, describe, expect, it } from 'vitest';
import { createBot, type Bot } from '../../../tests/bots/client.ts';
import { bootServer, sleep } from './helpers.ts';

/** A siege as a client sees it, over a real socket. */
const cleanup: (() => Promise<unknown>)[] = [];
afterEach(async () => { while (cleanup.length > 0) await cleanup.pop()!(); });

async function play(names: string[]): Promise<Bot[]> {
  const s = await bootServer({ zones: [SANDBOX, FRONTIER] });
  cleanup.push(() => s.close());
  const bots = await Promise.all(names.map((name) => createBot({ url: s.url, name })));
  for (const b of bots) cleanup.unshift(() => b.close());
  return bots;
}
const wars = (b: Bot): Extract<ServerMsg, { t: 'sieges' }>[] => b.messages.filter((m) => m.t === 'sieges');
const war = (b: Bot): WireSiege | undefined => wars(b).at(-1)?.sieges[0];
const things = (b: Bot, d: string) => [...b.entities.values()].filter((e) => e.d === d);

describe('scene active_siege', () => {
  it('shows a burning town with an army around it, and resetZone sends everyone home', async () => {
    const [a] = await play(['Asta']) as [Bot];
    expect(wars(a)).toMatchObject([{ sieges: [], modifiers: [] }]);
    a.send({ t: 'dev', cmd: { k: 'scene', id: 'active_siege' } });
    await a.waitFor('siege', () => war(a) !== undefined && a.nodes.get('dawnhold')!.damage === 2);
    expect(war(a)).toMatchObject({ node: 'dawnhold', stage: 'assault', intensity: 2, boss: null, outcome: null });
    expect(Math.abs(war(a)!.meter + 45)).toBeLessThan(1);
    expect(a.nodes.get('dawnhold')).toMatchObject({ tier: 2, damage: 2 });
    await a.waitFor('the army', () => things(a, 'siege_engine').length > 0 && things(a, 'war_standard').length > 0 && [...a.entities.values()].some((e) => e.k === 'enemy'));
    const d = Math.hypot(a.server!.x - NODES.dawnhold.x, a.server!.z - NODES.dawnhold.z);
    expect(d).toBeGreaterThan(27);
    expect(d).toBeLessThan(40);
    a.send({ t: 'dev', cmd: { k: 'resetZone' } });
    await a.waitFor('peace', () => wars(a).at(-1)!.sieges.length === 0 && a.nodes.get('dawnhold')!.tier === 1);
    expect(a.nodes.get('dawnhold')!.damage).toBe(0);
    await a.waitFor('an empty field', () => things(a, 'siege_engine').length === 0);
  });
});

describe('a siege, played', () => {
  it('relief reaches the storehouse, the meter moves, and the outcome comes with a reward', async () => {
    const [a, b] = await play(['Asta', 'Brin']) as [Bot, Bot];
    const dev = (cmd: Extract<Parameters<Bot['send']>[0], { t: 'dev' }>['cmd']): void => a.send({ t: 'dev', cmd });
    dev({ k: 'scene', id: 'active_siege' });
    dev({ k: 'god', on: true });
    dev({ k: 'clock', scale: 1 });
    await a.waitFor('siege', () => war(a) !== undefined);
    const near = async (x: number, z: number): Promise<void> => { dev({ k: 'teleport', x: x + 1.2, z: z + 1.2 }); await a.waitFor('arrival', () => Math.hypot(a.server!.x - x, a.server!.z - z) < 4); await sleep(150); };
    await near(NODES.dawnhold.x + 3, NODES.dawnhold.z - 2);
    await a.waitFor('elder', () => things(a, 'elder').length > 0);
    a.send({ t: 'interact', id: things(a, 'elder')[0]!.id });
    await a.waitFor('offers', () => a.offers.length > 2);
    expect(a.offers.filter((o) => o.def.siegeId).map((o) => o.def.kind)).toEqual(['siege_supply', 'siege_sabotage', 'siege_clear']);
    const relief = a.offers.find((o) => o.def.kind === 'siege_supply')!.def;
    a.send({ t: 'quest', action: 'accept', questId: relief.id });
    await a.waitFor('quest', () => a.questLog.length === 1 && a.questLog[0]!.goal !== null);
    const crate = a.questLog[0]!.goal!;
    await near(crate.x, crate.z);
    await a.waitFor('crate', () => things(a, 'supply_crate').some((e) => e.meta?.use === 'take'));
    a.send({ t: 'interact', id: things(a, 'supply_crate').find((e) => e.meta?.use === 'take')!.id });
    await a.waitFor('carrying', () => a.carrying === relief.id);
    const { goal } = a.questLog[0]!, before = war(a)!.meter;
    await near(goal!.x, goal!.z);
    await a.waitFor('chest', () => things(a, 'storehouse_chest').some((e) => e.meta?.use === 'deliver'));
    a.send({ t: 'interact', id: things(a, 'storehouse_chest').find((e) => e.meta?.use === 'deliver')!.id });
    // Brin is on the training ground: one defender, so every point counts.
    await a.waitFor('the meter', () => war(a)!.contributed.mine > 0);
    expect(war(a)!.meter - before).toBeGreaterThan(2.5);
    expect(war(a)!.contributed).toMatchObject({ quests: CONTRIBUTION.supply, mine: CONTRIBUTION.supply });
    await b.waitFor('the news', () => (war(b)?.contributed.quests ?? 0) === CONTRIBUTION.supply);
    expect(war(b)!.contributed.mine).toBe(0);

    dev({ k: 'siegeSet', node: 'dawnhold', day: 6, meter: 50 });
    await b.waitFor('Morghul', () => war(b)?.boss?.alive === true);
    dev({ k: 'siegeEnd', node: 'dawnhold', outcome: 'victory' });
    await b.waitFor('the end', () => war(b)?.outcome === 'victory');
    expect(war(b)).toMatchObject({ stage: 'aftermath', meter: expect.any(Number), driftPerHour: 0, boss: { alive: false } });
    expect(wars(b).at(-1)!.modifiers).toMatchObject([{ kind: 'counter_offensive', node: null, label: 'Counter-Offensive' }]);
    await a.waitFor('the reward', () => a.messages.some((m) => m.t === 'notice' && m.kind === 'siege'));
    expect(b.messages.some((m) => m.t === 'notice' && m.kind === 'siege')).toBe(false);
    dev({ k: 'advanceDays', days: 2.1 });
    await b.waitFor('peace', () => wars(b).at(-1)!.sieges.length === 0 && wars(b).at(-1)!.modifiers.length === 0);
  }, 60_000);
});
