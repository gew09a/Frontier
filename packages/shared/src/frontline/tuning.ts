import type { Growth, PlotKind } from './types.ts';

/**
 * How much more there is for so many people than for two: `perPerson` for each up to the sixth, so that a party gets on better than
 * one alone, and `crowd` for each beyond, so that twenty do not walk through a land in an evening.
 */
export const moreFor = (people: number, k: { readonly perPerson: number; readonly crowd: number }): number => 1 + Math.max(0, Math.min(6, people) - 2) * k.perPerson + Math.max(0, people - 6) * k.crowd;

/** Every number of the war, in one place (docs/FRONTLINE.md). Times are milliseconds of the world's clock, lists go by ring (0 the portal, 4 the stronghold) or by tier of alert (scouts, militia, warbands, siege). */
const S = 1000, MIN = 60 * S, HOUR = 60 * MIN;
export const WAR = {
  // ── Taking a node ─────────────────────────────────────────────────────────────
  camp: {
    /** Men of an outer camp for one or two people, by ring; one more for every tier, and so much of it again for everybody beyond the second. */
    men: [0, 4, 6, 8, 10], perPerson: 0.13, crowd: 0.22, most: 36,
    /** Nobody has touched it for so long: they come back, one in so long. A camp that has fallen stays empty longer, so that one player can clear three. */
    rallyAfter: 8 * MIN, rallyEach: 90 * S, fallenFor: 25 * MIN,
    /** What fed them is gone, or there are fewer to fight against: one of them leaves in so long, also while somebody looks on. */ leaveEach: 25 * S,
  },
  /** The captain stays out for so long; nobody planted a banner for so long: they are back. */
  captain: { outFor: 20 * MIN, plantWithin: 10 * MIN },
  /** Three waves in about four minutes. The next one comes when the last has fallen, or after `every`. */
  waves: {
    n: [0, 3, 3, 4, 5], men: [[0, 0, 0], [2, 2, 3], [3, 3, 4], [3, 4, 4, 5], [4, 4, 5, 5, 6]], perPerson: 0.27, perTier: 0.2, most: 36,
    first: 15 * S, every: 85 * S, breath: 12 * S, last: 2 * MIN,
  },
  /** The banner: seconds until it is down with three of them at it and nobody of ours, and until it stands firm again. */
  banner: { downS: 40, held: 0.35, mendS: 90 },
  // ── Wagons ────────────────────────────────────────────────────────────────────
  /** How long the pioneers load, by ring; goods handed in take it down to a third, a full third for `goods` of them. */
  loading: {
    ms: [0, 5 * MIN, 20 * MIN, 30 * MIN, 30 * MIN], least: [1 / 3, 1 / 3, 1 / 2, 1 / 2, 1 / 2], goods: 12, brought: 1 / 6, again: 5 * MIN,
    /** What goes onto the wagons out of the stores there, by ring; with nothing left they load at `idle` of the pace. */ needs: [0, 0, 20, 30, 40], idle: 0.3,
    /** From this ring on wagons set out only from a place with walls. */ walls: 2,
  },
  pace: { pioneers: 2.2, supply: 2.4, raiders: 3.2, warband: 2.2, siege: 1.6 },
  guard: { pioneers: 4, supply: 3, /** More where the wagon leaves from behind walls. */ walls: 2 },
  /** Unpacking: from the last wheel turning to the first tent. */
  unpack: 40 * S,
  /** Supply wagons: one from every node in so long while somebody is on, with so much. */
  supply: { least: 10 * MIN, most: 15 * MIN, load: 8 },
  /** Somebody lies in wait: how likely at no alert and at full, how many, and between which parts of the way. A wagon at which nobody fights is lost after `lostS` seconds. */
  ambush: { least: 0.12, most: 0.5, /** Whoever moves in somewhere is worth lying in wait for: people walk beside them for four minutes, and mostly something should happen. */ pioneers: 0.7, men: [2, 3, 4, 6], perPerson: 0.12, from: 0.3, to: 0.7, lostS: 50 },
  // ── A node of ours ────────────────────────────────────────────────────────────
  /** Its own good: one in so long, up to so many; and what those who live there use up, one of anything in so long. */
  goods: { each: 110 * S, most: 40, eat: 10 * MIN },
  garrison: { perGrowth: 3, barracks: 4, portal: 10, each: 90 * S },
  /** What the pioneers bring stands soon; the rest is built with goods. */
  plots: {
    board: { ms: 2 * MIN, goods: 0 }, shrine: { ms: 3 * MIN, goods: 0 }, palisade: { ms: 12 * MIN, goods: 18 }, barracks: { ms: 15 * MIN, goods: 22 }, workshop: { ms: 15 * MIN, goods: 20 },
  } satisfies Record<PlotKind, { ms: number; goods: number }>,
  order: ['board', 'shrine', 'palisade', 'barracks', 'workshop'] satisfies PlotKind[],
  /** Stone: all plots, so many goods, and so long since it was taken. The portal grows with the land behind it: so many nodes for a palisade, and for stone. */
  stone: { goods: 40, after: 3 * HOUR }, portal: { walls: 2, stone: 5 },
  /** So long two roads away from any enemy until it is an ordinary place. */
  calm: 3 * MIN,
  // ── The enemy ─────────────────────────────────────────────────────────────────
  /** Troops he can have at a node, by ring; how many his own country sends to the stronghold in an hour; what marches at once to a node that has less than `low` of its own. */
  troops: {
    most: [0, 30, 48, 66, 130], perHour: 24, party: 10, low: 0.6, every: 9 * MIN,
    /** From the middle of the land on whoever commands a node stays behind his men while more than this share of them is left, and an empty camp is manned again after so long. */
    stand: [1, 1, 0.45, 0.35, 0.3], refill: [0, 0, 4 * MIN, 4 * MIN, 3 * MIN], /** With nobody left standing in any of them it does not take that long: whoever has been quick is not left to look at ashes. */ nextOnes: 45 * S,
    /** Once their main place is ours, whoever still sits somewhere in that land hears nothing any more, and half of them run in so long. */ runs: 2 * HOUR, /** Where the war has not come yet, all who are missing are back in so long. */ mends: 24 * HOUR,
    /** Numbers count for one or two people. For everybody more he has so much more to send, and one fallen man is worth so much less (`moreFor`). */ perPerson: 0.13, crowd: 0.25,
  },
  /** To take a node back: chance in a minute by tier for each front node, how many, and what each defender more makes of it. */
  attack: {
    perMinute: [0, 1 / 60, 1 / 36, 1 / 24], men: [0, 5, 9, 14], perPerson: 0.13, share: 0.5,
    /** A node just taken is left alone, by ring; and the whole land after an attack, longer when few are on. */
    grace: [0, 40 * MIN, 20 * MIN, 12 * MIN, 30 * MIN], rest: 9 * MIN, restAlone: 25 * MIN, restMany: 4 * MIN, atOnce: [1, 1, 2, 3],
    /** With nobody on they march up and wait so far off, two at most, one in so long; and they wait on so long after somebody has come back. */
    waitM: 120, waiting: 2, night: 3 * HOUR, welcome: 10 * MIN,
  },
  /** Fights nobody sees go by numbers: what one man takes from the other side in a second, and what walls are worth. */
  unseen: { perS: 1 / 90, palisade: 0.6, growth: 0.2, atHome: 1.15 },
  // ── Lands ─────────────────────────────────────────────────────────────────────
  lands: {
    /** One without a front is reckoned once in so long. */ look: MIN,
    /** Where nobody is there to see a wagon, goods wander toward the front as numbers: of what a place has more than `keep` of, one in so long. */ drift: 90 * S, keep: 20,
  },
  // ── Alert ─────────────────────────────────────────────────────────────────────
  alert: {
    /** From which militia, warbands and an army come. */
    tiers: [0, 25, 50, 75],
    man: 0.12, camp: 1.5, captain: 3, taken: 7, wagon: 0.4, beaten: 0.8,
    /** What a neighbour hears of it. The land never quite forgets what it has lost: so much for every node of ours. */
    hears: 0.5, perNode: 5, halfLand: 3 * HOUR, halfNode: 1.5 * HOUR,
  },
  /** The stronghold: its camps are so much stronger for each of the two nodes before it that is still theirs, and its lord comes out only when both are ours and have a workshop each: rams are not built out of tents. */
  keep: { fed: 0.3 },
  /** Levels of theirs, by ring; the fourth tier is one level better. */
  level: [12, 12, 14, 16, 18],
} as const;
/** How many goods make a node grow into the next stage; look and signs ask it. */
export const growthOf = (plots: Partial<Record<PlotKind, number>>, stone: boolean): Growth => (stone ? 3 : (plots.palisade ?? 0) >= 1 && (plots.barracks ?? 0) >= 1 ? 2 : 1);
