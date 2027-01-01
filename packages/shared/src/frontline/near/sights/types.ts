import type { Structure } from '../../../frontier/layout.ts';
import type { Collider } from '../../../world.ts';

/** Something too large for the kit that stands in a neighbor zone: made in scripts/worldgen/sculpt, drawn by client/src/render/frontline/near. */
export interface Seat { readonly id: string; /** On the map of the coast; `y` is where its block has its nought. */ readonly x: number; readonly z: number; readonly y: number; /** Which way it looks: 0 south, a quarter turn east. */ readonly yaw: number; /** What one runs into, as discs: metres east and south of its middle, and how wide. */ readonly solid: readonly (readonly [x: number, z: number, r: number])[] }
/** A house, a stone, a thing of a zone's own that its own painter draws. `hx`, `hz`: half as wide and half as long, along its own x and z. */
export interface Put { readonly x: number; readonly z: number; readonly yaw: number; readonly s: number; readonly seed: number }
/** What of a zone's own stands in the way, and where nothing grows: one answer for the server and the page. */
export interface Sights { readonly structures: readonly Structure[]; readonly clears: readonly { x: number; z: number; r: number }[]; readonly solids: readonly Collider[] }

/** The discs of a large shape, as walls. */
export const seatSolids = (s: Seat, high = 40): Collider[] => s.solid.map(([x, z, r]) => ({ k: 'circle', x: s.x + x, z: s.z + z, r, h: high }));
export const seatClears = (s: Seat): { x: number; z: number; r: number }[] => s.solid.filter(([, , r]) => r > 1.6).map(([x, z, r]) => ({ x: s.x + x, z: s.z + z, r: r + 1.2 }));
/** Somebody's own metres (to his left, before him) as a spot on the map. */
export const before = (s: { readonly x: number; readonly z: number; readonly yaw: number }, left: number, ahead: number): { x: number; z: number } => ({ x: s.x + Math.cos(s.yaw) * left + Math.sin(s.yaw) * ahead, z: s.z - Math.sin(s.yaw) * left + Math.cos(s.yaw) * ahead });
