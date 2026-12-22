import { FRONTIER, NODES, NODE_IDS, SANDBOX, type NodeId, type ServerMsg } from '@frontier/shared';
import { afterEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { createBot, type Bot } from '../../../tests/bots/client.ts';
import { bootServer, sleep } from './helpers.ts';

/** The living world over real sockets: message order, deltas, and prediction while the map changes. */
const cleanup: (() => Promise<unknown>)[] = [];
afterEach(async () => { while (cleanup.length > 0) await cleanup.pop()!(); });

async function boot(simLatencyMs = 0): ReturnType<typeof bootServer> {
  const s = await bootServer({ zones: [SANDBOX, FRONTIER], simLatencyMs });
  cleanup.push(() => s.close());
  return s;
}
async function bot(url: string, name = 'Asta'): Promise<Bot> {
  const b = await createBot({ url, name });
  cleanup.push(() => b.close());
  return b;
}
const worlds = (b: Bot): Extract<ServerMsg, { t: 'world' }>[] => b.messages.filter((m): m is Extract<ServerMsg, { t: 'world' }> => m.t === 'world');
const at = (b: Bot, x: number, z: number, r = 1.5): boolean => Math.hypot((b.server?.x ?? 1e9) - x, (b.server?.z ?? 1e9) - z) < r;

describe('the map on the wire', () => {
  it('comes before welcome, whole; afterwards only what changed, before the snapshot that needs it', async () => {
    const s = await boot();
    const order: string[] = [];
    const ws = new WebSocket(s.url);
    cleanup.push(async () => ws.terminate());
    ws.on('message', (d) => { const m = JSON.parse(String(d)) as ServerMsg; if (m.t !== 'snap') order.push(m.t); });
    await new Promise((resolve) => { ws.once('open', resolve); });
    ws.send(JSON.stringify({ t: 'join', name: 'Raw', classId: 'mage' }));
    await sleep(300);
    expect(order.slice(0, 3)).toEqual(['world', 'sieges', 'welcome']);

    const a = await bot(s.url);
    expect(worlds(a)[0]).toMatchObject({ full: true });
    expect(worlds(a)[0]!.nodes.map((n) => n.id)).toEqual(NODE_IDS);
    expect(a.nodes.get('dawnhold')).toMatchObject({ owner: 'player', tier: 1, need: 1200, cap: 4, capBy: null, rate: 1, damage: 0 });
    const n = worlds(a).length;
    a.send({ t: 'dev', cmd: { k: 'setNode', node: 'dawnhold', tier: 3 } });
    await a.waitFor('news', () => a.nodes.get('dawnhold')!.tier === 3);
    const changed = worlds(a).slice(n).flatMap((m) => { expect(m.full).toBe(false); return m.nodes.map((x) => x.id); });
    expect(changed).toContain('millbrook');
    expect(changed).not.toContain('cinder_throne');
    expect(a.nodes.get('millbrook')).toMatchObject({ cap: 2, capBy: 'dawnhold' });
  });

  it('predicts walking through a town exactly, also right after it was rebuilt, at 120 ms RTT', async () => {
    const s = await boot(120);
    const a = await bot(s.url);
    a.send({ t: 'dev', cmd: { k: 'scene', id: 'player_town' } });
    await a.waitFor('town', () => a.entities.size > 5 && a.server!.z > 200 && a.server!.z < 235);
    expect(a.nodes.get('dawnhold')!.tier).toBe(2);
    await sleep(300);
    const walk = async (ms: number): Promise<void> => {
      const until = performance.now() + ms;
      let k = 0;
      while (performance.now() < until) { const h = k++ * 1.1; a.moveToward(NODES.dawnhold.x + Math.sin(h) * 20, NODES.dawnhold.z + Math.cos(h) * 20); await sleep(260); }
      a.stop();
    };
    a.resetStats();
    await walk(4000);
    expect(a.reconcileStats().max).toBeLessThan(0.05);
    a.send({ t: 'dev', cmd: { k: 'setNode', node: 'dawnhold', tier: 4 } });
    await a.waitFor('metropolis', () => a.nodes.get('dawnhold')!.tier === 4);
    await sleep(500);
    a.resetStats();
    await walk(4000);
    expect(a.reconcileStats().max).toBeLessThan(0.05);
  });
});

describe('scenes', () => {
  it('put the player where the scene is, and resetZone puts the map back', async () => {
    const s = await boot();
    const a = await bot(s.url);
    const scene = async (id: 'player_town' | 'frontier_skirmish' | 'ai_stronghold' | 'combat_sandbox', there: () => boolean): Promise<void> => {
      a.send({ t: 'dev', cmd: { k: 'scene', id } });
      await a.waitFor(id, there);
      await sleep(150);
    };
    await scene('player_town', () => at(a, NODES.dawnhold.x, NODES.dawnhold.z, 14));
    expect(a.nodes.get('dawnhold')!.tier).toBe(2);
    expect([...a.entities.values()].filter((e) => e.d === 'elder')[0]!.meta).toMatchObject({ use: 'talk', mark: '!' });
    await scene('frontier_skirmish', () => a.server!.z < 20 && a.server!.z > -100);
    const raiders = [...a.entities.values()].filter((e) => e.k === 'enemy').map((e) => Math.hypot(e.x - a.server!.x, e.z - a.server!.z));
    expect(Math.min(...raiders)).toBeLessThan(24);
    expect(Math.min(...raiders)).toBeGreaterThan(9);
    await scene('ai_stronghold', () => at(a, NODES.broken_spire.x, NODES.broken_spire.z, 36));
    expect(Math.hypot(a.server!.x - NODES.broken_spire.x, a.server!.z - NODES.broken_spire.z)).toBeGreaterThan(20);
    expect([...a.entities.values()].some((e) => e.d === 'commander')).toBe(true);
    a.send({ t: 'dev', cmd: { k: 'resetZone' } });
    await a.waitFor('reset', () => a.nodes.get('dawnhold')!.tier === 1);
    await scene('combat_sandbox', () => at(a, 0, 13.2, 2));
    expect([...a.entities.values()].filter((e) => e.k === 'enemy')).toHaveLength(7);
  });

  it('refuses impossible worlds in the message format already', async () => {
    const s = await boot();
    const a = await bot(s.url);
    a.sendRaw(JSON.stringify({ t: 'dev', cmd: { k: 'setNode', node: 'atlantis', tier: 2 } }));
    a.sendRaw(JSON.stringify({ t: 'dev', cmd: { k: 'setNode', node: 'dawnhold', tier: 7 } }));
    a.sendRaw(JSON.stringify({ t: 'dev', cmd: { k: 'advanceDays', days: -5 } }));
    await a.waitFor('complaint', () => a.messages.some((m) => m.t === 'error'));
    a.send({ t: 'dev', cmd: { k: 'setNode', node: 'millbrook', owner: 'ai' } });
    a.send({ t: 'dev', cmd: { k: 'setNode', node: 'cinder_throne', owner: 'player', tier: 4 } });
    a.send({ t: 'dev', cmd: { k: 'setNode', node: 'grimwatch', owner: 'ai', tier: 3 } });
    await a.waitFor('grimwatch', () => a.nodes.get('grimwatch')!.owner === 'ai');
    expect(a.nodes.get('grimwatch')).toMatchObject({ tier: 0, stronghold: 1 });
    expect(a.nodes.get('millbrook')!.owner).toBe('player');
    expect(a.nodes.get('cinder_throne')).toMatchObject({ owner: 'ai', stronghold: 3, tier: 0 });
  });
});

describe('a quest, played', () => {
  it('a bot takes a supply run in Dawnhold, carries it to Millbrook on foot and is paid', async () => {
    const s = await boot();
    const a = await bot(s.url, 'Carrier');
    a.send({ t: 'dev', cmd: { k: 'scene', id: 'player_town' } });
    a.send({ t: 'dev', cmd: { k: 'setNode', node: 'dawnhold', tier: 1 } });
    a.send({ t: 'dev', cmd: { k: 'god', on: true } });
    const find = (d: string, node: NodeId) => [...a.entities.values()].filter((e) => e.d === d).sort((p, q) => Math.hypot(p.x - NODES[node].x, p.z - NODES[node].z) - Math.hypot(q.x - NODES[node].x, q.z - NODES[node].z))[0];
    const goTo = async (x: number, z: number, r = 2.5, ms = 60_000): Promise<void> => {
      const until = performance.now() + ms;
      let side = 1, best = Infinity, stuck = 0;
      while (performance.now() < until) {
        const d = a.moveToward(x, z);
        if (d < r) { a.stop(); await sleep(150); return; }
        // Slide along whatever is in the way, changing sides now and then.
        if (d > best - 0.15) stuck++; else { stuck = 0; best = d; }
        if (stuck > 6) { const h = Math.atan2(a.input.mx, a.input.mz) + side * 1.3; a.input.mx = Math.sin(h); a.input.mz = Math.cos(h); if (stuck > 18) { stuck = 0; side = -side; best = Infinity; } }
        await sleep(50);
      }
      throw new Error(`never reached ${x.toFixed(0)}, ${z.toFixed(0)}; at ${a.server!.x.toFixed(0)}, ${a.server!.z.toFixed(0)}`);
    };
    await a.waitFor('elder', () => !!find('elder', 'dawnhold') && a.nodes.get('dawnhold')!.tier === 1);
    await sleep(200);
    const elder = find('elder', 'dawnhold')!;
    await goTo(elder.x, elder.z);
    a.send({ t: 'interact', id: elder.id });
    await a.waitFor('offers', () => a.offers.length === 2);
    a.send({ t: 'quest', action: 'accept', questId: 'supply:dawnhold' });
    await a.waitFor('quest', () => a.questLog.length === 1);
    const crate = a.questLog[0]!.goal!;
    await goTo(crate.x, crate.z);
    const box = find('supply_crate', 'dawnhold')!;
    expect(box.meta).toEqual({ use: 'take', usable: true, ms: 2000, quest: null, mark: null });
    a.send({ t: 'interact', id: box.id });
    await a.waitFor('crate', () => a.carrying === 'supply:dawnhold');
    const goal = a.questLog[0]!.goal!;
    expect(Math.hypot(goal.x - NODES.millbrook.x, goal.z - NODES.millbrook.z)).toBeLessThan(15);
    const before = { xp: a.self.xp, town: a.nodes.get('millbrook')!.xp };
    await goTo(goal.x, goal.z, 2.5, 60_000);
    a.send({ t: 'interact', id: find('storehouse_chest', 'millbrook')!.id });
    await a.waitFor('reward', () => a.questLog.length === 0 && a.carrying === null);
    await a.waitFor('town growth', () => a.nodes.get('millbrook')!.xp > before.town);
    expect(a.self.xp + (a.me.lvl - 1) * 1000).toBeGreaterThan(before.xp);
  }, 120_000);
});
