import type { PlaceSize } from './size.ts';
import type { Growth, PlotKind } from './types.ts';

/**
 * Every number of the war, in one place (docs/FRONTLINE.md). Nothing here goes by how many are online: how large their places are stands in size.ts, what
 * happens to them here. Times are milliseconds of the world's clock; `By` goes by what kind of place it is.
 */
const S = 1000, MIN = 60 * S, HOUR = 60 * MIN, DAY = 24 * HOUR;
/** Every kind of place that is more than a picket. */
export type By<T> = Readonly<Record<Exclude<PlaceSize, 'picket'>, T>>;
export const WAR = {
  // ── A place of theirs ─────────────────────────────────────────────────────────
  place: {
    /** Of those who stand there so many stand in the camps outside, the rest within; where there are streets (places/streets.ts) the rest stands in those. */ outside: 0.5, streets: 0.4,
    /** Its own people: those who heal, grow up and come in from the farms, men in a day. */ grows: { post: 150, works: 250, village: 300, warcamp: 400, town: 600 } satisfies By<number>,
    /** The fewer are left, the longer it takes until one steps into the place of one who has fallen; at most so many times as long. */ slowest: 4,
    /** With no more than so much of its force left nobody is sent out again into a camp that has fallen: now the place can be stormed. */ broken: 0.4,
    /** A camp that has fallen then stays down while one of ours is about, and so long after. */ fallenFor: 25 * MIN,
    /** Once their main place is ours, whoever still sits somewhere in that land hears nothing any more, and half of them run in so long. */ runs: 2 * HOUR, /** Where the war has not come yet, all who are missing are back in so long. */ mends: DAY,
  },
  /** What is missing comes on the road: a column of so many, one in so long, out of a place that has more than `keeps` of its own; out of the land ahead for its main place. A road on which we hold a picket is no road for them. `again`: nobody could be spared, or no road is open: they look again. */
  column: { men: { post: 40, works: 50, village: 60, warcamp: 60, town: 60 } satisfies By<number>, each: { post: 8 * HOUR, works: 5 * HOUR, village: 4 * HOUR, warcamp: 3 * HOUR, town: 2 * HOUR } satisfies By<number>, keeps: 0.55, again: 20 * MIN },
  /** The captain stays out for so long; nobody planted a banner for so long: they are back. */
  captain: { outFor: 30 * MIN, plantWithin: 15 * MIN },
  // ── The pickets between the places ────────────────────────────────────────────
  picket: {
    /** While it is fought over its place sends a squad now and then; left alone it is whole again by so many in an hour. */ sends: 6, sendsMs: 4 * MIN, freshMs: 5 * MIN, back: 40,
    /** So long after it has fallen so many come back to it, if nobody of ours holds it. */ mannedAfter: 20 * HOUR, manned: 40,
    /** Ours: what it takes to hold one, who stands there, what they eat in a day. */ goods: 8, guard: 6, eats: 8, /** Nobody comes to help: so long until it is theirs. */ fallsIn: 25 * MIN,
  },
  // ── Our siege camp before a place ─────────────────────────────────────────────
  siege: {
    /** Metres down our road from the middle of the place. */ outM: 60,
    goods: { post: 40, works: 80, village: 110, warcamp: 160, town: 300 } satisfies By<number>, /** So long it takes to build, once everything is there; every hand makes it shorter. */ ms: 25 * MIN,
    /** Rams and ladders: how many, what each takes, and how long a workshop is at it. */ engines: { post: 1, works: 2, village: 3, warcamp: 4, town: 8 } satisfies By<number>, engineGoods: 15, engineMs: 12 * MIN,
    /** A wagon to it in so long. */ wagonMs: 7 * MIN,
    /** Once it is sounded a storm lasts so long; after that its engines are spent. */ stormMs: { post: 50 * MIN, works: 60 * MIN, village: 70 * MIN, warcamp: 90 * MIN, town: 150 * MIN } satisfies By<number>,
  },
  // ── Holding what we have just taken ───────────────────────────────────────────
  waves: {
    /** Counted from the banner: two in the first hour, the rest the next day. They do not come while nobody is on. */
    at: { post: [8 * MIN, 35 * MIN, 14 * HOUR], works: [8 * MIN, 35 * MIN, 14 * HOUR, 14.5 * HOUR], village: [8 * MIN, 35 * MIN, 14 * HOUR, 14.5 * HOUR], warcamp: [8 * MIN, 35 * MIN, 70 * MIN, 14 * HOUR, 14.5 * HOUR], town: [8 * MIN, 35 * MIN, 14 * HOUR, 14.5 * HOUR, 15 * HOUR] } satisfies By<readonly number[]>,
    men: { post: 60, works: 80, village: 100, warcamp: 130, town: 160 } satisfies By<number>,
    /** The last ones who hang about without anybody to fight go home after so long. */ last: 40 * MIN,
    /** Of those who still live when a captain falls, so many get to the next place of theirs; the others are never seen again. */ flee: 0.5,
  },
  /** The banner: seconds until it is down with ten of them at it and nobody of ours, and until it stands firm again. Each of ours there keeps so many of them from it. */
  banner: { downS: 180, by: 10, keeps: 2.5, mendS: 240 },
  /** Where nobody of ours is, people behind walls hold out: hours for a hundred of them, and what every soldier and his wall adds; what a soldier takes with him in an hour, what a wall makes of it, how many of theirs it takes to kill one in an hour, and how many arrows he needs. */
  besieged: { hours: 1, perMan: 0.08, kills: 1.1, palisade: 0.5, stone: 0.5, workshop: 0.15, hurts: 0.05, shots: 4 },
  // ── Wagons ────────────────────────────────────────────────────────────────────
  /** How long the pioneers load; goods and hands take it down. */
  loading: {
    ms: { post: 12 * MIN, works: 16 * MIN, village: 20 * MIN, warcamp: 25 * MIN, town: 25 * MIN } satisfies By<number>, least: 1 / 3, goods: 20, brought: 1 / 6, again: 6 * MIN,
    /** What goes onto the wagons out of the stores there; with nothing left they load at `idle` of the pace. */ needs: { post: 25, works: 40, village: 50, warcamp: 60, town: 60 } satisfies By<number>, idle: 0.25,
    /** From this ring on wagons set out only from a place with walls. */ walls: 2,
  },
  pace: { pioneers: 2.2, supply: 2.6, raiders: 3.2, warband: 2.2, siege: 1.8 },
  guard: { pioneers: 8, supply: 5, /** More where the wagon leaves from behind walls. */ walls: 3 },
  /** Unpacking: from the last wheel turning to the first tent. */
  unpack: 60 * S,
  /** Supply wagons: one from every place in so long while somebody is on, with so much; it keeps so many days of its own. */
  supply: { least: 9 * MIN, most: 14 * MIN, load: 40, keeps: 0.8 },
  /** Somebody lies in wait: how likely at no alert and at full, how many by tier, and between which parts of the way. Where their picket stands by the road they always do. A wagon at which nobody fights is lost after `lostS` seconds. */
  ambush: { least: 0.08, most: 0.35, pioneers: 0.6, men: [6, 8, 11, 15], picket: 12, from: 0.3, to: 0.7, lostS: 150 },
  // ── A place of ours ───────────────────────────────────────────────────────────
  /** Its own good, in a day; what it can stack, by growth; what one place eats in a day besides its soldiers, and how much more for every road from the portal; at peace so much of all that. The portal feeds itself, and so much comes through in a day. */
  goods: { own: 20, room: [0, 260, 420, 700], portal: 1200, eats: 26, perRoad: 11, perMan: 0.9, peace: 0.45, through: 60, /** Within reach of the next hungry day: the board says so. */ low: 0.5 },
  garrison: { perGrowth: 12, barracks: 14, portal: 40, each: 9 * MIN, /** Without anything in the stores one leaves in so long, down to so much of it. */ leaves: 15 * MIN, hungry: 0.35 },
  /** What the pioneers bring stands soon; the rest is built with goods. */
  plots: {
    board: { ms: 2 * MIN, goods: 0 }, shrine: { ms: 3 * MIN, goods: 0 }, palisade: { ms: 40 * MIN, goods: 45 }, barracks: { ms: 50 * MIN, goods: 50 }, workshop: { ms: 50 * MIN, goods: 45 },
  } satisfies Record<PlotKind, { ms: number; goods: number }>,
  order: ['board', 'shrine', 'palisade', 'barracks', 'workshop'] satisfies PlotKind[],
  /** Stone: all plots, so many goods, and so long since it was taken. The portal grows with the land behind it: so many places for stone. */
  stone: { goods: 160, after: 3 * DAY }, portal: { stone: 5 },
  /** So long two roads away from any enemy until it is an ordinary place. */
  calm: 20 * MIN,
  // ── What comes back ───────────────────────────────────────────────────────────
  /**
   * They press the harder the more they have lost: so many men in a day, and so many more for every place of the land that is ours. They gather whether anybody
   * is on or not, never more than for one day; they march only while somebody is, one party after the other.
   */
  press: {
    base: 80, perPlace: 95, days: 1,
    /** A party, by the place it sets out from, and so much more at the highest alert; before a picket of ours. */ men: { post: 90, works: 110, village: 130, warcamp: 160, town: 200 } satisfies By<number>, awake: 0.25, picket: 40, /** Of a party, before a picket that bars the road to a place of ours. */ bars: 0.6,
    /** So long between two of them in a land, at most so many at once, and one more for so many places of ours. */ rest: 17 * MIN, atOnce: 1, more: 4,
    /** What has just become ours is left alone for so long. */ grace: 3 * HOUR, /** A picket of ours is as good an aim as so much of a place. */ pickets: 0.5,
    /** Whoever comes back finds nobody at the gates yet; those who are on their way wait so far off. */ welcome: 10 * MIN, waitM: 120,
  },
  // ── Lands ─────────────────────────────────────────────────────────────────────
  lands: {
    /** One without a front is reckoned once in so long. */ look: MIN,
    /** Where nobody is there to see a wagon, goods wander toward the front as numbers: of what a place has more than `keep` of, one in so long. */ drift: 90 * S, keep: 40,
  },
  // ── Alert ─────────────────────────────────────────────────────────────────────
  alert: {
    /** From which militia, warbands and an army come. */
    tiers: [0, 25, 50, 75],
    man: 0.012, camp: 0.6, captain: 4, taken: 8, wagon: 0.4, beaten: 0.8,
    /** What a neighbour hears of it. The land never quite forgets what it has lost: so much for every node of ours. */
    hears: 0.5, perNode: 5, halfLand: 12 * HOUR, halfNode: 5 * HOUR,
  },
  /** Levels of theirs, by ring; the fourth tier is one level better. */
  level: [12, 12, 14, 16, 18],
} as const;
/** How many goods make a node grow into the next stage; look and signs ask it. */
export const growthOf = (plots: Partial<Record<PlotKind, number>>, stone: boolean): Growth => (stone ? 3 : (plots.palisade ?? 0) >= 1 && (plots.barracks ?? 0) >= 1 ? 2 : 1);
