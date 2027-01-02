import type { BiomeId } from './api.ts';

/** Kinds of ground that only the zones round the Saltmouth Coast have (frontline/near/zones.ts). Whatever a table has no words of its own for is as it is on the ground it is like. */
export type NearBiome = 'copperwood' | 'valemead' | 'larchwood' | 'moorheath' | 'silvergrass' | 'sheepdown' | 'wetsand' | 'chalkdown' | 'chalkcliff' | 'greatwood' | 'greatglade';
export type OldBiome = Exclude<BiomeId, NearBiome>;
export const NEAR_LIKE: Readonly<Record<NearBiome, OldBiome>> = {
  copperwood: 'broadleaf', valemead: 'meadow', larchwood: 'conifer', moorheath: 'heath', silvergrass: 'steppe', sheepdown: 'downs', wetsand: 'beach', chalkdown: 'downs', chalkcliff: 'seacliff', greatwood: 'oldgrowth', greatglade: 'meadow',
};
/** A table of every kind of ground, from one of the old kinds and what is said of the new ones. */
export function alike<T>(table: Readonly<Record<OldBiome, T>>, own: Readonly<Partial<Record<NearBiome, T>>> = {}): Record<BiomeId, T> {
  const out = { ...table } as Record<BiomeId, T>;
  for (const [id, like] of Object.entries(NEAR_LIKE) as [NearBiome, OldBiome][]) out[id] = own[id] ?? table[like];
  return out;
}
