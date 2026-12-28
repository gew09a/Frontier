import { ABBEY_PIECES } from './abbey.ts';
import type { Piece } from './common.ts';
import { HOUSEHOLD } from './household.ts';
import { LIGHTS } from './lamps.ts';
import { REMAINS } from './remains.ts';
import { MILL_PIECES } from './sunken_mill.ts';
import { STONEWORK } from './stonework.ts';
import { GALE_PIECES } from './stormglass_light.ts';

/** Every kind of furniture that shared/src/dungeons/fixtures.ts knows, except light and water, which have no body. */
export const PIECES: Readonly<Record<string, Piece>> = { ...STONEWORK, ...HOUSEHOLD, ...LIGHTS, ...REMAINS, ...MILL_PIECES, ...GALE_PIECES, ...ABBEY_PIECES };
export const BODILESS: ReadonlySet<string> = new Set(['ray', 'drip', 'puddle', /** What the abbey's own walls stand for: one runs into it, and the wall is drawn. */ 'abbey_tun_front', 'abbey_tun_back', 'abbey_buttress', 'abbey_towerfoot', 'abbey_heap', 'abbey_screwpost', 'abbey_pier', 'abbey_pier_great']);
