/** Dice whose state is part of the war: the same war with the same people goes the same way (mulberry32). */
export const FRESH_DICE = 0x51f15e;
export function roll(w: { dice: number }): number {
  w.dice = (w.dice + 0x6d2b79f5) | 0;
  let t = w.dice;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const between = (w: { dice: number }, a: number, b: number): number => a + (b - a) * roll(w);
