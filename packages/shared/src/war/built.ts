import type { Built } from '../continent/collision.ts';
import { structureColliders } from '../frontier/layout.ts';
import type { HoldLayout } from './layouts.ts';

/** What a hold puts on the ground, under the name `hold:<id>`: the same list on both sides, or feet and walls disagree. */
export const holdBuilt = (l: HoldLayout): Built => ({ colliders: structureColliders(l.structures), clears: l.scatterCleared.map(({ x, z, r }) => ({ x, z, r })) });
