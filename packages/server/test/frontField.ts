import { theatre, type FrontPlan, type Good, type NodeDef, type NodeId, type WayDef } from '@frontier/shared/frontline';

/** Nine nodes on level ground, for tests and bots: the portal in the south, the stronghold in the north, two ways to nearly every node. The real land has a plan of its own (shared/src/frontline/plan.ts). */
const AT: Readonly<Record<NodeId, readonly [x: number, z: number, ring: NodeDef['ring'], good: Good, name: string]>> = {
  'field.0': [0, 900, 0, 'grain', 'The Landing'], 'field.1': [-260, 520, 1, 'timber', 'Near Field'], 'field.2': [280, 500, 1, 'hides', 'Low Field'],
  'field.3': [-560, 120, 2, 'iron', 'Forge Field'], 'field.4': [0, 80, 2, 'herbs', 'Middle Field'], 'field.5': [560, 100, 2, 'stone', 'River Field'],
  'field.6': [-300, -340, 3, 'salt', 'High Field'], 'field.7': [300, -340, 3, 'horn', 'Far Field'], 'field.8': [0, -740, 4, 'iron', 'Last Field'],
};
const WAYS: readonly (readonly [NodeId, NodeId])[] = [['field.0', 'field.1'], ['field.0', 'field.2'], ['field.1', 'field.2'], ['field.1', 'field.3'], ['field.1', 'field.4'], ['field.2', 'field.4'], ['field.2', 'field.5'], ['field.3', 'field.4'], ['field.4', 'field.5'], ['field.3', 'field.6'], ['field.4', 'field.6'], ['field.4', 'field.7'], ['field.5', 'field.7'], ['field.6', 'field.7'], ['field.6', 'field.8'], ['field.7', 'field.8']];
const node = (id: NodeId): NodeDef => {
  const [x, z, ring, good, name] = AT[id], on = (dx: number, dz: number, yaw = 0): { x: number; z: number; yaw: number } => ({ x: x + dx, z: z + dz, yaw });
  return {
    id, seed: id, name, blurb: 'Grass, and somebody who minds.', x, z, r: 95, ring, good, banner: on(0, 0), captain: on(-4, -34),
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
export const FIELD: FrontPlan = theatre([{
  id: 'field', name: 'The Field', blurb: 'Somebody has mown it.', people: 'the neighbours', nodes: (Object.keys(AT) as NodeId[]).map(node), ways: WAYS.map(way), wayside: [], gates: [],
  wilds: [{ id: 'den1', kind: 'den', near: 'field.4', x: 130, z: 260, yaw: 0, r: 14 }, { id: 'ruin', kind: 'ruin', near: 'field.1', x: -420, z: 640, yaw: 0, r: 16 }],
}], { x: 0, z: 930, yaw: Math.PI }, { x: 0, z: 950, yaw: Math.PI });
