import type { RegionId } from '../../continent/api.ts';
import type { Lore } from '../write.ts';
import { ELDERWOOD_FINDS } from './elderwood.ts';
import { HOLLOWDOWN_FINDS } from './hollowdown.ts';
import { SALLOWFEN_FINDS } from './sallowfen.ts';

/** What every country makes of its finds. One without a book of its own has no finds yet, whatever the table says. */
export const LORE: Partial<Record<RegionId, Lore>> = { hollowdown: HOLLOWDOWN_FINDS, sallowfen: SALLOWFEN_FINDS, elderwood: ELDERWOOD_FINDS };
