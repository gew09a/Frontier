import type { FrontFoeId } from '../foes.ts';
import type { BountyFor } from './types.ts';

/** How far the game master may go. The enemy fights with what he has; these are for the people on the other side of it. */
const HOUR = 3_600_000;
export const MASTER = {
  /** So many men at most in one order, by how many people are on (the last that fits counts), and what always stays at home. */
  men: [{ people: 0, most: 8 }, { people: 3, most: 12 }, { people: 6, most: 20 }, { people: 12, most: 30 }], home: 4, least: 3,
  siege: { people: 3, men: 12 },
  night: { notice: 4, longest: 24, /** Between two of them, hours. */ apart: 20, most: 14, /** So long it has to have been ours, and people have to have been about lately, minutes in a day. */ held: 3, minutes: 30 },
  aim: { hours: 12, roads: 2 }, raid: { hours: 4 },
  /** Pieces of stuff, of the kind whoever has earned it wears. */ bounty: { pieces: [4, 40], hours: 24 }, words: 200,
  /** Deaths in an hour somebody plays: above it nothing that makes it harder. */ struggling: 5,
  /** War orders that run at the same time, by people. */ atOnce: [{ people: 0, most: 1 }, { people: 6, most: 2 }, { people: 14, most: 3 }],
  /** He looks by himself so often, and only while somebody plays; a proposal nobody has decided on grows old. */ every: 6 * HOUR, stale: 24 * HOUR,
  /** What his orders weigh in the war's own dice. */ aimed: 3, elsewhere: 0.5, robbers: 2.2,
} as const;
export const lastThatFits = <T extends { people: number }>(list: readonly T[], people: number): T => list.filter((o) => people >= o.people).at(-1) ?? list[0]!;
/** Whom he can send. Each is an enemy of the book (foes.ts beside this). */
export const LIEUTENANTS: Readonly<Record<string, { name: string; foe: FrontFoeId; said: string }>> = {
  korl: { name: 'Korl Ash-Hand', foe: 'front:lt_korl', said: 'He counts his men in the evening and does not like it when the number is smaller.' },
  veshka: { name: 'Veshka Long Night', foe: 'front:lt_veshka', said: 'Nobody has seen her come. They have only seen that she was there.' },
  dorrum: { name: 'Dorrum', foe: 'front:lt_dorrum', said: 'He broke a gate with his head once. The gate is still in the story, the helmet is not.' },
};
export const BOUNTY_WORDS: Readonly<Record<BountyFor, string>> = { hold: 'whoever holds a banner', escort: 'whoever walks a wagon home', camp: 'whoever clears a camp', trouble: 'whoever puts an end to trouble behind the lines' };
