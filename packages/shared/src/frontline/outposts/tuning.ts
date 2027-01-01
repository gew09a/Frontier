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
 * The ring round us (the owner, 31 December): men within sight of each other all along it, and patrols that walk from one to the next. When it gets very long every second node is only passed by them.
 */
export const RING = {
  /** Up to so many nodes at the front of a zone all of them are held; from there on none is empty next to another empty one. */ short: 60,
  /** Over so many nodes a patrol goes before it turns round. */ legs: 9,
  /** What a river, a ridge or the edge of a wood is worth to whoever means to stay, on top of what the spot is worth anyway. */ ground: { open: 0, wood: 2.5, rim: 4, rise: 3, road: 0, bend: 0, pass: 3, crossing: 1, bridge: 4 },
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
  /**
   * Round each place of theirs so many men lie ready, times as many as keep its streets, by how deep in the land it lies (its ring). Out of some of them (`front`) come those at the front and the parties, out of all of them the help when the town is stormed; new ones
   * come by road (`MESH.empire`), and with all of them out nobody is left there who could push back. When the place is shut in they are inside, go where streets have been lost, and are fewer as its stores are: a town that still
   * eats costs hundreds of them, a hungry one hardly any. Of those who keep the streets hardly anybody goes: so large a share of them stays, and where we have broken in on its ground this one. Of ours, `place` stay in any place of ours;
   * who goes to our line waits there besides (ours/).
   */
  field: [0, 1.8, 9.5, 13, 10], /** Of them so many, times as many as keep the streets, are for everything outside: the front, ambushes, neighbours. The others stay for the town itself; of these whoever has been hurt or has run is back after so long, as long as there is something to eat. */ front: 0.6, heals: 8 * HOUR, keeps: { share: 0.95, reserve: 0.8, ours: 9, place: 9 },
} as const;
export const HEAT = {
  /** Where they have lost one, the next ones hear of it, and those behind them. */ next: 1, second: 0.45, /** One of theirs has fallen there. */ man: 0.06, most: 4, /** Half of it is forgotten in so long. */ half: 70 * MIN,
  /** Below the first nobody thinks of it any more; from the second on it is where the fighting is: every spot is manned, and grows as fast as it can. */ calm: 0.3, hot: 0.8,
} as const;
export const PRESS = {
  /** So long between two attacks on ours, by how far the alarm has gone; so many at once, and one more for so many of ours at the front. */ rest: [16 * MIN, 12 * MIN, 8 * MIN, 6 * MIN], atOnce: 2, more: 14,
  /** What has just become ours is left alone for so long, and whoever has just come on as well. */ grace: 10 * MIN, welcome: 8 * MIN,
  /** How many come, by how many of us are there: one, two and so on (the first is never used); and where nobody is, by how far the alarm has gone: fires fall to them then, a camp with all its men holds just so, earthworks hold. */ men: [0, 4, 6, 8, 10, 12], each: 2.2, mostMen: 26, alone: [3, 5, 8, 12],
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
  /** The others send men to take it back: the first so long after they have lost it, then again and again. As many as it takes for whoever is there: nobody, one, two and so on. */ first: 45 * S, again: 4 * MIN, /** So often for one that is held; after that they leave it to whoever looks after the whole of it (`PRESS`). */ tries: 2, men: [2, 2, 4, 5, 7, 9], each: 1.8,
  /** Nobody's, with none of the others next to it: whoever has the ground round it has it after so long; next to both, whoever sends men there first, but not sooner than `empty`. */ swept: 4 * MIN, empty: 6 * MIN,
} as const;
/** Cut off: no way over their own ground leads to a place of theirs. Nobody comes, nothing is built, they fight worse; when they have held out as long as theirs do (`MESH.cut`), one of ours runs off in so long. */
export const STARVES = 100 * S;
/**
 * The mesh (the owner, 31 December): small nodes along the front, many of them, within sight of each other; behind them camps on the ground that matters, far fewer, who send them men and grow into
 * fortifications; behind these the towns; and behind the towns the empire, on four roads. Everybody gets his men from the one above him and from nowhere else (mesh/). All of it is theirs; ours has
 * its own numbers.
 */
export const MESH = {
  camp: {
    /** Two camps are never nearer to each other than this, nor to the houses of a place, nor to the portal. */ apart: 420, offPlace: 200, offHome: 480,
    /** What makes ground worth a camp, on top of what the spot is worth (worth.ts) and stands for (`RING.ground`): a road with woods or slopes on both sides, where one is seen late; and for each tenth of the ground round it that is too steep or wet for tents so much less. */ ambush: 3, uneven: 0.7,
    /** It is a camp as long as the front runs no further from it than this; further back it is only a good spot. */ depth: 420,
    /** So far on foot its own small nodes may lie, those of a place, and so far the town that sends its men. */ reach: 800, place: 950, town: 1900,
    /** Who lives there, by stage (`POST`); never more than `most`, whatever the campaign and the answer say. */ men: [0, 7, 9, 12, 16], most: 26,
    /** With fewer than `least` it backs nobody. For its small nodes it goes down to this share of its men, to take one back down to `keeps`. */ least: 4, share: 0.55, keeps: 3, /** So long after one of them has fallen there nobody leaves it. */ hit: 3 * MIN, /** In one party from the town. */ party: 6,
    /** They build from the first day on, whether anybody fights there or not: so long after it has become a camp it may grow into that, and so long the work takes with all hands. Where there is fighting `hot` times as fast. */
    after: [0, 0, 0, 3 * HOUR, 36 * HOUR], takes: [0, 1 * MIN, 10 * MIN, 20 * HOUR, 40 * HOUR], hot: 2,
    /** On the first morning they have been there for so long. */ stood: 2 * HOUR,
    /** Further in, by the ring of the place on whose ground it lies, the good ground has long been dug in, with a few to look after it: crossings and passes of a country that has always had enemies. */ old: [0, 0, 3, 4, 4],
  },
  node: { /** Whoever sits there is so much weaker than those in a camp, in strength, as long as the land is quiet: one careful player in what he has made on his first evening can take them one after the other. */ weaker: 0.9, /** At a fire; where there is fighting; at most. */ men: 3, hot: 4, most: 6, /** How far one is built: a fire and one tent, which comes after so long. */ top: 1.25, after: 40 * MIN, /** In one party from the camp. */ party: 3 },
  /** Nobody backs it any more: so long they wait for another camp to take them over, then one goes in so long. A camp whose town is lost and that finds no other goes as a whole after `camp`, back to the next one. */
  dry: { holds: 12 * MIN, leaves: 3 * MIN, camp: 30 * MIN },
  /** A few men out of a small node go against the nearest of ours, once in so long in all of the zone, and once more as often for every `per` of us who are on; with nobody on not at all. The node keeps one. */
  push: { every: 9 * MIN, per: 20, men: [2, 4], keeps: 1 },
  /** Of all they could take back: so much more does it count if it is what a town or a camp hangs on; and for what has fallen within so long. */
  retake: { gate: 9, fresh: 5, within: 40 * MIN, /** Within so many metres, a ring round a town and more, only one of them in so long, like the blows at a ring that is closed: those who are at it are to get on with it, and not to stand in one attack after the other. */ near: 1200, every: [8 * MIN, 10 * MIN] },
  /** A town strikes out by itself as soon as so much of the ground round it is ours: at first once in the first of these, with all of it ours in the second; so many men at first and at last. Once it is shut in: `ring`. */
  sally: { from: 0.35, every: [45 * MIN, 12 * MIN], men: [6, 14] },
  /**
   * Against a ring that is closed (ring.ts): one blow in so long, and the first so long after it has closed. They gather for `gathers` of that, and we hear of it at once. As many as it takes for those of us who are about the ring
   * (`PUSH.back.men`: 15 for five of us, 27 for twelve); with nobody there `few`, which a post that has been dug in holds by itself, and only once in `alone` times as long. Every so manyeth comes from outside the ring, out of a
   * camp no further than `camp` or from the next town, if they can send such a share of what it takes; the others are out of the town, and missing in it afterwards. Fewer than `least` do not go; if nobody can, they look again after
   * `again`. It goes by the most of us who have been there within `evens`. And such a share of all whom its stores still feed stays for its own walls: whoever has beaten off that many blows gets fewer of them, for from then on only
   * those go who would go hungry otherwise.
   */
  ring: { every: [8 * MIN, 10 * MIN], first: 6 * MIN, gathers: 4 * MIN, outside: 3, keeps: 0.5, few: [5, 7], alone: 2, /** Dug in is a post of this stage; and one with fewer men than that is left alone while nobody of us is about. */ dug: 2.5, mans: 4.5, camp: 1200, town: 3200, share: 0.6, least: 5, again: 2 * MIN, evens: 10 * MIN, /** Whatever of ours at the front lies no further than that from the middle of the place belongs to the ring. */ belt: 750 },
  /**
   * A town that is being stormed gets help as long as a way into it over their ground is open: on foot, out of those who lie ready round it, out of the camps near it and the next towns; each of them is missing where he comes from.
   * So many are on their way at any time for each of us who is there, in parties of so many (one for so many of us), and they fill the streets again, a squad in `fills`. No more set out than find room in the camps and quarters that are still theirs. Nobody is kept from storming such a town; but whoever does not hold
   * the ring, or at least the ways in, fights all of them. So long after the last of them has fallen in there nobody is sent any more.
   */
  help: { /** Whoever has been stopped on the road is not replaced for so long: who holds the ways in keeps a town from getting any help. */ stops: 6 * MIN, each: 3, party: [4, 14], per: 2, hits: 4 * MIN, fills: 40 * S, far: 2600, /** Of the first post, which five can take from the road, so much. */ first: 0.35 },
  cut: {
    /** Cut off, they go on for so long: a small node; a camp, by its stage. */ node: 10 * MIN, camp: [60 * MIN, 60 * MIN, 75 * MIN, 95 * MIN, 120 * MIN],
    /** When so much of that has gone by they try to break out, with half of those who are left, if they are so many. */ tries: [0.3, 0.65], least: 4,
    /** Then they give up: one in so long goes, first the enslaved, who are so many of ten; whoever is left goes at the nearest of ours, so many at once at most. */ leaves: 40 * S, slaves: 4, last: 8,
  },
  siege: {
    /**
     * What a town that is shut in has in store lasts so many hours, by kind of place, times the weight of the zone. It takes people to keep their carriers from slipping through at night: with so many of us about (`about`, as
     * they have been lately) it goes down so many times as fast, twice as many twice as fast, and with nobody at all hardly any more, deep in the land; near the portal
     * there are enough of ours to see to it by themselves, and there it goes at least so fast (`least`, by the ring): an evening for the ring, then a night and a day, then the storm. The way open again, it is full after `fills` hours.
     */
    hours: { post: 1, works: 1.1, village: 1, warcamp: 1.1, town: 1 }, /** Times so many, by how deep in the land it lies (its ring): the nearer to the empire, the fuller the stores. */ deep: [1, 10, 12, 330, 520], about: [0, 2, 12, 60], goes: [0.05, 0.17, 1, 5], least: [0.5, 0.5, 0.5, 0, 0], fills: 24, /** And nothing of it changes before the ring has been open for so long. */ opens: 10 * MIN,
    /** What one sees of it in three steps: with more than the first of its stores left, with more than the second, with less. So many times as slowly do men come back into its streets; at the last nobody does any more. */ steps: [0.66, 0.33], slow: [2, 4, Infinity],
  },
  /** Patrols go out from the camps, along their small nodes and back: one for so many nodes at the front, so many men, never more than so many; the next one no sooner than after so long. */
  patrol: { per: 7, men: 3, mostMen: 6, most: 18, every: 3 * MIN, keeps: 5 },
  /**
   * The campaign gets harder with the days on which somebody plays, slowly, and only by what arrives on the four roads: columns of men with a wagon of so many loads, to whichever place
   * is short of them. Whoever stops them, or holds the ground at the gate they come through, slows all of it down. Lines with one number for each of `days`; the last one is the ceiling.
   */
  empire: { /** The more there are to come, the longer the column: as many as come in five minutes, but between these two. */ column: [10, 20], load: 8, days: [0, 2, 5, 10, 20, 35], /** Men in an hour, on top of the answer (`PACE.answer.fresh`). */ fresh: [2, 3, 5, 8, 11, 13], /** So many times as many men in each camp. */ camp: [1, 1.1, 1.25, 1.4, 1.6, 1.75], /** So many times as many patrols. */ patrols: [1, 1.1, 1.3, 1.6, 2, 2.2], /** How well led and armed they are at least. */ tier: [0, 0, 0.6, 1, 1.7, 2.3] },
} as const;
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
  /**
   * "Where the players push, more show up to solidify the new front and push back" (the owner, 31 December). A zone gives away `day` of its outposts within a day, and `first` more on the first one, before
   * anybody further inland gets up for it. For every time as much again that we take they are so much more: men at each post, how many come and how often, how many attacks at once, how well
   * armed, men in an hour from further inland. So how long a zone takes goes by this number, however many of us are on, and whoever is too few for it is left alone by it.
   */
  surge: { day: 0.04, first: 0.05, most: 4, /** These two only where we push (push/), all of it where that is felt so strongly. */ men: 0.25, come: 0.25, felt: 0.5, often: 0.7, more: 1, tier: 0.6, fresh: 180 },
  /** In the ground of a town that is still theirs they come so many times as many, and so much sooner than elsewhere: whoever wants to keep that ground needs the town. */
  walls: { come: 1.3, pull: 4 },
  /** A town that is shut in lives on what it has in store (`MESH.siege`). With full stores `full` times as many men stand in it as with none: one can storm it at any time, but whoever has starved it first has it much easier. */
  siege: { full: 2.8 },
  /** One of our men at an outpost goes home after so long, and sooner the further the nearest place of ours is: after half as long at `far` metres. Somebody has to walk there in his stead. */
  tires: { after: 40 * HOUR, far: 1400 },
  /** What a night may cost: where nobody of us defends anything they never take more than such a share of what the last day has brought us, and `least` outposts more. With nobody on at all they come only once in `asleep` times the pause. */
  night: { share: 0.2, least: 3, asleep: 3 },
} as const;
