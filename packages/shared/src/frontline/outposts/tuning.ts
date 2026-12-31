/** Every number of the net of outposts and of the front that grows out of it, in one place (docs/FRONTLINE.md, "The front"). Metres, milliseconds of the war's clock, men. */
const S = 1000, MIN = 60 * S, HOUR = 60 * MIN;
/** Where they lie. */
export const NET = {
  /** Men within sight of each other all the way round us (the owner, 31 December): a node about every hundred metres. Two of them are never nearer than this: where the war goes by, along the roads; and out in the country. */ near: 85, wide: 110,
  /** So far from the last house of a place, and from the portal camp's. */ offPlace: 70, offHome: 100,
  /** What it has to have round it that is nobody else's. */ room: 12,
  /** Neighbours are not further apart than this on foot. */ link: 290,
} as const;

/**
 * The ring round us (the owner, 31 December): as long as it is short every node of it is manned, men within sight of each other. The longer it gets the further apart are those they hold with
 * more men and with works, on the ground that is worth it; between them there are barricades across the ways, and patrols that walk from one to the next.
 */
export const RING = {
  /** So many nodes at the front of a zone: up to the first all of them are held alike; from there on two strong ones have one between them at least, and from the second number on two. */ short: 40, long: 90,
  /** At a strong one so many times as many men, and it grows so much sooner; at a barricade between them so many stand watch. */ strong: 1.3, sooner: 1.6, watch: 2,
  /** One patrol for so many nodes between strong ones, so many men in each, over so many nodes before it turns round; at most so many in a zone. */ per: 5, men: 4, legs: 9, most: 16,
  /** Where we have broken in they do not dig in at the very next node if there is better ground right behind it: by so much it has to be better. What a river, a ridge or the edge of a wood is worth then, on top of what the spot is worth anyway. */ better: 2, ground: { open: 0, wood: 2.5, rim: 4, rise: 3, road: 0, bend: 0, pass: 3, crossing: 1, bridge: 4 },
} as const;

/**
 * What one grows into, each a place by itself: a cold spot; a fire with a few men; tents and a barricade across whatever it watches; earthworks, stakes and a lookout; and where the front
 * has stood still for days a fort with a palisade and a tower. Never a wall from one to the next (the owner, 30 December): between them lies open country.
 */
export type Stage = 0 | 1 | 2 | 3 | 4;
export const POST = {
  /** Who stands there, by stage: of theirs, and of ours, who have the places at the barricade on top of it (ours/tuning.ts). */ men: { theirs: [0, 4, 6, 8, 12], ours: [0, 4, 4, 5, 6] },
  /** So long it has to have been at the front before it may become that: where there is fighting, or the land is awake; and where nothing happens. */ after: { hot: [0, 0, 5 * MIN, 35 * MIN, 48 * HOUR], calm: [0, 0, 6 * HOUR, 48 * HOUR, Infinity] },
  /** So long the building of it takes with as many hands as are meant for it, and so many loads of timber and canvas. */ takes: [0, 1 * MIN, 8 * MIN, 22 * MIN, 5 * HOUR], loads: [0, 0.5, 3, 8, 24],
  /** A crossing or a bridge behind the front keeps its fire and two men; a fort there stays, with so many. */ watch: 2, watchWorth: 9, fort: 3,
  /** Whoever is no longer needed there waits so long before he goes. */ stays: 2 * MIN,
} as const;
/** With no enemy near any more an outpost is taken apart, and what it was made of goes to the next ones in front. */
export const STRIP = {
  /** So long after the front has moved on, and so long a stage takes three men. */ after: 2 * MIN, ms: [0, 1 * MIN, 5 * MIN, 9 * MIN, 40 * MIN], hands: 3,
  /** So much of it can be used again; and so much of what somebody loses falls to whoever has thrown him out, the rest burns. */ saves: 0.75, loot: 0.5,
  /** What the others leave standing is cleared away, a stage in so long. */ clears: 70 * S, /** Cut off, or without a man, it only falls apart, a stage in so long. */ falls: 40 * MIN, /** Trampled ground, stumps and a few stakes are seen for so long. */ trace: 6 * HOUR,
} as const;
/** Timber, canvas and rope in loads: each side has them in its places, wagons bring them. */
export const STUFF = {
  /** What a place has when it is full, and what comes in within an hour, by kind of place; the portal. */ holds: { post: 10, works: 45, village: 25, warcamp: 50, town: 90, home: 40 }, gains: { post: 1, works: 8, village: 3, warcamp: 5, town: 10, home: 20 },
  /** On one wagon; who goes with it; how fast; on the road at once for each side. */ wagon: 6, crew: 2, mps: 1.9, about: 5, /** Nobody loads for less; and what is being taken apart is fetched even if a place were so many metres nearer. */ least: 1, rather: 600,
  /** Whoever goes somewhere to stay carries so much on his back. */ back: 0.4,
} as const;
export const MEN = {
  mps: 2.3, /** They look round for who is needed where once in so long, and so many parties set out at once at most, and are on the road together. */ look: 10 * S, atOnce: 4, about: { theirs: 28, ours: 10 },
  /** In one party. */ least: 2, most: { theirs: 6, ours: 4 },
  /** Nobody comes from further off than this. */ far: 3200, /** With nobody to spare anywhere, an outpost that matters so much less gives men to another. */ gives: 4,
  /** What a place keeps at home: of theirs, a share of what it has when it is whole; ours, so many at the portal and in any other place. */ keeps: { share: 0.62, /** And where we have broken in on its ground: its reserve goes. */ reserve: 0.42, ours: 9, place: 5 },
} as const;
export const HEAT = {
  /** Where they have lost one, the next ones hear of it, and those behind them. */ next: 1, second: 0.45, /** One of theirs has fallen there. */ man: 0.06, most: 4, /** Half of it is forgotten in so long. */ half: 70 * MIN,
  /** Below the first nobody thinks of it any more; from the second on it is where the fighting is: every spot is manned, and grows as fast as it can. */ calm: 0.3, hot: 0.8,
} as const;
export const PRESS = {
  /** So long between two attacks on ours, by how far the alarm has gone; so many at once, and one more for so many of ours at the front. */ rest: [16 * MIN, 12 * MIN, 8 * MIN, 6 * MIN], atOnce: 2, more: 14,
  /** What has just become ours is left alone for so long, and whoever has just come on as well. */ grace: 10 * MIN, welcome: 8 * MIN,
  /** How many come, by how many of us are there: one, two and so on (the first is never used); and where nobody is, by how far the alarm has gone: fires fall to them then, a camp with all its men holds just so, earthworks hold. */ men: [0, 4, 6, 8, 10, 12], each: 2.2, mostMen: 26, alone: [5, 6, 8, 12],
} as const;
export const CLASH = {
  /** What one man does to those on the other side in a second, as a share of one of them, where nobody looks on. */ blow: 0.0022,
  /** What stands there does for whoever sits in it, by stage: he hits more, and is hit less. */ gives: [1, 1.2, 1.5, 2.1, 2.9], spares: [1, 0.95, 0.8, 0.6, 0.4], /** Whoever is cut off strikes only so hard. */ cut: 0.6, /** Two parties that meet on the road stop so near to each other. */ meet: 40,
  /** With nobody left to hold it, it is theirs after so long. */ falls: 45 * S,
} as const;
export const TAKE = {
  /** Somebody of ours stands there and none of theirs is left: so long until our banner is up; every further hand makes it shorter, never less than `least`. */ ms: 25 * S, least: 10 * S,
  /** No more than a fire is left of it when it changes hands. */ left: 1,
  /** Then it is held, and no more. Men set out for it at once, so many, from the nearest outpost or place that can lend them; it keeps `keeps` for itself. */ join: 2, keeps: 1, /** If they have not got there, others follow after so long. */ follow: 4 * MIN,
  /** Through ground of the others they go carefully: so much longer do they take for its ways when they look for the best one, more where somebody sits. */ foreign: 1.5, manned: 3,
  /** Nobody of those who hold it is there any more: it goes back after so long. */ alone: 30 * S,
  /** The others send men to take it back: the first so long after they have lost it, then again and again. As many as it takes for whoever is there: nobody, one, two and so on. */ first: 20 * S, again: 150 * S, men: [2, 2, 4, 5, 7, 9], each: 1.8,
  /** Nobody's, with none of the others next to it: whoever has the ground round it has it after so long; next to both, whoever sends men there first, but not sooner than `empty`. */ swept: 4 * MIN, empty: 6 * MIN,
} as const;
/** Cut off: no way over their own ground leads to a place of theirs. Nobody comes, nothing is built, they fight worse, and one runs off in so long. */
export const STARVES = 100 * S;
/** The first morning: nobody of theirs sits nearer to the portal than this, and they never come so far later on. */
export const BEGIN = { quiet: 430, /** So many of a hundred of their first outposts are empty: gaps to slip through. */ gaps: 0, /** The same for those that are only open ground or the edge of a wood. */ bare: 0, /** Of a hundred on a road so many have tents and a barricade already, for they have been there longer. */ camps: 35, /** No fire so near to where the first evening is played. */ hush: 70 } as const;

/**
 * How long all of it takes: the one block to turn (the owner, 30 December: "I'd hope the first main zone could take days or weeks on launch"). What `scripts/frontline/front-pace.ts` prints
 * for it stands in docs/FRONTLINE.md. Nothing here forbids anything or makes anybody tougher: the deeper we stand the more of them there are, the more often they come, and the longer is the
 * way of our own men.
 */
export const PACE = {
  /** How much a zone weighs, by its id: 1 is the first one. 2: they come twice as often, half as many again at a time, with twice the reserves, and our men tire twice as fast. Give the zones further in 1.5 to 3. */
  zones: { shore: 1 } as Readonly<Record<string, number>>,
  /** The answer, by which share of the zone's outposts is ours. Every line has one number for each share. */
  answer: {
    share: [0, 0.08, 0.2, 0.4, 0.65, 0.9],
    /** So many times as many men at each of their posts at the front. */ men: [1, 1.1, 1.3, 1.6, 1.9, 2.2],
    /** So many times as many come for one of ours. */ come: [1, 1.05, 1.2, 1.4, 1.6, 1.8],
    /** So many times as often (`PRESS.rest` is once). */ often: [1, 1.1, 1.25, 1.5, 1.8, 2],
    /** How well led and armed they are at least, whole numbers: 0 levies, 1 soldiers, 2 veterans, 3 the army. */ tier: [0, 0, 1, 1.6, 2.2, 3],
    /** Men who come from further inland, in an hour, to the places that have too few. */ fresh: [0, 5, 12, 25, 40, 50],
    /** How much of the crowd they notice (`crowd`). */ crowd: [0.3, 0.6, 0.8, 1, 1.1, 1.2],
  },
  /** With more of us on more of them come: once more as often and one more attack at once for every `per` of us, and `fresh` men more in an hour for each. A quiet server is left as it is. `ours`: one more party of our men on the road for so many. */
  crowd: { per: 40, fresh: 4, ours: 8 },
  /** In the ground of a town that is still theirs they come so many times as many, and so much sooner than elsewhere: whoever wants to keep that ground needs the town. */
  walls: { come: 1.3, pull: 4 },
  /**
   * A town of theirs lives on what comes in past the outposts round it. While `ring` of those in its ground are ours nothing does, and what it has in store lasts so many days, by kind of place
   * (times the weight of the zone); with the ring open again it is full after `fills` days. With full stores `full` times as many men stand in it as with none: one can storm it at any time, but
   * whoever has starved it first has it much easier. So a town is won by holding the ground round it, day and night.
   */
  siege: { ring: 0.6, days: { post: 0.2, works: 1.6, village: 2, warcamp: 3, town: 4.5 }, fills: 2.5, full: 2.8 },
  /** One of our men at an outpost goes home after so long, and sooner the further the nearest place of ours is: after half as long at `far` metres. Somebody has to walk there in his stead. */
  tires: { after: 18 * HOUR, far: 1400 },
  /** What a night may cost: where nobody of us defends anything they never throw us back further than to where we stood a day before, and `least` outposts more. With nobody on at all they come only once in `asleep` times the pause. */
  night: { least: 3, asleep: 3 },
} as const;
