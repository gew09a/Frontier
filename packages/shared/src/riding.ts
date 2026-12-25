/**
 * Horses. A horse is a thing one owns, like a draught that never runs out (data/goods.ts), and riding is running faster on
 * the same feet: `stepMovement` knows nothing of it, the server only names another speed. So one jumps over the same fences.
 *
 * With HORSES false nobody sells one and nobody gets on one. Whoever has one already keeps it until it is true again. The tests of riding sleep with it.
 */
export const HORSES: boolean = true;
export const RIDE = {
  /** Times as fast as on foot. */ pace: 1.6,
  /** From this level on. */ level: 10,
  /** So long it takes to get on, standing still. */ climbMs: 1500,
  /** So many blows and one is off again, or the first one below this share of one's health. */ hits: 3, weak: 0.5,
} as const;
export interface Steed { /** The good that stands for it. */ good: string; /** What it looks like (client render/characters/registry). */ body: string; name: string; desc: string; /** Copper. */ price: number }
/** Whoever leaves Briarvale has 100 silver or more. The first one costs what two evenings' boars bring in, the others are for showing. */
export const STEEDS: readonly Steed[] = [
  { good: 'horse_brown', body: 'mount_horse_brown', name: 'Porridge, a Brown Horse', desc: 'He goes where you point him, and sighs. Carries you 60% faster than you run.', price: 1500 },
  { good: 'horse_grey', body: 'mount_horse_grey', name: 'Lady Agatha, a Dapple Grey', desc: 'She has been in two processions, and would like you to know. Carries you 60% faster than you run.', price: 6000 },
  { good: 'horse_black', body: 'mount_horse_black', name: 'Gerald, a Black Horse', desc: 'He was sold to us as Midnight. He does not come to it. Carries you 60% faster than you run.', price: 12000 },
];
/** Besides Hettie Strang in Larkwell. Named here and not in the region's book, whose plan has nothing to do with it. */
export const HORSE_DEALERS: ReadonlySet<string> = new Set(HORSES ? ['hollowdown:ned'] : []);
const BODIES: ReadonlySet<string> = new Set(STEEDS.map((s) => s.body));
/** On four legs, and not on wings. */
export const isSteed = (mount: string | null | undefined): boolean => typeof mount === 'string' && BODIES.has(mount);
