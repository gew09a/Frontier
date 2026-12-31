/**
 * The houses that go up round the portal, by the war's clock: whoever comes back after some hours finds them further on. Two of them are always being worked on, whatever
 * happens, because there are always more people than roofs. Nobody brings anything for them and nothing hangs on them; they are only there to be seen (layouts/refuge.ts).
 */
export type HomeStage = 0 | 1 | 2 | 3 | 4;
/** One step of the camp's age, and where it stops counting. */
export const AGE = { stepMs: 3 * 3_600_000, most: 60 } as const;
/** How far each one is on the first morning, steps until it goes on, and steps for each stage; `never`: it stays as it is. */
const HOMES: readonly { readonly from: HomeStage; readonly wait: number; readonly every: number; readonly never?: true }[] = [
  { from: 3, wait: 3, every: 4 }, { from: 2, wait: 0, every: 1, never: true }, { from: 1, wait: 2, every: 5 }, { from: 2, wait: 5, every: 5 }, { from: 3, wait: 0, every: 1, never: true }, { from: 0, wait: 6, every: 7 },
];
export const HOME_COUNT = HOMES.length;
export const ageOf = (now: number, since: number): number => Math.max(0, Math.min(AGE.most, Math.floor((now - since) / AGE.stepMs)));
export const homesAt = (age: number): readonly HomeStage[] => HOMES.map((h) => (h.never ? h.from : (Math.max(h.from, Math.min(4, h.from + (age < h.wait ? 0 : 1 + Math.floor((age - h.wait) / h.every)))) as HomeStage)));
