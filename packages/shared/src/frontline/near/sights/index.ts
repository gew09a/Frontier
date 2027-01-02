import type { NearId } from '../zones.ts';
import { moorSights } from './moors.ts';
import { eastwoodSights } from './eastwood.ts';
import { forestSights } from './forestHeld.ts';
import type { Sights } from './types.ts';

/** What the neighbor zones have of their own, each in a file of its own: asked once the zone's ground is here, for it may measure it. */
export const SIGHTS: Partial<Record<NearId, () => Sights>> = { moors: moorSights, eastwood: eastwoodSights, forest: forestSights };
export * from './types.ts';
export * from './moors.ts';
export * from './eastwood.ts';
export * from './forest.ts';
export * from './forestHeld.ts';
export * from '../forest/gallery.ts';
export type { Tree, TreeForm, Shape } from '../forest/form.ts';
export { CUT_M, stumpOut, treeReach } from '../forest/form.ts';
