import type { LandBook } from '../book.ts';
import { firsts } from './firsts.ts';
import { FIVE_PEOPLE, FIVE_WORDS, fiveLife } from './five.ts';
import { haunts } from './haunts.ts';
import { jobs } from './jobs.ts';
import { lessons } from './lessons.ts';
import { life } from './life.ts';
import { COUNTRY } from './nodes.ts';
import { pages } from './pages.ts';
import { SHORE_PEOPLE } from './people.ts';
import { thread } from './thread.ts';
import { WORDS } from './words.ts';

export const SHORE_BOOK: LandBook = {
  land: 'shore', thread: 'Getting Started', country: COUNTRY, people: [...SHORE_PEOPLE, ...FIVE_PEOPLE], words: { ...WORDS, ...FIVE_WORDS }, first: 'felling', ready: 'counted',
  /** The pages first, in their order, wherever they are written down. */
  tales: (pen) => [...[...pages(pen), ...haunts(pen)].sort((a, b) => (a.page ?? 99) - (b.page ?? 99)), ...thread(pen), ...firsts(pen), ...lessons(pen), ...life(pen), ...fiveLife(pen), ...jobs(pen)],
};
