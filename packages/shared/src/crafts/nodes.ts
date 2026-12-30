import type { RegionId } from '../continent/api.ts';
import { hashString } from '../rng.ts';
import { MATERIALS } from './materials.ts';
import { NODE_SPOTS } from './spots.ts';
import type { Family, MaterialDef } from './types.ts';
import { FRONT_SPOTS } from '../frontline/gear/spots.ts';
import { stepOfStuff } from '../frontline/gear/materials.ts';
import { PACE } from '../frontline/gear/pace.ts';
import { AT_HOME, isHere } from '../which.ts';

/** Where materials are taken: a vein, a trunk the wind has thrown, a bed of nettles. Laid by scripts/crafts/lay.ts; an id is for good. */
export type NodeRow = readonly [n: number, x: number, z: number, yaw: number];
export type NodeCountry = 'briarvale' | RegionId;
export interface CraftNode { id: string; material: MaterialDef; country: NodeCountry; zone: 'briarvale' | 'continent'; x: number; z: number; yaw: number; /** 0.85 to 1.2. */ size: number; /** For whoever draws it: no two alike. */ seed: number; /** It is a tree that stands there, so thick and so tall, and gives so many times as much. */ tree?: { readonly r: number; readonly h: number; readonly gives: number } }

/** What one takes at once, and when it is there again for whoever took it. */
export const NODE_GIVES = 2, NODE_REST_MS = 14 * 60_000;
/** The second world has its own numbers for both (frontline/gear/pace.ts). */
export const givesAt = (m: MaterialDef): number => (AT_HOME ? NODE_GIVES : PACE.gives[stepOfStuff(m)]!), restsMs = AT_HOME ? NODE_REST_MS : PACE.restMs;
/** One stands before it, not across the road from it: metres from its middle. The server allows for the line. */
export const NODE_REACH = 2.5, REACH_SLACK = 1.3;
/** How long the hands are busy: three beats, at these shares of it. */
export const GATHER_MS = 1700, GATHER_BEATS = [0.24, 0.55, 0.88] as const;
/** A trunk lies across the way its place looks. */
export const TRUNK_TURN = 1.3;
/** At a station: three blows. */
export const WORK_BEATS = [0.22, 0.52, 0.86] as const;
export const GATHER: Readonly<Record<Family, { verb: string; doing: string; name: string }>> = {
  metal: { verb: 'Break out', doing: 'Breaking it out', name: 'Vein' }, timber: { verb: 'Cut', doing: 'Cutting a length', name: 'Windfall' }, hide: { verb: 'Take the hide', doing: 'Taking the hide', name: 'Hide' },
  fibre: { verb: 'Gather', doing: 'Gathering', name: 'Patch' }, herb: { verb: 'Pick', doing: 'Picking', name: 'Herbs' },
};
const TITLE: Readonly<Record<string, string>> = { down_wool: 'Wool on Thorns' };
export const nodeName = (n: CraftNode): string => TITLE[n.material.id] ?? n.material.name;

/** On the key prompt: what one does, and to what. */
export const nodeVerb = (n: CraftNode): string => n.tree ? `${n.tree.gives > 1 ? 'Fell' : 'Cut down'} ${n.material.name}` : `${GATHER[n.material.family].verb} ${n.material.name}`;

const list: CraftNode[] = Object.entries(AT_HOME ? NODE_SPOTS : FRONT_SPOTS).filter(([country]) => isHere(country)).flatMap(([country, by]) => Object.entries(by).flatMap(([m, rows]) => (MATERIALS[m] ? rows.map(([n, x, z, yaw]): CraftNode => {
  const id = `${country}:${m}_${n}`, seed = hashString(id);
  return { id, material: MATERIALS[m]!, country: country as NodeCountry, zone: country === 'briarvale' ? 'briarvale' : 'continent', x, z, yaw, size: 0.85 + (seed % 36) / 100, seed };
}) : [])));
export const CRAFT_NODES: readonly CraftNode[] = list;
const byId = new Map(list.map((n) => [n.id, n]));
/** The second world has trees that are cut down where they stand (frontline/gear/trees.ts): they are in no list, and are asked for square by square. */
let trees: ((cx: number, cz: number) => readonly CraftNode[]) | null = null, treeById: ((id: string) => CraftNode | undefined) | null = null;
export function standingNodes(inCell: NonNullable<typeof trees>, byName: NonNullable<typeof treeById>): void { trees = inCell; treeById = byName; }
export const nodeById = (id: string): CraftNode | undefined => byId.get(id) ?? treeById?.(id);

const CELL = 64, keyOf = (cx: number, cz: number): number => (cx + 512) * 1024 + cz + 512;
const cells: Readonly<Record<CraftNode['zone'], Map<number, CraftNode[]>>> = { briarvale: new Map(), continent: new Map() };
for (const n of list) { const c = cells[n.zone], k = keyOf(Math.floor(n.x / CELL), Math.floor(n.z / CELL)), l = c.get(k); if (l) l.push(n); else c.set(k, [n]); }
const none: readonly CraftNode[] = [];
/** By the cells of 64 m that sim/regions.ts lives by. */
export function nodesInCell(zone: string, cx: number, cz: number): readonly CraftNode[] {
  if (zone !== 'briarvale' && zone !== 'continent') return none;
  const laid = cells[zone].get(keyOf(cx, cz)) ?? none, more = zone === 'continent' && trees ? trees(cx, cz) : none;
  return more.length ? [...laid, ...more] : laid;
}
export function nodesNear(zone: string, x: number, z: number, r: number): CraftNode[] {
  const out: CraftNode[] = [];
  for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let k = Math.floor((z - r) / CELL); k <= Math.floor((z + r) / CELL); k++) for (const n of nodesInCell(zone, i, k)) if ((n.x - x) ** 2 + (n.z - z) ** 2 <= r * r) out.push(n);
  return out;
}
