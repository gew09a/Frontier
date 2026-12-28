import type { LandBook } from '../book.ts';
import { life } from './life.ts';
import { COUNTRY, STAIR } from './nodes.ts';
import { pages } from './pages.ts';
import { SHORE_PEOPLE } from './people.ts';
import { WORDS } from './words.ts';

export const SHORE_BOOK: LandBook = {
  land: 'shore', thread: 'The captain\'s orders', country: COUNTRY, people: SHORE_PEOPLE, words: WORDS, first: 'first',
  own: { [STAIR]: ['go', 'camps', 'captain', 'wagon'] },
  tales: (pen) => [...pages(pen), ...life(pen)],
};
