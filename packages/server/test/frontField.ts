import { nodeId, numberOf, theatre, type FrontPlan, type Good, type LandDef, type NodeDef, type NodeId, type PlaceKind, type WayDef } from '@frontier/shared/frontline';

/** Nine nodes on level ground, for tests and bots: the portal in the south, the stronghold in the north, two ways to nearly every node. The real land has a plan of its own (shared/src/frontline/plan.ts). */
const AT: Readonly<Record<NodeId, readonly [x: number, z: number, ring: NodeDef['ring'], good: Good, name: string]>> = {
  'field.0': [0, 900, 0, 'grain', 'The Landing'], 'field.1': [-260, 520, 1, 'timber', 'Near Field'], 'field.2': [280, 500, 1, 'hides', 'Low Field'],
  'field.3': [-560, 120, 2, 'iron', 'Forge Field'], 'field.4': [0, 80, 2, 'herbs', 'Middle Field'], 'field.5': [560, 100, 2, 'stone', 'River Field'],
  'field.6': [-300, -340, 3, 'salt', 'High Field'], 'field.7': [300, -340, 3, 'horn', 'Far Field'], 'field.8': [0, -740, 4, 'iron', 'Last Field'],
};
/** Two posts by the door and one far in, two works; everything else is a village, and the last one the town. */
const PLACE: Readonly<Record<NodeId, PlaceKind>> = { 'field.1': 'post', 'field.2': 'post', 'field.3': 'works', 'field.5': 'works', 'field.7': 'post' };
const WAYS: readonly (readonly [NodeId, NodeId])[] = [['field.0', 'field.1'], ['field.0', 'field.2'], ['field.1', 'field.2'], ['field.1', 'field.3'], ['field.1', 'field.4'], ['field.2', 'field.4'], ['field.2', 'field.5'], ['field.3', 'field.4'], ['field.4', 'field.5'], ['field.3', 'field.6'], ['field.4', 'field.6'], ['field.4', 'field.7'], ['field.5', 'field.7'], ['field.6', 'field.7'], ['field.6', 'field.8'], ['field.7', 'field.8']];
const node = (id: NodeId, [x, z, ring, good, name]: (typeof AT)[NodeId]): NodeDef => {
  const on = (dx: number, dz: number, yaw = 0): { x: number; z: number; yaw: number } => ({ x: x + dx, z: z + dz, yaw });
  return {
    id, seed: id, name, blurb: 'Grass, and somebody who minds.', x, z, r: 95, ring, good, ...(PLACE[id] ? { place: PLACE[id] } : {}), banner: on(0, 0), captain: on(-4, -34),
    camps: ring === 0 ? [] : [{ ...on(-62, 20), r: 12 }, { ...on(58, 30), r: 12 }, ...(ring > 1 ? [{ ...on(20, -70), r: 12 }] : [])],
    yard: on(34, 4, Math.PI / 2), landmark: { ...on(0, -80), kind: 'rock' },
    plots: [{ kind: 'palisade', ...on(0, 44), w: 20, d: 4 }, { kind: 'barracks', ...on(-28, 0, Math.PI / 2), w: 12, d: 8 }, { kind: 'workshop', ...on(-26, 22, Math.PI / 2), w: 10, d: 8 }, { kind: 'shrine', ...on(14, -22), w: 6, d: 6 }, { kind: 'board', ...on(8, 12), w: 4, d: 2 }],
  };
};
/** A bend in each, so that somebody who only walks straight is found out. */
const way = (a: NodeDef, b: NodeDef): WayDef => {
  const p = a.yard, q = b.yard, dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz), off = Math.min(26, l * 0.06);
  return { a: a.id, b: b.id, points: Array.from({ length: 9 }, (_, i) => { const t = i / 8, k = Math.sin(t * Math.PI) * off; return [p.x + dx * t - (dz / l) * k, p.z + dz * t + (dx / l) * k] as const; }) };
};
const START = [{ x: 0, z: 930, yaw: Math.PI }, { x: 0, z: 950, yaw: Math.PI }] as const;
const fields = (Object.entries(AT) as [NodeId, (typeof AT)[NodeId]][]).map(([id, at]) => node(id, at));
const FIRST: LandDef = {
  id: 'field', name: 'The Field', blurb: 'Somebody has mown it.', people: 'the neighbours', countries: [], nodes: fields, ways: WAYS.map(([a, b]) => way(fields[numberOf(a)]!, fields[numberOf(b)]!)), wayside: [], gates: [],
  wilds: [{ id: 'den1', kind: 'den', near: 'field.4', x: 130, z: 260, yaw: 0, r: 14 }, { id: 'ruin', kind: 'ruin', near: 'field.1', x: -420, z: 640, yaw: 0, r: 16 }],
};
export const FIELD: FrontPlan = theatre([FIRST], ...START);

// ── Three lands in a row ────────────────────────────────────────────────────────

/** Five nodes behind another land: one behind the gate, a fork, a far one, the main place. */
const SMALL: readonly (readonly [x: number, z: number, ring: NodeDef['ring'], good: Good, name: string])[] = [[0, -380, 1, 'timber', 'Doorstep'], [-300, -720, 2, 'stone', 'Left Hand'], [320, -700, 2, 'grain', 'Right Hand'], [20, -1060, 3, 'hides', 'Far End'], [0, -1460, 4, 'iron', 'Big House']];
const PATHS = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [1, 4], [3, 4]] as const;
const small = (id: string, name: string, from: NodeDef, over: Pick<LandDef, 'levels' | 'least'>): LandDef => {
  const nodes = SMALL.map(([x, z, ring, good, n], i) => node(nodeId(id, i), [from.x + x, from.z + z, ring, good, `${n} of ${name}`]));
  return { id, name, blurb: '', people: 'the neighbours', countries: [], nodes, ways: PATHS.map(([a, b]) => way(nodes[a]!, nodes[b]!)), wilds: [], wayside: [], gates: [], ...over };
};
const second = small('second', 'Second Field', fields.at(-1)!, { levels: [12, 16, 17, 18, 18], least: 1 }), third = small('third', 'Third Field', second.nodes.at(-1)!, { levels: [12, 17, 18, 18, 19], least: 1 });
export const ROW: FrontPlan = theatre([{ ...FIRST, gates: [way(fields.at(-1)!, second.nodes[0]!)] }, { ...second, gates: [way(second.nodes.at(-1)!, third.nodes[0]!)] }, third], ...START);
