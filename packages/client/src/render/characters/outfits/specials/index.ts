import type { Family } from '../catalogue.ts';
import { abbeyChoir, abbeyEel, abbeyWarden, barrow, broodsilk, redsash } from './early.ts';

/** Sets with a story. One that is not here is drawn as the family it grew from (`like`), in its own colours. */
export const SPECIALS: Readonly<Record<string, Family>> = { barrow, redsash, broodsilk, abbey_choir: abbeyChoir, abbey_eel: abbeyEel, abbey_warden: abbeyWarden };
