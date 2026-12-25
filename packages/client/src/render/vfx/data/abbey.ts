import { ABBEY_ABILITIES, type EnemyAbilityDef } from '@frontier/shared';
import type { RampName } from '../core/ramps.ts';
import type { BurstLayer, Seq } from '../core/stage.ts';
import type { AbilityFx, CastFx } from './types.ts';

/**
 * Effects of the Drowned Abbey. Everything there is water, ink, tallow or cold bell light, so an ability
 * is told by what it is made of and by its shape; the radii are read from the rules and cannot be wrong.
 */
type Stuff = 'water' | 'bone' | 'ink' | 'paper' | 'tallow' | 'stone' | 'bell' | 'wine' | 'silt';
const RAMP: Readonly<Record<Stuff, RampName>> = { water: 'brine', bone: 'bone', ink: 'obsidian', paper: 'arcane', tallow: 'wax', stone: 'dust', bell: 'grave', wine: 'blood', silt: 'mud' };
const MADE_OF: Readonly<Record<string, Stuff>> = {
  e_sodden_swing: 'water', e_cold_hands: 'water', e_low_chant: 'bell', e_drag_under: 'water', e_lurker_leap: 'water', e_ink_blot: 'ink', e_margin_note: 'paper', e_vigil: 'tallow', e_wick_spit: 'tallow', e_warden_slam: 'stone', e_warden_ring: 'stone', e_answer_bell: 'bell',
  e_belly_flop: 'water', e_tail_sweep: 'silt', e_silt_spit: 'silt', e_undertow: 'water', e_ink_rain: 'ink', e_read_name: 'paper', e_quill_cut: 'ink', e_open_throat: 'bell', e_hymn: 'bell', e_sour_note: 'bell', e_choir_note: 'bell',
  e_stave_in: 'stone', e_last_orders: 'wine', e_corked: 'wine', e_good_year: 'wine', e_crozier: 'bell', e_absolution: 'bell', e_last_rites: 'bell', e_high_water: 'water',
};
/** Things that glow, and things that are only wet or heavy. */
const SHINES: ReadonlySet<Stuff> = new Set(['paper', 'bell', 'tallow']);

const spray = (s: Stuff, n: number, r: number, o: Partial<BurstLayer> = {}): BurstLayer => {
  const ramp = RAMP[s], shines = SHINES.has(s);
  return shines
    ? { k: 'burst', shape: 'flame', n, ramp, stage: [0.3, 3.6], glow: 1, life: [380, 800], size: [0.16, 0.36], long: 1.9, tipFirst: true, from: { k: 'disc', r, y: 0.1 }, out: [0.6, 2.4], up: [1.6, 4.6], drag: 2.2, ...o }
    : { k: 'burst', shape: s === 'stone' ? 'chunk' : 'puff', n, ramp, stage: [0.2, 2.6], glow: s === 'water' ? 0.3 : 0, life: [380, 780], size: [0.1, 0.28], from: { k: 'disc', r, y: 0.1 }, out: [1.4, 4], up: [2.4, 6.4], gravity: 17, bounce: s === 'stone' ? 0.3 : 0, align: 'tumble', spin: [3, 9], ...o };
};
const shards = (s: Stuff, n: number, r: number): BurstLayer => ({ k: 'burst', shape: 'shard', n, ramp: RAMP[s], stage: [0, 2.2], glow: SHINES.has(s) ? 1 : 0.35, life: [300, 640], size: [0.04, 0.09], long: 2.4, stretch: 0.16, from: { k: 'disc', r, y: 0.1 }, out: [2, 6], up: [2.4, 6.5], gravity: 16, bounce: 0 });

function land(d: EnemyAbilityDef, s: Stuff): Seq {
  const shape = d.telegraph!.shape, ramp = RAMP[s], shake = { k: 'shake', amount: d.fx.tier === 'large' ? 0.34 : 0.2 } as const, flash = { k: 'glyph', glyph: 'star', ramp, stage: [0, 1.6], ms: 150, size: [1, 2.6], y: 0.7, ease: 'outQ', hold: 0.3, flash: true } as const;
  switch (shape.k) {
    case 'cone': {
      const half = shape.angle / 2, along: Partial<BurstLayer> = { from: { k: 'rim', r: 0.6, jitter: 0.4, y: 0.4 }, along: [shape.r, shape.r * 2.4], cone: half * 0.9, out: [0, 0.6], up: [0.6, 2.4], drag: 2.4 };
      return [
        { k: 'arc', style: 'slash', ramp, stage: [0, 2.2], ms: 300, r: [shape.r * 0.92, shape.r], width: [shape.r * 0.34, shape.r * 0.2], span: [-half, half], y: 0.9, roll: 0.1, lift: 0.4 }, { k: 'arc', at: 30, style: 'slash', ramp: SHINES.has(s) ? ramp : 'steel', stage: [0.4, 2.6], ms: 260, r: [shape.r * 0.66, shape.r * 0.74], width: [0.5, 0.2], span: [-half, half], y: 1.15, roll: 0.14 },
        { k: 'decal', style: 'blade', ramp, stage: [0.8, 2.2], ms: 480, r: [shape.r, shape.r], width: half, sweep: 0.4, hold: 0.4 }, spray(s, 14, 0.6, along), shards(s, 8, 0.6), shake,
      ];
    }
    case 'circle': return [
      flash, { k: 'decal', style: 'shock', ramp, stage: [0.2, 2.6], ms: 460, r: [shape.r * 0.3, shape.r * 1.08], width: Math.min(1.6, shape.r * 0.34), ease: 'outQ', hold: 0.25 }, { k: 'decal', style: 'scorch', ramp: s === 'water' ? 'brine' : ramp, stage: [2.6, 3.4], ms: s === 'ink' ? 5200 : 1800, r: [shape.r * 0.5, shape.r * 0.94], ease: 'outQ', grow: 0.22, hold: 0.55, alpha: s === 'ink' ? 0.9 : 0.65 },
      spray(s, Math.round(12 + shape.r * 3), shape.r * 0.55), shards(s, Math.round(10 + shape.r * 2), shape.r * 0.5), shake,
    ];
    case 'ring': return [
      { k: 'decal', style: 'shock', ramp, stage: [0.2, 2.6], ms: 560, r: [shape.inner, shape.r * 1.06], width: (shape.r - shape.inner) * 0.45, ease: 'outQ', hold: 0.25 }, spray(s, 26, 0, { from: { k: 'rim', r: (shape.r + shape.inner) / 2, jitter: (shape.r - shape.inner) * 0.4, y: 0.1 } }), { ...shards(s, 18, 0), from: { k: 'rim', r: (shape.r + shape.inner) / 2, jitter: (shape.r - shape.inner) * 0.4, y: 0.1 } }, shake,
    ];
    case 'line': return [
      { k: 'line', glyph: 'streak', axis: 'to', ramp, stage: [0, 2], ms: 360, len: [shape.len * 0.8, shape.len], width: [shape.width * 0.6, shape.width * 0.22], y: 1.05, ease: 'outQ', hold: 0.35 }, spray(s, 18, 0.4, { along: [shape.len * 0.5, shape.len * 2], cone: 0.12, out: [0, 0.6], up: [0.4, 1.8], drag: 2.4 }), shards(s, 8, 0.5), shake,
    ];
  }
}

function fxOf(d: EnemyAbilityDef): AbilityFx {
  const s = MADE_OF[d.id] ?? 'water', ramp = RAMP[s], k = d.fx.tier === 'large' ? 1.35 : d.fx.tier === 'medium' ? 1 : 0.75, shines = SHINES.has(s), out: AbilityFx = {};
  if (d.castMs > 0) {
    out.cast = {
      anchor: d.fx.cast === 'shout' ? 'head' : 'muzzle', gather: { shape: 'shard', ramp, rate: [6, 26 * k], r: 0.95 * k, size: 0.065 * k, long: 2.5, glow: shines ? 0.9 : 0.4, stage: [3, 0.5] },
      ...(shines && !d.telegraph ? { core: { shape: 'chunk', ramp, size: [0.1, 0.4 * k], orbiters: 3, orbitR: [0.5 * k, 0.34 * k], halo: 0.85 * k }, sigil: { ramp, r: 1.15 * k, points: s === 'paper' ? 4 : 5, stage: 1.6 } } : { rise: { shape: 'puff', ramp: s === 'water' ? 'brine' : 'soot', rate: [4, 18 * k], r: 0.9 * k, size: 0.17 * k, up: [0.5, 1.5], glow: 0 } }),
    } satisfies CastFx;
  }
  if (d.telegraph) out.land = land(d, s);
  else out.release = [{ k: 'glyph', glyph: 'star', ramp, stage: [0, 1.6], ms: 150, size: [0.5 * k, 1.5 * k], ease: 'outQ', hold: 0.3 }, { k: 'arc', style: 'ring', plane: 'wall', ramp, stage: [0.2, 2.2], ms: 220, r: [0.2, 0.9 * k], width: [0.24, 0.08], hold: 0.3 }];
  if (d.projectileSpeed > 0) out.bolt = { head: s === 'bell' ? 'dread' : 'prism', ramp, size: 0.26 * k, spin: s === 'paper' ? 5 : 1.4, streak: [2.2 * k, 0.36 * k], halo: 0.9 * k, lob: 0.03 };
  if (d.projectileSpeed > 0 || (d.area.k === 'single' && d.target === 'enemy')) out.impact = [{ k: 'glyph', glyph: 'star', ramp, stage: [0, 1.6], ms: 140, size: [0.6, 1.6], ease: 'outQ', hold: 0.3, flash: true }, spray(s, 9, 0.2, { from: { k: 'ball', r: 0.2 }, along: [1, 3.6], cone: 1.1, out: [0, 0.6], up: [0.8, 2.8] })];
  // The two floods: the water itself is the blow (see env/dungeon/water.ts), this is only its crest.
  if (d.id === 'e_undertow' || d.id === 'e_high_water') out.release = [{ k: 'decal', style: 'shock', ramp: 'brine', stage: [0, 2.6], ms: 900, r: [1, 13], width: 2.4, ease: 'outQ', hold: 0.3 }, spray('water', 40, 7), { k: 'shake', amount: 0.5 }];
  return out;
}
export const ABBEY_FX: Readonly<Record<string, AbilityFx>> = Object.fromEntries(ABBEY_ABILITIES.map((d) => [d.id, fxOf(d)]));
