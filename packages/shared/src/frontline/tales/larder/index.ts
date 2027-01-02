import type { LandBook } from '../book.ts';
import { life } from './life.ts';
import { CUTTING } from './nodes.ts';
import { LARDER_PEOPLE } from './people.ts';
import { WORDS } from './words.ts';

export const LARDER_BOOK: LandBook = {
  land: 'larder', thread: 'Over the mountain', country: {}, people: LARDER_PEOPLE, words: WORDS, first: 'tale:shore:felling', ready: 'tale:shore:counted',
  own: { [CUTTING]: ['go'] },
  tales: life,
};
