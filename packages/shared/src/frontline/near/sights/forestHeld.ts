import { contHeight } from '../../../continent/index.ts';
import type { Collider } from '../../../world.ts';
import { felledWalls, galleryFloor, galleryWalls, pierFloor, PIERS, SHORE_M } from '../forest/gallery.ts';
import { neighborHere } from '../here.ts';
import { CLEARS, HOUSES, LAMPS, STACKS, THINGS, YARDS } from './forestPlaces.ts';
import type { Sights } from './types.ts';

/** What the Vhar and the elves have put up in the Giant Forest, as walls and as floors. Where it stands: forestPlaces.ts, written by scripts/worldgen/forest-places.ts. */
export * as held from './forestPlaces.ts';
const RAD = Math.PI / 180;
/** Half as broad as a house is at its walls, by kind: small, tall, broad. */
export const HOUSE_R = [3.1, 3.0, 4.6] as const;
/** A pile of planks of size 1: half as broad and as long, and how high. */
export const STACK = { hx: 2.4, hz: 4.2, h: 4.6 } as const;
/** The tree with the wedge cut into her, the way it looks, from where to where over the ground, how deep; and the scaffold before her. */
export const NOTCH = { id: 'g28', deg: 36, low: 46, high: 92, deep: 24, /** How far out the scaffold begins, how deep and how broad it is. */ from: 31, thick: 9, wide: 40 } as const;
export function forestSights(): Sights {
  const solids: Collider[] = [...galleryWalls(contHeight), ...felledWalls()];
  for (const [x, , z, yaw, kind, , s] of HOUSES) { solids.push({ k: 'circle', x, z, r: HOUSE_R[kind]! * s + 0.25, h: 6, tag: 'elf_house' }); void yaw; }
  for (const [x, , z] of LAMPS) solids.push({ k: 'circle', x, z, r: 0.18, h: 2.6, tag: 'elf_lamp' });
  for (const [x, , z, yaw, s] of STACKS) solids.push({ k: 'box', x, z, hx: STACK.hx * s, hz: STACK.hz * s, yaw: yaw * RAD, h: STACK.h * s, tag: 'plank_pile' });
  for (const p of PIERS) { const at = (v: number, u: number): { x: number; z: number } => ({ x: p.x + Math.sin(p.yaw) * v + Math.cos(p.yaw) * u, z: p.z + Math.cos(p.yaw) * v - Math.sin(p.yaw) * u }); for (const s of [-1, 1]) for (let v = 6; v < p.long; v += 6) solids.push({ k: 'circle', ...at(v, s * (p.half - 0.25)), r: 0.28, h: 1.2, tag: 'rope_rail' }); }
  for (const q of scaffoldPosts()) solids.push({ k: 'circle', ...q, r: 0.35, h: 30, tag: 'scaffold' });
  return { structures: THINGS.map(([kind, x, z, yaw, s], i) => ({ kind, x, z, yaw: yaw * RAD, s, seed: (i * 37) & 255 })), clears: [...CLEARS.map(([x, z, r]) => ({ x, z, r })), ...PIERS.map((p) => ({ x: p.x - Math.sin(p.yaw) * SHORE_M, z: p.z - Math.cos(p.yaw) * SHORE_M, r: 9 })), ...HOUSES.map(([x, , z]) => ({ x, z, r: 6 }))], solids };
}
/** The lowest posts of the scaffold, on the ground. */
export function scaffoldPosts(): { x: number; z: number }[] { const t = NOTCH_AT, a = NOTCH.deg * RAD, s = Math.sin(a), c = Math.cos(a), out: { x: number; z: number }[] = []; for (const v of [NOTCH.from, NOTCH.from + NOTCH.thick]) for (let i = 0; i < 6; i++) { const u = (i / 5 - 0.5) * NOTCH.wide; out.push({ x: t.x + s * v + c * u, z: t.z + c * v - s * u }); } return out; }
export const NOTCH_AT = { x: 6702, z: 3749 } as const;
/** Yards of trodden ground, for whoever paints it. */
export const forestYards = (): { x: number; z: number; r: number }[] => YARDS.map(([x, z, r]) => ({ x, z, r }));
/** What one walks on over the ground in this zone: the road round the eldest tree, and the piers. Asked for every step of everybody. */
export function forestFloor(x: number, z: number): number { if (x < 6150 || x > 6440) return -Infinity; if (z > 2550 && z < 2740) return neighborHere('forest') ? galleryFloor(x, z) : -Infinity; if (z > 4540 && z < 4650 && x < 6300) return neighborHere('forest') ? pierFloor(x, z, contHeight) : -Infinity; return -Infinity; }
/** Where somebody lives or works, and nothing wild comes: camps, forts, the port, the villages, each and so many metres round it. By squares, for it is asked for every spot a beast might stand on. */
const SQ = 64; let held_: Map<number, (readonly [number, number, number])[]> | null = null;
export function forestTaken(x: number, z: number, by: number): boolean {
  if (!held_) { held_ = new Map(); for (const [a, b, r] of [...CLEARS, ...HOUSES.map(([a, , b]) => [a, b, 8] as const)]) for (let i = Math.floor((a - r - 40) / SQ); i <= Math.floor((a + r + 40) / SQ); i++) for (let j = Math.floor((b - r - 40) / SQ); j <= Math.floor((b + r + 40) / SQ); j++) { const k = i * 4096 + j, l = held_.get(k); if (l) l.push([a, b, r]); else held_.set(k, [[a, b, r]]); } }
  return held_.get(Math.floor(x / SQ) * 4096 + Math.floor(z / SQ))?.some(([a, b, r]) => (a - x) * (a - x) + (b - z) * (b - z) < (r + by) * (r + by)) ?? false;
}
