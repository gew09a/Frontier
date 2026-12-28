import { NODE_IDS, type FrontPlan, type Good, type NodeDef, type NodeId, type WayDef } from '@frontier/shared/frontline';

/** Nine nodes on level ground, for tests and bots: the portal in the south, the stronghold in the north, two ways to nearly every node. The real land has a plan of its own (shared/src/frontline/plan.ts). */
const AT: Readonly<Record<NodeId, readonly [x: number, z: number, ring: NodeDef['ring'], good: Good, name: string]>> = {
  n0: [0, 900, 0, 'grain', 'The Landing'], n1: [-260, 520, 1, 'timber', 'Near Field'], n2: [280, 500, 1, 'hides', 'Low Field'],
  n3: [-560, 120, 2, 'iron', 'Forge Field'], n4: [0, 80, 2, 'herbs', 'Middle Field'], n5: [560, 100, 2, 'stone', 'River Field'],
  n6: [-300, -340, 3, 'salt', 'High Field'], n7: [300, -340, 3, 'horn', 'Far Field'], n8: [0, -740, 4, 'iron', 'Last Field'],
};
const WAYS: readonly (readonly [NodeId, NodeId])[] = [['n0', 'n1'], ['n0', 'n2'], ['n1', 'n2'], ['n1', 'n3'], ['n1', 'n4'], ['n2', 'n4'], ['n2', 'n5'], ['n3', 'n4'], ['n4', 'n5'], ['n3', 'n6'], ['n4', 'n6'], ['n4', 'n7'], ['n5', 'n7'], ['n6', 'n7'], ['n6', 'n8'], ['n7', 'n8']];
const node = (id: NodeId): NodeDef => {
  const [x, z, ring, good, name] = AT[id], on = (dx: number, dz: number, yaw = 0): { x: number; z: number; yaw: number } => ({ x: x + dx, z: z + dz, yaw });
  return {
    id, name, blurb: 'Grass, and somebody who minds.', x, z, r: 95, ring, good, banner: on(0, 0), captain: on(-4, -34),
    camps: ring === 0 ? [] : [{ ...on(-62, 20), r: 12 }, { ...on(58, 30), r: 12 }, ...(ring > 1 ? [{ ...on(20, -70), r: 12 }] : [])],
    yard: on(34, 4, Math.PI / 2), landmark: { ...on(0, -80), kind: 'rock' },
    plots: [{ kind: 'palisade', ...on(0, 44), w: 20, d: 4 }, { kind: 'barracks', ...on(-28, 0, Math.PI / 2), w: 12, d: 8 }, { kind: 'workshop', ...on(-26, 22, Math.PI / 2), w: 10, d: 8 }, { kind: 'shrine', ...on(14, -22), w: 6, d: 6 }, { kind: 'board', ...on(8, 12), w: 4, d: 2 }],
  };
};
/** A bend in each, so that somebody who only walks straight is found out. */
const way = ([a, b]: readonly [NodeId, NodeId]): WayDef => {
  const p = node(a).yard, q = node(b).yard, dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz), off = Math.min(26, l * 0.06);
  return { a, b, points: Array.from({ length: 9 }, (_, i) => { const t = i / 8, k = Math.sin(t * Math.PI) * off; return [p.x + dx * t - (dz / l) * k, p.z + dz * t + (dx / l) * k] as const; }) };
};
export const FIELD: FrontPlan = {
  nodes: NODE_IDS.map(node), ways: WAYS.map(way),
  wilds: [{ id: 'den1', kind: 'den', near: 'n4', x: 130, z: 260, yaw: 0, r: 14 }, { id: 'ruin', kind: 'ruin', near: 'n1', x: -420, z: 640, yaw: 0, r: 16 }],
  start: { x: 0, z: 930, yaw: Math.PI }, portal: { x: 0, z: 950, yaw: Math.PI },
};
