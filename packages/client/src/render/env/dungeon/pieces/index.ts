import type { Piece } from './common.ts';
import { HOUSEHOLD } from './household.ts';
import { LIGHTS } from './lamps.ts';
import { REMAINS } from './remains.ts';
import { MILL_PIECES } from './sunken_mill.ts';
import { STONEWORK } from './stonework.ts';
import { GALE_PIECES } from './stormglass_light.ts';
import { PIT } from './pit.ts';
import { SOCIETY } from './society.ts';
import { TREE } from './tree.ts';

/** Every kind of furniture that shared/src/dungeons/fixtures.ts knows, except light and water, which have no body. */
export const PIECES: Readonly<Record<string, Piece>> = {
  ...STONEWORK, ...HOUSEHOLD, ...LIGHTS, ...REMAINS,
  // What one dungeon has brought and others may use: a line each.
  ...MILL_PIECES,
  ...GALE_PIECES,
  ...TREE,
  ...SOCIETY,
  ...PIT,
};
export const BODILESS: ReadonlySet<string> = new Set(['ray', 'drip', 'puddle']);
