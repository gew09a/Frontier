import type { BiomeId } from '@frontier/shared';
import { PAINTED } from '../../../materials/look.ts';
import { BOLD_COVER } from './bold.ts';
import { PLAIN_COVER, type CoverPart } from './table.ts';

/** What covers the ground of each country in the look this page was opened with. */
export const BIOME_COVER: Readonly<Record<BiomeId, readonly CoverPart[]>> = PAINTED ? { ...PLAIN_COVER, ...BOLD_COVER } : PLAIN_COVER;
