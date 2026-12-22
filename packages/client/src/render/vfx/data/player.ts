import type { AbilityFx } from './types.ts';
import { blast } from './enemy.ts';
import { HITS } from './hits.ts';
import { drops } from './vale.ts';

const DEG = Math.PI / 180;

/**
 * Player abilities. Timing language: anything on the caster starts in the frame of the key press;
 * `swing` and `contact` follow the server-confirmed moment the blow lands.
 */
export const PLAYER_FX: Readonly<Record<string, AbilityFx>> = {
  // ── Warrior: brass and steel, broad flat shapes, everything hits like furniture ────────────────
  savage_strike: {
    ground: [{ k: 'burst', shape: 'puff', n: 5, ramp: 'haze', stage: [0.6, 2.6], life: [260, 460], size: [0.14, 0.28], curve: 'puff', from: { k: 'rim', r: 0.4, jitter: 0.4 }, out: [1, 2.4], up: [0.3, 0.8], drag: 4, align: 'tumble', spin: [1, 3] }],
    // Stands upright between him and the target, or whoever plays him from behind would only see its edge.
    swing: [
      { k: 'arc', style: 'slash', plane: 'wall', ramp: 'steel', stage: [0, 1.6], ms: 280, r: [1.7, 2.0], width: [1.3, 0.7], span: [0.75, -2.1], slide: [1.0, 1.35], y: 0.1, hold: 0.3 },
      { k: 'arc', at: 26, style: 'slash', plane: 'wall', ramp: 'blood', stage: [0, 2.2], ms: 280, r: [1.35, 1.6], width: [0.5, 0.2], span: [0.6, -2.0], slide: [1.1, 1.45], y: 0.1, hold: 0.3 },
    ],
    impact: [
      { k: 'glyph', glyph: 'star', ramp: 'blood', stage: [0, 1.6], ms: 170, size: [1.3, 2.9], ease: 'outQ', hold: 0.28, flash: true },
      { k: 'arc', at: 30, style: 'slash', plane: 'wall', ramp: 'bone', stage: [0, 1.8], ms: 200, r: [1.1, 1.3], width: [0.34, 0.16], span: [-1.2, 1.2], roll: 1.2 },
      drops(20, { along: [3, 9], up: [0.6, 4] }),
      { k: 'burst', shape: 'shard', n: 9, ramp: 'steel', stage: [0, 2.6], glow: 1, life: [180, 340], size: [0.05, 0.09], long: 2, stretch: 0.3, along: [6, 13], cone: 0.8, gravity: 18 },
      { k: 'shake', amount: 0.2 },
    ],
  },
  shield_slam: {
    ground: [{ k: 'burst', shape: 'puff', n: 4, ramp: 'haze', stage: [0.6, 2.6], life: [260, 420], size: [0.14, 0.26], curve: 'puff', from: { k: 'rim', r: 0.4, jitter: 0.4 }, out: [1, 2.2], up: [0.3, 0.8], drag: 4, align: 'tumble', spin: [1, 3] }],
    contact: [
      // Waist height: seen from behind, a crescent any higher turns into an umbrella.
      { k: 'arc', style: 'crescent', ramp: 'brass', stage: [0, 2.2], ms: 280, r: [1.5, 4.3], width: [1.2, 0.6], span: [0, 1.75], y: -0.5, lift: 0.55, ease: 'outQ', hold: 0.35 },
      { k: 'arc', at: 40, style: 'crescent', ramp: 'steel', stage: [0.4, 2.6], ms: 260, r: [1.1, 3.3], width: [0.6, 0.25], span: [0, 1.5], y: -0.3, lift: 0.4, ease: 'outQ', hold: 0.25 },
      { k: 'decal', style: 'shock', ramp: 'haze', stage: [0, 1.6], ms: 400, r: [0.8, 3.0], width: 0.9, ease: 'outQ', hold: 0.25 },
    ],
    impact: [
      { k: 'glyph', glyph: 'star', ramp: 'brass', stage: [0, 1.4], ms: 170, size: [1.5, 3.1], ease: 'outQ', hold: 0.3, flash: true },
      { k: 'arc', at: 50, style: 'ring', plane: 'wall', ramp: 'brass', stage: [0.8, 2.4], ms: 210, r: [1.15, 1.8], width: [0.2, 0.05], hold: 0.15 },
      { k: 'burst', shape: 'shard', n: 18, ramp: 'brass', stage: [0, 2.8], glow: 1, life: [220, 460], size: [0.06, 0.12], long: 2, stretch: 0.38, along: [7, 16], cone: 0.95, up: [0.5, 4], gravity: 20, drag: 2, bounce: 0.35 },
      { k: 'burst', shape: 'chunk', n: 7, ramp: 'obsidian', stage: [0.4, 1.6], life: [520, 900], size: [0.11, 0.24], along: [3, 7], cone: 0.9, up: [2.5, 5.5], gravity: 19, bounce: 0.34, align: 'tumble', spin: [8, 18] },
      { k: 'shake', amount: 0.2 },
    ],
  },
  cleave: {
    ground: [{ k: 'burst', shape: 'puff', n: 4, ramp: 'haze', stage: [0.6, 2.6], life: [260, 420], size: [0.12, 0.24], curve: 'puff', from: { k: 'rim', r: 0.4, jitter: 0.4 }, out: [0.8, 1.8], up: [0.3, 0.8], drag: 4, align: 'tumble', spin: [1, 3] }],
    // Radius and angle are the ability's own: the blade mark is the hit area, not a decoration.
    swing: [
      { k: 'decal', style: 'blade', ramp: 'brass', stage: [0, 1.2], ms: 460, r: [4.4, 4.4], width: 85.5 * DEG, sweep: 0.42, hold: 0.4 },
      { k: 'arc', style: 'slash', ramp: 'brass', stage: [0, 1.6], ms: 330, r: [4.1, 4.4], width: [2.5, 1.7], span: [-85.5 * DEG, 85.5 * DEG], y: -0.25, roll: 0.06, lift: 0.22 },
      { k: 'arc', at: 28, style: 'slash', ramp: 'steel', stage: [0, 2], ms: 260, r: [2.5, 2.8], width: [0.7, 0.4], span: [-78 * DEG, 78 * DEG], y: 0.05, roll: 0.1 },
    ],
    contact: [
      { k: 'burst', shape: 'shard', n: 14, ramp: 'dust', stage: [0, 2.6], life: [240, 420], size: [0.05, 0.1], long: 2.2, stretch: 0.2, along: [5, 11], cone: 1.3, up: [0.4, 2], gravity: 14, drag: 3 },
      { k: 'shake', amount: 0.1 },
    ],
    impact: [
      { k: 'arc', style: 'slash', plane: 'flat', ramp: 'steel', stage: [0, 1.4], ms: 170, r: [1.2, 1.35], width: [0.34, 0.2], span: [-1.3, 1.3], roll: 0.5 },
      ...HITS.physical,
    ],
  },
  shield_bash: {
    contact: [
      { k: 'line', glyph: 'streak', axis: 'along', ramp: 'brass', stage: [0, 1.6], ms: 150, len: [0.8, 1.9], width: [0.9, 0.5], y: 0.05, hold: 0.2 },
      { k: 'shake', amount: 0.14 },
    ],
    impact: [
      { k: 'glyph', glyph: 'star', ramp: 'brass', stage: [0, 1.4], ms: 210, size: [1.5, 3.4], ease: 'outQ', hold: 0.3, flash: true },
      // Five big points thrown out flat: the same pips that then circle the stunned head.
      { k: 'burst', shape: 'shard', n: 6, ramp: 'gold', stage: [0, 1.6], glow: 1, life: [300, 420], size: [0.24, 0.32], long: 1.5, from: { k: 'point' }, out: [4.5, 7.5], drag: 6, align: 'tumble', spin: [6, 12] },
      { k: 'burst', shape: 'shard', n: 10, ramp: 'brass', stage: [0, 2.8], glow: 1, life: [180, 320], size: [0.05, 0.09], long: 2, stretch: 0.35, along: [6, 12], cone: 1.0, gravity: 16 },
    ],
  },
  taunt: {
    release: [
      // Sound rings run from the mouth to the target; the eye follows them to who is coming.
      { k: 'arc', style: 'ring', plane: 'wall', ramp: 'rage', stage: [0.2, 2], ms: 380, r: [0.35, 0.95], width: [0.26, 0.2], slide: [0.02, 0.9], toTarget: true, hold: 0.62, ease: 'out' },
      { k: 'arc', at: 70, style: 'ring', plane: 'wall', ramp: 'rage', stage: [0.6, 2.2], ms: 380, r: [0.35, 1.25], width: [0.24, 0.18], slide: [0.02, 0.92], toTarget: true, hold: 0.62, ease: 'out' },
      { k: 'arc', at: 140, style: 'ring', plane: 'wall', ramp: 'rage', stage: [1, 2.6], ms: 380, r: [0.35, 1.55], width: [0.22, 0.16], slide: [0.02, 0.94], toTarget: true, hold: 0.62, ease: 'out' },
      { k: 'burst', shape: 'shard', n: 10, ramp: 'rage', stage: [0, 2.4], glow: 1, life: [180, 320], size: [0.06, 0.1], long: 2.4, stretch: 0.25, along: [6, 12], cone: 0.55, drag: 5 },
      { k: 'shake', amount: 0.08 },
    ],
    ground: [{ k: 'decal', style: 'shock', ramp: 'haze', stage: [0, 1.6], ms: 380, r: [0.5, 2.4], width: 0.5, ease: 'outQ', hold: 0.2, alpha: 0.85 }],
  },
  defensive_stance: {
    release: [{ k: 'glyph', glyph: 'glint', ramp: 'brass', ms: 200, size: [0.8, 1.8], hold: 0.4 }],
  },

  // ── Mage: school-coloured, sharper shapes, longer build-ups ───────────────────────────────────
  firebolt: {
    cast: {
      anchor: 'muzzle',
      gather: { shape: 'flame', ramp: 'fire', rate: [12, 34], r: 0.95, size: 0.13, long: 1.5, glow: 1, stage: [2.4, 0.2] },
      core: { shape: 'flame', ramp: 'fire', size: [0.1, 0.4], orbiters: 3, orbitR: [0.5, 0.3], halo: 1 },
      sigil: { ramp: 'fire', r: 1.15, points: 3, stage: 1 },
    },
    release: [
      { k: 'glyph', glyph: 'star', ramp: 'fire', stage: [0, 1.4], ms: 130, size: [0.5, 1.5], ease: 'outQ', hold: 0.3, flash: true },
      { k: 'arc', at: 35, style: 'ring', plane: 'wall', ramp: 'fire', stage: [1, 2.6], ms: 190, r: [0.75, 1.25], width: [0.12, 0.05], slide: [0.2, 0.9], hold: 0.2 },
      { k: 'burst', shape: 'flame', n: 6, ramp: 'fire', stage: [0.2, 3.4], glow: 1, life: [180, 340], size: [0.12, 0.24], long: 1.4, along: [3, 7], cone: 0.8, drag: 6 },
    ],
    bolt: {
      head: 'fire', ramp: 'fire', size: 0.46, spin: 1.6, streak: [2.4, 0.6], halo: 1.8, lob: 0.03,
      trail: { every: 0.32, spec: { shape: 'flame', n: 1, ramp: 'fire', stage: [0.8, 4], glow: 1, life: [220, 420], size: [0.14, 0.26], long: 1.3, from: { k: 'ball', r: 0.1 }, out: [0.3, 1], up: [0.2, 0.9], drag: 2 } },
    },
    impactGround: [{ k: 'decal', style: 'scorch', ramp: 'ash', stage: [2, 2.4], ms: 1500, r: [0.7, 1.15], ease: 'outQ', hold: 0.5, hot: 0.45, alpha: 0.8 }],
  },
  arcane_blast: {
    release: [
      { k: 'glyph', glyph: 'star', ramp: 'arcane', stage: [0, 1.4], ms: 140, size: [0.7, 1.9], ease: 'outQ', hold: 0.25, flash: true },
      { k: 'arc', at: 30, style: 'ring', plane: 'wall', ramp: 'arcane', stage: [0.8, 2.4], ms: 200, r: [0.9, 1.6], width: [0.16, 0.05], slide: [0.2, 1.2], hold: 0.2 },
      { k: 'burst', shape: 'shard', n: 9, ramp: 'arcane', stage: [0, 2.6], glow: 1, life: [160, 300], size: [0.08, 0.14], long: 2.2, stretch: 0.2, along: [5, 10], cone: 0.7, drag: 6 },
    ],
    bolt: {
      head: 'prism', ramp: 'arcane', size: 0.3, spin: 3, streak: [4.2, 0.46], halo: 0.95,
      trail: { every: 0.55, spec: { shape: 'shard', n: 1, ramp: 'arcane', stage: [0.6, 3.4], glow: 1, life: [180, 320], size: [0.09, 0.16], long: 1.8, from: { k: 'ball', r: 0.16 }, out: [0.6, 1.8], drag: 3, align: 'tumble', spin: [8, 14] } },
      // The air is pulled in, there is a beat of nothing, then it all comes out at once.
      before: {
        ms: 115,
        seq: [
          { k: 'burst', shape: 'shard', n: 18, ramp: 'arcane', stage: [2.6, 0], glow: 1, life: [100, 122], size: [0.09, 0.17], long: 2.6, curve: 'hold', orbit: { r: [2.5, 0.12], h: [0, 0], turns: [0.12, 0.3], ease: 'in' }, follow: true },
          { k: 'glyph', glyph: 'ring', ramp: 'arcane', stage: [1.4, 0], ms: 115, size: [3.4, 0.5], ease: 'in', hold: 1, follow: true },
        ],
      },
    },
    impact: [
      { k: 'glyph', glyph: 'star', ramp: 'arcane', stage: [0, 1.6], ms: 230, size: [2.6, 5.0], ease: 'outQ', hold: 0.22, flash: true },
      { k: 'arc', at: 55, style: 'ring', plane: 'wall', ramp: 'arcane', stage: [0.6, 2.6], ms: 240, r: [1.1, 1.8], width: [0.26, 0.06], hold: 0.2 },
      { k: 'burst', shape: 'shard', n: 24, ramp: 'arcane', stage: [0.8, 3.4], glow: 0.8, life: [280, 600], size: [0.17, 0.36], long: 2.2, stretch: 0.13, out: [7, 16], drag: 5.5 },
      { k: 'burst', shape: 'crystal', n: 8, ramp: 'arcane', stage: [1, 2.8], glow: 0.2, life: [560, 900], size: [0.15, 0.3], long: 2, out: [2, 5], up: [2.5, 6], gravity: 17, bounce: 0.25, align: 'tumble', spin: [8, 18] },
      { k: 'shake', amount: 0.32 },
    ],
    impactGround: [{ k: 'decal', style: 'shock', ramp: 'arcane', stage: [0.2, 2.2], ms: 460, r: [0.5, 3.4], width: 0.9, ease: 'outQ', hold: 0.2 }],
  },
  frost_nova: {
    release: [{ k: 'glyph', glyph: 'star', ramp: 'frost', stage: [0, 1.4], ms: 120, size: [0.5, 1.3], ease: 'outQ', hold: 0.3 }],
    ground: [
      { k: 'burst', shape: 'shard', n: 14, ramp: 'frost', stage: [2, 0], glow: 0.7, life: [110, 150], size: [0.07, 0.12], long: 2.2, curve: 'hold', orbit: { r: [1.7, 0.3], h: [0.2, 0.9], turns: [0.2, 0.35], ease: 'in' }, follow: true },
      { k: 'decal', style: 'shock', ramp: 'frost', stage: [0, 1.4], ms: 220, r: [0.4, 1.5], width: 0.5, ease: 'outQ', hold: 0.4 },
    ],
    // The sheet stops dead at 7 m: that edge is the ability's radius.
    swing: [
      { k: 'decal', style: 'ice', ramp: 'frost', stage: [0.6, 1.2], ms: 1150, r: [0.8, 7], ease: 'out', grow: 0.21, hold: 0.62 },
      { k: 'decal', style: 'shock', ramp: 'frost', stage: [0, 1.6], ms: 360, r: [1.6, 7.35], width: 1.7, ease: 'out', grow: 0.66, hold: 0.5, alpha: 0.95 },
      { k: 'burst', shape: 'crystal', n: 9, ramp: 'frost', stage: [0.1, 1.2], glow: 0.15, life: [560, 640], size: [0.24, 0.4], long: 2.3, curve: 'spike', align: 'fixed', from: { k: 'rim', r: 2.4, jitter: 0.2, y: -0.05 } },
      { k: 'burst', at: 35, shape: 'crystal', n: 15, ramp: 'frost', stage: [0.1, 1.2], glow: 0.15, life: [580, 670], size: [0.28, 0.46], long: 2.5, curve: 'spike', align: 'fixed', from: { k: 'rim', r: 4.6, jitter: 0.12, y: -0.05 } },
      { k: 'burst', at: 80, shape: 'crystal', n: 26, ramp: 'frost', stage: [0, 1], glow: 0.15, life: [620, 720], size: [0.3, 0.56], long: 2.7, curve: 'spike', align: 'fixed', from: { k: 'rim', r: 6.6, jitter: 0.05, y: -0.05 } },
      // Shatter: the crystals' own collapse is covered by flying ice at the same radii.
      { k: 'burst', at: 600, shape: 'shard', n: 16, ramp: 'frost', stage: [0, 2], glow: 0.35, life: [380, 640], size: [0.06, 0.13], long: 1.7, from: { k: 'rim', r: 4.6, jitter: 0.2, y: 0.5 }, out: [0.5, 2.4], up: [1.6, 4], gravity: 15, bounce: 0.25, align: 'tumble', spin: [8, 16] },
      { k: 'burst', at: 660, shape: 'shard', n: 32, ramp: 'frost', stage: [0, 2], glow: 0.35, life: [420, 700], size: [0.07, 0.16], long: 1.7, from: { k: 'rim', r: 6.6, jitter: 0.08, y: 0.6 }, out: [0.6, 2.6], up: [1.8, 4.6], gravity: 15, bounce: 0.25, align: 'tumble', spin: [8, 16] },
      { k: 'shake', amount: 0.26 },
    ],
  },
  arcane_mend: {
    cast: {
      anchor: 'muzzle',
      gather: { shape: 'shard', ramp: 'holy', rate: [8, 22], r: 0.8, size: 0.07, long: 2, glow: 1, stage: [2.6, 0.2] },
      core: { shape: 'crystal', ramp: 'holy', size: [0.06, 0.2], orbiters: 2, orbitR: [0.4, 0.26], halo: 0.7 },
      sigil: { ramp: 'holy', r: 1.15, points: 4, stage: 1 },
      rise: { shape: 'shard', ramp: 'holy', rate: [3, 9], r: 0.9, size: 0.06, up: [1, 1.8], glow: 1 },
    },
    release: [
      { k: 'glyph', glyph: 'star', ramp: 'holy', stage: [0, 1.4], ms: 150, size: [0.5, 1.4], ease: 'outQ', hold: 0.3 },
      { k: 'line', glyph: 'streak', axis: 'to', ramp: 'holy', stage: [0, 1.2], ms: 260, len: [0.3, 1], toTarget: true, width: [0.34, 0.12], hold: 0.1, add: 0.6 },
    ],
  },
  blink: {
    // Where he was: the air folds in on itself and leaves a hole for a moment.
    ground: [
      { k: 'decal', style: 'shock', ramp: 'arcane', stage: [2.2, 0.2], ms: 260, r: [2.2, 0.3], width: 0.6, ease: 'in', hold: 0.6 },
      { k: 'burst', shape: 'shard', n: 22, ramp: 'arcane', stage: [0.2, 3], glow: 1, life: [260, 520], size: [0.07, 0.15], long: 2.4, stretch: 0.15, from: { k: 'body' }, out: [1.5, 4.5], up: [0.5, 2.5], drag: 5 },
      { k: 'line', glyph: 'shaft', axis: 'up', ramp: 'arcane', stage: [0.4, 2.4], ms: 300, len: [2.6, 3.4], width: [1.5, 0.2], alpha: 0.6, add: 0.4, hold: 0.1 },
    ],
    // Where he is: rides along, and speaks when he has arrived. The tear between the two is in wakes.ts.
    release: [
      { k: 'glyph', at: 140, glyph: 'star', ramp: 'arcane', stage: [0, 1.4], ms: 200, size: [1.1, 3], ease: 'outQ', hold: 0.25, flash: true, follow: true },
      { k: 'burst', at: 150, shape: 'shard', n: 14, ramp: 'arcane', stage: [2.6, 0.2], glow: 1, life: [160, 260], size: [0.07, 0.13], long: 2.2, curve: 'hold', orbit: { r: [1.8, 0.35], h: [-0.8, 0.9], turns: [0.2, 0.4], ease: 'in' }, follow: true },
    ],
  },
  meteor: {
    cast: {
      anchor: 'muzzle',
      gather: { shape: 'flame', ramp: 'fire', rate: [16, 60], r: 1.5, size: 0.17, long: 1.6, glow: 1, stage: [3, 0.1] },
      core: { shape: 'flame', ramp: 'fire', size: [0.12, 0.62], orbiters: 5, orbitR: [0.75, 0.42], halo: 1.7 },
      sigil: { ramp: 'fire', r: 1.8, points: 6, stage: 1 },
      rise: { shape: 'flame', ramp: 'ember', rate: [4, 22], r: 1.6, size: 0.1, up: [1.4, 2.8], glow: 1 },
    },
    release: [
      { k: 'glyph', glyph: 'star', ramp: 'fire', stage: [0, 1.4], ms: 170, size: [0.8, 2.6], ease: 'outQ', hold: 0.3, flash: true },
      { k: 'line', glyph: 'shaft', axis: 'up', ramp: 'fire', stage: [0.4, 2.4], ms: 360, len: [2, 7], width: [0.9, 0.2], alpha: 0.6, add: 0.5, hold: 0.1 },
    ],
    // Agreed with impactDelayMs: it is in the sky the moment the cast ends.
    thrown: { what: 'meteor', ms: 580, arc: 0 },
    land: [
      ...blast(4.5),
      { k: 'line', glyph: 'shaft', axis: 'up', ramp: 'fire', stage: [0.2, 2.6], ms: 420, len: [3, 7.5], width: [3.4, 1], alpha: 0.55, add: 0.5, hold: 0.1 },
      { k: 'burst', shape: 'chunk', n: 12, ramp: 'slag', stage: [0.2, 2.2], glow: 0.6, life: [620, 1150], size: [0.14, 0.34], from: { k: 'ball', r: 0.5 }, out: [4, 9], up: [4, 9], gravity: 20, bounce: 0.32, align: 'tumble', spin: [6, 15] },
      { k: 'shake', amount: 0.55 },
    ],
    impact: HITS.fire,
  },

  // ── Ranger: thin fast lines, wood and brass; weight comes from length and wake ─────────────────
  quick_shot: {
    release: [
      { k: 'arc', style: 'ring', plane: 'wall', ramp: 'wind', stage: [0, 2], ms: 130, r: [0.12, 0.5], width: [0.1, 0.05], hold: 0.3 },
      { k: 'burst', shape: 'shard', n: 4, ramp: 'wind', stage: [0, 2], life: [110, 200], size: [0.03, 0.05], long: 2.6, stretch: 0.25, along: [6, 11], cone: 0.35, drag: 7 },
    ],
    bolt: { head: 'arrow', ramp: 'leaf', size: 1.4, streak: [3.4, 0.21], lob: 0.02 },
  },
  aimed_shot: {
    cast: {
      anchor: 'muzzle',
      gather: { shape: 'shard', ramp: 'brass', rate: [6, 26], r: 1.15, size: 0.045, long: 4.5, glow: 1, stage: [2.4, 0] },
      focus: { ramp: 'brass', r: [1.5, 0.28] },
    },
    release: [
      { k: 'glyph', glyph: 'star', ramp: 'brass', stage: [0, 1.4], ms: 130, size: [0.7, 1.9], ease: 'outQ', hold: 0.25, flash: true },
      { k: 'arc', style: 'ring', plane: 'wall', ramp: 'wind', stage: [0, 2], ms: 260, r: [0.2, 1.5], width: [0.3, 0.1], hold: 0.25 },
      { k: 'arc', at: 30, style: 'ring', plane: 'wall', ramp: 'brass', stage: [0, 2], ms: 240, r: [0.15, 0.9], width: [0.2, 0.08], slide: [0.5, 1.3], hold: 0.25 },
      { k: 'shake', amount: 0.14 },
    ],
    ground: [
      { k: 'burst', shape: 'puff', n: 11, ramp: 'haze', stage: [0.6, 3], life: [320, 560], size: [0.22, 0.48], curve: 'puff', from: { k: 'rim', r: 0.5, jitter: 0.6 }, out: [1.6, 3.4], up: [0.4, 1], drag: 4.5, align: 'tumble', spin: [1, 3] },
      { k: 'decal', style: 'shock', ramp: 'haze', stage: [0, 1.4], ms: 360, r: [0.4, 1.9], width: 0.45, ease: 'outQ', hold: 0.25, alpha: 0.8 },
    ],
    bolt: {
      head: 'arrow', ramp: 'leaf', size: 1.75, spin: 2, streak: [7.5, 0.36], halo: 0.5,
      trail: { every: 0.7, spec: { shape: 'shard', n: 1, ramp: 'brass', stage: [0, 2.8], glow: 1, life: [200, 380], size: [0.05, 0.09], long: 2.4, from: { k: 'ball', r: 0.1 }, out: [0.6, 1.6], drag: 3 } },
      rings: { every: 4.2, seq: [{ k: 'arc', style: 'ring', plane: 'wall', ramp: 'wind', stage: [0.4, 2.4], ms: 260, r: [0.15, 0.7], width: [0.14, 0.05], hold: 0.25 }] },
    },
    impact: [
      { k: 'glyph', glyph: 'star', ramp: 'brass', stage: [0, 1.4], ms: 190, size: [1.3, 3.3], ease: 'outQ', hold: 0.28, flash: true },
      { k: 'arc', at: 45, style: 'ring', plane: 'wall', ramp: 'brass', stage: [0.8, 2.4], ms: 220, r: [1.1, 1.8], width: [0.22, 0.05], hold: 0.15 },
      // It goes through: the spray leaves on the far side.
      { k: 'line', glyph: 'streak', axis: 'back', ramp: 'brass', stage: [0, 1.6], ms: 190, len: [1.4, 3.6], width: [0.7, 0.25], hold: 0.1 },
      { k: 'burst', shape: 'shard', n: 20, ramp: 'brass', stage: [0, 2.8], glow: 1, life: [240, 500], size: [0.06, 0.13], long: 2, stretch: 0.34, along: [9, 20], cone: 0.5, up: [0, 2.5], gravity: 18, drag: 1.5, bounce: 0.3 },
      { k: 'burst', shape: 'chunk', n: 6, ramp: 'obsidian', stage: [0.4, 1.6], life: [520, 860], size: [0.1, 0.22], along: [4, 9], cone: 0.7, up: [2, 4.5], gravity: 19, bounce: 0.32, align: 'tumble', spin: [8, 18] },
      { k: 'shake', amount: 0.24 },
    ],
  },
  poison_arrow: {
    release: [
      { k: 'arc', style: 'ring', plane: 'wall', ramp: 'nature', stage: [0, 2], ms: 140, r: [0.12, 0.55], width: [0.13, 0.05], hold: 0.3 },
      { k: 'burst', shape: 'puff', n: 5, ramp: 'nature', stage: [0, 2.4], glow: 0.3, life: [240, 400], size: [0.05, 0.09], along: [3, 6], cone: 0.6, gravity: 14, align: 'tumble' },
    ],
    bolt: {
      head: 'arrow', ramp: 'nature', size: 1.4, streak: [3.2, 0.26], halo: 0.7, lob: 0.02,
      trail: { every: 0.55, spec: { shape: 'puff', n: 1, ramp: 'nature', stage: [0.2, 3], glow: 0.3, life: [300, 520], size: [0.06, 0.13], out: [0.1, 0.4], gravity: 9, bounce: 0, align: 'tumble' } },
    },
    impactGround: [{ k: 'decal', style: 'scorch', ramp: 'nature', stage: [1.4, 2], ms: 1300, r: [0.3, 1.0], ease: 'out', hold: 0.5, alpha: 0.75 }],
  },
  volley: {
    release: [
      { k: 'arc', style: 'ring', plane: 'wall', ramp: 'wind', stage: [0, 2], ms: 170, r: [0.2, 0.9], width: [0.18, 0.06], hold: 0.3 },
      { k: 'burst', shape: 'arrow', n: 6, ramp: 'leaf', stage: [0.4, 0.4], life: [260, 330], size: [1.1, 1.3], curve: 'hold', along: [24, 30], cone: 0.2 },
      { k: 'burst', shape: 'shard', n: 8, ramp: 'wind', stage: [0, 2], life: [140, 260], size: [0.03, 0.06], long: 3, stretch: 0.2, along: [9, 16], cone: 0.35, drag: 5 },
    ],
  },
  disengage: {
    ground: [
      { k: 'burst', shape: 'puff', n: 14, ramp: 'haze', stage: [0.6, 3], life: [360, 680], size: [0.3, 0.66], curve: 'puff', from: { k: 'rim', r: 0.4, jitter: 0.8 }, out: [1, 2.4], along: [2, 5], cone: 0.9, up: [0.4, 1.6], drag: 4, align: 'tumble', spin: [1, 3] },
      { k: 'burst', shape: 'chunk', n: 6, ramp: 'dust', stage: [1.4, 2.8], life: [380, 620], size: [0.05, 0.11], along: [3, 7], cone: 0.7, up: [2, 4], gravity: 19, bounce: 0.3, align: 'tumble', spin: [8, 16] },
      { k: 'decal', style: 'shock', ramp: 'haze', stage: [0, 1.6], ms: 380, r: [0.3, 2.1], width: 0.55, ease: 'outQ', hold: 0.25 },
    ],
    release: [
      // Rides along with the body for the length of the leap.
      { k: 'line', glyph: 'streak', axis: 'back', ramp: 'wind', stage: [1, 2.4], ms: 380, len: [0.6, 3.2], width: [0.5, 0.2], y: 0.25, follow: true, hold: 0.3, alpha: 0.7 },
      { k: 'line', glyph: 'streak', axis: 'back', ramp: 'wind', stage: [1, 2.4], ms: 380, len: [0.4, 2.4], width: [0.35, 0.15], y: -0.35, follow: true, hold: 0.3, alpha: 0.7 },
      { k: 'burst', shape: 'shard', n: 8, ramp: 'wind', stage: [0, 2.4], life: [220, 420], size: [0.04, 0.07], long: 5, stretch: 0.4, from: { k: 'ball', r: 0.7 }, along: [2, 5], cone: 0.12, drag: 3, over: 220, follow: true },
    ],
  },
};
