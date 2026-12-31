import { alike } from '@frontier/shared';
import { PEOPLE, PERSON_IDS, biomeMix, contHeight, newBiomeMix, regionAt, regionOf, waterAt, type BiomeId, type PersonId } from '@frontier/shared';
import type { SoundName } from './bank.ts';

/** The continent by ear: what every biome sounds like, and what somebody hears from where they stand. */
export type Call = readonly [SoundName, number];
export interface LandSound {
  /** Levels of the beds, 0 to about 1. */
  cold?: number; wind?: number; trees?: number; insects?: number; sand?: number; fire?: number;
  /** Single voices and how often each, against each other. */
  calls: readonly Call[];
  /** Below 1: a land where little makes a sound of its own. */
  busy?: number;
}
type BedKey = 'cold' | 'wind' | 'trees' | 'insects' | 'sand' | 'fire';
const KEYS: readonly BedKey[] = ['cold', 'wind', 'trees', 'insects', 'sand', 'fire'];

export const LAND_SOUNDS: Readonly<Record<BiomeId, LandSound>> = alike({
  meadow: { wind: 0.5, insects: 0.7, calls: [['songbird', 6], ['crow', 1]] },
  downs: { wind: 0.85, insects: 0.35, calls: [['songbird', 3], ['bleat', 3], ['crow', 2], ['hawk', 1]] },
  broadleaf: { wind: 0.25, trees: 0.8, insects: 0.2, calls: [['songbird', 6], ['creak', 1], ['crow', 1]] },
  oldgrowth: { trees: 1, calls: [['owl', 3], ['creak', 3], ['songbird', 2]] },
  marsh: { wind: 0.35, insects: 1, calls: [['far_frog', 7], ['crow', 1], ['drip', 1]] },
  mangrove: { trees: 0.4, insects: 1, calls: [['far_frog', 5], ['drip', 3], ['songbird', 1]] },
  beach: { wind: 0.7, calls: [['gull_far', 6]] },
  seacliff: { wind: 1, cold: 0.2, calls: [['gull_far', 6], ['hawk', 1]] },
  heath: { wind: 0.9, insects: 0.2, calls: [['crow', 3], ['hawk', 2], ['songbird', 1]] },
  alpine: { cold: 0.6, wind: 0.5, calls: [['hawk', 4], ['bleat', 1]] },
  conifer: { trees: 0.9, cold: 0.25, calls: [['crow', 2], ['creak', 3], ['owl', 2], ['songbird', 1]] },
  taiga: { trees: 0.6, cold: 0.6, calls: [['creak', 3], ['howl_answer', 1], ['owl', 2], ['crow', 1]] },
  tundra: { cold: 0.95, calls: [['howl_answer', 1], ['hawk', 1], ['crow', 1]], busy: 0.6 },
  glacier: { cold: 1.1, calls: [['ice_crack', 1]], busy: 0.7 },
  scree: { wind: 1, cold: 0.3, calls: [['hawk', 3], ['crow', 1]], busy: 0.7 },
  snowpeak: { cold: 1.25, calls: [['ice_crack', 2], ['hawk', 1]], busy: 0.5 },
  steppe: { wind: 1, insects: 0.5, calls: [['hawk', 3], ['songbird', 2]] },
  scrub: { wind: 0.7, insects: 0.8, calls: [['crow', 2], ['hawk', 2], ['songbird', 1]] },
  savanna: { wind: 0.6, insects: 1, calls: [['songbird', 2], ['hawk', 2]] },
  dunes: { sand: 1, calls: [['hawk', 1]], busy: 0.4 },
  mesa: { sand: 0.6, wind: 0.4, calls: [['hawk', 3], ['crow', 1]], busy: 0.7 },
  saltflat: { sand: 0.8, calls: [['hawk', 1]], busy: 0.3 },
  oasis: { wind: 0.3, insects: 0.9, trees: 0.3, calls: [['songbird', 4], ['far_frog', 3]] },
  jungle: { trees: 0.55, insects: 1.1, calls: [['songbird', 5], ['far_frog', 2], ['creak', 1]] },
  gloam: { trees: 0.5, cold: 0.5, calls: [['whisper', 4], ['creak', 3], ['owl', 2]] },
  blight: { cold: 0.8, calls: [['whisper', 2], ['crow', 4], ['far_bell', 1], ['creak', 1]] },
  ashland: { fire: 0.55, sand: 0.35, calls: [['crow', 1]], busy: 0.4 },
  lavafield: { fire: 1.1, calls: [['crow', 0.2]], busy: 0.15 },
  stormrock: { wind: 1.2, cold: 0.4, calls: [['thunder_far', 6], ['hawk', 1]] },
  badlands: { sand: 0.6, wind: 0.5, calls: [['crow', 2], ['hawk', 2]], busy: 0.7 },
  rift: { fire: 0.5, cold: 0.6, calls: [['whisper', 3], ['thunder_far', 2]] },
});
/** Among houses: doors, signs and a bell somewhere, whatever the land. */
export const HUB_CALLS: readonly Call[] = [['creak', 4], ['far_bell', 1]];

/** How far water carries, in rings around the listener: the sea a long way, a pond as far as its reeds. */
const RINGS = [4, 16, 42, 90] as const, WAYS = 8, PROBES = RINGS.length * WAYS;
const CARRY = { sea: [1, 0.9, 0.55, 0.22], river: [1, 0.55, 0.15, 0], lake: [0.9, 0.4, 0, 0], swamp: [0.5, 0.2, 0, 0], lava: [1.1, 0.7, 0.35, 0.1] } as const;
const COS = Float32Array.from({ length: WAYS }, (_, i) => Math.cos((i / WAYS) * Math.PI * 2)), SIN = Float32Array.from({ length: WAYS }, (_, i) => Math.sin((i / WAYS) * Math.PI * 2));
const HEARTH_M = 24;
const INNS: readonly PersonId[] = PERSON_IDS.filter((id) => PEOPLE[id].inn && regionOf(id) !== null);
const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export interface Ear extends Record<BedKey, number> {
  surf: number; stream: number; lap: number; hearth: number;
  /** Which land speaks if somebody rolls this between 0 and 1. */
  landAt(dice: number): LandSound;
  /** Once a frame. Asks the land one question at a time, so a look all around takes half a second. */
  listen(x: number, y: number, z: number): void;
}

export function createEar(): Ear {
  const mix = newBiomeMix(), heard = { sea: 0, river: 0, lake: 0, swamp: 0, lava: 0 };
  let next = -1;
  const settle = (x: number, y: number, z: number): void => {
    biomeMix(x, z, mix);
    const a = LAND_SOUNDS[mix.a], b = LAND_SOUNDS[mix.b], c = LAND_SOUNDS[mix.c];
    // On wings the ground falls silent and only the wind is left.
    const high = clamp01((y - contHeight(x, z) - 8) / 45), low = 1 - high;
    let inn = 0;
    const here = INNS.length ? regionAt(x, z) : null;
    if (here) for (const id of INNS) if (regionOf(id) === here) inn = Math.max(inn, clamp01(1 - Math.hypot(x - PEOPLE[id].x, z - PEOPLE[id].z) / HEARTH_M));
    // By the fire the weather is something that happens to other people.
    const out = 1 - 0.55 * inn;
    for (const k of KEYS) ear[k] = ((a[k] ?? 0) * mix.wa + (b[k] ?? 0) * mix.wb + (c[k] ?? 0) * mix.wc) * out * (k === 'cold' || k === 'wind' ? 1 : low);
    ear.wind += 0.8 * high;
    ear.fire = Math.max(ear.fire, heard.lava * low);
    ear.surf = heard.sea * low * out; ear.stream = heard.river * low * out; ear.lap = Math.max(heard.lake, heard.swamp) * low * out;
    ear.hearth = inn ** 1.5 * 1.3 * low;
    heard.sea = heard.river = heard.lake = heard.swamp = heard.lava = 0;
  };
  const ear: Ear = {
    cold: 0, wind: 0, trees: 0, insects: 0, sand: 0, fire: 0, surf: 0, stream: 0, lap: 0, hearth: 0,
    landAt(dice) { return LAND_SOUNDS[dice < mix.wa ? mix.a : dice < mix.wa + mix.wb ? mix.b : mix.c]; },
    listen(x, y, z) {
      // The first time all at once: nobody arrives in silence.
      const n = next < 0 ? PROBES : 1;
      if (next < 0) next = 0;
      for (let i = 0; i < n; i++) {
        const ring = next % RINGS.length, way = (next / RINGS.length) | 0, r = RINGS[ring]!, w = waterAt(x + COS[way]! * r, z + SIN[way]! * r);
        // A film of water at the edge of a pond says nothing.
        if (w && w.depth > 0.12) heard[w.kind] = Math.max(heard[w.kind], CARRY[w.kind][ring]!);
        if (++next === PROBES) { next = 0; settle(x, y, z); }
      }
    },
  };
  return ear;
}
