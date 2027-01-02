import type { GrowthKind, ScatterKind } from '@frontier/shared';
import type { Prop } from '../prop.ts';

/** 0 near, 1 far (from about 45 m), 2 on the horizon (from about 150 m): an outline and a colour. */
export type Level = 0 | 1 | 2;

export type { DressKind } from '@frontier/shared';
import type { DressKind } from '@frontier/shared';
/** Growth that stands beside living lava and is still hot under its skin. As large as its cold twin, and only the client knows of the difference (continent/banks.ts). */
export type WarmKind = 'hotrock' | 'hottree' | 'hotspire';

/** What covers the ground by the thousand, round the player. White: the country gives it its colour. */
export type CoverId = 'lawn' | 'grass' | 'turfgrass' | 'tallgrass' | 'plumes' | 'flowers' | 'bells' | 'spires' | 'fern' | 'heather' | 'reeds' | 'moss' | 'clover' | 'litter' | 'pebbles' | 'thornweed' | 'cinderweed' | 'seagrass' | 'glowcaps';

export interface WildEntry {
  /** How many looks a seed picks from: `seed % variants`. */
  variants: number;
  build(variant: number, level: Level): Prop;
}
/** Everything the continent is planted with, old kinds and new. */
export type WildKind = ScatterKind | DressKind | WarmKind;
export type { GrowthKind };
