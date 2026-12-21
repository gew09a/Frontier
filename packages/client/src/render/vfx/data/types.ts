import type { AnchorName } from '../../../contracts.ts';
import type { BurstSpec, Range } from '../core/particles.ts';
import type { RampName } from '../core/ramps.ts';
import type { ShapeName } from '../core/shapes.ts';
import type { Seq } from '../core/stage.ts';

/** Continuous build-up while a cast bar runs. Pairs of numbers are values at the start and end of the cast. */
export interface CastFx {
  anchor: AnchorName;
  /** Solids drawn into the focus: per second, starting radius, thickness. */
  gather: { shape: ShapeName; ramp: RampName; rate: Range; r: number; size: number; long: number; glow: number; stage: Range };
  /** What is being made: a lump that grows, with splinters circling it. */
  core?: { shape: ShapeName; ramp: RampName; size: Range; orbiters: number; orbitR: Range; halo: number };
  /** Circle under the caster's feet. */
  sigil?: { ramp: RampName; r: number; points: number; /** Tone of the lines; the closing ring is one step hotter. */ stage: number };
  /** Rising from the ground around the caster: pebbles for a slam, motes for a prayer. */
  rise?: { shape: ShapeName; ramp: RampName; rate: Range; r: number; size: number; up: Range; glow: number };
  /** A reticle that closes on the focus as the cast completes. */
  focus?: { ramp: RampName; r: Range };
}

export interface BoltStyle {
  /** Solids that make up the head. `spin` is turns per second about the flight axis. */
  head: 'fire' | 'arrow' | 'prism' | 'dread' | 'boulder';
  ramp: RampName;
  size: number;
  spin?: number;
  /** Ribbon behind it: metres long, metres wide. */
  streak: Range;
  halo?: number;
  /** Bits left behind, per metre flown. */
  trail?: { every: number; spec: BurstSpec };
  /** Rings left hanging in the air every so many metres. */
  rings?: { every: number; seq: Seq };
  /** Height of the lob as a share of the distance. */
  lob?: number;
  /** Plays at the target this long before arrival: things that collapse before they burst. */
  before?: { ms: number; seq: Seq };
}

export interface AbilityFx {
  cast?: CastFx;
  /** The moment the ability goes off: same frame as the key for my own instants. At the muzzle. */
  release?: Seq;
  /** Same moment, at the feet. */
  ground?: Seq;
  /** Weapon trail, just before contact. At the chest, facing the blow. */
  swing?: Seq;
  /** Contact frame, at the attacker. */
  contact?: Seq;
  bolt?: BoltStyle;
  /** On the victim's chest, along the blow. Replaces the school's default. */
  impact?: Seq;
  /** On the ground under the victim. */
  impactGround?: Seq;
  /** When a telegraph ends, at its centre. Scaled so 1 unit = the radius where the spec says `unit`. */
  land?: Seq;
}
