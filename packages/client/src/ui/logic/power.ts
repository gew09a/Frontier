import { AURAS, type WireAura } from '@frontier/shared';

/** How much harder I hit for what is on me right now. */
export function auraDamage(auras: readonly WireAura[]): number {
  let m = 1;
  for (const a of auras) m *= 1 + ((AURAS[a.id]?.damageDoneMult ?? 1) - 1) * Math.max(1, a.n);
  return m;
}
