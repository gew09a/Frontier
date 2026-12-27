import type { Settled } from './adaptive.ts';
import type { Graphics } from './graphics.ts';

/**
 * Does "auto" begin with little here? Only for somebody who has chosen nothing: neither Low, nor a size of the picture, nor "auto" itself by hand.
 * And not if this card has borne everything before (`bore`), be it in an older version of the game: shadows that come back in the middle of the way
 * are new shaders for everything there is, and the picture stands still for them. Nobody should see that after every new version.
 */
export const beginsLight = (card: string, o: { graphics: Graphics; picked?: boolean; resolution?: number; bore?: Settled | null }): boolean =>
  o.graphics === 'auto' && !o.picked && !o.resolution && !(o.bore && o.bore.scale === 1 && o.bore.shadows && o.bore.finish && !o.bore.slow) && builtIn(card);

/**
 * Is this graphics part of a processor, as in most laptops, tablets and Chromebooks? Only the name says so. It decides where "auto" begins and
 * nothing else (`known.light` in adaptive.ts): whoever is taken for weak and is not has everything within a minute, and whoever is not
 * recognised begins with everything, as all did before.
 */
export function builtIn(card: string): boolean {
  // Intel's own cards that one plugs in: Arc A380, Arc B580. "Arc Graphics" alone, or with a number before the V, sits in a processor.
  if (/\bintel\b/i.test(card)) return !/\barc\b(\(tm\))?\s+(pro\s+)?[ab]\d{2,3}/i.test(card);
  // "AMD Radeon(TM) Graphics", "Radeon Vega 8 Graphics", "Radeon 780M": in the processor. "Radeon RX 6600", "Radeon Pro": not.
  if (/radeon/i.test(card)) return /radeon(\s*\(tm\))?\s+(graphics|r[2-7]\s+graphics|vega\s+\d+(\s+graphics)?(?!\d)|\d{3}m\b)/i.test(card) && !/\brx\b/i.test(card);
  return /\b(mali|adreno|powervr|videocore)/i.test(card);
}
