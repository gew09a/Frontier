/** Every number of the halls (rules.ts). Times are milliseconds of the war's clock. */
const HOUR = 3_600_000;
export const HALL = {
  /** So long it gives them nothing after a clear. */ cold: 3 * HOUR,
  /** Clears it takes to break one, for everybody who has been about this week; never fewer, never more. */ each: 0.5, least: 2, most: 40,
  /** The same people count again after so long. As long as there are no more than `few` about, nobody else could do it: then as soon as it is warm again. */ again: 20 * HOUR, few: 5,
  /** Somebody has been about as long as he was seen within so many days. */ days: 7,
  /** What the gift is worth: so many men more in a camp and on the march. */ feeds: 1.3,
  /** Of those who fall in a camp or before it so many get up again, once, after so long and with so much of their life. */ mends: { share: 0.4, after: 6000, life: 0.5 },
  /**
   * Milder than the dungeons of the Aldermark, which are made for people who know them by heart: here everybody goes in who wants the war to get on, with
   * whomever he finds. For one to five; found with bots (WORLD=frontline npx tsx tests/bots/dungeon.ts --hall=hall_tally bosses 16 13 ordinary; MILD=... tries
   * others): somebody ordinary, dressed for the place, needs one to three tries at each fight, alone or in a party.
   */
  mild: { health: [0.82, 0.82, 0.8, 0.77, 0.74], power: [0.77, 0.77, 0.75, 0.7, 0.67], mistake: [0.71, 0.73, 0.75, 0.7, 0.66] },
  /** Deeds for whoever had a share in it: when it counts, when it does not, and for the one that breaks it. */ deeds: { counted: 260, again: 90, broken: 500, quiet: 160 },
} as const;
