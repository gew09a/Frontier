// First of all, whoever comes in by this door: these two files need each other, and the vale's has to be there before the first meeting is made.
import '../../vale/pieces.ts';
import type { Piece } from '../../vale/pieces.ts';
import { AMBERPLAY } from './amberplay.ts';
import { AMBERSIDE } from './amberside.ts';
import { COASTSIDE } from './coastside.ts';
import { COASTWORK } from './coastwork.ts';
import { DOWNPLAY } from './downplay.ts';
import { DOWNSIDE } from './downside.ts';
import { DROVE } from './drove.ts';
import { FENPLAY } from './fenplay.ts';
import { FENSIDE } from './fenside.ts';
import { FOURTH } from './fourth.ts';
import { GOOSE } from './goose.ts';
import { HUE } from './hue.ts';
import { RIVERSIDE } from './riverside.ts';
import { ROADSIDE } from './roadside.ts';
import { TUESDAY } from './tuesday.ts';
import { WOODSIDE } from './woodside.ts';
import { WOODWORK } from './woodwork.ts';

/** What happens to everybody who is there, out on the big land. Told and paid like the ones in the vale (vale/pieces.ts). */
export const REALM_PIECES: readonly Piece[] = [FOURTH, GOOSE, HUE, DROVE, TUESDAY, ...ROADSIDE, ...RIVERSIDE, ...DOWNSIDE, ...DOWNPLAY, ...WOODSIDE, ...WOODWORK, ...FENSIDE, ...FENPLAY, ...COASTSIDE, ...COASTWORK, ...AMBERSIDE, ...AMBERPLAY];

/** Where each of them happens is read from what scripts/realm/bake.ts has written down (lay.ts), or worked out if that no longer holds. Better while the world is set up than in the tick in which the first player comes. */
export const layPieces = (): void => { for (const p of REALM_PIECES) void p.at; };
