import type { BiomeId } from '../api.ts';
import { alike } from '../nearBiomes.ts';

/** What the ground of a biome is like below the five metres the map knows: metres of unevenness, how much of it is
 *  rock that breaks off in steps, tussocks and hummocks, and ripples across the wind. */
export interface Texture { rough: number; rock: number; tuft: number; ripple: number }
const t = (rough: number, rock: number, tuft: number, ripple = 0): Texture => ({ rough, rock, tuft, ripple });
export const TEXTURE: Readonly<Record<BiomeId, Texture>> = alike({
  meadow: t(0.32, 0.15, 0.05), downs: t(0.34, 0.1, 0.05), broadleaf: t(0.5, 0.3, 0.14), oldgrowth: t(0.75, 0.5, 0.26), marsh: t(0.16, 0, 0.3), mangrove: t(0.2, 0, 0.26), beach: t(0.12, 0.1, 0, 0.05), seacliff: t(0.7, 1, 0.08), heath: t(0.5, 0.5, 0.16),
  alpine: t(0.55, 0.8, 0.1), conifer: t(0.6, 0.6, 0.18), taiga: t(0.5, 0.45, 0.2), tundra: t(0.42, 0.4, 0.24), glacier: t(0.35, 0.35, 0, 0.12), scree: t(0.9, 1, 0.1), snowpeak: t(0.9, 1, 0),
  steppe: t(0.32, 0.25, 0.07), scrub: t(0.4, 0.45, 0.12), savanna: t(0.34, 0.25, 0.08), dunes: t(0.18, 0, 0, 0.3), mesa: t(0.5, 1, 0.05, 0.05), saltflat: t(0.04, 0, 0), oasis: t(0.3, 0.1, 0.06), jungle: t(0.65, 0.5, 0.2),
  gloam: t(0.6, 0.4, 0.24), blight: t(0.5, 0.35, 0.16), ashland: t(0.45, 0.6, 0.05, 0.16), lavafield: t(1.0, 0.9, 0.12), stormrock: t(1.0, 1, 0.05), badlands: t(0.6, 1, 0.04), rift: t(0.9, 1, 0.08),
});
