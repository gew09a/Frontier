/** Every number of "behind the lines" (docs/FRONTLINE.md, "Behind the lines"), but for the heavy blow (blows.ts) and the gap (gear/power.ts). Metres, milliseconds, m/s. */
const S = 1000, MIN = 60 * S;
export const DEEP = {
  /** On without anybody having said so; a server says otherwise with DEEP=1 or DEEP=0. */ byDefault: false,
  run: {
    /** How often one of them runs: of somebody alone, of two, of three and more; and so much more often where they are out to look (patrols, watches, runners). */ alone: 0.35, two: 0.55, more: 0.75, scouts: 0.2,
    /** He stands and blows his horn for so long, and then he runs: for whoever is quick that is the moment. */ hornMs: 1200,
    /** We run 6.6: on bare feet one makes up a metre in two seconds, so whoever hesitates wants something that holds him: a charge, a shot at his legs, ice. */ mps: 6,
    /** Somebody within so many metres of his back for so long has him; then he turns and fights, and does not run again. */ graspM: 2.6, graspMs: 700,
    /** No post nearer than this: nobody to run to. */ most: 900, /** He has got through as soon as he is so near to it. */ thereM: 16,
    /** So many at once in a land; whoever is in a fight already told of goes on fighting: reported not further off than this, and not longer ago. */ atOnce: 12, toldM: 260, toldMs: 3 * MIN,
    /** Without a step forward for so long he looks for another way; and after so many of those he has got lost and is one of the others again. */ stuckMs: 2500, tries: 4,
  },
} as const;
