import type { AbilityFx } from '../types.ts';
import { drops } from '../vale.ts';
import { cut, footing, loosed, rising, rubble, shock, shout, sparks, star } from './kit.ts';

/** Ranger, what comes after the first lessons. Thin fast lines; knives leave thinner ones; the hound leaves teeth. */
export const RANGER_FX: Readonly<Record<string, AbilityFx>> = {
  pinning_shot: {
    release: loosed('wind'),
    bolt: { head: 'arrow', ramp: 'leaf', size: 1.6, streak: [3.6, 0.24], lob: -0.02 },
    impact: [star('brass', 0.8, 1.9, 140), sparks('steel', 8, { along: [2, 7], up: [1, 4] }), rubble('dust', 5, { size: [0.05, 0.1] })],
    impactGround: [shock('haze', 0.2, 1.3, 320, { width: 0.5 })],
  },
  rattling_shot: {
    release: loosed('brass'),
    bolt: { head: 'arrow', ramp: 'brass', size: 1.3, spin: 5, streak: [6, 0.16], halo: 0.3, rings: { every: 3, seq: [{ k: 'arc', style: 'ring', plane: 'wall', ramp: 'brass', stage: [0.4, 2.4], ms: 200, r: [0.1, 0.45], width: [0.1, 0.04], hold: 0.2 }] } },
    impact: [star('brass', 0.7, 1.8, 130), { k: 'arc', at: 30, style: 'ring', plane: 'wall', ramp: 'brass', stage: [0.4, 2.4], ms: 240, r: [0.5, 1.3], width: [0.18, 0.04], hold: 0.2 }, { k: 'arc', at: 90, style: 'ring', plane: 'wall', ramp: 'wind', stage: [0.8, 2.6], ms: 240, r: [0.5, 1.6], width: [0.12, 0.03], hold: 0.2 }],
  },
  mark_prey: {
    release: [{ k: 'arc', style: 'ring', plane: 'wall', ramp: 'rage', stage: [0.2, 1.8], ms: 260, r: [0.2, 0.7], width: [0.16, 0.05], hold: 0.3 }],
  },
  jaw_trap: {
    ground: [footing(5), { k: 'burst', shape: 'shard', n: 7, ramp: 'steel', stage: [0, 2], glow: 0.8, life: [200, 380], size: [0.04, 0.07], long: 2, stretch: 0.2, from: { k: 'point' }, out: [1.6, 4], up: [1.5, 3.5], gravity: 16 }],
    impact: [star('steel', 1.2, 2.6, 170), sparks('steel', 14, { up: [2, 6] }), drops(14, { up: [1, 5] }), { k: 'shake', amount: 0.2 }],
  },
  field_dressing: {
    ground: [{ k: 'decal', style: 'bless', ramp: 'nature', stage: [0.4, 1.4], ms: 600, r: [0.3, 1.2], width: 0.07, ease: 'outQ', hold: 0.45 }, rising('shard', 'nature', 10, { flat: 0.2, long: 1.7, up: [0.8, 2], glow: 0.4 })],
  },
  smoke_pot: {
    release: [star('nature', 0.4, 1.2, 120)],
    ground: [
      { k: 'burst', shape: 'puff', n: 26, ramp: 'soot', stage: [0.2, 2.8], life: [900, 1700], size: [0.6, 1.3], curve: 'puff', from: { k: 'disc', r: 0.8, y: 0.3 }, out: [1.4, 4], up: [0.4, 2], drag: 2.4, align: 'tumble', spin: [0.4, 1.4], over: 220 },
      { k: 'burst', shape: 'puff', n: 10, ramp: 'nature', stage: [1, 3], life: [600, 1100], size: [0.3, 0.6], curve: 'puff', from: { k: 'disc', r: 0.6, y: 0.4 }, out: [1, 3], up: [0.6, 2], drag: 2.4, align: 'tumble', spin: [0.4, 1.4] },
      shock('haze', 0.4, 3.4, 420),
    ],
  },

  // ── Deadeye ──
  last_word: {
    release: [star('blood', 0.5, 1.5, 120), ...loosed('wind', 1.3)],
    bolt: { head: 'arrow', ramp: 'blood', size: 1.6, streak: [6.4, 0.3], halo: 0.4, lob: 0.01 },
    impact: [star('blood', 1.2, 2.8, 170), { k: 'line', glyph: 'streak', axis: 'back', ramp: 'blood', stage: [0, 1.8], ms: 190, len: [1.2, 3], width: [0.5, 0.15], hold: 0.1 }, drops(18), sparks('brass', 8), { k: 'shake', amount: 0.18 }],
  },
  held_breath: {
    release: [
      // Everything narrows to a point.
      { k: 'arc', style: 'ring', plane: 'wall', ramp: 'brass', stage: [2.2, 0.2], ms: 420, r: [1.7, 0.18], width: [0.05, 0.09], slide: [0.6, 0.9], ease: 'in', hold: 0.8 },
      { k: 'glyph', at: 380, glyph: 'glint', ramp: 'brass', ms: 260, size: [0.6, 2], hold: 0.4 },
    ],
  },
  through: {
    cast: {
      anchor: 'muzzle',
      gather: { shape: 'shard', ramp: 'brass', rate: [10, 44], r: 1.6, size: 0.06, long: 5, glow: 1, stage: [2.4, 0] },
      core: { shape: 'shard', ramp: 'brass', size: [0.06, 0.26], orbiters: 3, orbitR: [0.5, 0.24], halo: 0.9 },
      focus: { ramp: 'brass', r: [2.1, 0.24] },
    },
    ground: [footing(14, 1.8), shock('haze', 0.4, 3, 420)],
    // The whole line at once. 30 m, as far as it goes.
    swing: [
      star('brass', 1, 3, 170),
      { k: 'line', glyph: 'streak', axis: 'along', ramp: 'brass', stage: [0, 1.8], ms: 320, len: [26, 30], width: [1.5, 0.3], hold: 0.12, add: 0.5 },
      { k: 'line', at: 30, glyph: 'streak', axis: 'along', ramp: 'wind', stage: [0.6, 2.6], ms: 460, len: [28, 30], width: [2.6, 1.6], hold: 0.1, alpha: 0.5 },
      { k: 'burst', shape: 'arrow', n: 1, ramp: 'leaf', stage: [0.2, 0.2], life: [230, 240], size: [2.4, 2.4], curve: 'hold', along: [125, 125], cone: 0.001 },
      { k: 'arc', style: 'ring', plane: 'wall', ramp: 'brass', stage: [0, 2], ms: 300, r: [0.2, 1.7], width: [0.4, 0.08], hold: 0.25 },
      { k: 'arc', at: 50, style: 'ring', plane: 'wall', ramp: 'wind', stage: [0.4, 2.4], ms: 320, r: [0.2, 1.4], width: [0.3, 0.06], slide: [6, 9], hold: 0.25 },
      { k: 'arc', at: 90, style: 'ring', plane: 'wall', ramp: 'wind', stage: [0.6, 2.6], ms: 320, r: [0.2, 1.1], width: [0.24, 0.05], slide: [13, 17], hold: 0.25 },
      { k: 'shake', amount: 0.42 },
    ],
    impact: [star('brass', 1.7, 3.8, 210), { k: 'line', glyph: 'streak', axis: 'back', ramp: 'brass', stage: [0, 1.6], ms: 200, len: [1.6, 4], width: [0.8, 0.25], hold: 0.1 }, sparks('brass', 18, { along: [10, 22], cone: 0.45 }), drops(12), { k: 'shake', amount: 0.14 }],
  },

  // ── Briarfoot ──
  long_knife: {
    swing: [cut('steel', 0.7, -1.3, { r: [1.15, 1.3], width: [0.42, 0.16], ms: 180 })],
    impact: [star('steel', 0.7, 1.7, 120), drops(8), sparks('steel', 5)],
  },
  flense: {
    swing: [cut('steel', 1, -1.4, { r: [1.25, 1.4], width: [0.36, 0.12], ms: 170 }), cut('nature', 0.9, -1.3, { at: 16, r: [1.05, 1.2], width: [0.2, 0.08], ms: 190 })],
    impact: [star('nature', 0.8, 1.9, 120), drops(9), sparks('steel', 5)],
  },
  thornbed: {
    release: [star('nature', 0.5, 1.4, 130), { k: 'burst', shape: 'shard', n: 10, ramp: 'nature', stage: [0.4, 2.8], life: [300, 520], size: [0.05, 0.09], long: 2.2, along: [6, 12], cone: 0.5, up: [2, 4], gravity: 16, align: 'tumble', spin: [6, 14] }],
    impact: [{ k: 'burst', shape: 'shard', n: 5, ramp: 'nature', stage: [0.4, 2.8], glow: 0.2, life: [260, 460], size: [0.05, 0.1], long: 2.6, out: [1.2, 3], up: [0.6, 2], gravity: 12, align: 'tumble', spin: [6, 14] }, drops(3)],
  },
  knife_dance: {
    ground: [footing(8, 1.3)],
    // Three rounds, each the other way (see `n` in vfx/index.ts), at the 6 m it reaches.
    swing: [
      { k: 'arc', style: 'slash', ramp: 'steel', stage: [0, 1.8], ms: 300, r: [5.6, 6], width: [1.5, 0.8], span: [-3.05, 3.1], y: -0.1, roll: 0.07, lift: 0.1 },
      { k: 'arc', at: 20, style: 'slash', ramp: 'nature', stage: [0, 2.2], ms: 280, r: [3.6, 4], width: [0.6, 0.25], span: [-3.0, 3.05], y: 0.15, roll: 0.12 },
      shock('wind', 2.4, 6, 320, { ease: 'out', width: 0.6 }),
    ],
    impact: [star('steel', 0.8, 1.9, 120), drops(8), sparks('steel', 6)],
  },

  // ── Packbond ──
  call_hound: {
    cast: { anchor: 'head', gather: { shape: 'shard', ramp: 'wind', rate: [3, 12], r: 0.7, size: 0.04, long: 2.4, glow: 0.4, stage: [2, 0.4] } },
    release: shout('wind', 0.9),
  },
  sic_em: {
    release: shout('brass', 0.8),
    impact: [
      star('blood', 1.1, 2.5, 160),
      // Two rows of teeth closing.
      { k: 'arc', style: 'slash', plane: 'wall', ramp: 'bone', stage: [0, 1.6], ms: 200, r: [0.95, 0.6], width: [0.34, 0.2], span: [-1.1, 1.1], roll: 1.57, y: 0.2, hold: 0.4 },
      { k: 'arc', style: 'slash', plane: 'wall', ramp: 'bone', stage: [0, 1.6], ms: 200, r: [0.95, 0.6], width: [0.34, 0.2], span: [2.04, 4.24], roll: 1.57, y: -0.2, hold: 0.4 },
      drops(18), { k: 'shake', amount: 0.14 },
    ],
  },
  worry_heels: {
    release: shout('brass', 0.7),
  },
  both_of_us: {
    release: shout('nature', 1.2),
    ground: [shock('nature', 0.4, 2.8, 460, { width: 0.7 }), rising('flame', 'nature', 14, { up: [1.6, 3.6] })],
  },
  old_pack: {
    release: [...shout('grave', 1.7), { k: 'shake', amount: 0.14 }],
    ground: [
      { k: 'burst', shape: 'puff', n: 24, ramp: 'grave', stage: [0.6, 3.2], glow: 0.5, life: [800, 1400], size: [0.4, 0.9], curve: 'puff', from: { k: 'rim', r: 1.8, jitter: 0.5, y: 0.2 }, out: [0.2, 1], up: [0.4, 1.4], drag: 1.6, align: 'tumble', spin: [0.3, 1.2], over: 260 },
      shock('grave', 3.6, 0.6, 420, { ease: 'in', width: 0.8 }),
    ],
  },
};
