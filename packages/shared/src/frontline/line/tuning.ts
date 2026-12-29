/** Every number of the defensive line and of what is about on their ground, in one place (docs/FRONTLINE.md, "The line"). Metres, milliseconds of the war's clock. */
const MIN = 60_000;
export const LINE = {
  /** One stretch: a fight for a party of five (size.ts, `line`). */ stretch: 100,
  /** One length of the wall, drawn a little larger than it was made. */ piece: 5.2,
  /** Rise over run from which on nobody has to build anything, and water in which nobody stands. */ cliff: 1, deep: 1,
  /** Of each step of the digging, since it was begun: stakes and fires; the road shut and tents; the wall on both sides of the gate; all of it; towers and masts. */
  dug: [0, 8 * MIN, 22 * MIN, 38 * MIN, 55 * MIN],
  /** A breach stays open for so long, longer where somebody has burnt the works. */ open: 20 * MIN, burnt: 60 * MIN,
  /** Nobody of ours has been at a stretch for so long: whoever has fallen there is replaced. */ calm: 30 * MIN,
  /** What is left of a line that is no longer needed is swept up after so long. */ ruin: 90 * MIN,
  /** The portal has more ground than its size: nothing of theirs stands within sight of the first camp. */ home: 260,
} as const;

/** Who is about on ground that is theirs, as [least, most] men, and how fast: enough that one meets or sees somebody every minute or so. `edge`: on the ground before their line, where people go in ones and twos. */
export const BUSY = {
  patrol: { men: [6, 10], edge: [2, 4], mps: 2.3 }, hunters: { men: [4, 5], edge: [2, 3], mps: 2.8 }, porters: { men: [6, 8], edge: [3, 4], mps: 1.7 }, runner: { men: [1, 1], edge: [1, 1], mps: 5 }, column: { men: [30, 44], edge: [0, 0], mps: 2 }, gang: { men: [6, 8], edge: [3, 5], mps: 1.4 }, watch: { men: [4, 4], edge: [2, 2], mps: 0 },
  /** All of them have fallen: others come after so long; whoever is missing from one that has got away is made up for after so long. */ again: 28 * MIN, mended: 12 * MIN,
  /** A place is ours: for so long there are still some of theirs about who have not got away. */ strays: 25 * MIN,
} as const satisfies Record<string, unknown>;
/** Those who come after somebody who has been noticed behind the line. */
export const HUNT = {
  men: [3, 6], dogs: 2, mps: 5.1, /** From the first alarm until they are on their way, and until the next ones are. */ after: 55_000, next: 4 * MIN,
  /** So far off they begin, and after so long without seeing anybody, or so far from him, they turn back. */ from: 105, tires: 2.5 * MIN, loses: 190,
  /** Nobody has seen him for so long: they have forgotten him. */ forgets: 3 * MIN,
} as const;
