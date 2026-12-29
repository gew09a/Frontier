import type { TaleGoal } from '@frontier/shared';
import type { Zone } from '../../sim/zone.ts';

/** Whoever knows better than the place in the goal where somebody is just now (the second world: old beasts, frontline/tales). A leaf: the second world loads in a circle with tales.ts. */
export const NOW_AT: ((zone: Zone, g: TaleGoal) => { x: number; z: number; r: number } | null)[] = [];
