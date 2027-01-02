import { neighborsOfTheShore } from './near.ts';
import { firstCamp } from './firstCamp.ts';
import { behindTheLines } from './deep/part.ts';
import { gearOfTheShore } from './gear/part.ts';
import { hallsOfTheShore } from './halls/part.ts';
import { cachesOfTheShore } from './incidents/caches.ts';
import { troubleOfTheShore } from './incidents/run.ts';
import { lineOfTheShore } from './line/part.ts';
import { FRONT_ON } from '@frontier/shared';
import { outpostsOfTheShore } from './outposts/part.ts';
import { masterOfTheShore } from './master/run.ts';
import type { FrontPart } from './settle.ts';
import { jobsOfTheShore } from './jobs/part.ts';
import { talesOfTheShore } from './tales/part.ts';
import { newsForTheReturned } from './war/away.ts';
import { bookOfTheWar, warOfTheShore } from './war/run.ts';
import { wildOfTheShore } from './wild/part.ts';

/** What the second world is made of on the server, in the order in which it is settled and runs. One line each. */
export const PARTS: readonly FrontPart[] = [
  // First: the ground beyond the border, where somebody comes near it.
  neighborsOfTheShore,
  firstCamp,
  warOfTheShore,
  // The front that moves, or the line that stands: never both (shared frontline/outposts/switch.ts).
  FRONT_ON ? outpostsOfTheShore : lineOfTheShore,
  behindTheLines,
  gearOfTheShore,
  wildOfTheShore,
  troubleOfTheShore,
  cachesOfTheShore,
  hallsOfTheShore,
  masterOfTheShore,
  jobsOfTheShore,
  talesOfTheShore,
  newsForTheReturned,
  // Last: whatever has happened in a step is written down as one.
  bookOfTheWar,
];
