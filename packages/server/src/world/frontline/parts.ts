import { firstCamp } from './firstCamp.ts';
import { gearOfTheShore } from './gear/part.ts';
import { holds } from './holds.ts';
import type { FrontPart } from './settle.ts';

/** What the second world is made of on the server, in the order in which it is settled and runs. One line each. */
export const PARTS: readonly FrontPart[] = [
  firstCamp,
  holds,
  gearOfTheShore,
];
