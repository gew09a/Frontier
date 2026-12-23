import type { Family } from '../catalogue.ts';
import { abbeyChoir, abbeyEel, abbeyWarden, barrow, broodsilk, redsash } from './early.ts';
import { cinderplate, drakescale, emberweave, wyrmbane, wyrmspeaker, wyrmstalker } from './end.ts';
import { dunestrider, gloamguard, gloamshroud, gloamstalker, sandveil, sunforged } from './far.ts';

/** Sets with a story. One that is not here is drawn as the family it grew from (`like`), in its own colours. */
export const SPECIALS: Readonly<Record<string, Family>> = {
  barrow, redsash, broodsilk, abbey_choir: abbeyChoir, abbey_eel: abbeyEel, abbey_warden: abbeyWarden,
  sandveil, dunestrider, sunforged, gloamshroud, gloamstalker, gloamguard, emberweave, drakescale, cinderplate, wyrmspeaker, wyrmstalker, wyrmbane,
};
