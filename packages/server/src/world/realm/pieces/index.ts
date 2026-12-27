import type { Piece } from '../../vale/pieces.ts';
import { DROVE } from './drove.ts';
import { FENSIDE } from './fenside.ts';
import { FOURTH } from './fourth.ts';
import { GOOSE } from './goose.ts';
import { HUE } from './hue.ts';
import { MARCHSIDE } from './marchside.ts';
import { MARCHWORK } from './marchwork.ts';
import { RIVERSIDE } from './riverside.ts';
import { ROADSIDE } from './roadside.ts';
import { TUESDAY } from './tuesday.ts';
import { WOODSIDE } from './woodside.ts';
import { WOODWORK } from './woodwork.ts';

/** What happens to everybody who is there, out on the big land. Told and paid like the ones in the vale (vale/pieces.ts). */
<<<<<<< HEAD
export const REALM_PIECES: readonly Piece[] = [FOURTH, GOOSE, HUE, DROVE, TUESDAY, ...ROADSIDE, ...RIVERSIDE, ...WOODSIDE, ...WOODWORK, ...FENSIDE, ...MARCHSIDE, ...MARCHWORK];
=======
export const REALM_PIECES: readonly Piece[] = [FOURTH, GOOSE, HUE, DROVE, TUESDAY, ...ROADSIDE, ...RIVERSIDE, ...WOODSIDE, ...WOODWORK, ...FENSIDE];

/** Where each of them happens is worked out once, from the ways and from who lives there. Better while the world is set up than in the tick in which the first player comes. */
export const layPieces = (): void => { for (const p of REALM_PIECES) void p.at; };
>>>>>>> zone-elder
