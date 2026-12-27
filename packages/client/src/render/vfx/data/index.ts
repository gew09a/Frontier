import { ABILITIES, ENEMY_ABILITIES, type AbilityDef } from '@frontier/shared';
import { SCHOOL_RAMP } from '../core/ramps.ts';
import type { Seq } from '../core/stage.ts';
import { ABBEY_FX } from './abbey.ts';
import { ENEMY_FX } from './enemy.ts';
import { HOST_FX } from './host.ts';
import { MILL_FX } from './sunken_mill.ts';
import { SILK_FX } from './silkfall.ts';
import { GALE_FX } from './stormglass_light.ts';
import { WRECK_FX } from './wreckers_deep.ts';
import { PLAYER_FX } from './player.ts';
import { landOf, REALM_FX } from './realm.ts';
import { MAGE_FX } from './skills/mage.ts';
import { RANGER_FX } from './skills/ranger.ts';
import { WARRIOR_FX } from './skills/warrior.ts';
import { VALE_FX } from './vale.ts';
import type { AbilityFx, BoltStyle, CastFx } from './types.ts';

/** Impact size when an ability has no impact of its own. */
export const TIER_SCALE = { small: 0.72, medium: 1, large: 1.3 } as const;

/**
 * Anything without a hand-made entry still looks deliberate: a build-up, a bolt and a release in
 * its school's colours, sized by its tier. New content is playable the moment its data exists.
 */
function fallback(def: AbilityDef): AbilityFx {
  const ramp = SCHOOL_RAMP[def.school], k = TIER_SCALE[def.fx.tier], magic = def.school !== 'physical';
  const cast: CastFx | undefined = def.castMs > 0 ? {
    anchor: 'muzzle',
    gather: { shape: 'shard', ramp, rate: [8, 24 * k], r: 0.9 * k, size: 0.07 * k, long: 2.4, glow: magic ? 1 : 0, stage: [2.6, 0.3] },
    ...(magic ? { core: { shape: 'chunk', ramp, size: [0.08, 0.38 * k], orbiters: 3, orbitR: [0.5, 0.34], halo: 0.9 * k } as const, sigil: { ramp, r: 1.15 * k, points: 4, stage: 1 } } : {}),
  } : undefined;
  const swings = def.fx.cast === 'swing' || def.fx.cast === 'bash' || def.fx.cast === 'slam';
  const fx: AbilityFx = {
    release: [
      { k: 'glyph', glyph: 'star', ramp, ms: 130, size: [0.5 * k, 1.4 * k], ease: 'outQ', hold: 0.3 },
      { k: 'arc', style: 'ring', plane: 'wall', ramp, stage: [0.2, 2.2], ms: 210, r: [0.2, 0.9 * k], width: [0.26, 0.1], hold: 0.3 },
    ],
    bolt: { head: magic ? 'prism' : 'arrow', ramp: magic ? ramp : 'leaf', size: magic ? 0.26 * k : 1.2 * k, spin: magic ? 2 : 0, streak: [2.6 * k, 0.3 * k], halo: magic ? 0.9 * k : 0 },
  };
  if (cast) fx.cast = cast;
  if (swings) fx.swing = [{ k: 'arc', style: 'slash', ramp, stage: [0, 2], ms: 230, r: [1.8 * k, 2 * k], width: [0.6 * k, 0.4 * k], span: [-1.4, 1.4], roll: 0.3 }];
  return fx;
}

const cache = new Map<string, AbilityFx | undefined>();

export function fxFor(abil: string): AbilityFx | undefined {
  if (cache.has(abil)) return cache.get(abil);
  const def = ABILITIES[abil] ?? ENEMY_ABILITIES[abil];
  let fx = PLAYER_FX[abil] ?? WARRIOR_FX[abil] ?? MAGE_FX[abil] ?? RANGER_FX[abil] ?? ENEMY_FX[abil] ?? VALE_FX[abil] ?? ABBEY_FX[abil] ?? MILL_FX[abil] ?? GALE_FX[abil] ?? SILK_FX[abil] ?? WRECK_FX[abil] ?? HOST_FX[abil];
  if (!fx && def) {
    // An author may give one of the shared abilities another name and other numbers: it is told by what it is built from.
    const of = (def as { like?: string }).like ?? abil, land = landOf(def as Parameters<typeof landOf>[0]);
    fx = { ...fallback(def), ...(land ? { land } : {}), ...REALM_FX[of] };
  }
  cache.set(abil, fx);
  return fx;
}

/** Basic attacks that fly. */
const AUTO_ARROW: BoltStyle = { head: 'arrow', ramp: 'leaf', size: 1.25, streak: [2.4, 0.15], lob: 0.02 };
const AUTO_SPARK: BoltStyle = { head: 'prism', ramp: 'arcane', size: 0.15, spin: 3, streak: [1.5, 0.18], halo: 0.45, lob: 0.03 };

export function boltFor(abil: string | null, attacker: string | null): BoltStyle {
  return (abil !== null ? fxFor(abil)?.bolt : undefined) ?? (attacker === 'ranger' ? AUTO_ARROW : AUTO_SPARK);
}

const breaks = new WeakMap<AbilityFx, Seq>();
const PLAIN: AbilityFx = {};
/** The interrupted magic itself, flying apart in its own colours. */
export function breakBits(fx: AbilityFx | undefined): Seq {
  const key = fx ?? PLAIN;
  let s = breaks.get(key);
  if (!s) {
    const g = fx?.cast?.gather, ramp = g?.ramp ?? 'shadow';
    s = [{ k: 'burst', shape: 'shard', n: 20, ramp, stage: [0, 3.4], glow: 1, life: [320, 640], size: [0.08, 0.17], long: 2.4, stretch: 0.08, out: [4, 10], up: [0, 2.5], drag: 4, gravity: 6 }];
    breaks.set(key, s);
  }
  return s;
}

const fades = new Map<string, Seq>();
/** A shot that ends without hitting anything: a few cooling pieces, shrinking. */
export function fadeBits(fx: AbilityFx | undefined): Seq {
  const ramp = fx?.bolt && fx.bolt.ramp !== 'leaf' ? fx.bolt.ramp : fx?.cast?.gather.ramp ?? 'wind';
  let s = fades.get(ramp);
  if (!s) { s = [{ k: 'burst', shape: 'shard', n: 6, ramp, stage: [1.4, 3.6], glow: 0.6, life: [180, 320], size: [0.05, 0.09], long: 1.8, out: [0.6, 1.8], drag: 4 }]; fades.set(ramp, s); }
  return s;
}
