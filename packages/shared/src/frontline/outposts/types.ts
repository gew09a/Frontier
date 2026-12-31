import type { NodeId } from '../types.ts';

/** `o<n>`: its number in the net of this land as it lies. Another land, other numbers: whoever saves one saves the net's `key` with it. */
export type OutpostId = `o${number}`;
/** Whoever can hold ground: an outpost, or one of the places. */
export type SiteId = OutpostId | NodeId;
/** Two neighbours, the one that comes first in the net first: `o12|o40`. */
export type LinkId = `${SiteId}|${SiteId}`;
export type Side = 'ours' | 'theirs';
/** Why somebody would hold just this spot. */
export type Lie = 'bridge' | 'crossing' | 'pass' | 'bend' | 'road' | 'rise' | 'rim' | 'wood' | 'open';
/** A spot one would hold, found by rule on whatever land there is (sites.ts). Nothing of it changes while the war goes on. */
export interface OutpostDef { readonly id: OutpostId; readonly x: number; readonly z: number; readonly lie: Lie; /** What it is worth to hold, 1 to about 14. */ readonly worth: number; /** Beside a road. */ readonly road: boolean; /** In whose ground it lies: the place that sends the men. */ readonly of: NodeId | null }
/** A corner of the net: an outpost, or a place. */
export interface Site { readonly id: SiteId; readonly x: number; readonly z: number; /** Of a place: how far its houses and walls reach. */ readonly room: number; readonly post: OutpostDef | null }
/** Where the ground of two neighbours stops meeting: there a third one begins, or sea, rock and the end of the land (-1). */
export interface LinkEnd { readonly site: number; readonly x: number; readonly z: number }
/** Two sites from one of which one gets to the other on foot without crossing the ground of a third. By their numbers in `sites`, a < b. */
export interface Link { readonly id: LinkId; readonly a: number; readonly b: number; /** Metres on foot. */ readonly m: number; readonly ends: readonly LinkEnd[]; /** Cells (field.ts) on both sides of the border where the shortest way crosses it. */ readonly at: readonly [number, number] }
export interface Net {
  /** Another word for every other land, plan or rule. */ readonly key: string;
  readonly sites: readonly Site[]; readonly links: readonly Link[]; /** Of each site: its links, by number; and in the same order who lives at the other end. */ readonly of: readonly (readonly number[])[]; readonly near: readonly (readonly number[])[];
  /** Squares to a side, the first of them, and metres to one. */ readonly grid: readonly [n: number, x0: number, z0: number, step: number];
  /** Of the outposts those on ground that is worth a camp (mesh/keys.ts), by number in `sites`. */ readonly keys: readonly number[];
  /** Whose ground a cell of the field is, by number of the site; -1: nobody gets there. */ readonly owner: Int16Array; /** The cell one comes from on the shortest way from its site. */ readonly back: Int32Array;
}
