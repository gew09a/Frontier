/** Every number of our own line (docs/FRONTLINE.md, "Our own line"). Metres, milliseconds of the war's clock, men. */
const MIN = 60_000, HOUR = 60 * MIN;
/**
 * What the owner wants (31 December): we are far more than they are out here, but every one of ours who falls is missing for long, while theirs come from behind without end. So nobody is sent
 * out to push; we dig in, all the way round, and stand there at all times.
 */
export const OURS = {
  /** The line runs so far before the fire of an outpost; between two of them it may lie so far to either side, wherever the ground is better. */ ahead: 15, wander: 20,
  /** One man at the barricade for so many metres of it; at the outposts themselves `POST.men.ours`. */ each: 6.8, /** So many more at a strong point: they go wherever one is missing. */ spare: 3,
  /** Ours dig in at once wherever they come to stand: so long at the front before it may become that. Only the last step waits, and only where a spot is worth it. */ after: [0, 0, 1 * MIN, 5 * MIN, 48 * HOUR],
  /** So long the building of a stretch takes with all its men and timber, and so long the taking down. */ takes: 13 * MIN, strips: 7 * MIN,
  /** Loads of timber for a hundred metres. Without any, only what grows there is felled and dragged across: so much of it. */ loads: 4, bare: 0.3, /** So much of it can be used again. */ saves: 0.75,
  /** The old one stays until every new stretch within so many metres has been built so far. */ near: 280, stands: 0.65, /** What is left of one that has been broken through lies there for so long. */ ruin: 40 * MIN,
  /**
   * The army grows with the ground, for what has been dug in is manned at all times: as many come through the portal as the front has places for, and so many more wait there and in our places, more with every place
   * we have; of those who are still missing half are through within `calls`. But whoever falls is missing for long: one of them is replaced in `fresh`, and half of all who are missing within `heals`; so a post that
   * is fought over again and again bleeds all of it.
   */
  reserve: 40, place: 12, calls: 15 * MIN, fresh: 7 * MIN, heals: 12 * HOUR, /** So much timber lies ready in each of our places for what is being built further out. */ timber: 30,
  /** They come from as far off as this on foot: a front that goes round a town of theirs is a long way from the next place of ours. */ far: 9000,
  /** In one party to the line; with many missing more parties are on the road: one more for so many, up to so many more; and one more wagon for so many loads. */ party: 8, parties: [25, 24], wagons: [20, 12],
  /** So many set out to join what one of us has taken, and hold a fresh fire against the few who come first; from nobody who cannot lend so many, unless there is nobody else. */ join: 5, lends: 3, /** And nobody sets out from where ours have been for less than this: they dig in there first. So the further one of us runs ahead of the line the longer he has to hold what he takes. */ settles: 45 * MIN,
  /** With its strong point gone an outpost waits so long until another one takes it over; none belongs to one further off than this. */ orphan: 20 * MIN, apart: 420,
  /** With too few for all of it the stretches between are held by fewer, down to this share. */ thin: 0.4,
  /** They try it at the line round the portal too, so many of them at most; that line never falls. */ tries: 7,
} as const;
