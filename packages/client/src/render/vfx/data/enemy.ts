import { ENEMIES } from '@frontier/shared';
import type { Seq } from '../core/stage.ts';
import type { AbilityFx } from './types.ts';
import { VALE_SWING } from './vale.ts';
import { HITS } from './hits.ts';

const DEG = Math.PI / 180;

/** The ground gives way: slabs stand up, rock flies, dust follows. Radii in metres, as in the ability data. */
const quake = (r: number, slabs: number): Seq => [
  { k: 'decal', style: 'scorch', ramp: 'ash', stage: [1.9, 2.3], ms: 2300, r: [r * 0.7, r * 0.98], ease: 'outQ', grow: 0.25, hold: 0.55, hot: 0.4, alpha: 0.9 },
  { k: 'decal', style: 'shock', ramp: 'haze', stage: [0, 2], ms: 460, r: [r * 0.3, r * 1.15], width: 1.7, ease: 'outQ', hold: 0.3 },
  // Slabs rise in two rows, the outer one bigger and later: the ground breaks outward.
  { k: 'burst', shape: 'crystal', n: Math.round(slabs * 0.6), ramp: 'obsidian', stage: [1.1, 1.9], life: [560, 760], size: [0.5, 0.8], long: 1.7, curve: 'spike', align: 'fixed', from: { k: 'rim', r: r * 0.38, jitter: 0.3, y: -0.15 } },
  { k: 'burst', at: 45, shape: 'crystal', n: slabs, ramp: 'obsidian', stage: [1, 1.9], life: [720, 980], size: [0.7, 1.15], long: 1.8, curve: 'spike', align: 'fixed', from: { k: 'rim', r: r * 0.76, jitter: 0.2, y: -0.2 } },
  { k: 'burst', shape: 'chunk', n: 14, ramp: 'slag', stage: [0.4, 1.8], life: [700, 1200], size: [0.2, 0.55], from: { k: 'disc', r: r * 0.6, y: 0.1 }, out: [2, 5], up: [4.5, 10], gravity: 20, bounce: 0.3, align: 'tumble', spin: [5, 13] },
  { k: 'burst', shape: 'shard', n: 16, ramp: 'ember', stage: [0, 3], glow: 1, life: [420, 900], size: [0.06, 0.12], long: 2, stretch: 0.22, from: { k: 'disc', r: r * 0.5, y: 0.1 }, out: [2, 5], up: [5, 12], gravity: 17, drag: 0.6 },
  { k: 'burst', at: 30, shape: 'puff', n: 26, ramp: 'haze', stage: [0, 3], life: [480, 860], size: [0.8, 1.6], curve: 'puff', from: { k: 'rim', r: r * 0.85, jitter: 0.25, y: 0.1 }, out: [1.6, 4], up: [0.3, 1.4], drag: 3, align: 'tumble', spin: [0.6, 2] },
];

export const blast = (r: number): Seq => [
  { k: 'glyph', glyph: 'star', ramp: 'ember', stage: [0, 1.4], ms: 190, size: [r * 0.55, r * 1.2], y: 0.6, ease: 'outQ', hold: 0.25, flash: true },
  { k: 'decal', style: 'scorch', ramp: 'ash', stage: [2, 2.4], ms: 2100, r: [r * 0.6, r * 0.97], ease: 'outQ', grow: 0.25, hold: 0.55, hot: 0.5, alpha: 0.85 },
  { k: 'decal', style: 'shock', ramp: 'ember', stage: [0, 2], ms: 380, r: [r * 0.3, r * 1.08], width: 1.0, ease: 'outQ', hold: 0.25 },
  { k: 'burst', shape: 'flame', n: 17, ramp: 'ember', stage: [0.6, 3.8], glow: 1, life: [320, 640], size: [0.34, 0.66], long: 2.1, stretch: 0.14, tipFirst: true, from: { k: 'disc', r: r * 0.55, y: 0.2 }, out: [1.2, 3], up: [3.5, 8], drag: 3.2 },
  { k: 'burst', shape: 'chunk', n: 9, ramp: 'obsidian', stage: [0.6, 2], life: [520, 1000], size: [0.12, 0.3], from: { k: 'ball', r: 0.3 }, out: [2.5, 6], up: [3, 7.5], gravity: 20, bounce: 0.32, align: 'tumble', spin: [6, 15] },
  { k: 'burst', at: 50, shape: 'puff', n: 8, ramp: 'soot', stage: [1.4, 3.6], life: [520, 860], size: [0.35, 0.7], curve: 'puff', from: { k: 'rim', r: r * 0.6, jitter: 0.4, y: 0.2 }, out: [0.8, 2], up: [1, 2.4], drag: 2.6, align: 'tumble', spin: [0.6, 2] },
];

export const ENEMY_FX: Readonly<Record<string, AbilityFx>> = {
  e_lunge: {
    ground: [
      { k: 'burst', shape: 'puff', n: 7, ramp: 'soot', stage: [0.4, 2.8], life: [320, 560], size: [0.16, 0.34], curve: 'puff', from: { k: 'rim', r: 0.3, jitter: 0.5 }, out: [0.8, 2], along: [-4, -2], cone: 0.6, up: [0.4, 1.3], drag: 4, align: 'tumble', spin: [1, 3] },
    ],
    release: [{ k: 'line', glyph: 'streak', axis: 'along', ramp: 'ember', stage: [0.8, 2.6], ms: 320, len: [1, 2.8], width: [0.7, 0.4], follow: true, hold: 0.45, alpha: 0.85 }],
    swing: [
      { k: 'arc', style: 'slash', ramp: 'ember', stage: [0.2, 2], ms: 190, r: [1.7, 1.9], width: [0.6, 0.4], span: [-1.3, 1.2], roll: 0.75 },
      { k: 'arc', at: 30, style: 'slash', ramp: 'ember', stage: [0.2, 2], ms: 190, r: [1.7, 1.9], width: [0.6, 0.4], span: [1.3, -1.2], roll: -0.75 },
    ],
  },
  e_ash_bolt: {
    cast: {
      anchor: 'muzzle',
      gather: { shape: 'shard', ramp: 'shadow', rate: [8, 24], r: 0.9, size: 0.07, long: 2.6, glow: 0.8, stage: [3, 0.6] },
      core: { shape: 'chunk', ramp: 'shadow', size: [0.1, 0.42], orbiters: 3, orbitR: [0.5, 0.36], halo: 0.9 },
      sigil: { ramp: 'shadow', r: 1.1, points: 3, stage: 1.6 },
    },
    release: [
      { k: 'glyph', glyph: 'star', ramp: 'shadow', stage: [0, 1.4], ms: 140, size: [0.5, 1.5], ease: 'outQ', hold: 0.3 },
      { k: 'burst', shape: 'shard', n: 7, ramp: 'shadow', stage: [0, 3], glow: 1, life: [180, 320], size: [0.07, 0.12], long: 2, stretch: 0.2, along: [3, 7], cone: 0.9, drag: 6 },
    ],
    bolt: {
      head: 'dread', ramp: 'shadow', size: 0.34, spin: 1.2, streak: [1.7, 0.42], halo: 1.0, lob: 0.03,
      trail: { every: 0.34, spec: { shape: 'puff', n: 1, ramp: 'soot', stage: [2, 4], life: [300, 520], size: [0.12, 0.24], curve: 'puff', out: [0.2, 0.6], up: [0.1, 0.5], drag: 2, align: 'tumble', spin: [1, 3] } },
    },
    impactGround: [{ k: 'decal', style: 'scorch', ramp: 'ash', stage: [2, 2.4], ms: 1300, r: [0.5, 1.0], ease: 'outQ', hold: 0.5, alpha: 0.7 }],
  },
  e_ground_slam: {
    cast: {
      anchor: 'muzzle',
      gather: { shape: 'shard', ramp: 'ember', rate: [0, 14], r: 0.9, size: 0.06, long: 2.2, glow: 1, stage: [2.6, 0.4] },
      // Loose stone lifts off the ground as the maul goes up: the whole circle feels it coming.
      rise: { shape: 'chunk', ramp: 'ash', rate: [6, 30], r: 4.6, size: 0.12, up: [1, 2.6], glow: 0 },
    },
    land: [...quake(5.2, 17), { k: 'shake', amount: 0.6 }],
  },
  e_hurl_rock: {
    // The brute's hand opens this long before the boulder lands (agreed with the animation side).
    thrown: { what: 'rock', ms: 460, arc: 0.16 },
    cast: {
      anchor: 'handL',
      gather: { shape: 'chunk', ramp: 'ash', rate: [16, 0], r: 0.9, size: 0.1, long: 1, glow: 0, stage: [1.4, 0.6] },
    },
    land: [...quake(3, 9), { k: 'shake', amount: 0.46 }],
  },
  e_sweeping_blade: {
    cast: {
      anchor: 'muzzle',
      gather: { shape: 'flame', ramp: 'ember', rate: [8, 30], r: 1.1, size: 0.11, long: 1.6, glow: 1, stage: [2.6, 0.4] },
    },
    land: [
      { k: 'arc', style: 'slash', ramp: 'ember', stage: [0, 2.2], ms: 400, r: [7.6, 8], width: [3.4, 2.4], span: [-54 * DEG, 54 * DEG], y: 1.25, roll: 0.05, lift: 0.5 },
      { k: 'arc', at: 30, style: 'slash', ramp: 'obsidian', stage: [0, 2], ms: 340, r: [5, 5.4], width: [1.4, 0.7], span: [-54 * DEG, 54 * DEG], y: 1.6, roll: 0.12 },
      { k: 'decal', style: 'blade', ramp: 'ember', stage: [0, 1.4], ms: 560, r: [8, 8], width: 54 * DEG, sweep: 0.4, hold: 0.4 },
      { k: 'burst', shape: 'flame', n: 18, ramp: 'ember', stage: [0.2, 3.6], glow: 1, life: [280, 560], size: [0.2, 0.42], long: 1.5, from: { k: 'point' }, along: [7, 17], cone: 0.92, up: [0.5, 2.5], drag: 2.2 },
      { k: 'burst', shape: 'chunk', n: 9, ramp: 'ash', stage: [0.4, 1.8], life: [500, 900], size: [0.1, 0.22], along: [6, 13], cone: 0.9, up: [2, 5], gravity: 20, bounce: 0.3, align: 'tumble', spin: [6, 14] },
      { k: 'shake', amount: 0.46 },
    ],
  },
  e_cinderfall: {
    thrown: { what: 'meteor', ms: 560, arc: 0 },
    cast: {
      anchor: 'muzzle',
      gather: { shape: 'flame', ramp: 'ember', rate: [14, 34], r: 1.2, size: 0.14, long: 1.6, glow: 1, stage: [2.8, 0.2] },
      core: { shape: 'flame', ramp: 'ember', size: [0.14, 0.42], orbiters: 4, orbitR: [0.7, 0.4], halo: 1 },
    },
    land: [...blast(3.2), { k: 'shake', amount: 0.32 }],
  },
  e_dread_bolt: {
    // The one to interrupt: biggest build-up in the game, and the only cast that drags debris off the ground.
    cast: {
      anchor: 'muzzle',
      gather: { shape: 'shard', ramp: 'shadow', rate: [24, 85], r: 3.0, size: 0.16, long: 3.4, glow: 0.8, stage: [3.2, 0.8] },
      core: { shape: 'chunk', ramp: 'shadow', size: [0.3, 1.35], orbiters: 7, orbitR: [1.8, 1.05], halo: 2.6 },
      focus: { ramp: 'shadow', r: [3.4, 1.15] },
      sigil: { ramp: 'shadow', r: 2.9, points: 5, stage: 1.6 },
      rise: { shape: 'shard', ramp: 'obsidian', rate: [10, 40], r: 2.8, size: 0.15, up: [1.6, 4], glow: 0 },
    },
    release: [
      { k: 'glyph', glyph: 'star', ramp: 'shadow', stage: [0, 1.4], ms: 200, size: [1.2, 3.4], ease: 'outQ', hold: 0.25, flash: true },
      { k: 'arc', at: 50, style: 'ring', plane: 'wall', ramp: 'shadow', stage: [1.2, 2.8], ms: 260, r: [1.4, 2.3], width: [0.26, 0.07], hold: 0.2 },
      { k: 'shake', amount: 0.24 },
    ],
    bolt: {
      head: 'dread', ramp: 'shadow', size: 0.78, spin: 1.1, streak: [4.2, 1.0], halo: 1.9, lob: 0.03,
      trail: { every: 0.3, spec: { shape: 'flame', n: 1, ramp: 'shadow', stage: [0.8, 4], glow: 1, life: [320, 560], size: [0.24, 0.44], long: 1.4, from: { k: 'ball', r: 0.25 }, out: [0.4, 1.4], up: [0.2, 0.8], drag: 2 } },
    },
    impact: [
      { k: 'glyph', glyph: 'star', ramp: 'shadow', stage: [0, 1.8], ms: 220, size: [1.8, 3.8], ease: 'outQ', hold: 0.25, flash: true },
      { k: 'arc', at: 60, style: 'ring', plane: 'wall', ramp: 'shadow', stage: [1.2, 2.8], ms: 260, r: [1.1, 1.75], width: [0.24, 0.06], hold: 0.2 },
      { k: 'burst', shape: 'shard', n: 22, ramp: 'obsidian', stage: [0.4, 2.4], life: [480, 960], size: [0.12, 0.28], long: 2.6, along: [4, 11], cone: 1.3, up: [2, 6], gravity: 17, bounce: 0.25, align: 'tumble', spin: [7, 16] },
      { k: 'burst', shape: 'flame', n: 16, ramp: 'shadow', stage: [0.2, 3.8], glow: 1, life: [320, 640], size: [0.3, 0.6], long: 1.4, out: [3, 7], up: [0.5, 3], drag: 3.6 },
      { k: 'shake', amount: 0.55 },
    ],
    impactGround: [
      { k: 'decal', style: 'scorch', ramp: 'shadow', stage: [2.4, 3], ms: 2200, r: [1, 2.5], ease: 'outQ', hold: 0.5, hot: 0.4, alpha: 0.85 },
      { k: 'decal', style: 'shock', ramp: 'shadow', stage: [1.4, 3], ms: 420, r: [0.6, 3.4], width: 0.9, ease: 'outQ', hold: 0.2 },
    ],
  },
  // A burning body goes off. Same 3 m as the circle that warned of it.
  e_burning_death: {
    // The 1.4 s before it goes off. The corpse's own coals tell it too; this is for anyone who ever casts it standing up.
    cast: {
      anchor: 'chest',
      gather: { shape: 'flame', ramp: 'ember', rate: [8, 30], r: 1.1, size: 0.12, long: 1.8, glow: 1, stage: [3, 0.2] },
    },
    land: [
      ...blast(3),
      { k: 'burst', shape: 'flame', at: 40, n: 24, ramp: 'ember', stage: [0.3, 3.6], glow: 1, life: [340, 600], size: [0.3, 0.55], long: 2, stretch: 0.12, tipFirst: true, from: { k: 'rim', r: 2.45, jitter: 0.25, y: 0.1 }, out: [0.6, 1.6], up: [2.4, 5], drag: 3 },
      { k: 'shake', amount: 0.3 },
    ],
  },
  e_call_cinders: {
    cast: {
      anchor: 'chest',
      gather: { shape: 'flame', ramp: 'ember', rate: [16, 44], r: 2, size: 0.16, long: 1.8, glow: 1, stage: [3, 0.2] },
      sigil: { ramp: 'ember', r: 2.6, points: 3, stage: 1.2 },
      rise: { shape: 'flame', ramp: 'ember', rate: [12, 40], r: 2.2, size: 0.14, up: [1.6, 3.6], glow: 1 },
    },
    ground: [
      { k: 'decal', style: 'shock', ramp: 'soot', stage: [0, 2.2], ms: 560, r: [0.8, 8], width: 1.5, ease: 'outQ', hold: 0.2 },
      { k: 'decal', style: 'scorch', ramp: 'ash', stage: [2, 2.4], ms: 2400, r: [1, 3], ease: 'outQ', hold: 0.5, hot: 0.6 },
      { k: 'burst', shape: 'flame', n: 26, ramp: 'ember', stage: [0.5, 3.7], glow: 1, life: [420, 820], size: [0.28, 0.58], long: 2.2, stretch: 0.1, tipFirst: true, from: { k: 'rim', r: 1.4, jitter: 0.5 }, out: [0.5, 2], up: [4, 9], drag: 2.6 },
    ],
    release: [
      { k: 'arc', style: 'ring', ramp: 'ember', stage: [0.4, 2.6], ms: 460, r: [1.0, 5.5], width: [0.8, 0.25], y: -2.2, hold: 0.25, lift: 0.5 },
      { k: 'shake', amount: 0.5 },
    ],
  },
};

const GREATSWORD: Seq = [{ k: 'arc', style: 'slash', ramp: 'ember', stage: [0.2, 2], ms: 290, r: [3.4, 3.75], width: [1.6, 1.0], span: [-1.4, 1.4], y: -0.95, roll: 0.42, lift: 0.35 }];

/** Melee trails for basic attacks. Two crossing cuts per second is noise, so these are thin and short. */
export const AUTO_SWING: Readonly<Record<string, Seq>> = {
  warrior: [{ k: 'arc', style: 'slash', ramp: 'steel', stage: [0, 1.6], ms: 210, r: [1.75, 1.95], width: [0.62, 0.42], span: [-1.35, 1.3], roll: -0.62 }],
  skirmisher: [{ k: 'arc', style: 'slash', ramp: 'ember', stage: [0.4, 2.2], ms: 190, r: [1.45, 1.6], width: [0.46, 0.3], span: [-1.2, 1.2], roll: 0.7 }],
  cultist: [{ k: 'arc', style: 'slash', ramp: 'shadow', stage: [0.8, 2.4], ms: 190, r: [1.4, 1.5], width: [0.36, 0.22], span: [-1, 1], roll: 0.4 }],
  brute: [
    { k: 'arc', style: 'slash', ramp: 'dust', stage: [0, 2], ms: 300, r: [3.0, 3.25], width: [1.25, 0.8], span: [-1.35, 1.35], roll: -0.4, lift: 0.3 },
    { k: 'burst', at: 60, shape: 'puff', n: 6, ramp: 'haze', stage: [0.6, 2.8], life: [320, 560], size: [0.18, 0.36], curve: 'puff', along: [4, 8], cone: 0.9, up: [0.2, 1], drag: 4, align: 'tumble', spin: [1, 3] },
  ],
  champion: GREATSWORD,
  commander: GREATSWORD,
  // Played from a chest three metres up: brought down to where the paw goes, or the camera sees the ribbon edge-on.
  worldboss: [
    { k: 'arc', style: 'slash', ramp: 'ember', stage: [0.1, 2.2], ms: 440, r: [4.9, 5.6], width: [2.8, 1.8], span: [-1.4, 1.4], y: -1.9, roll: 0.2, lift: 0.7 },
    { k: 'arc', at: 30, style: 'slash', ramp: 'obsidian', stage: [0, 2], ms: 380, r: [3.6, 4.0], width: [1.1, 0.6], span: [-1.3, 1.3], y: -1.5, roll: 0.26 },
    { k: 'burst', at: 70, shape: 'puff', n: 12, ramp: 'haze', stage: [0.4, 2.8], life: [380, 700], size: [0.35, 0.7], curve: 'puff', along: [6, 12], cone: 1.0, up: [-1, 0.6], drag: 3.4, align: 'tumble', spin: [1, 3] },
    { k: 'burst', at: 60, shape: 'shard', n: 14, ramp: 'ember', stage: [0, 3], glow: 1, life: [260, 520], size: [0.08, 0.16], long: 2.2, stretch: 0.2, along: [6, 14], cone: 1.0, up: [-2, 1.5], drag: 2 },
  ],
  ...VALE_SWING,
  cinderling: [{ k: 'burst', shape: 'flame', n: 5, ramp: 'ember', stage: [0.2, 3.4], glow: 1, life: [180, 320], size: [0.1, 0.18], long: 1.5, along: [3, 6], cone: 0.7, drag: 5 }],
};
const REALM_SWING: Seq = [{ k: 'arc', style: 'slash', ramp: 'steel', stage: [0.2, 2.2], ms: 200, r: [1.5, 1.65], width: [0.4, 0.24], span: [-1.2, 1.2], roll: 0.6 }];
const REALM_SWING_BIG: Seq = [{ k: 'arc', style: 'slash', ramp: 'dust', stage: [0.2, 2.2], ms: 300, r: [2.9, 3.15], width: [1.05, 0.7], span: [-1.35, 1.35], roll: -0.35, lift: 0.3 }];
/** By its own name, by the body it borrows, or by its size. */
export const autoSwingOf = (def: string): Seq => { const d = (ENEMIES as Readonly<Record<string, { body?: string; radius: number }>>)[def]; return AUTO_SWING[def] ?? (d?.body ? AUTO_SWING[d.body] ?? (d.radius > 0.9 ? REALM_SWING_BIG : REALM_SWING) : AUTO_SWING.skirmisher!); };

/** Heavy hitters land with more than sparks. */
export const HEAVY_AUTO: Seq = [...HITS.physical, { k: 'decal', style: 'shock', ramp: 'dust', stage: [0.2, 1.8], ms: 320, r: [0.3, 1.7], width: 0.45, ease: 'outQ', hold: 0.2, alpha: 0.8 }];
