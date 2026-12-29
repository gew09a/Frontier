import type { TaleGoal } from '@frontier/shared';
import type { PlayerEntity } from '../../sim/entities.ts';
import type { Zone } from '../../sim/zone.ts';

/** Whoever knows better than the place in the goal where somebody is just now (the second world: old beasts, frontline/tales). A leaf: the second world loads in a circle with tales.ts. */
export const NOW_AT: ((zone: Zone, g: TaleGoal, /** Who asks. */ from: { x: number; z: number }, p?: PlayerEntity) => { x: number; z: number; r: number } | null)[] = [];
/** What has the hide on that somebody is looking for, when none of it is in sight: where such a herd lives, `beyond` metres and more from him (the second world, where the places of a quest are places of the war and beasts keep away from those). */
export const HERD_AT: ((zone: Zone, of: readonly string[], x: number, z: number, beyond: number) => { x: number; z: number; r: number } | null)[] = [];
