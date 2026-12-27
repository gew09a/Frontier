import type { Piece } from './common.ts';
import { HOUSEHOLD } from './household.ts';
import { LIGHTS } from './lamps.ts';
import { REMAINS } from './remains.ts';
import { MILL_PIECES } from './sunken_mill.ts';
import { SILK_PIECES } from './silkfall.ts';
import { STONEWORK } from './stonework.ts';
import { GALE_PIECES } from './stormglass_light.ts';

/** Every kind of furniture that shared/src/dungeons/fixtures.ts knows, except light and water, which have no body. */
export const PIECES: Readonly<Record<string, Piece>> = { ...STONEWORK, ...HOUSEHOLD, ...LIGHTS, ...REMAINS, ...MILL_PIECES, ...GALE_PIECES, ...SILK_PIECES };
export const BODILESS: ReadonlySet<string> = new Set(['ray', 'drip', 'puddle']);
