import type { AbilityFx } from '../types.ts';
import { channel, drawIn, rising, shaft, shock, sparks, star } from './kit.ts';

/** Mage, what comes after the first lessons. Fire breathes, frost stands still, arcane collapses, the hearth glows. */
export const MAGE_FX: Readonly<Record<string, AbilityFx>> = {
  hush: {
    release: [
      star('arcane', 0.4, 1.2, 120),
      // The breath goes out of it: rings that close instead of open.
      { k: 'arc', style: 'ring', plane: 'wall', ramp: 'arcane', stage: [2.2, 0.4], ms: 260, r: [1.1, 0.25], width: [0.08, 0.2], slide: [0.05, 0.95], toTarget: true, hold: 0.6 },
    ],
    impact: [
      { k: 'glyph', glyph: 'ring', ramp: 'arcane', stage: [1.6, 0.2], ms: 200, size: [5, 1], ease: 'in', hold: 1 },
      { k: 'arc', at: 160, style: 'ring', plane: 'wall', ramp: 'arcane', stage: [0, 2], ms: 260, r: [0.5, 1.7], width: [0.42, 0.07], hold: 0.2 },
      sparks('arcane', 14, { at: 160, gravity: 0, drag: 5 }),
    ],
  },
  rime_lance: {
    cast: channel('frost', 'shard', 1, 6),
    release: [star('frost', 0.5, 1.5, 130), sparks('frost', 8, { along: [4, 9], gravity: 6, cone: 0.6 })],
    bolt: {
      head: 'prism', ramp: 'frost', size: 0.34, spin: 0.7, streak: [3.4, 0.42], halo: 0.9, lob: 0.01,
      trail: { every: 0.5, spec: { shape: 'crystal', n: 1, ramp: 'frost', stage: [0.4, 2], glow: 0.3, life: [300, 520], size: [0.06, 0.12], long: 2, from: { k: 'ball', r: 0.12 }, out: [0.2, 0.8], gravity: 5, align: 'tumble', spin: [4, 9] } },
    },
    impact: [
      star('frost', 1, 2.4, 150), sparks('frost', 12, { glow: 0.5, gravity: 14, bounce: 0.25 }),
      { k: 'burst', shape: 'crystal', n: 8, ramp: 'frost', stage: [0.2, 1.6], glow: 0.2, life: [360, 560], size: [0.14, 0.24], long: 2.8, curve: 'spike', out: [0.8, 1.6], drag: 8 },
      { k: 'shake', amount: 0.14 },
    ],
    impactGround: [{ k: 'decal', style: 'ice', ramp: 'frost', stage: [0.8, 1.6], ms: 1500, r: [0.4, 1.4], ease: 'out', grow: 0.3, hold: 0.55 }],
  },
  ember_brand: {
    release: [star('fire', 0.4, 1.1, 120), { k: 'line', glyph: 'streak', axis: 'to', ramp: 'fire', stage: [0, 1.8], ms: 170, len: [0.4, 1], toTarget: true, width: [0.3, 0.08], hold: 0.1, add: 0.6 }],
    impact: [star('fire', 1.1, 2.5, 160), { k: 'burst', shape: 'flame', n: 14, ramp: 'fire', stage: [0.2, 3.4], glow: 1, life: [320, 620], size: [0.13, 0.28], long: 1.8, tipFirst: true, out: [0.4, 1.6], up: [1.4, 3.4], drag: 2 }, sparks('ember', 6)],
  },
  glass_ward: {
    release: [{ k: 'glyph', glyph: 'glint', ramp: 'arcane', ms: 220, size: [1, 2.4], hold: 0.4 }],
    ground: [shock('arcane', 0.3, 1.8, 360, { width: 0.4 }), drawIn('shard', 'arcane', 16, 1.9, 220)],
  },
  clear_mind: {
    release: [{ k: 'arc', style: 'ring', plane: 'flat', ramp: 'arcane', stage: [0.4, 2.4], ms: 620, r: [0.9, 0.35], width: [0.07, 0.03], y: 0.5, hold: 0.6 }],
    ground: [{ k: 'decal', style: 'sigil', ramp: 'arcane', stage: [0.6, 1.6], ms: 900, r: [0.6, 1.3], width: 6, ease: 'outQ', hold: 0.5, alpha: 0.85 }, rising('shard', 'arcane', 12, { up: [0.6, 1.6], size: [0.05, 0.09], life: [600, 1000] })],
  },
  hoarfrost: {
    release: [star('frost', 0.7, 2, 150), { k: 'line', glyph: 'shaft', axis: 'up', ramp: 'frost', stage: [0.4, 2], ms: 320, len: [1.6, 5], width: [0.7, 0.2], alpha: 0.6, add: 0.5, hold: 0.1 }],
    impact: [{ k: 'burst', shape: 'shard', n: 6, ramp: 'frost', stage: [0, 2], glow: 0.5, life: [260, 460], size: [0.05, 0.1], long: 1.8, out: [1.4, 3.4], up: [0.6, 2], gravity: 12, bounce: 0.2, align: 'tumble', spin: [6, 14] }],
  },
  lull: {
    cast: channel('arcane', 'puff', 0.85, 5, 'puff'),
    release: [{ k: 'arc', style: 'ring', plane: 'wall', ramp: 'arcane', stage: [0.6, 2], ms: 480, r: [0.2, 0.7], width: [0.12, 0.08], slide: [0.05, 0.95], toTarget: true, hold: 0.7 }, { k: 'arc', at: 120, style: 'ring', plane: 'wall', ramp: 'holy', stage: [0.8, 2.4], ms: 480, r: [0.15, 0.5], width: [0.1, 0.06], slide: [0.05, 0.95], toTarget: true, hold: 0.7 }],
    impact: [{ k: 'burst', shape: 'puff', n: 9, ramp: 'arcane', stage: [0.4, 2.2], glow: 0.5, life: [600, 1000], size: [0.12, 0.26], curve: 'puff', from: { k: 'ball', r: 0.4 }, out: [0.2, 0.7], up: [0.4, 1.2], drag: 1.5 }],
  },

  // ── Cinderwright ──
  flashfire: {
    // As deep and as wide as it burns: 9 m, 76 degrees.
    swing: [
      { k: 'decal', style: 'blade', ramp: 'fire', stage: [0, 1.6], ms: 620, r: [9, 9], width: Math.PI * 0.21, sweep: 0.35, hold: 0.35 },
      { k: 'burst', shape: 'flame', n: 40, ramp: 'fire', stage: [0, 3.6], glow: 1, life: [300, 620], size: [0.3, 0.7], long: 1.7, from: { k: 'ball', r: 0.2 }, along: [9, 24], cone: 0.62, up: [-0.4, 1.6], drag: 2.6, over: 130 },
      { k: 'burst', shape: 'shard', n: 22, ramp: 'ember', stage: [0, 3], glow: 1, life: [420, 760], size: [0.05, 0.1], long: 2, stretch: 0.3, along: [10, 22], cone: 0.6, up: [0, 3], gravity: 9, drag: 1.4, over: 140 },
      { k: 'burst', at: 160, shape: 'puff', n: 10, ramp: 'soot', stage: [1.4, 3.8], life: [520, 900], size: [0.4, 0.8], curve: 'puff', along: [5, 11], cone: 0.6, up: [0.8, 2], drag: 2.4, align: 'tumble', spin: [0.6, 2] },
      { k: 'shake', amount: 0.2 },
    ],
    impact: [star('fire', 1, 2.2, 150), { k: 'burst', shape: 'flame', n: 8, ramp: 'fire', stage: [0.2, 3.4], glow: 1, life: [280, 520], size: [0.2, 0.4], long: 1.6, tipFirst: true, along: [2, 5], cone: 0.8, up: [1, 3.4], drag: 3 }],
  },
  stoke: {
    release: [star('fire', 0.6, 2, 180), { k: 'shake', amount: 0.08 }],
    ground: [shock('fire', 1.9, 0.4, 260, { ease: 'in', width: 0.5 }), { k: 'burst', at: 160, shape: 'flame', n: 22, ramp: 'fire', stage: [0, 3.4], glow: 1, life: [320, 620], size: [0.16, 0.34], long: 2, tipFirst: true, from: { k: 'rim', r: 0.6, jitter: 0.3 }, out: [0.2, 0.8], up: [2.6, 5.4], drag: 1.6, follow: true }],
  },
  pyre: {
    release: [star('fire', 0.9, 2.8, 180), { k: 'line', glyph: 'shaft', axis: 'up', ramp: 'fire', stage: [0.4, 2.4], ms: 420, len: [2, 7], width: [1, 0.3], alpha: 0.6, add: 0.5, hold: 0.1 }],
    impact: [{ k: 'burst', shape: 'flame', n: 5, ramp: 'fire', stage: [0.2, 3.4], glow: 1, life: [260, 480], size: [0.16, 0.32], long: 1.7, tipFirst: true, out: [0.4, 1.4], up: [1.2, 3], drag: 2 }],
  },

  // ── Starless ──
  splinters: {
    release: [star('arcane', 0.5, 1.5, 130)],
    bolt: { head: 'prism', ramp: 'arcane', size: 0.26, spin: 4, streak: [3.4, 0.34], halo: 0.95, lob: 0.05 },
    impact: [star('arcane', 0.8, 2, 120), sparks('arcane', 9, { gravity: 4, drag: 4, size: [0.07, 0.13] })],
  },
  stillness: {
    release: [star('frost', 0.6, 1.7, 140), { k: 'line', glyph: 'streak', axis: 'to', ramp: 'frost', stage: [0, 1.4], ms: 220, len: [0.4, 1], toTarget: true, width: [0.5, 0.12], hold: 0.15, add: 0.5 }],
    impact: [star('frost', 1.4, 3.2, 200), { k: 'burst', shape: 'shard', n: 20, ramp: 'frost', stage: [2, 0], glow: 0.7, life: [130, 170], size: [0.08, 0.15], long: 2.4, curve: 'hold', orbit: { r: [2.2, 0.4], h: [-0.8, 0.9], turns: [0.1, 0.25], ease: 'in' } }, { k: 'shake', amount: 0.2 }],
    impactGround: [{ k: 'decal', style: 'ice', ramp: 'frost', stage: [0.4, 1.4], ms: 4000, r: [0.4, 1.9], ease: 'out', grow: 0.08, hold: 0.86 }],
  },
  hollow_star: {
    release: [star('arcane', 0.9, 2.8, 190), { k: 'line', glyph: 'streak', axis: 'to', ramp: 'arcane', stage: [0.4, 2.4], ms: 320, len: [0.3, 1], toTarget: true, width: [0.5, 0.1], hold: 0.15, add: 0.5 }],
    // Pulled off whoever stands under it, towards the hole.
    impact: [{ k: 'burst', shape: 'shard', n: 6, ramp: 'arcane', stage: [0.4, 2.6], glow: 1, life: [240, 400], size: [0.05, 0.1], long: 2.8, stretch: 0.2, up: [4, 8], out: [0.2, 0.8], drag: 1 }],
  },

  // ── Hearthkeeper: the same gold as Arcane Mend, warmer and lower ──
  banked_embers: {
    release: [star('holy', 0.4, 1.1, 130), { k: 'line', glyph: 'streak', axis: 'to', ramp: 'holy', stage: [0.6, 1.8], ms: 240, len: [0.3, 1], toTarget: true, width: [0.24, 0.08], hold: 0.1, add: 0.6 }],
  },
  hearthward: {
    release: [star('gold', 0.5, 1.5, 150), { k: 'line', glyph: 'streak', axis: 'to', ramp: 'gold', stage: [0, 1.4], ms: 220, len: [0.3, 1], toTarget: true, width: [0.36, 0.1], hold: 0.1, add: 0.6 }],
  },
  gather_round: {
    cast: { ...channel('holy', 'flame', 1.15, 5, 'flame'), rise: { shape: 'shard', ramp: 'holy', rate: [4, 14], r: 1.2, size: 0.06, up: [1, 2], glow: 1 } },
    release: [star('holy', 0.8, 2.2, 180), shaft('holy', 1.2)],
    ground: [{ k: 'decal', style: 'bless', ramp: 'holy', stage: [0, 1], ms: 800, r: [0.6, 3.2], width: 0.05, ease: 'outQ', hold: 0.45 }],
  },
  last_lantern: {
    release: [star('gold', 0.9, 2.6, 200)],
    ground: [{ k: 'decal', style: 'bless', ramp: 'gold', stage: [0, 1], ms: 900, r: [0.6, 9], width: 0.03, ease: 'outQ', hold: 0.5 }, shaft('gold', 1.6, 600)],
  },
};
