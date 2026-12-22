import { describe, expect, it } from 'vitest';
import {
  FOOTPRINTS, NODES, NODE_IDS, PLAYER_RADIUS, createCollisionWorld, nodeLayout, nodePoints, resolveCollisions, roadExits, structureColliders, FRONTIER_BOUNDS,
  type NodeId, type StructureKind,
} from '../src/index.ts';

const settle = NODE_IDS.filter((id) => NODES[id].kind !== 'heartland');
const front = NODE_IDS.filter((id) => NODES[id].kind === 'frontier');
const player = (tier: number) => ({ owner: 'player' as const, tier: tier as 0, stronghold: 0 as const, ruined: false });
const ai = (level: number) => ({ owner: 'ai' as const, tier: 0 as const, stronghold: level as 1, ruined: false });

describe('every tier has its landmark, on every node', () => {
  const cases: [string, NodeId[], (l: number) => ReturnType<typeof player> | ReturnType<typeof ai>, number, StructureKind[]][] = [
    ['town', settle, player, 2, ['guildhall', 'palisade_gate']],
    ['city', settle, player, 3, ['keep', 'stone_gate']],
    ['metropolis', settle, player, 4, ['grand_spire', 'keep', 'stone_gate']],
    ['keep', front, ai, 2, ['dark_keep', 'obsidian_gate']],
    ['citadel', front, ai, 3, ['cinder_citadel', 'dark_keep', 'obsidian_gate']],
  ];
  for (const [name, ids, state, level, kinds] of cases) for (const id of ids) {
    it(`${name} at ${id}`, () => {
      const built = new Set(nodeLayout(id, state(level)).map((s) => s.kind));
      for (const k of kinds) expect(built, k).toContain(k);
    });
  }
});

describe('settlements can be walked', () => {
  const states = [...[0, 1, 2, 3, 4].map((t) => ({ name: `tier ${t}`, ids: settle, s: player(t) })), ...[1, 2, 3].map((l) => ({ name: `stronghold ${l}`, ids: front, s: ai(l) }))];
  for (const { name, ids, s } of states) for (const id of ids) {
    it(`${name} at ${id}: every road reaches the middle, and the fixed spots are free`, () => {
      const n = NODES[id];
      const world = createCollisionWorld(FRONTIER_BOUNDS, structureColliders(nodeLayout(id, s)), () => 0);
      const free = (x: number, z: number) => { const p = resolveCollisions(world, x, z, PLAYER_RADIUS); return Math.hypot(p.x - x, p.z - z) < 0.01; };
      for (const e of roadExits[id]) for (let d = 4; d < n.radius + 6; d += 0.5) {
        expect(free(n.x + Math.sin(e) * d, n.z + Math.cos(e) * d), `road ${e.toFixed(2)} blocked at ${d} m`).toBe(true);
      }
      if (s.owner === 'player') {
        const p = nodePoints(id);
        for (const spot of [p.giver, p.storehouse, p.respawn]) expect(free(spot.x, spot.z)).toBe(true);
      }
    });
  }
});

it('structures keep to their own ground', () => {
  for (const id of settle) for (let t = 0; t < 5; t++) for (const o of nodeLayout(id, player(t))) {
    const f = FOOTPRINTS[o.kind];
    const r = f.k === 'circle' ? f.r : f.k === 'none' ? 0 : Math.max(f.hx, f.hz);
    expect(Math.hypot(o.x - NODES[id].x, o.z - NODES[id].z) + r).toBeLessThan(NODES[id].radius + 6);
  }
});
