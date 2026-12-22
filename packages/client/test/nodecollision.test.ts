import { describe, expect, it } from 'vitest';
import {
  FRONTIER, FRONTIER_BOUNDS, NODES, NODE_IDS, createCollisionWorld, frontierColliders, initialNodeStates, mulberry32, resolveCollisions,
  type CollisionWorld, type NodeStates, type NodeTier, type StrongholdLevel,
} from '@frontier/shared';
import { createNodeCollision } from '../src/game/nodeCollision.ts';
import { layoutsSolved, prewarmLayouts } from '../src/layouts.ts';

const full = (states: NodeStates): CollisionWorld => createCollisionWorld(FRONTIER.bounds, frontierColliders(states), FRONTIER.height);

/** Compare the colliders found, in order, over the whole map and densely inside every node. */
function expectSame(a: CollisionWorld, b: CollisionWorld): void {
  const rng = mulberry32(7);
  const at = (x: number, z: number) => {
    const p = a.query(x, z, 0.5), q = b.query(x, z, 0.5);
    if (p.length !== q.length) throw new Error(`(${x.toFixed(1)}, ${z.toFixed(1)}): ${p.length} colliders, expected ${q.length}`);
    for (let i = 0; i < p.length; i++) expect(p[i]).toEqual(q[i]);
  };
  const B = FRONTIER_BOUNDS;
  for (let i = 0; i < 4000; i++) at(B.minX + rng() * (B.maxX - B.minX), B.minZ + rng() * (B.maxZ - B.minZ));
  for (const id of NODE_IDS) for (let i = 0; i < 600; i++) at(NODES[id].x + (rng() - 0.5) * 150, NODES[id].z + (rng() - 0.5) * 150);
}

describe('collision of the nine-node world', () => {
  it('finds exactly what a full rebuild finds, before and after nodes change', () => {
    const states = initialNodeStates();
    const live = createNodeCollision();
    expectSame(live.world, full(states));

    for (let t = 0; t <= 4; t++) {
      for (const id of NODE_IDS) {
        const s = states[id];
        if (NODES[id].kind === 'heartland') continue;
        if (NODES[id].kind === 'frontier') { s.owner = t > 0 ? 'ai' : 'neutral'; s.stronghold = Math.min(3, t) as StrongholdLevel; } else { s.tier = t as NodeTier; s.ruined = t === 0; }
        live.setNode(id, s);
      }
      expectSame(live.world, full(states));
    }
  });

  it('keeps the same world object, so nobody has to be told about the swap', () => {
    const live = createNodeCollision();
    const world = live.world;
    const { x, z } = NODES.millbrook;
    const before = resolveCollisions(world, x + 27, z, 0.5);
    const open = { x: before.x, z: before.z };
    let blocked = 0;
    expect(live.setNode('millbrook', { owner: 'player', tier: 4, stronghold: 0, ruined: false })).toBe(true);
    for (let a = 0; a < 200; a++) {
      const px = x + Math.sin(a / 200 * Math.PI * 2) * 31, pz = z + Math.cos(a / 200 * Math.PI * 2) * 31;
      const p = resolveCollisions(world, px, pz, 0.5);
      if (Math.hypot(p.x - px, p.z - pz) > 0.1) blocked++;
    }
    expect(open).toEqual({ x: x + 27, z });
    expect(blocked).toBeGreaterThan(120);
    expect(live.setNode('millbrook', { owner: 'player', tier: 4, stronghold: 0, ruined: false })).toBe(false);
  });

  it('has nothing to work out when a town grows, and touches nothing outside it', () => {
    const live = createNodeCollision();
    prewarmLayouts();
    const solved = layoutsSolved();
    // The same list object means that part of the index was not rebuilt.
    const far = NODE_IDS.filter((id) => id !== 'dawnhold').map((id) => () => live.world.query(NODES[id].x, NODES[id].z, 0.5));
    const before = far.map((q) => q());
    for (const tier of [2, 3, 4, 0, 1] as const) expect(live.setNode('dawnhold', { owner: 'player', tier, stronghold: 0, ruined: false })).toBe(true);
    live.setNode('dawnhold', { owner: 'neutral', tier: 0, stronghold: 0, ruined: true });
    live.setNode('broken_spire', { owner: 'ai', tier: 0, stronghold: 3, ruined: false });
    expect(layoutsSolved()).toBe(solved);
    far.forEach((q, i) => { if (NODE_IDS.filter((id) => id !== 'dawnhold')[i] !== 'broken_spire') expect(q()).toBe(before[i]); });
  });
});
