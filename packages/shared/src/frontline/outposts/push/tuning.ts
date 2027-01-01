/**
 * Where we push, and what they do about it there (docs/FRONTLINE.md, "Where we push"). The owner, 31 December: "Where the players push, more show up to solidify the new front and push back." Within an
 * evening, at that spot, out of men who are missing elsewhere. How long a whole zone takes is another matter (`PACE`). Metres, milliseconds of the war's clock, men.
 */
const MIN = 60_000;
export const PUSH = {
  /** What one of us has taken counts 1 at its spot, and half as much after so long; less than `least` of it is nothing. */ half: 40 * MIN, least: 0.06,
  /** It counts together with others within so many metres, the less the further off. */ together: 600,
  /** So much of it in one place is a push; with less than that it is none any more; and that is as strong as it gets by what has been taken. */ from: 3, ends: 1.5, full: 6.5,
  /** How much it counts by how many of us are there: two who take one now and then are no push. */ people: [2, 4, 8, 12, 24], counts: [0, 0.6, 0.85, 1, 1.3],
  /** Whoever is within so many metres of what has been taken is there; whoever has been there counts half after so long. */ hears: 450, stays: 25 * MIN,
  /** What has been taken longer ago is no part of it any more: what lies before that is not before the push. */ part: 70 * MIN,
  /** So many of them at once, and so much strength all together: with two of them they have to share out what they have. */ most: 4, sum: 1.5,
  /** Before it lies whatever is so near to what has just been taken; up to there less and less. */ before: [220, 700],
  /** What it threatens: the camps and good spots ahead, over their own ground, no further than that; so many, and one more behind the first of them. */ ahead: { reach: 1500, most: 2, behind: 220 },
  men: {
    /** Before the push: so many times as many more, at a fire and in a camp; at one fire at most. */ node: 1.1, camp: 0.5, nodeMost: 7, /** And so many already sit at the fires of the second row, where it is felt so strongly: whoever breaks through does not walk into empty ones. */ second: 3, secondAt: 0.45,
    /** On stretches where it is quiet meanwhile: a camp has so much less; of a hundred fires so many are left to the patrols; the plainer ones keep one man, the others two. */ calm: 0.35, bare: 25, plain: 5,
    /** From so much strength on anywhere they thin out elsewhere; there is quiet where less than the second of it is felt. */ thins: 0.3, feels: 0.08,
  },
  /** Who comes to help: from camps of quiet stretches no further than that on foot, then from the town behind and the next one. So many in one party; so much more does it matter that somebody is sent there. */ help: { camp: 2200, town: 2600, party: 8, matters: 9 },
} as const;
