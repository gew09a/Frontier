import { describe, expect, it } from 'vitest';
import {
  LIBERATE_NODE_XP, NODES, NODE_EDGES, NODE_IDS, RUIN_RECLAIM_XP, TIER_XP, addNodeXp, advanceAiFaction, canAiHold, degradeNode, frontierColliders, hopDistance, initialNodeStates,
  minDistanceForTier, neighbors, nodeAt, nodeLayout, raiseStronghold, razeStronghold, scatterColliders, structureColliders, tierCap, xpRate, FRONTIER, collisionForZone,
  type NodeId, type NodeStates, type NodeTier,
} from '../src/index.ts';

/** All wilderness in player hands: only the nodes a test names matter. */
function blank(tiers: Partial<Record<NodeId, NodeTier>> = {}): NodeStates {
  const s = initialNodeStates();
  for (const id of NODE_IDS) if (NODES[id].kind !== 'heartland') Object.assign(s[id], { owner: 'player', tier: tiers[id] ?? 0, stronghold: 0, xp: 0 });
  return s;
}

describe('the node graph', () => {
  it('connects all nine nodes, with the Heartland at the far end', () => {
    expect(NODE_IDS).toHaveLength(9);
    for (const [a, b] of NODE_EDGES) { expect(neighbors(a)).toContain(b); expect(neighbors(b)).toContain(a); }
    for (const a of NODE_IDS) for (const b of NODE_IDS) { expect(hopDistance(a, b)).toBe(hopDistance(b, a)); expect(hopDistance(a, b)).toBeLessThan(9); }
    expect(hopDistance('dawnhold', 'cinder_throne')).toBe(4);
  });
  it('maps positions to the nearest node in reach, and the wilds to none', () => {
    for (const id of NODE_IDS) expect(nodeAt(NODES[id].x, NODES[id].z)).toBe(id);
    expect(nodeAt(-190, 260)).toBeNull();
  });
});

describe('suppression', () => {
  // [tier of the other node, hops away] -> highest tier allowed. Pairs are judged by the smaller tier:
  // two Villages or Towns 1 apart, two Cities 2 apart, two Metropolises 3 apart.
  const far: Record<number, NodeId> = { 1: 'millbrook', 2: 'stonewake', 3: 'broken_spire' };
  const table: [NodeTier, number, NodeTier][] = [
    [0, 1, 4], [1, 1, 4], [2, 1, 4], [3, 1, 2], [4, 1, 2],
    [0, 2, 4], [1, 2, 4], [2, 2, 4], [3, 2, 4], [4, 2, 3],
    [0, 3, 4], [1, 3, 4], [2, 3, 4], [3, 3, 4], [4, 3, 4],
  ];
  it.each(table)('a tier %i node %i hop(s) away caps Dawnhold at %i', (tier, dist, cap) => {
    const other = far[dist]!;
    expect(hopDistance('dawnhold', other)).toBe(dist);
    const r = tierCap(blank({ [other]: tier }), 'dawnhold');
    expect(r.cap).toBe(cap);
    expect(r.by).toBe(cap === 4 ? null : other);
  });

  it('matches the distance rule for every tier pair and every pair of nodes', () => {
    const settled = NODE_IDS.filter((id) => NODES[id].kind !== 'heartland');
    for (const a of settled) for (const b of settled) {
      if (a === b) continue;
      for (let tb = 0; tb <= 4; tb++) {
        const { cap } = tierCap(blank({ [b]: tb as NodeTier }), a);
        for (let ta = 1; ta <= 4; ta++) expect(ta <= cap, `${a}@${ta} next to ${b}@${tb}`).toBe(hopDistance(a, b) >= minDistanceForTier(Math.min(ta, tb)));
      }
    }
  });

  it('parks experience at the threshold while capped and grows the moment the cap lifts', () => {
    const s = blank({ dawnhold: 3, millbrook: 2 });
    for (let i = 0; i < 40; i++) addNodeXp(s, 'millbrook', 500);
    expect(s.millbrook).toMatchObject({ tier: 2, xp: TIER_XP[2] });
    expect(addNodeXp(s, 'millbrook', 1)).toMatchObject({ tierUp: false, cappedBy: 'dawnhold' });
    // The larger neighbour is broken down in a siege: the way is free, and nothing earned was lost.
    degradeNode(s, 'dawnhold');
    expect(tierCap(s, 'millbrook').cap).toBe(4);
    expect(addNodeXp(s, 'millbrook', 1)).toMatchObject({ tierUp: true, cappedBy: null });
    expect(s.millbrook.tier).toBe(3);
  });

  it('slows growth next to larger nodes, per tier of difference, never to a standstill', () => {
    expect(xpRate(blank(), 'millbrook')).toBe(1);
    expect(xpRate(blank({ dawnhold: 1 }), 'millbrook')).toBe(0.75);
    expect(xpRate(blank({ dawnhold: 2 }), 'millbrook')).toBe(0.5);
    expect(xpRate(blank({ dawnhold: 4 }), 'millbrook')).toBe(0.25);
    expect(xpRate(blank({ dawnhold: 2, stonewake: 2 }), 'millbrook')).toBe(0.25);
    expect(xpRate(blank({ dawnhold: 4, stonewake: 4 }), 'millbrook')).toBe(0.1);
    // Equal or smaller neighbours cost nothing; two hops away does not count.
    expect(xpRate(blank({ dawnhold: 2, millbrook: 2, highmoor: 4 }), 'millbrook')).toBe(1);
  });

  it('never lets two nodes break the rule, however experience is spread', () => {
    const s = blank();
    const settled = NODE_IDS.filter((id) => NODES[id].kind !== 'heartland');
    for (let i = 0; i < 4000; i++) addNodeXp(s, settled[(i * 7) % settled.length]!, 260);
    for (const a of settled) for (const b of settled) if (a !== b) expect(hopDistance(a, b)).toBeGreaterThanOrEqual(minDistanceForTier(Math.min(s[a].tier, s[b].tier)));
    expect(Math.max(...settled.map((id) => s[id].tier))).toBe(4);
  });
});

describe('fall and recovery', () => {
  it('drops a tier, or leaves ruins that must be reclaimed first', () => {
    const s = blank({ dawnhold: 3, millbrook: 1 });
    expect(degradeNode(s, 'dawnhold')).toEqual({ from: 3, to: 2, ruined: false });
    expect(degradeNode(s, 'millbrook')).toEqual({ from: 1, to: 0, ruined: true });
    expect(addNodeXp(s, 'millbrook', 100)).toMatchObject({ ruinCleared: false, tierUp: false });
    s.dawnhold.tier = 0;
    addNodeXp(s, 'millbrook', RUIN_RECLAIM_XP);
    expect(s.millbrook).toMatchObject({ ruined: false, tier: 0, xp: 0, owner: 'player' });
  });
});

describe('the AI faction', () => {
  it('razes one level at a time and frees the node at the end', () => {
    const s = initialNodeStates();
    s.broken_spire.stronghold = 3;
    expect(razeStronghold(s, 'broken_spire')).toMatchObject({ ok: true, from: 3, to: 2, liberated: false });
    expect(razeStronghold(s, 'broken_spire')).toMatchObject({ to: 1, liberated: false });
    expect(razeStronghold(s, 'broken_spire')).toMatchObject({ to: 0, liberated: true });
    expect(s.broken_spire).toMatchObject({ owner: 'neutral', tier: 0, stronghold: 0 });
    // Neutral ground is settled by earning a Village's worth of experience.
    addNodeXp(s, 'broken_spire', LIBERATE_NODE_XP);
    expect(s.broken_spire.owner).toBe('neutral');
    addNodeXp(s, 'broken_spire', TIER_XP[0]!);
    expect(s.broken_spire).toMatchObject({ owner: 'player', tier: 1 });
  });

  it('never loses the Heartland, whatever happens', () => {
    const s = initialNodeStates();
    const heart = { ...s.cinder_throne };
    razeStronghold(s, 'cinder_throne'); degradeNode(s, 'cinder_throne'); addNodeXp(s, 'cinder_throne', 1e6); raiseStronghold(s, 'cinder_throne'); advanceAiFaction(s, 500);
    expect(s.cinder_throne).toEqual(heart);
    expect(tierCap(s, 'cinder_throne').cap).toBe(0);
  });

  it('gathers strength by itself but never builds: that takes an approved directive', () => {
    const s = initialNodeStates(), before = JSON.parse(JSON.stringify(s)) as typeof s;
    const ripe: string[] = [];
    for (let day = 1; day <= 120; day++) ripe.push(...advanceAiFaction(s, 1));
    expect(ripe.sort()).toEqual(['ashen_ford', 'broken_spire', 'grimwatch']);
    for (const id of NODE_IDS) expect([s[id].owner, s[id].stronghold, s[id].tier], id).toEqual([before[id].owner, before[id].stronghold, before[id].tier]);
    expect(s.ashen_ford.pressure).toBe(100);
    expect(s.broken_spire.strongholdGrowth).toBe(100);
    // Once somebody says yes, it can.
    expect(raiseStronghold(s, 'ashen_ford')).toBe(true);
    expect(s.ashen_ford).toMatchObject({ owner: 'ai', stronghold: 1, pressure: 0 });
  });

  it('a settled frontier node holds, and a small population is pressed more gently', () => {
    const t = initialNodeStates(), gentle = initialNodeStates();
    Object.assign(t.grimwatch, { owner: 'player', tier: 1 });
    advanceAiFaction(t, 200);
    expect(t.grimwatch.owner).toBe('player');
    expect(canAiHold(t, 'grimwatch')).toBe(false);
    advanceAiFaction(gentle, 3, 0.2);
    const normal = initialNodeStates();
    advanceAiFaction(normal, 3);
    expect(gentle.ashen_ford.pressure).toBeCloseTo(normal.ashen_ford.pressure * 0.2);
  });
});

describe('layout', () => {
  it('replacing one node gives the same collisions as rebuilding the world', () => {
    const s = initialNodeStates();
    const world = collisionForZone(FRONTIER);
    const parts = new Map(NODE_IDS.map((id) => [id, structureColliders(nodeLayout(id, s[id]))]));
    world.swap([], scatterColliders());
    for (const id of NODE_IDS) world.swap([], parts.get(id)!);
    for (const tier of [2, 4, 1, 3] as NodeTier[]) {
      s.dawnhold.tier = tier;
      const next = structureColliders(nodeLayout('dawnhold', s.dawnhold));
      world.swap(parts.get('dawnhold')!, next);
      parts.set('dawnhold', next);
      const fresh = collisionForZone(FRONTIER, frontierColliders(s));
      for (let x = -40; x <= 40; x += 4) for (let z = 170; z <= 250; z += 4) expect(world.query(x, z, 0)).toEqual(fresh.query(x, z, 0));
    }
  });
});
