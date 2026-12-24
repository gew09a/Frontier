import type { Piece } from '../../vale/pieces.ts';
import { DROVE } from './drove.ts';
import { FOURTH } from './fourth.ts';
import { GOOSE } from './goose.ts';

/** What happens to everybody who is there, out on the big land. Told and paid like the ones in the vale (vale/pieces.ts). */
export const REALM_PIECES: readonly Piece[] = [FOURTH, GOOSE, DROVE];
