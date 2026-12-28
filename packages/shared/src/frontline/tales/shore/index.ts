import type { LandBook } from '../book.ts';
import { COUNTRY } from './nodes.ts';
import { pages } from './pages.ts';
import { SHORE_PEOPLE } from './people.ts';

export const SHORE_BOOK: LandBook = { land: 'shore', thread: 'The captain\'s orders', country: COUNTRY, people: SHORE_PEOPLE, tales: (pen) => [...pages(pen)] };
