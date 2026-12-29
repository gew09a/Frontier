import type { Seq } from '../../core/stage.ts';
import type { RampName } from '../../core/ramps.ts';
import type { ShapeName } from '../../core/shapes.ts';
import type { Drip } from '../auras.ts';
import { rising, shaft, shock, sparks, star } from './kit.ts';

/** What the later abilities leave on people: the moment it comes and goes, what it sheds, what hangs around them meanwhile. */

/** Glass, walls and shields: what stands round a body and swallows blows. */
const breaks = (ramp: RampName, n: number): Seq => [
  { k: 'burst', shape: 'shard', n, ramp, stage: [0, 2.8], glow: 0.7, life: [380, 720], size: [0.09, 0.2], flat: 0.25, long: 1.7, from: { k: 'rim', r: 0.85, y: 1, jitter: 0.3 }, out: [1.6, 4.4], up: [0.4, 3.4], gravity: 15, bounce: 0.25, align: 'tumble', spin: [8, 18] },
  { k: 'glyph', glyph: 'ring', ramp, stage: [0.4, 2.4], ms: 220, size: [1.8, 3], y: 1, hold: 0.15, alpha: 0.7 },
];
const lights = (ramp: RampName, r = 1.5): Seq => [{ k: 'decal', style: 'bless', ramp, stage: [0, 0.9], ms: 620, r: [0.35, r], width: 0.07, ease: 'outQ', hold: 0.45 }, shaft(ramp, 0.9, 380)];

/** `at`: played at the feet when it is put on, and when it goes. */
export const AURA_MOMENTS: Readonly<Record<string, { on?: Seq; off?: Seq }>> = {
  roused: { on: [shock('rage', 0.3, 1.6, 360, { width: 0.5 }), rising('flame', 'rage', 8)] },
  glass_ward: { off: breaks('arcane', 18) },
  hearthward: { on: lights('gold'), off: breaks('gold', 16) },
  braced: { off: breaks('brass', 12) },
  nothing_wasted: { off: breaks('holy', 6) },
  banked_embers: { on: lights('holy', 1.2) },
  stillness: { off: [{ k: 'burst', shape: 'shard', n: 26, ramp: 'frost', stage: [0, 2], glow: 0.35, life: [380, 700], size: [0.08, 0.18], long: 1.8, from: { k: 'body' }, out: [1.4, 4], up: [1, 4], gravity: 15, bounce: 0.25, align: 'tumble', spin: [8, 16] }] },
  lulled: { on: [{ k: 'decal', style: 'shock', ramp: 'arcane', stage: [0.2, 2], ms: 620, r: [2, 0.5], width: 0.7, hold: 0.5 }, star('arcane', 0.8, 2, 260, { y: 1.5, flash: false })], off: [star('arcane', 0.6, 1.6, 140, { y: 1.6, flash: false }), sparks('arcane', 6, { from: { k: 'body' }, gravity: 6 })] },
  marked: { on: [{ k: 'glyph', glyph: 'ring', ramp: 'rage', stage: [2, 0.2], ms: 260, size: [4, 1.2], y: 1.1, ease: 'in', hold: 0.9 }, star('rage', 0.6, 1.6, 160, { at: 220, y: 1.1 })] },
  jawed: { on: [shock('haze', 0.2, 1.4, 320, { width: 0.6 })] },
  smoked: { off: [{ k: 'burst', shape: 'puff', n: 8, ramp: 'soot', stage: [0.6, 3], life: [500, 900], size: [0.3, 0.6], curve: 'puff', from: { k: 'body' }, out: [0.6, 1.8], up: [0.4, 1.4], drag: 2.4, align: 'tumble', spin: [0.4, 1.4] }] },
  backdraft: { on: [rising('flame', 'fire', 10, { up: [2, 4.4] })] },
  loose_thread: { on: [{ k: 'burst', shape: 'shard', n: 12, ramp: 'arcane', stage: [2.4, 0.2], glow: 1, life: [240, 320], size: [0.06, 0.11], long: 2.4, curve: 'hold', orbit: { r: [1.7, 0.4], h: [0.3, 1.3], turns: [0.2, 0.4], ease: 'in' }, follow: true }] },
  rhythm: { on: [star('rage', 0.5, 1.5, 150, { y: 1.1, flash: false }), rising('shard', 'rage', 8)] },
  clear_line: { on: [{ k: 'glyph', glyph: 'glint', ramp: 'brass', ms: 260, size: [0.6, 2], y: 1.3, hold: 0.4 }] },
  through_the_gap: { on: [sparks('steel', 6, { from: { k: 'body' } })] },
};

const wound = (rate: number, k: number): Drip => ({ rate, spec: { shape: 'shard', n: 1, ramp: 'blood', stage: [0, 2.6], glow: 0.12, life: [420, 760], size: [0.05 * k, 0.1 * k], long: 1.9, from: { k: 'body' }, out: [0.1, 0.5], up: [-0.2, 0.6], gravity: 14, bounce: 0 } });
const lick = (rate: number, ramp: RampName, k = 1): Drip => ({ rate, spec: { shape: 'flame', n: 1, ramp, stage: [0.4, 3.4], glow: 1, life: [300, 540], size: [0.08 * k, 0.17 * k], long: 1.8, tipFirst: true, from: { k: 'body' }, out: [0.05, 0.3], up: [0.9, 2.1], drag: 0.8 } });
const mote = (rate: number, ramp: RampName, k = 1): Drip => ({ rate, spec: { shape: 'shard', n: 1, ramp, stage: [0.6, 3], glow: 1, life: [600, 1000], size: [0.04 * k, 0.07 * k], long: 1.7, curve: 'soft', from: { k: 'body' }, out: [0.05, 0.25], up: [0.5, 1.1], drag: 0.6 } });
const chill = (rate: number): Drip => ({ rate, spec: { shape: 'shard', n: 1, ramp: 'frost', stage: [0, 1.8], glow: 0.6, life: [500, 800], size: [0.035, 0.06], long: 1.6, curve: 'soft', from: { k: 'disc', r: 0.6, y: 0.2 }, up: [0.3, 0.9], drag: 0.6, align: 'tumble', spin: [2, 5] } });

export const SKILL_DRIPS: Readonly<Record<string, readonly Drip[]>> = {
  gutted: [wound(20, 1.15)], open_vein: [wound(6, 0.85)], hound_bite: [wound(9, 0.9)], through_the_gap: [wound(6, 0.85)], jawed: [wound(6, 0.9)],
  hobbled: [{ rate: 5, spec: { shape: 'shard', n: 1, ramp: 'blood', stage: [0.2, 2.6], glow: 0.1, life: [260, 460], size: [0.04, 0.08], long: 1.8, from: { k: 'disc', r: 0.28, y: 0.42 }, out: [0.1, 0.5], up: [-0.4, 0.3], gravity: 12, bounce: 0 } }],
  split_plate: [{ rate: 1.8, spec: { shape: 'chunk', n: 1, ramp: 'steel', stage: [0.4, 1.8], life: [380, 600], size: [0.04, 0.08], from: { k: 'body' }, out: [0.3, 1], up: [0, 1], gravity: 16, bounce: 0.3, align: 'tumble', spin: [8, 16] } }],
  ember_brand: [lick(15, 'fire', 1.5)], smoulder: [lick(4, 'fire', 0.8)],
  rimed: [chill(4)], chilled: [chill(3)], needled: [chill(3)],
  dragged: [{ rate: 9, spec: { shape: 'shard', n: 1, ramp: 'arcane', stage: [0.4, 2.6], glow: 1, life: [260, 420], size: [0.04, 0.07], long: 3, stretch: 0.2, from: { k: 'body' }, out: [0.05, 0.2], up: [3, 6], drag: 0.6 } }],
  lulled: [{ rate: 5, spec: { shape: 'puff', n: 1, ramp: 'arcane', stage: [0.4, 2], glow: 0.7, life: [900, 1500], size: [0.16, 0.34], curve: 'puff', from: { k: 'disc', r: 0.4, y: 1.6 }, out: [0.05, 0.2], up: [0.4, 0.7], drag: 0.4 } }],
  thorned: [{ rate: 4, spec: { shape: 'shard', n: 1, ramp: 'nature', stage: [1, 3], life: [260, 460], size: [0.04, 0.08], long: 2.4, from: { k: 'disc', r: 0.5, y: 0.15 }, out: [0.4, 1.2], up: [0.6, 1.6], gravity: 12, align: 'tumble', spin: [6, 12] } }],
  nettle_poison: [{ rate: 4, spec: { shape: 'puff', n: 1, ramp: 'nature', stage: [0.2, 3], glow: 0.3, life: [420, 700], size: [0.05, 0.1], from: { k: 'body' }, out: [0.1, 0.4], up: [0, 0.5], gravity: 11, bounce: 0, align: 'tumble' } }],
  worried: [{ rate: 6, spec: { shape: 'puff', n: 1, ramp: 'haze', stage: [0.6, 2.8], life: [260, 460], size: [0.1, 0.2], curve: 'puff', from: { k: 'disc', r: 0.6, y: 0.08 }, out: [0.3, 1.2], up: [0.2, 0.6], drag: 3, align: 'tumble', spin: [1, 3] } }],
  ringing_ears: [],

  roused: [mote(3, 'rage')],
  grit: [mote(4, 'steel')],
  red_work: [{ rate: 12, spec: { shape: 'shard', n: 1, ramp: 'blood', stage: [0, 2.6], glow: 0.4, life: [420, 760], size: [0.05, 0.1], long: 2.2, from: { k: 'body' }, out: [0.1, 0.4], up: [1, 2.4], drag: 0.8 } }],
  blood_up: [lick(12, 'rage', 1.1)], red_fist: [lick(4, 'rage', 0.7)],
  next_one: [{ rate: 8, spec: { shape: 'shard', n: 1, ramp: 'wind', stage: [0.4, 2.4], glow: 0.5, life: [340, 560], size: [0.03, 0.05], long: 10, curve: 'soft', orbit: { r: [0.7, 0.6], h: [0.12, 0.7], turns: [0.35, 0.6], ease: 'lin' }, follow: true } }],
  last_stone: [{ rate: 5, spec: { shape: 'chunk', n: 1, ramp: 'slag', stage: [0.4, 1.8], life: [500, 800], size: [0.05, 0.11], from: { k: 'disc', r: 0.9, y: 0.1 }, up: [0.8, 2], gravity: 2, align: 'tumble', spin: [2, 6] } }],

  clear_mind: [{ rate: 7, spec: { shape: 'shard', n: 1, ramp: 'arcane', stage: [0.2, 2.4], glow: 1, life: [700, 1100], size: [0.05, 0.08], long: 1.8, curve: 'soft', orbit: { r: [0.9, 0.3], h: [0.1, 2], turns: [0.4, 0.7], ease: 'lin' }, follow: true } }],
  banked_embers: [{ rate: 4, spec: { shape: 'flame', n: 1, ramp: 'holy', stage: [0.2, 2.6], glow: 1, life: [560, 900], size: [0.06, 0.12], long: 1.7, tipFirst: true, from: { k: 'body' }, out: [0.05, 0.2], up: [0.6, 1.2], drag: 0.6 } }],
  second_helping: [mote(3, 'holy')], lantern_light: [mote(2, 'gold')], wool_blanket: [mote(1.4, 'gold', 0.9)],

  field_dressing: [mote(5, 'nature', 1.1)],
  smoked: [{ rate: 16, spec: { shape: 'puff', n: 1, ramp: 'soot', stage: [0.4, 2.8], life: [700, 1200], size: [0.35, 0.8], curve: 'puff', from: { k: 'disc', r: 0.8, y: 0.4 }, out: [0.1, 0.6], up: [0.3, 1.1], drag: 1, align: 'tumble', spin: [0.3, 1.2] } }],
  knife_dance: [{ rate: 12, spec: { shape: 'shard', n: 1, ramp: 'wind', stage: [0.2, 2.2], glow: 0.7, life: [300, 480], size: [0.03, 0.05], long: 12, curve: 'soft', orbit: { r: [0.8, 0.7], h: [0.2, 1.2], turns: [0.5, 0.8], ease: 'lin' }, follow: true } }],
  both_of_us: [mote(6, 'nature', 1.2)], riled: [mote(3, 'rage')],
};

/** Hangs round whoever wears it until it is used up. `n`: as many as the aura has stacks when undefined. */
export interface Orbiter { shape: ShapeName; ramp: RampName; stage: number; glow: number; size: number; long: number; r: number; y: number; n?: number; /** Turns a second. */ turn: number }
export const ORBITERS: Readonly<Record<string, Orbiter>> = {
  stoked: { shape: 'flame', ramp: 'fire', stage: 0.5, glow: 1, size: 0.3, long: 1.7, r: 0.82, y: 1.25, turn: 0.34 },
  backdraft: { shape: 'flame', ramp: 'ember', stage: 0.6, glow: 1, size: 0.25, long: 1.8, r: 0.76, y: 0.75, n: 2, turn: -0.4 },
  loose_thread: { shape: 'shard', ramp: 'arcane', stage: 0.4, glow: 1, size: 0.2, long: 2.6, r: 0.84, y: 1.3, n: 1, turn: 0.7 },
  slipped: { shape: 'crystal', ramp: 'frost', stage: 0.4, glow: 0.6, size: 0.18, long: 2.4, r: 0.75, y: 1, n: 2, turn: 0.5 },
  held_breath: { shape: 'shard', ramp: 'brass', stage: 0.2, glow: 1, size: 0.14, long: 3.2, r: 0.7, y: 1.35, n: 3, turn: 0.22 },
  clear_line: { shape: 'shard', ramp: 'brass', stage: 0.6, glow: 1, size: 0.12, long: 3, r: 0.7, y: 1.35, n: 1, turn: 0.5 },
  rhythm: { shape: 'shard', ramp: 'rage', stage: 0.4, glow: 1, size: 0.2, long: 2, r: 0.8, y: 0.95, n: 1, turn: 0.9 },
};

/** Plates in the air: how many, how wide and high, how far out, turns a second. */
export interface Wall { n: number; w: number; h: number; r: number; turn: number; ramp: RampName; stage: number; glow: number }
export const WALLS: Readonly<Record<string, Wall>> = {
  // A six-sided glass: thin, tall, and it turns with the light.
  glass_ward: { n: 6, w: 0.74, h: 1.7, r: 0.95, turn: 0.1, ramp: 'arcane', stage: 0.7, glow: 0.75 },
  // Four walls. They stand still.
  hearthward: { n: 4, w: 1.15, h: 1.5, r: 0.98, turn: 0.03, ramp: 'gold', stage: 0.9, glow: 0.6 },
  braced: { n: 3, w: 1.0, h: 1.3, r: 0.86, turn: 0.18, ramp: 'brass', stage: 0.7, glow: 0.35 },
  nothing_wasted: { n: 3, w: 0.28, h: 0.5, r: 0.72, turn: 0.25, ramp: 'holy', stage: 0.8, glow: 0.7 },
  last_stone: { n: 5, w: 0.85, h: 1.3, r: 1.05, turn: 0.06, ramp: 'slag', stage: 0.7, glow: 0 },
};
