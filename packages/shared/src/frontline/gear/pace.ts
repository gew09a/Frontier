/**
 * How long it takes to be dressed. Every number of it is here: what a thing costs, what lies about, what the dead have on them, how long it lasts.
 * What it is meant to come to (the owner, 29 December: "I felt absolutely no need to craft anything, ever. That's a big problem"; DESIGN-3, section 2):
 *
 *   a whole plain outfit (about 118) after three hours, 130 after about 13, 150 after about 43, 170 a long way off. The first made weapon after five minutes (2 January).
 *
 * tests/bots/frontPace.ts reckons it from these numbers and from the land as it lies, and says what it takes for granted; server/test/frontPace.test.ts
 * holds it there. A leaf: imports nothing. `step`: 0 to 3, as in materials.ts, made things of 110/120, 130/140, 150/160 and 170.
 */
type BySteps = readonly [number, number, number, number];
export const PACE = {
  /** Of what a pattern says, so many times: more of it the better it is. */
  bill: [0.8, 4.5, 9.5, 3.5] as BySteps,
  /** And a weapon of the very first step next to nothing: two trees and a lump of ore, so that whoever arrives stands at the bench after one short walk (the owner, 2 January: "introduce the concept of gear crafting very quickly"). The rest of that step is a third of what it was. */ firstArm: 0.5,
  /** Of the third step on nothing holds without a few pieces of the rarest there is: from captains, halls and the old beasts, so one needs friends. For a small thing, and for a large one. */
  rare: { small: 1, large: 2, /** Of the stuff itself in the pattern; from so many on it is a large thing. */ largeFrom: 6 },
  /** What a vein, a trunk or a patch gives at once. */ gives: [2, 1, 1, 1] as BySteps,
  /** How often a beast that has fallen has a hide on it worth taking, by its step; one of those who had a part in it finds it. Old ones and great ones always have one, for everybody. */ hide: [0.8, 0.55, 0.55] as readonly [number, number, number],
  /** When it is there again for whoever has taken it. With less one walks in a circle and never has to look any further. */ restMs: 25 * 60_000,
  /** Hours of fighting a made thing lasts. What takes longer to make lasts longer: a quarter of what one gathers goes into keeping what one has, at every step. */ lastsH: [8, 14, 24, 40] as BySteps,
  /** A day's share of a place of ours (shares.ts). */ share: 8,
  /**
   * What theirs have on them, for each of them who falls, however many have had a part in it: they share it. Hundreds fall in an hour here.
   * `stuff`: how often he has some; `gear`: how often a finished thing.
   */
  spoils: { normal: { stuff: 0.16, gear: 0.008 }, elite: { stuff: 0.6, gear: 0.02 }, /** Everybody finds something on whoever commands: he is there once. */ lord: { stuff: 1, gear: 0.3 } },
  /** Of the finished things that lay in a hall before: so many are left. */ hallGear: 0.5,
} as const;
/** Of a thing's strength, 13 to 19. Whatever is weaker counts as the first. */
export const stepOfStrength = (strength: number): 0 | 1 | 2 | 3 => (strength >= 19 ? 3 : strength >= 17 ? 2 : strength >= 15 ? 1 : 0);
/** What it takes instead of what the pattern says. `arm`: it is for a weapon. */
export const costAt = (n: number, step: number, arm = false): number => Math.ceil(n * (step === 0 && arm ? PACE.firstArm : PACE.bill[step] ?? 1));
