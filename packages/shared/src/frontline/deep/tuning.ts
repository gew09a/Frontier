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
  /** Of a place no more than this share may be missing for raids at once, away or fallen; it always keeps so much of its whole number; and the fallen are replaced in so long. */
  men: { share: 0.25, stays: 0.45, mendsMs: 6 * 60 * MIN },
  /**
   * Who comes, by how many of us he has seen who got through: a handful, a hunting party with hounds, a column, an army. `least` men for `from` people, and `each` for
   * everybody more. They are taken out of the nearest places that can spare them, and are missing there until they are back.
   */
  answer: {
    patrol: { from: 1, least: 4, each: 1, most: 6, places: 1 }, hunters: { from: 4, least: 9, each: 1, most: 13, places: 1 }, column: { from: 8, least: 18, each: 1.5, most: 30, places: 2 }, army: { from: 15, least: 45, each: 1.5, most: 80, places: 4 },
    /** Of an army no place gives more than this share as long as there is another. */ share: 0.4, /** Nobody comes from further off than this, on foot. */ reach: 2600,
    /** They come at a run, and go home at a walk. */ mps: 4.6, home: 2.2,
    /** Nobody is there before so long after the alarm; and to get up and fall in takes this at least. */ soonestMs: 60 * S, musterMs: 12 * S,
    /** So long they look for us where we were seen, and so far round it; whoever is seen meanwhile keeps them there. */ searchMs: 150 * S, about: 55, /** Hounds go after us from there, as far as this. */ scent: 260,
    /** So many at once in a land. */ atOnce: 8,
  },
  /** Not being seen (sneak.ts, hide.ts): only whoever crouches has any of it. Shares of the distance from which the same one would notice him upright. */
  sneak: {
    /** How fast one goes crouched, of one's usual pace. */ pace: 0.55,
    /** In the open, by day, before somebody's eyes. */ crouched: 0.62, /** In the thick of it. */ covered: 0.42, /** In the middle of the night. */ night: 0.7, /** Without moving. */ still: 0.8,
    /** To this angle from where he looks he sees as well as straight ahead; from that one on it is behind him, and there he sees so much. */ front: 1, back: 2, behind: 0.34, /** Whoever sleeps. */ asleep: 0.2,
    /** A fight within so many metres of him, and for so long after it: he looks about, sees so much better, and nobody is behind him. */ alert: 1.3, earM: 42, earMs: 10_000,
    /** Nobody overlooks somebody at his elbow. */ least: 1.8,
    /** Until he is sure: at the edge of what he sees, and right before him; and until he has put it down to a hare. */ edgeMs: 2600, closeMs: 350, forgetMs: 3500,
    /** So many steps the sign has, and it is there so long after the last one who could have seen somebody upright. */ steps: 10, signMs: 700,
  },
  /** What one loses out there (trip.ts): this share, and a trip is over after so long on the near side of their line. */
  loss: { share: 1 / 3, overMs: 20 * S },
} as const;
