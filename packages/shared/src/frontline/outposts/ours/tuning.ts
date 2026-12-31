/** Every number of our own line (docs/FRONTLINE.md, "Our own line"). Metres, milliseconds of the war's clock, men. */
const MIN = 60_000, HOUR = 60 * MIN;
/**
 * What the owner wants (31 December): we are far more than they are out here, but every one of ours who falls is missing for long, while theirs come from behind without end. So nobody is sent
 * out to push; we dig in, all the way round, and stand there at all times.
 */
export const OURS = {
  /** The line runs so far before the fire of an outpost; between two of them it may lie so far to either side, wherever the ground is better. */ ahead: 15, wander: 20,
  /** One man at the barricade for so many metres of it; at the outposts themselves `POST.men.ours`. */ each: 7.5, /** So many more at a strong point: they go wherever one is missing. */ spare: 3,
  /** Ours dig in at once wherever they come to stand: so long at the front before it may become that. Only the last step waits, and only where a spot is worth it. */ after: [0, 0, 1 * MIN, 5 * MIN, 48 * HOUR],
  /** So long the building of a stretch takes with all its men and timber, and so long the taking down. */ takes: 13 * MIN, strips: 7 * MIN,
  /** Loads of timber for a hundred metres. Without any, only what grows there is felled and dragged across: so much of it. */ loads: 4, bare: 0.3, /** So much of it can be used again. */ saves: 0.75,
  /** The old one stays until every new stretch within so many metres has been built so far. */ near: 280, stands: 0.65, /** What is left of one that has been broken through lies there for so long. */ ruin: 40 * MIN,
  /** Who waits at the portal on the first morning, and how long it takes until one more comes through. */ reserve: 40, fresh: 30 * MIN, /** No more than this wait there. */ most: 60,
  /** With its strong point gone an outpost waits so long until another one takes it over; none belongs to one further off than this. */ orphan: 20 * MIN, apart: 420,
  /** With too few for all of it the stretches between are held by fewer, down to this share. */ thin: 0.4,
  /** They try it at the line round the portal too, so many of them at most; that line never falls. */ tries: 7,
} as const;
