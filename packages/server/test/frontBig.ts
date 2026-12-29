import { numberOf, theatre, type FrontPlan, type Good, type LandDef, type NodeDef, type NodeId, type PlaceKind, type WayDef } from '@frontier/shared/frontline';
import { ROW } from './frontField.ts';

/** A land as large as the Far Shore is drawn (/tmp notes of the map maker, 29 December): fourteen places 700 to 1200 m apart, of the kinds and depths they have there, and a small land behind it that feeds its main place. For the reckoning of weeks, not for walking. */
type Row = readonly [x: number, z: number, ring: NodeDef['ring'], place: PlaceKind, good: Good, name: string];
const AT: readonly Row[] = [
  [0, 0, 0, 'post', 'salt', 'Landing'], [-700, -850, 1, 'post', 'stone', 'First Stair'], [250, -1050, 1, 'village', 'hides', 'First Meadow'], [-1200, -1750, 2, 'works', 'iron', 'Fires'], [900, -1950, 2, 'works', 'timber', 'Boughs'],
  [-150, -1950, 2, 'village', 'grain', 'Bridge'], [-900, -2750, 3, 'post', 'horn', 'Wind'], [450, -2800, 3, 'village', 'herbs', 'Lantern'], [-350, -4300, 4, 'town', 'iron', 'Seat'], [1050, -500, 1, 'post', 'salt', 'Teeth'],
  [1750, -1300, 2, 'works', 'hides', 'Pits'], [-350, -3450, 3, 'warcamp', 'horn', 'Drums'], [1450, -2700, 3, 'village', 'grain', 'Steps'], [-1650, -950, 2, 'post', 'stone', 'Deaf Water'],
];
const WAYS: readonly (readonly [number, number])[] = [[0, 1], [0, 2], [0, 9], [1, 2], [2, 9], [1, 13], [1, 3], [2, 5], [2, 4], [9, 10], [13, 3], [3, 5], [4, 5], [10, 4], [3, 6], [5, 6], [5, 7], [4, 7], [10, 12], [12, 7], [6, 11], [7, 11], [6, 8], [11, 8]];
const node = ([x, z, ring, place, good, name]: Row, n: number): NodeDef => {
  const on = (dx: number, dz: number, yaw = 0): { x: number; z: number; yaw: number } => ({ x: x + dx, z: z + dz, yaw });
  return { id: `big.${n}`, seed: `big.${n}`, name, blurb: 'Large.', x, z, r: place === 'town' ? 210 : 120, ring, good, place, banner: on(0, 0), captain: on(-4, -34), camps: ring === 0 ? [] : [{ ...on(-110, 20), r: 12 }, { ...on(108, 30), r: 12 }, ...(ring > 1 ? [{ ...on(20, -120), r: 12 }] : [])], yard: on(34, 4, Math.PI / 2), landmark: { ...on(0, -80), kind: 'rock' }, plots: [] };
};
const way = (a: NodeDef, b: NodeDef): WayDef => ({ a: a.id, b: b.id, points: Array.from({ length: 9 }, (_, i) => { const t = i / 8, k = Math.sin(t * Math.PI) * 60, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); return [a.x + dx * t - (dz / l) * k, a.z + dz * t + (dx / l) * k] as const; }) });
const nodes = AT.map(node), next = ROW.lands[1]!, shift = (p: { x: number; z: number }): { x: number; z: number } => ({ x: p.x, z: p.z - 4600 });
const behind: LandDef = { ...next, gates: [], nodes: next.nodes.map((n) => ({ ...n, ...shift(n), banner: { ...n.banner, ...shift(n.banner) }, captain: { ...n.captain, ...shift(n.captain) }, yard: { ...n.yard, ...shift(n.yard) }, landmark: { ...n.landmark, ...shift(n.landmark) }, camps: n.camps.map((c) => ({ ...c, ...shift(c) })), plots: [] })), ways: next.ways.map((w) => ({ ...w, points: w.points.map(([x, z]) => [x, z - 4600] as const) })), wilds: [] };
const BIG_LAND: LandDef = { id: 'big', name: 'The Large Land', blurb: 'It takes weeks.', people: 'the neighbours', countries: [], nodes, ways: WAYS.map(([a, b]) => way(nodes[a]!, nodes[b]!)), wilds: [], wayside: [], gates: [way(nodes[8]!, behind.nodes[0]!)] };
export const BIG: FrontPlan = theatre([BIG_LAND, behind], { x: 0, z: 30, yaw: Math.PI }, { x: 0, z: 50, yaw: Math.PI });
export const bigName = (id: NodeId): string => AT[numberOf(id)]?.[5] ?? id;
