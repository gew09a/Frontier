import { MILL_ABILITIES, type EnemyAbilityDef } from '@frontier/shared';
import type { RampName } from '../core/ramps.ts';
import type { BurstLayer, Seq } from '../core/stage.ts';
import type { AbilityFx } from './types.ts';

/** Effects of the Sunken Mill: flour, stone, fire and river. Told by what it is made of and by its shape; every size is read from the rules. */
type Stuff = 'flour' | 'stone' | 'fire' | 'river' | 'ink';
const RAMP: Readonly<Record<Stuff, RampName>> = { flour: 'bone', stone: 'dust', fire: 'fire', river: 'brine', ink: 'grave' };
const MADE_OF: Readonly<Record<string, Stuff>> = {
  e_mill_shovel: 'flour', e_mill_sweep: 'flour', e_mill_entry: 'ink', e_mill_counterweight: 'stone', e_mill_carry: 'flour', e_mill_let_go: 'river', e_mill_dust: 'fire', e_mill_dress: 'stone', e_mill_furrow: 'stone', e_mill_race: 'river',
  e_weights: 'stone', e_short_measure: 'ink', e_beam_swing: 'stone', e_found_light: 'stone', e_bill_hook: 'flour', e_drop_in: 'flour', e_loose_bags: 'flour', e_sack_row: 'flour', e_grist_pound: 'flour', e_grist_sparks: 'fire', e_grist_cough: 'flour', e_white_fire: 'fire',
  e_wheel_burst: 'river', e_wheel_spout: 'river', e_wheel_gather: 'river', e_coarse: 'stone', e_middlings: 'stone', e_unclaimed: 'ink', e_upper_stone: 'stone',
};
const LIT: ReadonlySet<Stuff> = new Set(['fire', 'ink']);

function spray(s: Stuff, n: number, r: number, o: Partial<BurstLayer> = {}): BurstLayer {
  return LIT.has(s)
    ? { k: 'burst', shape: 'flame', n, ramp: RAMP[s], stage: [0.3, 3.6], glow: 1, life: [360, 760], size: [0.16, 0.36], long: 1.9, tipFirst: true, from: { k: 'disc', r, y: 0.1 }, out: [0.6, 2.4], up: [1.6, 4.6], drag: 2.2, ...o }
    // Flour hangs in the air; stone does not.
    : { k: 'burst', shape: s === 'stone' ? 'chunk' : 'puff', n, ramp: RAMP[s], stage: [0.2, 2.6], glow: s === 'river' ? 0.3 : 0, life: s === 'flour' ? [600, 1200] : [380, 780], size: [0.1, 0.3], from: { k: 'disc', r, y: 0.1 }, out: [1.4, 4], up: s === 'flour' ? [1, 2.6] : [2.4, 6.4], ...(s === 'flour' ? { drag: 2.6 } : { gravity: 17 }), bounce: s === 'stone' ? 0.3 : 0, align: 'tumble', spin: [3, 9], ...o };
}
const flash = (ramp: RampName): Seq[number] => ({ k: 'glyph', glyph: 'star', ramp, stage: [0, 1.6], ms: 150, size: [1, 2.6], y: 0.7, ease: 'outQ', hold: 0.3, flash: true });

function land(d: EnemyAbilityDef, s: Stuff): Seq {
  const shape = d.telegraph!.shape, ramp = RAMP[s], shake = { k: 'shake', amount: d.fx.tier === 'large' ? 0.34 : 0.2 } as const;
  switch (shape.k) {
    case 'cone': {
      const half = shape.angle / 2;
      return [{ k: 'arc', style: 'slash', ramp, stage: [0, 2.2], ms: 300, r: [shape.r * 0.92, shape.r], width: [shape.r * 0.34, shape.r * 0.2], span: [-half, half], y: 0.9, roll: 0.1, lift: 0.4 }, { k: 'decal', style: 'blade', ramp, stage: [0.8, 2.2], ms: 480, r: [shape.r, shape.r], width: half, sweep: 0.4, hold: 0.4 },
        spray(s, 16, 0.6, { from: { k: 'rim', r: 0.6, jitter: 0.4, y: 0.4 }, along: [shape.r, shape.r * 2.4], cone: half * 0.9, out: [0, 0.6], up: [0.6, 2.4], drag: 2.4 }), shake];
    }
    case 'circle': return [flash(ramp), { k: 'decal', style: 'shock', ramp, stage: [0.2, 2.6], ms: 460, r: [shape.r * 0.3, shape.r * 1.08], width: Math.min(1.6, shape.r * 0.34), ease: 'outQ', hold: 0.25 }, { k: 'decal', style: 'scorch', ramp, stage: [2.6, 3.4], ms: 1800, r: [shape.r * 0.5, shape.r * 0.94], ease: 'outQ', grow: 0.22, hold: 0.55, alpha: 0.65 }, spray(s, Math.min(34, Math.round(12 + shape.r * 3)), shape.r * 0.6), shake];
    case 'ring': return [{ k: 'decal', style: 'shock', ramp, stage: [0.2, 2.6], ms: 560, r: [shape.inner, shape.r * 1.06], width: (shape.r - shape.inner) * 0.45, ease: 'outQ', hold: 0.25 }, spray(s, 34, 0, { from: { k: 'rim', r: (shape.r + shape.inner) / 2, jitter: (shape.r - shape.inner) * 0.4, y: 0.1 } }), shake];
    case 'line': return [{ k: 'line', glyph: 'streak', axis: 'to', ramp, stage: [0, 2], ms: 360, len: [shape.len * 0.8, shape.len], width: [shape.width * 0.6, shape.width * 0.22], y: 1.05, ease: 'outQ', hold: 0.35 }, spray(s, 18, 0.4, { along: [shape.len * 0.5, shape.len * 2], cone: 0.12, out: [0, 0.6], up: [0.4, 1.8], drag: 2.4 }), shake];
  }
}

function fxOf(d: EnemyAbilityDef): AbilityFx {
  const s = MADE_OF[d.id] ?? 'flour', ramp = RAMP[s], k = d.fx.tier === 'large' ? 1.35 : d.fx.tier === 'medium' ? 1 : 0.75, lit = LIT.has(s), out: AbilityFx = {};
  if (d.castMs > 0) out.cast = {
    anchor: d.fx.cast === 'shout' ? 'head' : 'muzzle', gather: { shape: 'shard', ramp, rate: [6, 26 * k], r: 0.95 * k, size: 0.065 * k, long: 2.5, glow: lit ? 0.9 : 0.3, stage: [3, 0.5] },
    ...(lit && !d.telegraph ? { core: { shape: 'chunk', ramp, size: [0.1, 0.4 * k], orbiters: 3, orbitR: [0.5 * k, 0.34 * k], halo: 0.85 * k }, sigil: { ramp, r: 1.15 * k, points: 4, stage: 1.6 } } : { rise: { shape: 'puff', ramp, rate: [4, 18 * k], r: 0.9 * k, size: 0.17 * k, up: [0.5, 1.5], glow: 0 } }),
  };
  if (d.telegraph) out.land = land(d, s);
  else out.release = [{ k: 'glyph', glyph: 'star', ramp, stage: [0, 1.6], ms: 150, size: [0.5 * k, 1.5 * k], ease: 'outQ', hold: 0.3 }];
  if (d.projectileSpeed > 0) {
    out.bolt = { head: 'dread', ramp, size: 0.26 * k, spin: 1.4, streak: [2.2 * k, 0.36 * k], halo: 0.9 * k, lob: 0.03 };
    out.impact = [{ ...flash(ramp), size: [0.6, 1.6] } as Seq[number], spray(s, 9, 0.2, { from: { k: 'ball', r: 0.2 }, along: [1, 3.6], cone: 1.1, out: [0, 0.6], up: [0.8, 2.8] })];
  }
  // The whole floor at once: a ring of it runs out from him, and what hung in the air goes up behind.
  if (d.id === 'e_white_fire') out.release = [{ k: 'decal', style: 'shock', ramp: 'fire', stage: [0, 2.6], ms: 800, r: [1, 15], width: 3, ease: 'outQ', hold: 0.3 }, spray('fire', 60, 11), spray('flour', 24, 10), { k: 'shake', amount: 0.55 }];
  return out;
}
export const MILL_FX: Readonly<Record<string, AbilityFx>> = Object.fromEntries(MILL_ABILITIES.map((d) => [d.id, fxOf(d)]));
