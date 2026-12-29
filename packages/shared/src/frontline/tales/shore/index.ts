import type { LandBook } from '../book.ts';
import { firsts } from './firsts.ts';
import { lessons } from './lessons.ts';
import { life } from './life.ts';
import { COUNTRY, STAIR } from './nodes.ts';
import { pages } from './pages.ts';
import { SHORE_PEOPLE } from './people.ts';
import { thread } from './thread.ts';
import { WORDS } from './words.ts';

export const SHORE_BOOK: LandBook = {
  land: 'shore', thread: 'The captain\'s orders', country: COUNTRY, people: SHORE_PEOPLE, words: WORDS, first: 'first',
  own: { [STAIR]: ['go', 'camps', 'captain', 'wagon'] },
  tales: (pen) => [...pages(pen), ...thread(pen), ...firsts(pen), ...lessons(pen), ...life(pen)],
};
