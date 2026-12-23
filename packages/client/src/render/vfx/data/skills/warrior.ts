import type { AbilityFx } from '../types.ts';
import { drops } from '../vale.ts';
import { DEG, cut, footing, rising, rubble, shock, shout, sparks, star } from './kit.ts';

/** Warrior, what comes after the first lessons. Brass for the shield, blood for the butcher, rage for the storm. */
export const WARRIOR_FX: Readonly<Record<string, AbilityFx>> = {
  rush: {
    ground: [
      footing(9, 1.5), shock('haze', 0.4, 2.4, 360),
      { k: 'burst', shape: 'chunk', n: 6, ramp: 'dust', stage: [1.2, 2.8], life: [360, 620], size: [0.06, 0.13], along: [-6, -2], cone: 0.8, up: [2, 4.5], gravity: 19, bounce: 0.3, align: 'tumble', spin: [8, 16] },
    ],
    release: [
      { k: 'line', glyph: 'streak', axis: 'along', ramp: 'brass', stage: [0.6, 2.4], ms: 560, len: [1.6, 7], width: [1.5, 0.5], y: 0.15, follow: true, hold: 0.55, alpha: 0.9 },
      { k: 'line', glyph: 'streak', axis: 'along', ramp: 'wind', stage: [1, 2.6], ms: 560, len: [1.2, 5], width: [0.9, 0.3], y: -0.5, follow: true, hold: 0.5, alpha: 0.8 },
      { k: 'burst', shape: 'puff', n: 16, ramp: 'dust', stage: [0.8, 2.8], life: [340, 620], size: [0.24, 0.5], curve: 'puff', from: { k: 'ball', r: 0.35 }, along: [-3, -0.5], cone: 0.7, up: [0.2, 1.2], drag: 3, over: 480, follow: true },
    ],
    contact: [{ k: 'arc', style: 'crescent', ramp: 'brass', stage: [0, 2.2], ms: 300, r: [1.1, 3.4], width: [1.1, 0.4], span: [0, 1.9], y: -0.4, lift: 0.4, ease: 'outQ', hold: 0.35 }],
    impact: [star('brass', 2, 4.4, 210), sparks('brass', 20), rubble('obsidian', 9), { k: 'shake', amount: 0.34 }],
    impactGround: [shock('haze', 0.6, 3.6, 420, { width: 1.2 })],
  },
  rouse: {
    release: [...shout('rage', 1.5), { k: 'shake', amount: 0.12 }],
    ground: [shock('rage', 0.6, 9, 620, { width: 1.4, ease: 'out' }), shock('haze', 0.4, 5, 520, { at: 60, width: 0.8 }), rising('flame', 'rage', 12)],
  },
  split_plate: {
    ground: [footing(3)],
    swing: [cut('steel', 1.2, -1.4, { r: [1.35, 1.5], width: [0.6, 0.25], ms: 200 })],
    impact: [star('steel', 1, 2.1, 140), sparks('steel', 14, { size: [0.05, 0.12], along: [4, 11], cone: 1.1 }), rubble('steel', 5, { size: [0.07, 0.15] }), { k: 'shake', amount: 0.1 }],
  },
  put_down: {
    ground: [footing(7, 1.2)],
    // Straight down, from over the head to the ground.
    swing: [
      { k: 'arc', style: 'slash', plane: 'wall', ramp: 'bone', stage: [0, 1.4], ms: 320, r: [2.1, 2.4], width: [1.5, 0.8], span: [1.5, -1.1], roll: 1.45, slide: [0.7, 1.1], y: 0.35, hold: 0.32 },
      { k: 'arc', at: 24, style: 'slash', plane: 'wall', ramp: 'blood', stage: [0, 2.2], ms: 320, r: [1.6, 1.9], width: [0.7, 0.25], span: [1.4, -1.1], roll: 1.45, slide: [0.8, 1.2], y: 0.35, hold: 0.3 },
    ],
    impact: [star('blood', 1.8, 3.9, 210), { k: 'line', glyph: 'streak', axis: 'up', ramp: 'bone', stage: [0, 1.8], ms: 200, len: [1.4, 3.2], width: [0.5, 0.15], hold: 0.15 }, drops(28, { along: [3, 10], up: [1, 6] }), sparks('steel', 10), { k: 'shake', amount: 0.34 }],
    impactGround: [{ k: 'decal', style: 'scorch', ramp: 'blood', stage: [1.6, 2.6], ms: 2600, r: [0.3, 1.2], ease: 'outQ', grow: 0.3, hold: 0.55, alpha: 0.7 }],
  },
  grit: {
    release: [{ k: 'glyph', glyph: 'glint', ramp: 'steel', ms: 240, size: [1, 2.4], hold: 0.4 }],
    ground: [
      shock('steel', 1.8, 0.5, 260, { ease: 'in', width: 0.5 }),
      { k: 'burst', shape: 'shard', n: 8, ramp: 'steel', stage: [0.2, 2], glow: 0.4, life: [420, 560], size: [0.2, 0.3], flat: 0.2, long: 2.2, curve: 'spike', align: 'plate', from: { k: 'rim', r: 0.85, y: 0.9, jitter: 0.05 }, follow: true },
    ],
  },
  hobble: {
    ground: [footing(3)],
    // Knee high and flat.
    swing: [{ k: 'arc', style: 'slash', ramp: 'steel', stage: [0, 1.8], ms: 210, r: [2.0, 2.3], width: [0.7, 0.35], span: [-1.2, 1.2], y: -0.85, roll: 0.05 }, { k: 'arc', at: 20, style: 'slash', ramp: 'blood', stage: [0.4, 2.4], ms: 210, r: [1.7, 1.9], width: [0.3, 0.12], span: [-1.1, 1.1], y: -0.85 }],
    impact: [star('steel', 0.8, 1.8, 130), drops(9, { along: [2, 6], up: [0.2, 2] })],
  },
  reaping_wheel: {
    ground: [footing(8, 1.4)],
    // All the way round, at the radius it really reaches.
    swing: [
      { k: 'decal', style: 'shock', ramp: 'brass', stage: [0, 1.6], ms: 420, r: [3, 5.6], width: 1.2, ease: 'out', grow: 0.5, hold: 0.4 },
      { k: 'arc', style: 'slash', ramp: 'brass', stage: [0, 1.7], ms: 400, r: [5.1, 5.5], width: [2.6, 1.6], span: [-175 * DEG, 178 * DEG], y: -0.2, roll: 0.05, lift: 0.2 },
      { k: 'arc', at: 34, style: 'slash', ramp: 'steel', stage: [0, 2.1], ms: 340, r: [3.1, 3.4], width: [0.9, 0.4], span: [-170 * DEG, 175 * DEG], y: 0.1, roll: 0.08 },
    ],
    contact: [{ k: 'burst', shape: 'shard', n: 22, ramp: 'dust', stage: [0, 2.6], life: [260, 460], size: [0.05, 0.11], long: 2.2, stretch: 0.2, from: { k: 'rim', r: 3.4, jitter: 0.4, y: -0.6 }, out: [4, 9], up: [0.4, 2], gravity: 14, drag: 3 }, { k: 'shake', amount: 0.2 }],
    impact: [star('brass', 1.1, 2.5, 150), sparks('steel', 11), drops(10)],
  },

  // ── Bulwark ──
  brace: {
    release: [{ k: 'glyph', glyph: 'glint', ramp: 'brass', ms: 220, size: [1, 2.6], hold: 0.4 }],
    ground: [footing(6), shock('brass', 0.3, 1.9, 340, { width: 0.5 })],
  },
  no_one_passes: {
    release: [...shout('brass', 1.8), { k: 'shake', amount: 0.24 }],
    ground: [
      shock('rage', 0.8, 9.2, 560, { width: 1.8, ease: 'out', grow: 0.7 }), shock('brass', 0.6, 9.2, 700, { at: 70, width: 0.7, ease: 'out', grow: 0.8 }),
      { k: 'burst', shape: 'chunk', n: 16, ramp: 'dust', stage: [1, 2.8], life: [460, 820], size: [0.08, 0.2], from: { k: 'rim', r: 2.6, jitter: 0.5 }, out: [2, 5], up: [2, 5], gravity: 18, bounce: 0.3, align: 'tumble', spin: [6, 14] },
    ],
    impact: [star('rage', 0.6, 1.5, 180, { flash: false })],
  },
  last_stone: {
    release: [{ k: 'shake', amount: 0.3 }],
    ground: [
      shock('haze', 0.5, 4.4, 520, { width: 1.3 }), { k: 'decal', style: 'scorch', ramp: 'ash', stage: [2, 2.5], ms: 2200, r: [0.8, 2.2], ease: 'outQ', grow: 0.25, hold: 0.55, alpha: 0.8 },
      { k: 'burst', shape: 'crystal', n: 9, ramp: 'slag', stage: [0.4, 1.8], life: [760, 980], size: [0.3, 0.5], long: 2, curve: 'spike', align: 'fixed', from: { k: 'rim', r: 1.4, jitter: 0.15, y: -0.1 } },
      { k: 'burst', shape: 'chunk', n: 12, ramp: 'slag', stage: [0.2, 1.8], life: [620, 1050], size: [0.12, 0.3], from: { k: 'disc', r: 1.2, y: 0.1 }, out: [1.5, 4], up: [4, 8], gravity: 20, bounce: 0.3, align: 'tumble', spin: [5, 12] },
      footing(12, 1.8),
    ],
  },

  // ── Red Harvest ──
  gut: {
    ground: [footing(4)],
    // Up from below, and it stays in.
    swing: [
      { k: 'arc', style: 'slash', plane: 'wall', ramp: 'steel', stage: [0, 1.6], ms: 240, r: [1.3, 1.5], width: [0.7, 0.3], span: [-1.5, 0.8], roll: -1.2, slide: [0.9, 1.2], y: -0.35, hold: 0.3 },
      { k: 'line', at: 40, glyph: 'streak', axis: 'back', ramp: 'blood', stage: [0, 2], ms: 200, len: [0.8, 2.2], width: [0.6, 0.2], y: -0.35, hold: 0.2 },
    ],
    impact: [star('blood', 1.2, 2.6, 180), drops(26, { along: [2, 7], up: [0.5, 5], cone: 1.3 }), { k: 'shake', amount: 0.16 }],
    impactGround: [{ k: 'decal', at: 160, style: 'scorch', ramp: 'blood', stage: [1.7, 2.6], ms: 2400, r: [0.2, 0.9], ease: 'outQ', grow: 0.35, hold: 0.55, alpha: 0.7 }],
  },
  harvest: {
    ground: [footing(6, 1.2)],
    swing: [
      { k: 'arc', style: 'slash', plane: 'wall', ramp: 'blood', stage: [0, 1.8], ms: 360, r: [2.2, 2.6], width: [1.6, 0.7], span: [1.9, -2.2], slide: [0.9, 1.3], hold: 0.3 },
      { k: 'arc', at: 30, style: 'slash', plane: 'wall', ramp: 'bone', stage: [0, 1.6], ms: 320, r: [1.8, 2.1], width: [0.5, 0.2], span: [1.8, -2.1], slide: [1, 1.4], hold: 0.3 },
    ],
    impact: [
      star('blood', 2, 4.2, 230), { k: 'arc', at: 50, style: 'ring', plane: 'wall', ramp: 'blood', stage: [0.6, 2.4], ms: 260, r: [1.2, 2], width: [0.3, 0.06], hold: 0.2 },
      // Everything that was still to come, at once, in every direction.
      drops(44, { along: [1, 5], cone: 2.4, out: [3, 8], up: [1, 7], size: [0.07, 0.14] }), { k: 'shake', amount: 0.36 },
    ],
    impactGround: [{ k: 'decal', at: 120, style: 'scorch', ramp: 'blood', stage: [1.5, 2.6], ms: 3200, r: [0.4, 1.9], ease: 'outQ', grow: 0.3, hold: 0.55, alpha: 0.75 }],
  },
  red_work: {
    release: [...shout('blood', 1.4), { k: 'glyph', glyph: 'star', ramp: 'blood', stage: [0, 1.6], ms: 260, size: [1.2, 3.2], ease: 'outQ', hold: 0.25, flash: true }, { k: 'shake', amount: 0.2 }],
    ground: [shock('blood', 0.4, 3.6, 520, { width: 1 }), rising('shard', 'blood', 24, { glow: 0.3, up: [2, 5] }), { k: 'decal', style: 'scorch', ramp: 'blood', stage: [1.6, 2.6], ms: 2200, r: [0.4, 1.8], ease: 'outQ', grow: 0.3, hold: 0.5, alpha: 0.7 }],
  },

  // ── Stormblood ──
  hail: {
    // Four times, from the other side each time (see `n` in vfx/index.ts).
    swing: [cut('steel', 0.9, -1.5, { r: [1.45, 1.65], width: [0.7, 0.3], ms: 170 }), cut('rage', 0.7, -1.4, { at: 14, r: [1.2, 1.35], width: [0.28, 0.1], ms: 170 })],
    impact: [star('rage', 0.8, 1.9, 110), sparks('brass', 7), drops(6)],
  },
  blood_up: {
    release: [...shout('rage', 1.3), { k: 'shake', amount: 0.14 }],
    ground: [shock('rage', 0.4, 3.2, 460, { width: 0.8 }), rising('flame', 'rage', 20, { size: [0.12, 0.26], up: [2, 4.6] })],
  },
  eye_of_storm: {
    release: [{ k: 'shake', amount: 0.26 }],
    ground: [shock('wind', 0.6, 5.6, 460, { width: 1.5, ease: 'out', grow: 0.6 }), footing(14, 2)],
    impact: [star('steel', 0.7, 1.6, 110), sparks('steel', 5), drops(4)],
  },
};
