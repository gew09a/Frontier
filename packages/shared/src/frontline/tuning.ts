import type { PlaceSize } from './size.ts';
import type { Growth, PlotKind } from './types.ts';

/**
 * Every number of the war, in one place (docs/FRONTLINE.md). Every fight in it is made for a size of group, as dungeons and raids are (size.ts), and nothing goes
 * by how many are online. Times are milliseconds of the world's clock; `By` goes by what kind of place it is.
 */
const S = 1000, MIN = 60 * S, HOUR = 60 * MIN, DAY = 24 * HOUR;
/** Every kind of place one can take and live in. */
export type By<T> = Readonly<Record<Exclude<PlaceSize, 'picket' | 'line'>, T>>;
export const WAR = {
  // ── A place of theirs, and an assault on it ───────────────────────────────────
  /** How many stand there and for what size of group it is made is in size.ts. */
  place: {
    /** Of those who stand there so many stand in the camps before it, the rest within, quarter by quarter; where there are streets (places/streets.ts) the rest stands in those. */ outside: 0.32, streets: 0.24,
    /** What has fallen stays down as long as somebody of ours is about, and so long after: then the assault is given up. */ holds: 30 * MIN, /** With the front: who is near it storms it for so long after the last of them has fallen; then he only holds the ring. */ storms: 15 * MIN,
    /** After that those who are left spread out again, a squad in so long; and who is missing comes back by himself in so long, if no column brings him (column). */ spreadMs: 40 * S, mends: 60 * HOUR,
    /** With no more than that left of it a quarter breaks as soon as its officer is down, and whoever still stands runs. */ breaks: 0.15,
    /** Once their main place is ours, whoever still sits somewhere in that land hears nothing any more, and half of them run in so long. */ runs: 2 * HOUR, /** With nobody to feed them any more one leaves each camp in so long. */ starves: 20 * S, /** Where the war has not come yet, all who are missing are back in so long. */ far: DAY,
  },
  /**
   * What a man is worth where a larger group is meant (gear/power.ts makes him an equal of one of us): his health and his blows, by the group (size.ts): one to three, five, ten, fifteen, twenty.
   * Whoever commands goes by `lordScale` (foes.ts); an officer has so much of that.
   */
  men: { by: [3, 5, 10, 15, 20], tough: [1, 1.15, 2.5, 3, 3.4], fierce: [1, 1, 1.2, 1.3, 1.38], officer: { health: 0.5, power: 0.95 } },
  /** Who is missing comes on the road: a column of so many, one in so long, out of a place that has more than `keeps` of its own; out of the land ahead for its main place. A road on which we hold a picket is no road for them: so whoever holds the roads finds the next evening what he has left. `again`: nobody could be spared, or no road is open: they look again. */
  column: { men: 40, each: 2.5 * HOUR, first: 90 * MIN, keeps: 0.6, again: 20 * MIN },
  /** The captain stays out for so long; nobody planted a banner for so long: they are back. */
  captain: { outFor: 30 * MIN, plantWithin: 15 * MIN },
  // ── The pickets between the places ────────────────────────────────────────────
  picket: {
    /** So long after it has fallen its place mans it again, if nobody of ours holds it; one that has only been hurt is whole again after so long in peace. */ mannedAfter: 6 * HOUR, heals: 45 * MIN,
    /** Ours: what it takes to hold one, and who stands there. */ goods: 4, guard: 4, /** Nobody comes to help: so long until it is theirs. */ fallsIn: 40 * MIN,
  },
  // ── Our siege camp before a place ─────────────────────────────────────────────
  siege: {
    /** Metres down our road from the edge of the place. */ outM: 30,
    /** What it takes; nothing: a place that five people take from the road. */ goods: { post: 0, works: 30, village: 36, warcamp: 60, town: 100 } satisfies By<number>, /** So long it takes to build, once everything is there; every hand makes it shorter. */ ms: 14 * MIN,
    /** Rams and ladders: how many, what each takes, and how long a workshop is at it. */ engines: { post: 0, works: 1, village: 1, warcamp: 2, town: 4 } satisfies By<number>, engineGoods: 10, engineMs: 7 * MIN,
    /** A wagon to it in so long. */ wagonMs: 5 * MIN,
  },
  // ── Holding what we have just taken ───────────────────────────────────────────
  waves: {
    /** How many come for the banner, wave by wave, for the group the place is made for: they come in its squads. The next one when the last has fallen, or after `every`. */
    men: { post: [8, 10, 14], works: [14, 18, 24], village: [14, 18, 22, 26], warcamp: [18, 24, 30, 34], town: [30, 40, 50] } satisfies By<readonly number[]>,
    /** With the ring round it closed only those come who hid in the hills, such a share of them; and if our banner falls all the same, so much of the place is manned again. */ cut: 0.35, cutBack: 0.2,
    first: 25 * S, every: 150 * S, breath: 20 * S, last: 4 * MIN,
    /** Of those who still live when a captain falls, so many get to the next place of theirs; the others are never seen again. */ flee: 0.5,
  },
  /** The banner: seconds until it is down with ten of them at it and nobody of ours, and until it stands firm again. Each of ours there keeps so many of them from it. */
  banner: { downS: 90, by: 10, keeps: 2, mendS: 120 },
  /** Where nobody of ours is, people behind walls hold out: hours against fifteen of them, and what every soldier and his wall adds; what a soldier takes with him in an hour, what a wall makes of it, how many of theirs it takes to kill one in an hour, and how many arrows he needs. */
  besieged: { hours: 0.5, against: 15, perMan: 0.03, kills: 0.15, palisade: 0.5, stone: 0.5, workshop: 0.15, hurts: 0.08, shots: 4 },
  // ── Wagons ────────────────────────────────────────────────────────────────────
  /** How long the pioneers load; goods and hands take it down. */
  loading: {
    ms: { post: 8 * MIN, works: 14 * MIN, village: 14 * MIN, warcamp: 18 * MIN, town: 18 * MIN } satisfies By<number>, least: 1 / 3, goods: 14, brought: 1 / 6, again: 5 * MIN, /** Whatever is missing, they set out so long after the banner has held. */ latest: 20 * MIN,
    /** What goes onto the wagons out of the stores there; with nothing left they load at `idle` of the pace. */ needs: { post: 0, works: 15, village: 15, warcamp: 25, town: 25 } satisfies By<number>, idle: 0.3,
    /** From this ring on wagons set out only from a place with walls. */ walls: 2,
  },
  pace: { pioneers: 2.2, supply: 2.6, raiders: 3.2, warband: 2.2, siege: 1.8 },
  guard: { pioneers: 6, supply: 4, /** More where the wagon leaves from behind walls. */ walls: 2 },
  /** Unpacking: from the last wheel turning to the first tent. */
  unpack: 60 * S,
  /** Supply wagons: one from every place in so long while somebody is on, with so much; it keeps so many days of its own. */
  supply: { least: 9 * MIN, most: 14 * MIN, load: 20, keeps: 1 },
  /** Somebody lies in wait: how likely at no alert and at full, how many by tier, and between which parts of the way. Where their picket stands by the road they always do. A wagon at which nobody fights is lost after `lostS` seconds. */
  ambush: { least: 0.08, most: 0.35, pioneers: 0.6, men: [4, 5, 6, 8], picket: 6, from: 0.3, to: 0.7, lostS: 150 },
  // ── A place of ours ───────────────────────────────────────────────────────────
  /** Its own good, in a day; what it can stack, by growth; what a place eats in a day besides its soldiers, and how much more for every road from the portal; at peace so much of all that. The portal feeds itself, and so much comes through in a day. */
  goods: { own: 34, room: [0, 120, 200, 320], portal: 500, eats: 10, perRoad: 5, perMan: 0.5, peace: 0.5, through: 60, /** Fewer days than that: the board says so. */ low: 0.7 },
  garrison: { perGrowth: 9, barracks: 8, portal: 30, each: 5 * MIN, /** Without anything in the stores one leaves in so long, down to so much of it. */ leaves: 15 * MIN, hungry: 0.35 },
  /** What the pioneers bring stands soon; the rest is built with goods. */
  plots: {
    board: { ms: 2 * MIN, goods: 0 }, shrine: { ms: 3 * MIN, goods: 0 }, palisade: { ms: 30 * MIN, goods: 24 }, barracks: { ms: 35 * MIN, goods: 28 }, workshop: { ms: 35 * MIN, goods: 26 },
  } satisfies Record<PlotKind, { ms: number; goods: number }>,
  order: ['board', 'shrine', 'palisade', 'barracks', 'workshop'] satisfies PlotKind[],
  /** Stone: all plots, so many goods, and so long since it was taken. The portal grows with the land behind it: so many places for stone. */
  stone: { goods: 90, after: DAY }, portal: { stone: 5 },
  /** So long two roads away from any enemy until it is an ordinary place. */
  calm: 20 * MIN,
  // ── What comes back ───────────────────────────────────────────────────────────
  /** They want back what they have lost. Each attack is made for a group, five where a small place sends it, ten where a large one does: so many march up, and as many again and a few more come after them, in so many lots. One after the other, and only while somebody is on. */
  press: {
    five: 8, ten: 15, lots: 3, grows: 1.15, /** With the front (outposts/): so many for each of us who is on, and never fewer than `few`. */ each: 1.5, few: 5, /** Before a picket of ours: for one to three. */ picket: 7,
    /** So long between two of them in a land, and so much less for every place we have there; never less than `least`. */ rest: 50 * MIN, sooner: 2 * MIN, least: 26 * MIN, /** At most so many at once, and one more from so many places of ours on. */ atOnce: 1, more: 8,
    /** What has just become ours is left alone for so long. */ grace: 45 * MIN, /** With so much of the ground round it ours they do not come at a place at all: that ground has to fall first (outposts/). */ ground: 0.6, /** A picket of ours is as good an aim as so much of a place. */ pickets: 0.5,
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
    man: 0.02, camp: 0.5, captain: 3, taken: 8, wagon: 0.4, beaten: 0.8,
    /** What a neighbour hears of it. The land never quite forgets what it has lost: so much for every node of ours. */
    hears: 0.5, perNode: 5, halfLand: 12 * HOUR, halfNode: 5 * HOUR,
  },
  /** Levels of theirs, by ring; the fourth tier is one level better. */
  level: [12, 12, 14, 16, 18],
} as const;
/** How many goods make a node grow into the next stage; look and signs ask it. */
export const growthOf = (plots: Partial<Record<PlotKind, number>>, stone: boolean): Growth => (stone ? 3 : (plots.palisade ?? 0) >= 1 && (plots.barracks ?? 0) >= 1 ? 2 : 1);
