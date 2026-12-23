import type { RampName } from '../core/ramps.ts';
import type { ArcLayer, BurstLayer, Layer, Seq } from '../core/stage.ts';
import type { AbilityFx, CastFx } from './types.ts';

/**
 * Effects of Briarvale's creatures. Rule of this zone: beasts and bandits throw dirt and shed dark
 * blood, never sparks; burrowkin mean fire, wax and smoke; spiders wet green and pale silk; the
 * barrow dead burn cold. Radii are those of the ability data.
 */
const DEG = Math.PI / 180;

const dirt = (n: number, r: number, o: Partial<BurstLayer> = {}): BurstLayer => ({ k: 'burst', shape: 'puff', n, ramp: 'haze', stage: [0.8, 3.2], life: [320, 640], size: [0.16, 0.36], curve: 'puff', from: { k: 'rim', r, jitter: 0.5, y: 0.1 }, out: [0.8, 2.2], up: [0.3, 1.3], drag: 3.6, align: 'tumble', spin: [1, 3], ...o });
const clods = (n: number, r: number, o: Partial<BurstLayer> = {}): BurstLayer => ({ k: 'burst', shape: 'chunk', n, ramp: 'mud', stage: [0.4, 2.2], life: [440, 860], size: [0.07, 0.18], from: { k: 'disc', r, y: 0.1 }, out: [1.2, 3.2], up: [2.4, 5.5], gravity: 19, bounce: 0.25, align: 'tumble', spin: [6, 14], ...o });
/** Dark, heavy, soon on the ground. It says "that went in", not "look at this". */
export const drops = (n: number, o: Partial<BurstLayer> = {}): BurstLayer => ({ k: 'burst', shape: 'shard', n, ramp: 'blood', stage: [0.2, 2.6], glow: 0.12, life: [280, 560], size: [0.05, 0.1], long: 1.7, stretch: 0.16, along: [2, 6.5], cone: 0.9, up: [0.4, 2.8], gravity: 19, bounce: 0, ...o });
const smoke = (n: number, r: number, o: Partial<BurstLayer> = {}): BurstLayer => ({ k: 'burst', shape: 'puff', n, ramp: 'soot', stage: [1.4, 4], life: [700, 1500], size: [0.35, 0.8], curve: 'puff', from: { k: 'disc', r, y: 0.3 }, out: [0.4, 1.4], up: [1.2, 3], drag: 1.6, align: 'tumble', spin: [0.4, 1.6], ...o });
/** Claw marks: parallel strokes, all in one direction, close together. */
const claws = (r: number, span: number, ramp: RampName, o: { y?: number; ms?: number; roll?: number } = {}): ArcLayer[] =>
  [0, 1, 2].map((i): ArcLayer => ({ k: 'arc', at: i * 16, style: 'slash', ramp, stage: [0, 2], ms: o.ms ?? 230, r: [r * (0.62 + i * 0.17), r * (0.68 + i * 0.17)], width: [r * 0.15, r * 0.09], span: [-span, span], y: (o.y ?? 0) + (i - 1) * 0.22, roll: o.roll ?? 0.2, lift: r * 0.09 }));

/** Effort without magic: dust pulled up round the feet, so a physical wind-up still has something to look at. */
const strain = (o: { r?: number; dust?: number; anchor?: CastFx['anchor']; ramp?: RampName; size?: number } = {}): CastFx => ({
  anchor: o.anchor ?? 'chest', gather: { shape: 'puff', ramp: 'haze', rate: [0, 0], r: 0.4, size: 0.05, long: 1, glow: 0, stage: [2, 3] },
  rise: { shape: 'puff', ramp: o.ramp ?? 'haze', rate: [5, o.dust ?? 18], r: o.r ?? 0.8, size: o.size ?? 0.16, up: [0.4, 1.2], glow: 0 },
});
const magic = (ramp: RampName, k = 1, o: { points?: number; shape?: 'shard' | 'chunk' | 'flame'; rise?: CastFx['rise']; anchor?: CastFx['anchor'] } = {}): CastFx => ({
  anchor: o.anchor ?? 'muzzle',
  gather: { shape: 'shard', ramp, rate: [8, 26 * k], r: 0.95 * k, size: 0.07 * k, long: 2.4, glow: 0.8, stage: [3, 0.5] },
  core: { shape: o.shape ?? 'chunk', ramp, size: [0.1, 0.4 * k], orbiters: 3, orbitR: [0.5 * k, 0.36 * k], halo: 0.85 * k },
  sigil: { ramp, r: 1.1 * k, points: o.points ?? 3, stage: 1.8 }, ...(o.rise ? { rise: o.rise } : {}),
});

/** A call for help: what answers comes out of the ground, so that is where it shows. */
const summons = (ramp: RampName, r: number, voice: readonly Layer[] = []): AbilityFx => ({
  cast: { anchor: 'head', gather: { shape: 'shard', ramp, rate: [4, 18], r: 1.3, size: 0.07, long: 2.2, glow: 0.6, stage: [3, 0.8] }, rise: { shape: 'puff', ramp: ramp === 'wind' ? 'haze' : 'soot', rate: [4, 18], r: 1.6, size: 0.2, up: [0.6, 1.6], glow: 0 } },
  release: [
    ...[0, 130, 260].map((at): ArcLayer => ({ k: 'arc', at, style: 'ring', ramp, stage: [0.6, 2.8], ms: 620, r: [0.4, r], width: [0.34, 0.06], hold: 0.2, lift: 0.2 })), ...voice, { k: 'shake', amount: 0.2 },
  ],
  ground: [{ k: 'decal', style: 'shock', ramp: 'haze', stage: [0.6, 2.4], ms: 640, r: [0.6, r * 0.9], width: 1.1, ease: 'outQ', hold: 0.2 }, dirt(14, 1.6, { size: [0.24, 0.52] })],
});

/** A real powder keg: white heart, red fire, staves in the air, and smoke that stays to argue. */
const kaboom = (r: number, k = 1): Seq => [
  { k: 'glyph', glyph: 'star', ramp: 'fire', stage: [0, 1.4], ms: 170, size: [r * 0.7, r * 1.7], y: 0.7, ease: 'outQ', hold: 0.25, flash: true },
  { k: 'decal', style: 'scorch', ramp: 'ash', stage: [2.2, 3], ms: 3000, r: [r * 0.55, r * 0.98], ease: 'outQ', grow: 0.18, hold: 0.6, hot: 0.4, alpha: 0.92 },
  { k: 'decal', style: 'shock', ramp: 'fire', stage: [0, 2.4], ms: 360, r: [r * 0.25, r * 1.12], width: 1.1, ease: 'outQ', hold: 0.25 },
  { k: 'burst', shape: 'flame', n: Math.round(22 * k), ramp: 'fire', stage: [0.1, 3.8], glow: 1, life: [300, 620], size: [0.4, 0.8], long: 1.8, stretch: 0.13, tipFirst: true, from: { k: 'disc', r: r * 0.42, y: 0.25 }, out: [2, 5.4], up: [3, 8], drag: 3.4 },
  { k: 'burst', shape: 'chunk', n: Math.round(8 * k), ramp: 'fire', stage: [0.4, 3], glow: 1, life: [240, 420], size: [0.5, 0.95], curve: 'puff', from: { k: 'ball', r: r * 0.25 }, out: [1.4, 3.2], up: [1.4, 3.6], drag: 4, align: 'tumble', spin: [2, 6] },
  { k: 'burst', shape: 'shard', n: Math.round(13 * k), ramp: 'leaf', stage: [0.8, 3], life: [620, 1200], size: [0.09, 0.17], long: 3.2, from: { k: 'ball', r: 0.3 }, out: [3.5, 8], up: [4, 10], gravity: 19, bounce: 0.3, align: 'tumble', spin: [8, 18] },
  { k: 'burst', shape: 'shard', n: Math.round(16 * k), ramp: 'ember', stage: [0, 3], glow: 1, life: [500, 1100], size: [0.045, 0.09], long: 2, stretch: 0.2, from: { k: 'ball', r: 0.4 }, out: [3, 8], up: [3, 9], gravity: 12, drag: 0.8, bounce: 0.2 },
  smoke(Math.round(13 * k), r * 0.6, { at: 60, size: [0.55, 1.15], life: [900, 1900], up: [1.6, 4] }),
];

const splash = (r: number, n: number): BurstLayer[] => [
  { k: 'burst', shape: 'puff', n, ramp: 'brine', stage: [0.2, 2.6], glow: 0.3, life: [340, 700], size: [0.1, 0.26], from: { k: 'disc', r: r * 0.4, y: 0.1 }, out: [1.4, 3.8], up: [2.5, 6], gravity: 17, bounce: 0, align: 'tumble', spin: [3, 8] },
  { k: 'burst', shape: 'shard', n, ramp: 'brine', stage: [0, 2], glow: 0.5, life: [300, 640], size: [0.04, 0.08], long: 2.2, stretch: 0.18, from: { k: 'disc', r: r * 0.4, y: 0.1 }, out: [2, 5], up: [3, 7], gravity: 17, bounce: 0 },
];

const MUDDIED: Seq = [{ k: 'glyph', glyph: 'star', ramp: 'mud', stage: [0, 1.6], ms: 140, size: [0.6, 1.6], ease: 'outQ', hold: 0.3 }, clods(8, 0.3, { from: { k: 'ball', r: 0.2 }, along: [1, 4], cone: 1.2 }), ...splash(0.4, 5)];
const POISONED: Seq = [{ k: 'glyph', glyph: 'star', ramp: 'venom', stage: [0, 1.6], ms: 140, size: [0.6, 1.5], ease: 'outQ', hold: 0.3, flash: true }, { k: 'burst', shape: 'puff', n: 11, ramp: 'venom', stage: [0, 2.8], glow: 0.3, life: [380, 700], size: [0.07, 0.18], along: [1, 3.4], cone: 1.1, up: [0.8, 2.6], gravity: 17, bounce: 0, align: 'tumble', spin: [3, 8] }];
const CHILLED: Seq = [{ k: 'glyph', glyph: 'star', ramp: 'grave', stage: [0, 1.8], ms: 170, size: [0.9, 2.2], ease: 'outQ', hold: 0.28, flash: true }, { k: 'burst', shape: 'flame', n: 9, ramp: 'grave', stage: [0.3, 3.8], glow: 1, life: [300, 620], size: [0.18, 0.34], long: 1.5, tipFirst: true, out: [1.2, 3], up: [0.8, 2.6], drag: 3 }, { k: 'burst', shape: 'chunk', n: 5, ramp: 'bone', stage: [0.6, 2.4], life: [420, 760], size: [0.05, 0.11], along: [2, 5], cone: 1.1, up: [1.4, 3.6], gravity: 18, bounce: 0.3, align: 'tumble', spin: [8, 16] }];

export const VALE_FX: Readonly<Record<string, AbilityFx>> = {
  // ── Beasts ──
  e_boar_charge: {
    cast: strain({ r: 0.9, dust: 30, ramp: 'dust', size: 0.2 }),
    release: [{ k: 'line', glyph: 'streak', axis: 'along', ramp: 'dust', stage: [0.8, 2.6], ms: 380, len: [1.2, 3.4], width: [0.95, 0.5], follow: true, hold: 0.45, alpha: 0.7 }],
    ground: [dirt(12, 0.4, { along: [-6, -2.5], cone: 0.7, size: [0.22, 0.48] }), clods(7, 0.3, { along: [-5, -2], cone: 0.8 })],
    swing: [{ k: 'arc', style: 'slash', ramp: 'bone', stage: [0, 2], ms: 230, r: [1.5, 1.75], width: [0.42, 0.2], span: [-1.3, 1.0], roll: 1.35, y: -0.1 }],
    impact: [{ k: 'glyph', glyph: 'star', ramp: 'bone', stage: [0, 1.4], ms: 150, size: [0.9, 2.1], ease: 'outQ', hold: 0.28, flash: true }, drops(9), dirt(6, 0.3), { k: 'shake', amount: 0.16 }],
  },
  e_hamstring: { swing: [{ k: 'arc', style: 'slash', ramp: 'bone', stage: [0.2, 2], ms: 190, r: [1.15, 1.35], width: [0.3, 0.16], span: [-1.1, 1.1], y: -0.5, roll: -0.25 }], impact: [{ k: 'glyph', glyph: 'star', ramp: 'blood', stage: [0, 1.6], ms: 130, size: [0.5, 1.2], y: -0.5, ease: 'outQ', hold: 0.3 }, drops(12, { along: [1.5, 5], up: [0, 1.6] })] },
  e_pounce: {
    cast: strain({ r: 1.1, dust: 26 }),
    ground: [dirt(12, 0.5, { along: [-4.5, -2], cone: 0.8, size: [0.24, 0.5] })],
    release: [{ k: 'line', glyph: 'streak', axis: 'along', ramp: 'wind', stage: [0.8, 2.6], ms: 340, len: [1.2, 3.2], width: [1.1, 0.5], follow: true, hold: 0.4, alpha: 0.6 }],
    land: [...claws(2.8, 1.3, 'bone', { y: 0.8, ms: 300 }), { k: 'shake', amount: 0.36 }, { k: 'decal', at: 40, style: 'shock', ramp: 'dust', stage: [0.2, 2.2], ms: 420, r: [0.8, 2.9], width: 0.8, ease: 'outQ', hold: 0.25 }, dirt(14, 1.2, { at: 40, size: [0.24, 0.5] }), clods(9, 1.0, { at: 40 })],
  },
  e_call_pack: summons('wind', 7),
  e_maul_swipe: {
    cast: strain({ r: 1.3, dust: 20 }),
    land: [...claws(5.4, 63 * DEG, 'bone', { y: 1.0, ms: 330 }), { k: 'decal', style: 'blade', ramp: 'dust', stage: [0.2, 1.8], ms: 520, r: [5.6, 5.6], width: 63 * DEG, sweep: 0.4, hold: 0.4 }, dirt(12, 0.4, { along: [5, 11], cone: 1.0, up: [0.2, 1], size: [0.26, 0.56] }), clods(9, 0.6, { along: [4, 9], cone: 0.95 }), { k: 'shake', amount: 0.36 }],
  },

  // ── Boglings ──
  e_bog_leap: { ground: [...splash(0.6, 8), { k: 'decal', style: 'shock', ramp: 'mud', stage: [1, 2.6], ms: 380, r: [0.3, 1.4], width: 0.4, ease: 'outQ', hold: 0.2 }], swing: [{ k: 'arc', style: 'slash', ramp: 'bone', stage: [0.2, 2], ms: 200, r: [1.3, 1.5], width: [0.36, 0.2], span: [-1.2, 1.2], roll: 0.8 }], impact: [{ k: 'glyph', glyph: 'star', ramp: 'bone', stage: [0, 1.4], ms: 130, size: [0.6, 1.5], ease: 'outQ', hold: 0.3, flash: true }, drops(7), ...splash(0.4, 5)] },
  e_brine_bolt: {
    cast: magic('brine', 1, { points: 5 }),
    release: [{ k: 'glyph', glyph: 'star', ramp: 'brine', stage: [0, 1.6], ms: 140, size: [0.5, 1.4], ease: 'outQ', hold: 0.3 }, { k: 'burst', shape: 'shard', n: 8, ramp: 'brine', stage: [0, 2.6], glow: 0.6, life: [220, 400], size: [0.05, 0.1], long: 2, stretch: 0.2, along: [2.5, 6], cone: 0.9, gravity: 10, drag: 3 }],
    bolt: { head: 'glob', ramp: 'brine', size: 0.38, streak: [1.5, 0.36], halo: 0.7, lob: 0.06, trail: { every: 0.36, spec: { shape: 'puff', n: 1, ramp: 'brine', stage: [1, 3], glow: 0.3, life: [260, 460], size: [0.05, 0.12], out: [0.1, 0.5], gravity: 12, bounce: 0, align: 'tumble' } } },
    impact: [{ k: 'glyph', glyph: 'star', ramp: 'brine', stage: [0, 1.6], ms: 150, size: [0.9, 2], ease: 'outQ', hold: 0.28, flash: true }, ...splash(0.7, 11)],
    impactGround: [{ k: 'decal', style: 'scorch', ramp: 'brine', stage: [3, 3.6], ms: 1700, r: [0.5, 1.15], ease: 'outQ', hold: 0.5, alpha: 0.7 }],
  },
  e_geyser: {
    cast: { ...magic('brine', 0.9, { points: 5 }), rise: { shape: 'shard', ramp: 'brine', rate: [6, 26], r: 1.2, size: 0.07, up: [1.4, 3], glow: 0.5 } },
    brew: { rate: [10, 46], spec: { shape: 'puff', n: 1, ramp: 'brine', stage: [0.6, 2.6], glow: 0.3, life: [240, 460], size: [0.07, 0.17], curve: 'puff', from: { k: 'disc', r: 2.3, y: 0.05 }, up: [0.8, 2.2], gravity: 6 } },
    land: [
      { k: 'line', glyph: 'shaft', axis: 'up', ramp: 'brine', stage: [0.8, 2.2], ms: 620, len: [3, 6.2], width: [2.6, 1.7], ease: 'outQ', alpha: 0.6, add: 0.2, hold: 0.3 },
      { k: 'burst', shape: 'puff', n: 26, ramp: 'brine', stage: [0.1, 2.8], glow: 0.3, life: [520, 980], size: [0.24, 0.6], from: { k: 'disc', r: 1.1, y: 0.1 }, out: [0.3, 1.6], up: [7, 13], gravity: 20, bounce: 0, align: 'tumble', spin: [2, 7], over: 160 },
      { k: 'burst', shape: 'shard', n: 24, ramp: 'brine', stage: [0, 2.2], glow: 0.5, life: [500, 900], size: [0.06, 0.13], long: 2.2, stretch: 0.14, from: { k: 'disc', r: 1.7, y: 0.1 }, out: [1, 3.4], up: [4, 10], gravity: 18, bounce: 0 },
      { k: 'decal', style: 'shock', ramp: 'brine', stage: [0.4, 2.6], ms: 480, r: [0.8, 3.1], width: 0.7, ease: 'outQ', hold: 0.25 }, { k: 'decal', style: 'scorch', ramp: 'brine', stage: [3, 3.6], ms: 2600, r: [1.5, 2.7], ease: 'outQ', grow: 0.2, hold: 0.5, alpha: 0.7 }, { k: 'shake', amount: 0.3 },
    ],
  },
  e_mudwave: {
    cast: { ...magic('mud', 1.2, { points: 4 }), rise: { shape: 'chunk', ramp: 'mud', rate: [8, 36], r: 2.2, size: 0.17, up: [1, 2.8], glow: 0 } },
    land: [
      ...[0, 70].map((at, i): ArcLayer => ({ k: 'arc', at, style: 'crescent', ramp: i ? 'brine' : 'mud', stage: [0, 2.2], ms: 480, r: [1.6, 8.2 - i * 1.4], width: [2.2 - i, 1.1 - i * 0.5], span: [81 * DEG, 81 * DEG], y: 0.3, lift: 1.5 - i * 0.6, hold: 0.55, ease: 'outQ' })),
      // The wave itself: heavy lumps thrown the length of the cone, the fastest in front.
      { k: 'burst', shape: 'puff', n: 46, ramp: 'mud', stage: [0, 2.6], life: [460, 900], size: [0.4, 1.05], along: [6, 26], cone: 0.68, up: [1.5, 5], gravity: 15, drag: 2.2, bounce: 0, align: 'tumble', spin: [2, 6], over: 90 },
      { k: 'burst', shape: 'chunk', n: 20, ramp: 'mud', stage: [0.2, 2.2], life: [560, 1000], size: [0.14, 0.34], along: [9, 24], cone: 0.68, up: [3, 7], gravity: 20, drag: 1.6, bounce: 0.1, align: 'tumble', spin: [5, 13] },
      { k: 'burst', shape: 'shard', n: 22, ramp: 'brine', stage: [0, 2.2], glow: 0.4, life: [380, 700], size: [0.05, 0.1], long: 2.4, stretch: 0.12, along: [10, 26], cone: 0.68, up: [2, 6], gravity: 17, drag: 1.6, bounce: 0 },
      { k: 'decal', style: 'blade', ramp: 'mud', stage: [1.6, 3], ms: 2400, r: [8.5, 8.5], width: 40.5 * DEG, sweep: 0.2, hold: 0.6 }, { k: 'shake', amount: 0.5 },
    ],
    impact: MUDDIED,
  },

  // ── Burrowkin ──
  e_candle_flick: {
    release: [{ k: 'burst', shape: 'flame', n: 5, ramp: 'fire', stage: [0.4, 3.2], glow: 1, life: [180, 320], size: [0.07, 0.14], long: 1.8, along: [3, 7], cone: 0.35, up: [0, 1], drag: 3 }],
    swing: [{ k: 'burst', shape: 'puff', n: 6, ramp: 'wax', stage: [0, 1.8], glow: 0.3, life: [240, 420], size: [0.05, 0.11], along: [5, 9], cone: 0.35, up: [0.4, 1.6], gravity: 12, align: 'tumble' }],
    impact: [{ k: 'glyph', glyph: 'star', ramp: 'fire', stage: [0.4, 2], ms: 140, size: [0.5, 1.3], ease: 'outQ', hold: 0.3 }, { k: 'burst', shape: 'puff', n: 9, ramp: 'wax', stage: [0, 2], glow: 0.3, life: [380, 700], size: [0.06, 0.14], out: [0.8, 2.4], up: [0.4, 2], gravity: 15, bounce: 0, align: 'tumble' }, { k: 'burst', shape: 'flame', n: 6, ramp: 'fire', stage: [0.6, 3.6], glow: 1, life: [240, 460], size: [0.1, 0.2], long: 1.6, tipFirst: true, out: [0.4, 1.2], up: [1, 2.6], drag: 2 }],
  },
  e_rock_toss: {
    cast: strain({ r: 0.5, dust: 8 }), release: [dirt(4, 0.1, { from: { k: 'ball', r: 0.1 }, size: [0.07, 0.15] })],
    bolt: { head: 'boulder', ramp: 'slag', size: 0.3, streak: [1.3, 0.2], lob: 0.09, trail: { every: 0.6, spec: { shape: 'puff', n: 1, ramp: 'haze', stage: [1, 3], life: [180, 320], size: [0.05, 0.1], curve: 'puff', out: [0.1, 0.3], drag: 2, align: 'tumble' } } },
    impact: [{ k: 'glyph', glyph: 'star', ramp: 'dust', stage: [0, 1.4], ms: 130, size: [0.6, 1.5], ease: 'outQ', hold: 0.3, flash: true }, { k: 'burst', shape: 'chunk', n: 8, ramp: 'slag', stage: [0, 1.8], life: [380, 700], size: [0.06, 0.14], along: [1.5, 4.5], cone: 1.2, up: [1.5, 4], gravity: 19, bounce: 0.3, align: 'tumble', spin: [8, 16] }, dirt(4, 0.2)],
  },
  e_toss_keg: {
    cast: { anchor: 'muzzle', gather: { shape: 'shard', ramp: 'fire', rate: [10, 40], r: 0.45, size: 0.045, long: 2.4, glow: 1, stage: [0, 2.4] }, rise: { shape: 'puff', ramp: 'soot', rate: [3, 14], r: 0.5, size: 0.14, up: [1.2, 2.6], glow: 0 } },
    thrown: { what: 'keg', ms: 460, arc: 0.22 }, land: [...kaboom(3), { k: 'shake', amount: 0.5 }],
  },
  e_keg_rain: {
    cast: { anchor: 'muzzle', gather: { shape: 'shard', ramp: 'fire', rate: [16, 60], r: 0.8, size: 0.06, long: 2.4, glow: 1, stage: [0, 2.4] }, sigil: { ramp: 'wax', r: 1.8, points: 7, stage: 1.6 }, rise: { shape: 'flame', ramp: 'fire', rate: [5, 22], r: 1.5, size: 0.11, up: [1.4, 3], glow: 1 } },
    release: [smoke(7, 0.6), { k: 'burst', shape: 'shard', n: 12, ramp: 'fire', stage: [0, 3], glow: 1, life: [260, 520], size: [0.05, 0.1], long: 2, out: [2, 5], up: [2, 5], gravity: 8 }],
    thrown: { what: 'keg', ms: 1000, arc: 0.7 }, land: [...kaboom(3, 0.8), { k: 'shake', amount: 0.42 }],
  },

  // ── Spiders ──
  e_venom_bite: { swing: [{ k: 'arc', style: 'slash', ramp: 'venom', stage: [0.4, 2.6], ms: 170, r: [0.95, 1.1], width: [0.22, 0.1], span: [-0.9, 0.9], roll: 1.4 }], impact: [...POISONED, drops(4)] },
  e_web_shot: {
    cast: { anchor: 'muzzle', gather: { shape: 'shard', ramp: 'silk', rate: [16, 54], r: 1.1, size: 0.045, long: 9, glow: 0.4, stage: [1.6, 0] }, core: { shape: 'chunk', ramp: 'silk', size: [0.12, 0.5], orbiters: 4, orbitR: [0.6, 0.38], halo: 0.7 } },
    release: [{ k: 'burst', shape: 'shard', n: 9, ramp: 'silk', stage: [0, 2], glow: 0.4, life: [200, 380], size: [0.02, 0.035], long: 9, along: [3, 8], cone: 0.5, drag: 4 }],
    bolt: { head: 'web', ramp: 'silk', size: 0.44, spin: 2.4, streak: [3, 0.26], halo: 0.7, lob: 0.05, trail: { every: 0.5, spec: { shape: 'shard', n: 1, ramp: 'silk', stage: [0.6, 2.6], glow: 0.3, life: [360, 640], size: [0.018, 0.03], long: 11, out: [0.1, 0.4], up: [-0.4, 0.2], drag: 2 } } },
    impact: [{ k: 'glyph', glyph: 'star', ramp: 'silk', stage: [0, 1.4], ms: 150, size: [0.8, 1.9], ease: 'outQ', hold: 0.3 }, { k: 'burst', shape: 'shard', n: 22, ramp: 'silk', stage: [0, 2], glow: 0.3, life: [420, 760], size: [0.022, 0.04], long: 12, from: { k: 'ball', r: 0.2 }, out: [1.5, 4], up: [-1.6, 1.2], drag: 4, gravity: 5 }],
  },
  e_venom_spray: {
    cast: { anchor: 'muzzle', gather: { shape: 'chunk', ramp: 'venom', rate: [10, 44], r: 1.0, size: 0.1, long: 1.2, glow: 0.6, stage: [2.6, 0.4] }, core: { shape: 'chunk', ramp: 'venom', size: [0.12, 0.6], orbiters: 4, orbitR: [0.7, 0.45], halo: 1.1 }, rise: { shape: 'puff', ramp: 'venom', rate: [4, 20], r: 2, size: 0.12, up: [0.6, 1.8], glow: 0.3 } },
    land: [
      { k: 'burst', shape: 'puff', n: 46, ramp: 'venom', stage: [0.1, 3], glow: 0.35, life: [460, 900], size: [0.18, 0.56], along: [8, 30], cone: 0.76, up: [0.6, 3.4], drag: 2.4, gravity: 13, bounce: 0, align: 'tumble', spin: [2, 7], over: 160 },
      { k: 'burst', shape: 'shard', n: 26, ramp: 'venom', stage: [0, 2.4], glow: 0.7, life: [340, 640], size: [0.05, 0.1], long: 2.6, stretch: 0.16, along: [12, 32], cone: 0.74, up: [0.6, 3.8], drag: 2.2, gravity: 12, over: 120 },
      { k: 'arc', style: 'crescent', ramp: 'venom', stage: [0.4, 2.8], ms: 380, r: [2.6, 8.8], width: [1.8, 0.5], span: [90 * DEG, 90 * DEG], y: 0.5, lift: 0.5, hold: 0.3 },
      { k: 'decal', style: 'blade', ramp: 'venom', stage: [1.6, 3], ms: 2200, r: [9, 9], width: 45 * DEG, sweep: 0.2, hold: 0.55 }, { k: 'shake', amount: 0.36 },
    ],
    impact: POISONED,
  },
  e_call_brood: { ...summons('silk', 6, [{ k: 'burst', shape: 'shard', n: 24, ramp: 'silk', stage: [0, 2.4], glow: 0.3, life: [500, 1000], size: [0.024, 0.045], long: 11, out: [2, 6], up: [0.5, 4], drag: 2.4, gravity: 6 }, { k: 'burst', shape: 'puff', n: 14, ramp: 'venom', stage: [0.4, 3], glow: 0.3, life: [420, 760], size: [0.1, 0.24], out: [1.4, 4], up: [1, 4], gravity: 16, bounce: 0, align: 'tumble' }]) },

  // ── Bandits ──
  e_dirty_cut: { swing: [{ k: 'arc', style: 'slash', ramp: 'steel', stage: [0.2, 2], ms: 180, r: [1.35, 1.5], width: [0.34, 0.18], span: [-1.2, 1.1], roll: -0.9 }], impact: [{ k: 'glyph', glyph: 'glint', ramp: 'steel', ms: 150, size: [0.8, 1.9], ease: 'outQ', hold: 0.35, rot: 0.8, flash: true }, drops(15, { along: [2.5, 7.5], cone: 0.55 })] },
  e_loose: { cast: strain({ r: 0.4, dust: 5 }), release: [{ k: 'arc', style: 'ring', plane: 'wall', ramp: 'wind', stage: [0.8, 2.6], ms: 160, r: [0.1, 0.42], width: [0.09, 0.03], hold: 0.3 }], bolt: { head: 'arrow', ramp: 'leaf', size: 1.3, streak: [2.8, 0.16], lob: 0.02 }, impact: [{ k: 'glyph', glyph: 'star', ramp: 'brass', stage: [0, 1.4], ms: 120, size: [0.5, 1.3], ease: 'outQ', hold: 0.3, flash: true }, drops(8)] },
  e_piercing_shot: {
    cast: { anchor: 'muzzle', gather: { shape: 'shard', ramp: 'steel', rate: [6, 30], r: 0.8, size: 0.045, long: 3.4, glow: 0.7, stage: [2.4, 0] }, focus: { ramp: 'rage', r: [1.5, 0.35] } },
    release: [{ k: 'arc', style: 'ring', plane: 'wall', ramp: 'steel', stage: [0, 2], ms: 240, r: [0.2, 1.1], width: [0.24, 0.05], hold: 0.3 }],
    land: [
      { k: 'line', glyph: 'streak', axis: 'to', ramp: 'steel', stage: [0, 1.8], ms: 300, len: [17, 20], width: [1.3, 0.4], y: 1.2, hold: 0.35 }, { k: 'line', at: 30, glyph: 'streak', axis: 'to', ramp: 'rage', stage: [0.6, 2.6], ms: 420, len: [18, 20], width: [0.5, 0.14], y: 1.2, hold: 0.35 },
      dirt(18, 0.2, { along: [6, 34], cone: 0.05, up: [0.4, 1.6], drag: 2.4, size: [0.18, 0.4] }), { k: 'burst', shape: 'shard', n: 10, ramp: 'leaf', stage: [0.4, 2.4], life: [380, 700], size: [0.05, 0.09], long: 2.6, along: [8, 26], cone: 0.09, up: [0.4, 2], gravity: 10, align: 'tumble' }, { k: 'shake', amount: 0.24 },
    ],
  },
  e_sabre_rush: {
    cast: { anchor: 'muzzle', gather: { shape: 'shard', ramp: 'steel', rate: [6, 26], r: 0.8, size: 0.05, long: 3, glow: 0.7, stage: [2.4, 0.2] }, rise: { shape: 'puff', ramp: 'haze', rate: [4, 18], r: 0.8, size: 0.16, up: [0.4, 1.2], glow: 0 } },
    ground: [dirt(10, 0.4, { along: [-5, -2], cone: 0.7 })], release: [{ k: 'line', glyph: 'streak', axis: 'along', ramp: 'rage', stage: [0.6, 2.8], ms: 380, len: [1.4, 4], width: [0.95, 0.4], follow: true, hold: 0.45, alpha: 0.85 }],
    land: [
      { k: 'line', glyph: 'streak', axis: 'to', ramp: 'steel', stage: [0, 2], ms: 340, len: [8, 13], width: [1.6, 0.6], y: 1.15, ease: 'outQ', hold: 0.35 }, { k: 'line', at: 40, glyph: 'streak', axis: 'to', ramp: 'rage', stage: [0.6, 3], ms: 460, len: [7, 13], width: [0.8, 0.24], y: 0.9, ease: 'outQ', hold: 0.35 },
      { k: 'arc', at: 90, style: 'slash', ramp: 'steel', stage: [0, 2], ms: 240, r: [2, 2.3], width: [0.7, 0.4], span: [-1.4, 1.4], y: 1.2, slide: [8, 11], roll: 0.4 }, dirt(16, 0.3, { along: [6, 20], cone: 0.12, up: [0.3, 1.3], drag: 2.4 }), { k: 'shake', amount: 0.34 },
    ],
  },
  e_call_sashes: summons('rage', 6),
  e_call_levy: summons('steel', 6),
  // Three purses, thrown by somebody who knows to the copper what is in them.
  e_exact_change: {
    cast: { anchor: 'muzzle', gather: { shape: 'shard', ramp: 'gold', rate: [10, 40], r: 0.6, size: 0.06, long: 1.4, glow: 0.7, stage: [2.4, 0.4] }, rise: { shape: 'puff', ramp: 'haze', rate: [3, 12], r: 0.6, size: 0.14, up: [0.4, 1.2], glow: 0 } },
    thrown: { what: 'keg', ms: 800, arc: 0.6 },
    land: [
      { k: 'burst', shape: 'keg', n: 22, ramp: 'gold', stage: [0.4, 2.2], glow: 0.4, life: [560, 1000], size: [0.12, 0.2], long: 0.14, from: { k: 'disc', r: 0.8, y: 0.1 }, out: [2, 6.5], up: [2.4, 6], gravity: 15, bounce: 0.35 },
      { k: 'glyph', glyph: 'star', ramp: 'gold', stage: [0, 1.6], ms: 200, size: [0.8, 2.6], y: 0.7, ease: 'outQ', hold: 0.28 },
      { k: 'decal', style: 'shock', ramp: 'gold', stage: [0.4, 2.4], ms: 460, r: [0.6, 2.8], width: 0.7, ease: 'outQ', hold: 0.25 }, dirt(16, 1.4, { size: [0.22, 0.46] }), { k: 'shake', amount: 0.3 },
    ],
  },

  // ── The dead ──
  e_bone_cleave: {
    cast: { ...strain({ r: 0.8, dust: 12, ramp: 'soot' }), anchor: 'muzzle', gather: { shape: 'shard', ramp: 'grave', rate: [4, 20], r: 0.8, size: 0.05, long: 2.4, glow: 0.8, stage: [3, 0.8] } },
    land: [{ k: 'arc', style: 'slash', ramp: 'bone', stage: [0, 2.2], ms: 300, r: [4.4, 4.8], width: [1.7, 1.0], span: [-49.5 * DEG, 49.5 * DEG], y: 1.1, roll: 0.12, lift: 0.4 }, { k: 'arc', at: 30, style: 'slash', ramp: 'grave', stage: [0.6, 3], ms: 280, r: [3.2, 3.5], width: [0.5, 0.2], span: [-49.5 * DEG, 49.5 * DEG], y: 1.3, roll: 0.16 }, { k: 'decal', style: 'blade', ramp: 'bone', stage: [0.8, 2], ms: 480, r: [4.8, 4.8], width: 49.5 * DEG, sweep: 0.4, hold: 0.4 }, dirt(8, 0.4, { along: [4, 9], cone: 0.8 }), { k: 'shake', amount: 0.26 }],
  },
  e_grave_bolt: {
    cast: magic('grave', 1.05, { points: 4, rise: { shape: 'puff', ramp: 'soot', rate: [3, 12], r: 0.8, size: 0.13, up: [0.6, 1.6], glow: 0 } }),
    release: [{ k: 'glyph', glyph: 'star', ramp: 'grave', stage: [0, 1.6], ms: 150, size: [0.5, 1.5], ease: 'outQ', hold: 0.3 }],
    bolt: { head: 'dread', ramp: 'grave', size: 0.34, spin: 0.9, streak: [2.2, 0.42], halo: 1.05, lob: 0.03, trail: { every: 0.3, spec: { shape: 'flame', n: 1, ramp: 'grave', stage: [1, 4], glow: 0.9, life: [340, 620], size: [0.1, 0.2], long: 1.6, tipFirst: true, out: [0.1, 0.4], up: [0.4, 1.1], drag: 1.6 } } },
    impact: CHILLED,
    impactGround: [{ k: 'decal', style: 'scorch', ramp: 'grave', stage: [2.8, 3.4], ms: 1500, r: [0.5, 1.05], ease: 'outQ', hold: 0.5, alpha: 0.7 }],
  },
  e_grave_grasp: {
    cast: magic('grave', 0.95, { points: 5 }),
    brew: { rate: [6, 34], spec: { shape: 'crystal', n: 1, ramp: 'bone', stage: [1, 2.4], life: [260, 460], size: [0.05, 0.1], long: 3.4, curve: 'spike', align: 'fixed', from: { k: 'disc', r: 2.8, y: -0.1 } } },
    // Hands: thin, pale, in crowded rows, all of them leaning inward by being taller at the rim.
    land: [
      { k: 'burst', shape: 'crystal', n: 26, ramp: 'bone', stage: [0.6, 2], life: [820, 1200], size: [0.12, 0.22], long: 5, curve: 'spike', align: 'fixed', from: { k: 'rim', r: 2.5, jitter: 0.3, y: -0.15 } }, { k: 'burst', at: 60, shape: 'crystal', n: 18, ramp: 'bone', stage: [0.8, 2.2], life: [760, 1100], size: [0.1, 0.19], long: 4.4, curve: 'spike', align: 'fixed', from: { k: 'rim', r: 1.3, jitter: 0.5, y: -0.15 } },
      { k: 'burst', shape: 'flame', n: 18, ramp: 'grave', stage: [0.4, 3.8], glow: 1, life: [420, 820], size: [0.18, 0.36], long: 1.9, tipFirst: true, from: { k: 'disc', r: 2.6, y: 0.1 }, up: [1.4, 3.6], drag: 2 }, { k: 'decal', style: 'scorch', ramp: 'grave', stage: [2.6, 3.4], ms: 2200, r: [1.8, 3.1], ease: 'outQ', grow: 0.25, hold: 0.55, alpha: 0.85 }, { k: 'decal', style: 'shock', ramp: 'grave', stage: [0.6, 3], ms: 440, r: [0.8, 3.4], width: 0.7, ease: 'outQ', hold: 0.2 }, clods(9, 2.2), { k: 'shake', amount: 0.3 },
    ],
    impact: CHILLED,
  },
  e_kings_ring: {
    cast: {
      anchor: 'muzzle', gather: { shape: 'shard', ramp: 'grave', rate: [16, 60], r: 2.2, size: 0.12, long: 3.2, glow: 0.9, stage: [3.2, 0.6] }, core: { shape: 'chunk', ramp: 'grave', size: [0.2, 0.75], orbiters: 6, orbitR: [1.3, 0.8], halo: 1.7 },
      sigil: { ramp: 'grave', r: 3.6, points: 7, stage: 1.6 }, rise: { shape: 'shard', ramp: 'blood', rate: [10, 44], r: 6, size: 0.12, up: [0.8, 2.4], glow: 0 },
    },
    brew: { rate: [14, 90], spec: { shape: 'crystal', n: 1, ramp: 'blood', stage: [1.4, 3], life: [300, 560], size: [0.07, 0.15], long: 3, curve: 'spike', align: 'fixed', from: { k: 'rim', r: 7.4, jitter: 0.42, y: -0.1 } } },
    // Three rows of briar, each taller than the last: the crown, four times his own size, and he stands in it.
    land: [
      { k: 'burst', shape: 'crystal', n: 26, ramp: 'blood', stage: [1.3, 3.2], life: [900, 1250], size: [0.26, 0.42], long: 4.4, curve: 'spike', align: 'fixed', from: { k: 'rim', r: 5.0, jitter: 0.12, y: -0.2 } }, { k: 'burst', at: 70, shape: 'crystal', n: 34, ramp: 'blood', stage: [1.3, 3.2], life: [950, 1350], size: [0.32, 0.52], long: 4.8, curve: 'spike', align: 'fixed', from: { k: 'rim', r: 7.4, jitter: 0.12, y: -0.2 } }, { k: 'burst', at: 140, shape: 'crystal', n: 40, ramp: 'blood', stage: [1.3, 3.2], life: [1000, 1450], size: [0.34, 0.6], long: 5.2, curve: 'spike', align: 'fixed', from: { k: 'rim', r: 9.9, jitter: 0.1, y: -0.2 } },
      { k: 'burst', shape: 'flame', n: 34, ramp: 'grave', stage: [0.3, 3.8], glow: 1, life: [480, 900], size: [0.3, 0.6], long: 2, tipFirst: true, from: { k: 'rim', r: 7.4, jitter: 0.4, y: 0.1 }, up: [2.4, 6], out: [0.2, 1], drag: 2 },
      { k: 'decal', style: 'shock', ramp: 'grave', stage: [0.2, 2.6], ms: 620, r: [4, 11.4], width: 2.2, ease: 'outQ', hold: 0.25 }, { k: 'decal', style: 'scorch', ramp: 'blood', stage: [2.6, 3.4], ms: 2600, r: [7, 11], ease: 'outQ', grow: 0.2, hold: 0.5, alpha: 0.6 }, clods(20, 9, { size: [0.12, 0.3] }), { k: 'shake', amount: 0.65 },
    ],
    impact: CHILLED,
  },
  e_call_dead: { ...summons('grave', 8, [{ k: 'burst', shape: 'flame', n: 24, ramp: 'grave', stage: [0.4, 3.8], glow: 1, life: [460, 900], size: [0.24, 0.5], long: 2.1, tipFirst: true, from: { k: 'rim', r: 1.2, jitter: 0.5 }, out: [0.4, 2], up: [2, 6], drag: 2.4 }]) },
};

const slash = (ramp: RampName, r: number, w: number, roll: number, ms = 190, span = 1.2): Seq => [{ k: 'arc', style: 'slash', ramp, stage: [0.2, 2.2], ms, r: [r * 0.92, r], width: [w, w * 0.6], span: [-span, span], roll }];
const snap = (ramp: RampName, r: number): Seq => [{ k: 'arc', style: 'slash', ramp, stage: [0.2, 2], ms: 150, r: [r * 0.8, r], width: [0.2, 0.08], span: [-0.8, 0.8], roll: 1.3, y: 0.1 }, { k: 'arc', style: 'slash', ramp, stage: [0.2, 2], ms: 150, r: [r * 0.8, r], width: [0.2, 0.08], span: [0.8, -0.8], roll: 1.75, y: -0.1 }];
/** Trails of plain blows. Teeth close from two sides, claws rake, blades sweep. */
export const VALE_SWING: Readonly<Record<string, Seq>> = {
  hound: snap('bone', 1.05), hound_pale: snap('grave', 1.05),
  boar: slash('bone', 1.35, 0.3, 1.25, 210, 1.1), wolf: snap('bone', 1.15), greymaw: snap('bone', 1.75), bear: claws(2.6, 1.1, 'bone', { ms: 240, y: -0.2 }),
  bogling: slash('bone', 1.35, 0.32, 0.6), bogling_caller: slash('brine', 1.2, 0.26, 0.3), mudwallow: [...slash('mud', 3.0, 1.0, 0.25, 320, 1.35), dirt(6, 0.2, { at: 60, along: [4, 8], cone: 0.9 })],
  burrowkin: slash('dust', 1.4, 0.34, -1.1, 200), fusetosser: slash('dust', 1.0, 0.22, 0.4), tallowick: [...slash('wax', 2.7, 0.8, -0.35, 280, 1.3), { k: 'burst', at: 50, shape: 'flame', n: 6, ramp: 'fire', stage: [0.4, 3.4], glow: 1, life: [220, 420], size: [0.1, 0.2], long: 1.8, along: [3, 7], cone: 0.8, drag: 3 }],
  spinner: snap('venom', 1.2), spiderling: snap('venom', 0.7), silkmother: snap('venom', 2.4),
  cutthroat: slash('steel', 1.45, 0.38, 0.7), poacher: slash('leaf', 1.3, 0.24, 0.1), rusk: slash('steel', 2.05, 0.46, -0.5, 210, 1.35),
  skeleton: slash('bone', 1.65, 0.42, -0.55, 220, 1.3), wight: [...slash('grave', 1.5, 0.32, 0.4, 230)], barrow_guard: [...slash('dust', 3.0, 1.1, -0.35, 300, 1.35), dirt(6, 0.2, { at: 60, along: [4, 8], cone: 0.9 })], hollow_king: [{ k: 'arc', style: 'slash', ramp: 'grave', stage: [0.6, 2.6], ms: 300, r: [3.5, 3.9], width: [1.5, 0.9], span: [-1.4, 1.4], y: -0.95, roll: 0.42, lift: 0.35 }, { k: 'arc', at: 24, style: 'slash', ramp: 'steel', stage: [0, 2], ms: 240, r: [3.7, 3.95], width: [0.4, 0.2], span: [-1.3, 1.3], y: -0.9, roll: 0.42 }],
};
