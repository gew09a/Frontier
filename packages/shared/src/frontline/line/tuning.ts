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
