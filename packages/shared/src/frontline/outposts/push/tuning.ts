/**
 * Where we push, and what they do about it there (docs/FRONTLINE.md, "Where we push"). The owner, 31 December: "Where the players push, more show up to solidify the new front and push back." Within an
 * evening, at that spot, out of men who are missing elsewhere. How long a whole zone takes is another matter (`PACE`). Metres, milliseconds of the war's clock, men.
 */
const MIN = 60_000;
export const PUSH = {
  /** What one of us has taken counts 1 at its spot, and half as much after so long; less than `least` of it is nothing. */ half: 40 * MIN, least: 0.06,
  /** It counts together with others: all of it within the first of these metres, nothing beyond the second. */ together: [250, 800],
  /** So many times as much does it count by how many of us are there: two who take one now and then are no push, and a crowd that takes a few is one. */ people: [1, 2, 4, 12, 24], counts: [0.1, 0.3, 1, 1.8, 2.6],
  /** So much of it in one place is a push, from there on; with less than that it is none any more. And how serious that is to them, from nothing at the end of it. */ from: 3.5, ends: 1.7, much: [1.7, 3.5, 7.5, 16], force: [0, 0.3, 1, 1.3],
  /** Whoever is within so many metres of what has been taken is there; whoever has been there counts half after so long. */ hears: 450, stays: 40 * MIN,
  /** What has been taken longer ago is no part of it any more: what lies before that is not before the push. */ part: 70 * MIN,
  /** So many of them at once, and so much strength all together: with two of them they have to share out what they have. */ most: 4, sum: 1.5,
  /** Before it lies whatever is so near to what has just been taken; up to there less and less. */ before: [220, 700],
  /** What it threatens: the camps and good spots ahead, over their own ground, no further than that; so many, and one more behind the first of them. */ ahead: { reach: 1500, most: 2, behind: 220 },
  men: {
    /** Before the push: so many times as many more, at a fire and in a camp; at one fire at most. */ node: 1.1, camp: 0.5, nodeMost: 7, /** And so many already sit at the fires of the second row, where it is felt so strongly: whoever breaks through does not walk into empty ones. */ second: 3, secondAt: 0.45,
    /** On stretches where it is quiet meanwhile: a camp has so much less; of a hundred fires so many are left to the patrols; the plainer ones keep one man, the others two. */ calm: 0.35, bare: 25, plain: 5,
    /** From so much strength on anywhere they thin out elsewhere; there is quiet where less than the second of it is felt. */ thins: 0.3, feels: 0.08,
  },
  /** Who comes to help: from camps of quiet stretches no further than that on foot, then from the town behind. Towns further off send one small party at a time, and that has a long way to walk: whoever keeps at it until the near ones are spent breaks through. So many in one party; so much more does it matter that somebody is sent there. */ help: { camp: 2200, town: 3200, party: 8, afar: 4, /** So many the town behind keeps for those who are to push back; they do not go to the fires. */ holds: 14, matters: 9 },
  /** They dig in where it threatens to go: so many times as fast do earthworks get up there (`MESH.camp.takes`), and so much sooner are they begun. A fort takes its days as ever. */ dig: { fast: 20, top: 3 },
  /**
   * And they push back: a camp or a town near it gathers a party, for everybody to see, and then it comes at the spot whose loss hurts us most. From so much strength on; the first time so long after it has
   * begun, and then again so long after the last one has left.
   */
  back: {
    from: 0.35, first: 18 * MIN, rest: [11 * MIN, 16 * MIN], /** With more than so many of us there they come more often, twice as often with twice as many, up to so many times. */ few: 6, oftener: 2, /** They gather for so long, longer if those who are to come along are still on the road. */ gathers: [4 * MIN, 9 * MIN], waits: 2 * MIN, /** With less than that share of them together they do not go for what they wanted, and after `waits` for something smaller; after so long they give it up. */ half: 0.55, patience: 12 * MIN, /** A camp that touches our ground counts as so much further off: they gather behind the first line if they can. */ open: 300, /** And each man who is missing there for the party as so much. */ lacks: 35,
    /** No fewer go than that; so many stay behind; and so long nobody is sent to that camp afterwards: whoever has beaten them off has it before him, short of men. */ least: 5, keeps: 3, short: 12 * MIN,
    /** Not every time the same: so large a share of them comes the first time, the second, the third, and then from the beginning. The smaller ones go round the side, where nobody of us stands; the last for what hurts most. */ rounds: [0.5, 0.75, 1], side: { cuts: 0.3, near: 3 },
    /** So far from there they gather at most, over their own ground. */ reach: 1200, /** By how many of us go together so many come when it is the large one, a little fewer or more by how serious it is. Bots have fought it out: eight are dead on the road before five of us have noticed them, twenty against twelve are over in half a minute. */ us: [3, 4, 5, 8, 12, 20], men: [10, 13, 15, 21, 27, 32], share: [0.92, 1.1],
    /** So many find room in a camp while they gather there. */ room: 34,
    /** What makes a spot worth it: each one of ours that hangs on it, up to so many; and what speaks against it: every soldier, every stage of its works, every one of us beside it. */ cuts: 1.3, cutsMost: 6, man: 0.5, built: 1, near: 0.5,
    /** So many times as many as it takes by numbers go for one that only its own men defend. */ over: 1.25, /** Having taken one back, within so long, all but so many of them go on to the next where nobody of us stands. */ on: { within: 12 * MIN, stays: 3 },
  },
} as const;
