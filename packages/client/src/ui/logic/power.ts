import { AURAS, type WireAura } from '@frontier/shared';

/** How much harder I hit for what is on me right now. */
export function auraDamage(auras: readonly WireAura[]): number {
  let m = 1;
  for (const a of auras) m *= AURAS[a.id]?.damageDoneMult ?? 1;
  return m;
}
