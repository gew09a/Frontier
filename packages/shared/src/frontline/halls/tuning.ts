/** Every number of the halls (rules.ts). Times are milliseconds of the war's clock. */
const HOUR = 3_600_000;
export const HALL = {
  /** So long it gives them nothing after a clear. */ cold: 3 * HOUR,
  /** Clears it takes to break one, for everybody who has been about this week; never fewer, never more. */ each: 0.5, least: 2, most: 40,
  /** The same people count again after so long. As long as there are no more than `few` about, nobody else could do it: then as soon as it is warm again. */ again: 20 * HOUR, few: 5,
  /** Somebody has been about as long as he was seen within so many days. */ days: 7,
  /** What the gift is worth: so many men more in a camp and on the march. */ feeds: 1.3,
  /** Deeds for whoever had a share in it: when it counts, when it does not, and for the one that breaks it. */ deeds: { counted: 260, again: 90, broken: 500, quiet: 160 },
} as const;
