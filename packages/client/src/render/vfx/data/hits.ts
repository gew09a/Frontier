import type { School } from '@frontier/shared';
import type { Seq } from '../core/stage.ts';

/**
 * What being hit looks like, per school, at medium strength. The caller scales by tier and crit.
 * One recipe throughout: a hard-edged star for the contact frame, a directional spray that says
 * where the blow came from, and a few heavier pieces that fall and give it weight.
 */
export const HITS: Readonly<Record<School, Seq>> = {
  physical: [
    { k: 'glyph', glyph: 'star', ramp: 'brass', stage: [0, 1.4], ms: 130, size: [0.7, 1.7], ease: 'outQ', hold: 0.3, flash: true },
    { k: 'burst', shape: 'shard', n: 11, ramp: 'brass', stage: [0, 2.8], glow: 1, life: [170, 340], size: [0.05, 0.09], long: 2, stretch: 0.42, along: [6, 13], cone: 0.75, up: [0, 2.5], gravity: 20, drag: 2 },
    { k: 'burst', shape: 'chunk', n: 4, ramp: 'obsidian', stage: [0.4, 1.6], life: [420, 760], size: [0.09, 0.17], along: [2, 5], cone: 1.0, up: [2, 4.5], gravity: 19, bounce: 0.32, align: 'tumble', spin: [8, 16] },
  ],
  fire: [
    { k: 'glyph', glyph: 'star', ramp: 'fire', stage: [0, 1.4], ms: 160, size: [1.3, 2.7], ease: 'outQ', hold: 0.28, flash: true },
    // The body of it: licks thrown outward that turn upward as they slow.
    { k: 'burst', shape: 'flame', n: 13, ramp: 'fire', stage: [0.2, 3.6], glow: 1, life: [280, 540], size: [0.32, 0.62], long: 1.25, stretch: 0.09, out: [3, 6.4], up: [0.6, 3], drag: 4, gravity: -6 },
    { k: 'burst', shape: 'shard', n: 10, ramp: 'fire', stage: [0, 3], glow: 1, life: [300, 640], size: [0.05, 0.1], long: 2, stretch: 0.3, along: [4, 10], cone: 0.9, up: [1, 4.5], gravity: 14, bounce: 0.3 },
    { k: 'burst', at: 90, shape: 'puff', n: 5, ramp: 'soot', stage: [1, 4], life: [420, 720], size: [0.34, 0.62], curve: 'puff', align: 'tumble', spin: [1, 3], out: [0.6, 1.4], up: [1.4, 2.6], drag: 2 },
  ],
  frost: [
    { k: 'glyph', glyph: 'star', ramp: 'frost', stage: [0, 1.4], ms: 130, size: [0.6, 1.5], ease: 'outQ', hold: 0.3, flash: true },
    { k: 'burst', shape: 'crystal', n: 5, ramp: 'frost', stage: [0.3, 1.6], glow: 0.2, life: [260, 420], size: [0.12, 0.2], long: 2.4, out: [1.6, 3.2], drag: 7 },
    { k: 'burst', shape: 'shard', n: 8, ramp: 'frost', stage: [0, 2], glow: 0.4, life: [320, 560], size: [0.05, 0.1], long: 1.8, out: [2.5, 5.5], up: [1, 3], gravity: 14, bounce: 0.25, align: 'tumble', spin: [6, 14] },
  ],
  arcane: [
    { k: 'glyph', glyph: 'star', ramp: 'arcane', stage: [0, 1.4], ms: 130, size: [0.6, 1.5], ease: 'outQ', hold: 0.3, flash: true },
    { k: 'burst', shape: 'shard', n: 9, ramp: 'arcane', stage: [0, 3], glow: 1, life: [180, 340], size: [0.06, 0.11], long: 2.2, stretch: 0.2, out: [3, 7], drag: 5 },
  ],
  nature: [
    { k: 'glyph', glyph: 'star', ramp: 'nature', stage: [0, 1.4], ms: 130, size: [0.8, 1.9], ease: 'outQ', hold: 0.3, flash: true },
    // Venom is heavy and wet: it falls, sticks and shrinks. No sparks.
    { k: 'burst', shape: 'puff', n: 14, ramp: 'nature', stage: [0, 2.6], glow: 0.25, life: [420, 760], size: [0.13, 0.32], along: [1.5, 4], cone: 1.1, up: [1, 3.4], gravity: 17, bounce: 0, align: 'tumble', spin: [3, 8] },
    { k: 'burst', shape: 'puff', n: 5, ramp: 'nature', stage: [1.2, 3.2], life: [420, 640], size: [0.36, 0.62], curve: 'puff', align: 'tumble', spin: [1, 3], out: [0.6, 1.3], up: [0.3, 0.9], drag: 3 },
  ],
  holy: [
    { k: 'glyph', glyph: 'star', ramp: 'holy', stage: [0, 1.4], ms: 140, size: [0.6, 1.5], ease: 'outQ', hold: 0.3, flash: true },
    { k: 'burst', shape: 'shard', n: 10, ramp: 'holy', stage: [0, 2], glow: 1, life: [260, 460], size: [0.05, 0.1], long: 2, stretch: 0.2, out: [2.5, 6], drag: 4 },
  ],
  shadow: [
    { k: 'glyph', glyph: 'star', ramp: 'shadow', stage: [0, 1.4], ms: 160, size: [0.8, 2.0], ease: 'outQ', hold: 0.3, flash: true },
    { k: 'burst', shape: 'shard', n: 8, ramp: 'obsidian', stage: [0.6, 2.4], life: [340, 620], size: [0.08, 0.16], long: 2.6, along: [3, 8], cone: 0.9, up: [1, 3.5], gravity: 16, bounce: 0.2, align: 'tumble', spin: [8, 16] },
    { k: 'burst', shape: 'flame', n: 6, ramp: 'shadow', stage: [0.4, 3.6], glow: 1, life: [240, 460], size: [0.18, 0.32], long: 1.3, out: [1.8, 3.8], up: [0.4, 1.8], drag: 4, gravity: -3 },
  ],
};

/** Added on top of any hit that crits: a second, bigger star on a later beat and heavier spray. */
export const CRIT: Seq = [
  { k: 'glyph', glyph: 'glint', ramp: 'brass', ms: 220, size: [2.8, 4.6], ease: 'outQ', hold: 0.4, aspect: 0.7, flash: true },
  { k: 'glyph', at: 35, glyph: 'star', ramp: 'brass', stage: [0, 1.4], ms: 190, size: [1.2, 2.8], ease: 'outQ', hold: 0.22, flash: true },
  { k: 'burst', shape: 'shard', n: 14, ramp: 'brass', stage: [0, 2.6], glow: 1, life: [260, 480], size: [0.08, 0.13], long: 2, stretch: 0.35, out: [7, 13], drag: 4 },
];
/** Rings are kept for things that matter: a real ability critting, a cast broken, a level gained. */
export const CRIT_RING: Seq = [{ k: 'glyph', at: 55, glyph: 'ring', ramp: 'brass', stage: [0.6, 1.8], ms: 210, size: [1.7, 3.2], hold: 0.1, alpha: 0.6 }];

/** Hits on players: warm steel and cloth come off, never obsidian; and nothing covers the hero for long. */
export const HURT: Seq = [
  { k: 'glyph', glyph: 'star', ramp: 'rage', stage: [0, 1.4], ms: 110, size: [0.5, 1.3], ease: 'outQ', hold: 0.3, flash: true },
  { k: 'burst', shape: 'shard', n: 7, ramp: 'rage', stage: [0, 2.6], glow: 0.8, life: [160, 300], size: [0.05, 0.08], long: 2, stretch: 0.35, along: [4, 9], cone: 0.9, up: [0, 2.5], gravity: 18 },
  { k: 'burst', shape: 'chunk', n: 3, ramp: 'steel', stage: [0.4, 1.6], life: [380, 620], size: [0.06, 0.1], along: [2, 4], cone: 1, up: [2, 4], gravity: 19, bounce: 0.3, align: 'tumble', spin: [8, 16] },
];

/** Struck but unhurt: evading or protected. Grey, small, clearly "no". */
export const IMMUNE: Seq = [
  { k: 'arc', style: 'ring', plane: 'wall', ramp: 'wind', stage: [1, 3], ms: 220, r: [0.4, 1.0], width: [0.1, 0.04], hold: 0.3 },
  { k: 'burst', shape: 'shard', n: 4, ramp: 'wind', stage: [1, 3], life: [180, 300], size: [0.04, 0.06], long: 2, stretch: 0.2, out: [2, 4], drag: 5 },
];

/** One tick of a damage-over-time effect. Barely there. */
export const DOT: Readonly<Partial<Record<School, Seq>>> = {
  nature: [{ k: 'burst', shape: 'puff', n: 4, ramp: 'nature', stage: [0, 2.6], glow: 0.3, life: [380, 620], size: [0.06, 0.12], from: { k: 'ball', r: 0.35 }, out: [0.4, 1.2], up: [0.8, 2], gravity: 13, bounce: 0, align: 'tumble' }],
  physical: [{ k: 'burst', shape: 'shard', n: 6, ramp: 'blood', stage: [0, 2.4], glow: 0.12, life: [340, 600], size: [0.05, 0.09], long: 1.8, stretch: 0.14, from: { k: 'ball', r: 0.25 }, out: [0.4, 1.4], up: [0.4, 1.6], gravity: 16, bounce: 0 }],
  fire: [{ k: 'burst', shape: 'flame', n: 4, ramp: 'fire', stage: [0.4, 3.4], glow: 1, life: [260, 420], size: [0.1, 0.18], from: { k: 'ball', r: 0.35 }, up: [1, 2] }],
};

export const HEAL_DIRECT: Seq = [
  { k: 'decal', style: 'bless', ramp: 'holy', stage: [0, 0.6], ms: 700, r: [0.35, 1.5], width: 0.07, ease: 'outQ', hold: 0.45 },
  { k: 'line', glyph: 'shaft', axis: 'up', ramp: 'holy', stage: [0.6, 1.6], ms: 460, len: [2.2, 3.6], width: [1.5, 1.05], alpha: 0.5, add: 0.45, hold: 0.15 },
  { k: 'burst', shape: 'shard', n: 20, ramp: 'holy', stage: [0.2, 3], glow: 1, life: [620, 980], size: [0.11, 0.19], long: 1.7, curve: 'soft', orbit: { r: [1.05, 0.42], h: [0.05, 2.5], turns: [0.5, 0.8], ease: 'out' }, over: 160, follow: true },
  { k: 'burst', shape: 'plus', n: 5, ramp: 'holy', stage: [1, 3], glow: 0.6, life: [760, 980], size: [0.3, 0.44], curve: 'puff', from: { k: 'rim', r: 0.55, y: 1.2, jitter: 0.5 }, up: [1.1, 1.6], drag: 0.8, align: 'face', over: 200 },
];

/** One tick of a heal over time. */
export const HOT: Seq = [
  { k: 'burst', shape: 'shard', n: 6, ramp: 'holy', stage: [0.6, 3], glow: 1, life: [560, 820], size: [0.08, 0.13], long: 1.6, curve: 'soft', orbit: { r: [0.8, 0.45], h: [0.3, 1.9], turns: [0.2, 0.4], ease: 'lin' }, follow: true },
];
