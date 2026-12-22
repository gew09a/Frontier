import type { BurstLayer, Layer, Seq } from '../../core/stage.ts';
import type { RampName } from '../../core/ramps.ts';
import type { ShapeName } from '../../core/shapes.ts';
import type { CastFx } from '../types.ts';

/** Phrases the recipes for the later abilities are made of. Same grammar as data/player.ts, said shorter. */

export const DEG = Math.PI / 180;

/** Dust kicked up where somebody braces for a blow. */
export const footing = (n = 5, k = 1): BurstLayer => ({ k: 'burst', shape: 'puff', n, ramp: 'haze', stage: [0.6, 2.6], life: [260, 460], size: [0.14 * k, 0.28 * k], curve: 'puff', from: { k: 'rim', r: 0.4 * k, jitter: 0.4 }, out: [1 * k, 2.4 * k], up: [0.3, 0.8], drag: 4, align: 'tumble', spin: [1, 3] });
/** The contact frame. */
export const star = (ramp: RampName, a: number, b: number, ms = 160, o: Partial<Extract<Layer, { k: 'glyph' }>> = {}): Layer => ({ k: 'glyph', glyph: 'star', ramp, stage: [0, 1.5], ms, size: [a, b], ease: 'outQ', hold: 0.28, flash: true, ...o });
/** Splinters of something hard, along the blow. */
export const sparks = (ramp: RampName, n: number, o: Partial<BurstLayer> = {}): BurstLayer => ({ k: 'burst', shape: 'shard', n, ramp, stage: [0, 2.7], glow: 1, life: [190, 400], size: [0.05, 0.1], long: 2, stretch: 0.34, along: [6, 14], cone: 0.85, up: [0.2, 3], gravity: 18, drag: 1.5, ...o });
/** Heavier bits that fall and lie. */
export const rubble = (ramp: RampName, n: number, o: Partial<BurstLayer> = {}): BurstLayer => ({ k: 'burst', shape: 'chunk', n, ramp, stage: [0.4, 1.8], life: [480, 860], size: [0.08, 0.19], along: [2, 6], cone: 1, up: [2, 5], gravity: 19, bounce: 0.32, align: 'tumble', spin: [8, 18], ...o });
/** A blade going by between me and the target. `from`, `to`: angles over the wall it is drawn on. */
export const cut = (ramp: RampName, from: number, to: number, o: Partial<Extract<Layer, { k: 'arc' }>> = {}): Layer => ({ k: 'arc', style: 'slash', plane: 'wall', ramp, stage: [0, 1.7], ms: 230, r: [1.5, 1.75], width: [0.8, 0.4], span: [from, to], slide: [0.9, 1.25], y: 0.1, hold: 0.3, ...o });
/** A ring running out over the ground. */
export const shock = (ramp: RampName, r0: number, r1: number, ms = 420, o: Partial<Extract<Layer, { k: 'decal' }>> = {}): Layer => ({ k: 'decal', style: 'shock', ramp, stage: [0, 2], ms, r: [r0, r1], width: 0.7, ease: 'outQ', hold: 0.25, ...o });
/** A sheet of light over somebody who has just been given something. */
export const shaft = (ramp: RampName, k = 1, ms = 420): Layer => ({ k: 'line', glyph: 'shaft', axis: 'up', ramp, stage: [0.5, 1.8], ms, len: [1.8 * k, 3.2 * k], width: [1.4, 0.9], alpha: 0.5, add: 0.45, hold: 0.15 });
/** Drawn in towards a body from all sides. */
export const drawIn = (shape: ShapeName, ramp: RampName, n: number, r: number, ms: number): BurstLayer => ({ k: 'burst', shape, n, ramp, stage: [2.4, 0.2], glow: 1, life: [ms * 0.85, ms], size: [0.07, 0.13], long: 2.2, curve: 'hold', orbit: { r: [r, 0.25], h: [0.2, 1.1], turns: [0.15, 0.35], ease: 'in' }, follow: true });
/** Climbing off a body for a moment. */
export const rising = (shape: ShapeName, ramp: RampName, n: number, o: Partial<BurstLayer> = {}): BurstLayer => ({ k: 'burst', shape, n, ramp, stage: [0.3, 3.4], glow: 1, life: [380, 760], size: [0.08, 0.18], long: 2, tipFirst: true, from: { k: 'body' }, out: [0.2, 0.9], up: [1.4, 3.6], drag: 1.2, over: 140, follow: true, ...o });
/** A shout: rings from the mouth. */
export const shout = (ramp: RampName, r: number): Seq => [
  { k: 'arc', style: 'ring', plane: 'wall', ramp, stage: [0.2, 2], ms: 340, r: [0.3, r], width: [0.3, 0.08], slide: [0.1, 1.2], hold: 0.35 },
  { k: 'arc', at: 80, style: 'ring', plane: 'wall', ramp, stage: [0.8, 2.6], ms: 340, r: [0.3, r * 1.3], width: [0.22, 0.05], slide: [0.1, 1.5], hold: 0.3 },
  { k: 'burst', shape: 'shard', n: 9, ramp, stage: [0, 2.4], glow: 1, life: [180, 320], size: [0.06, 0.1], long: 2.4, stretch: 0.25, along: [5, 10], cone: 0.7, drag: 5 },
];
/** A shot leaving the string. */
export const loosed = (ramp: RampName, k = 1): Seq => [
  { k: 'arc', style: 'ring', plane: 'wall', ramp, stage: [0, 2], ms: 150, r: [0.12 * k, 0.6 * k], width: [0.14, 0.05], hold: 0.3 },
  { k: 'burst', shape: 'shard', n: 5, ramp, stage: [0, 2], glow: 0.5, life: [120, 220], size: [0.03, 0.055], long: 2.6, stretch: 0.25, along: [6, 12], cone: 0.35, drag: 7 },
];
/** Build-up of a spell, by size. */
export const channel = (ramp: RampName, shape: ShapeName, k: number, points: number, core: ShapeName = 'crystal'): CastFx => ({
  anchor: 'muzzle',
  gather: { shape, ramp, rate: [9, 28 * k], r: 0.95 * k, size: 0.085 * k, long: 2.1, glow: 1, stage: [2.6, 0.2] },
  core: { shape: core, ramp, size: [0.08, 0.36 * k], orbiters: 3, orbitR: [0.5, 0.3], halo: 0.95 * k },
  sigil: { ramp, r: 1.15 * k, points, stage: 1 },
});
