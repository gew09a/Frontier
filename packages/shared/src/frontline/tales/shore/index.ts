import type { LandBook } from '../book.ts';
import { firsts } from './firsts.ts';
import { FIVE_PEOPLE, FIVE_WORDS, fiveLife } from './five.ts';
import { haunts } from './haunts.ts';
import { lessons } from './lessons.ts';
import { life } from './life.ts';
import { COUNTRY } from './nodes.ts';
import { pages } from './pages.ts';
import { SHORE_PEOPLE } from './people.ts';
import { thread } from './thread.ts';
import { WORDS } from './words.ts';

export const SHORE_BOOK: LandBook = {
  land: 'shore', thread: 'The first evening', country: COUNTRY, people: [...SHORE_PEOPLE, ...FIVE_PEOPLE], words: { ...WORDS, ...FIVE_WORDS }, first: 'first', ready: 'counted',
  tales: (pen) => [...pages(pen), ...haunts(pen), ...thread(pen), ...firsts(pen), ...lessons(pen), ...life(pen), ...fiveLife(pen)],
};
