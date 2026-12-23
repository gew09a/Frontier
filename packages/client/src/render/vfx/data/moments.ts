import { GOODS, THINGS, type ThingId } from '@frontier/shared';
import type { BurstSpec } from '../core/particles.ts';
import type { RampName } from '../core/ramps.ts';
import type { BurstLayer, Seq } from '../core/stage.ts';

/** Small things that happen to a person: a meal, a draught, money, a lesson. All at the feet of whoever it is. */

const swirl = (ramp: RampName, n: number): BurstLayer => ({ k: 'burst', shape: 'shard', n, ramp, stage: [0.2, 3], glow: 0.9, life: [520, 860], size: [0.06, 0.11], long: 2, curve: 'soft', orbit: { r: [0.85, 0.35], h: [0.2, 2.1], turns: [0.5, 0.9], ease: 'out' }, over: 160, follow: true });
/** The bottle goes up and back: a splash at the mouth, then the stuff takes hold. */
const draught = (ramp: RampName, more: Seq = []): Seq => [
  { k: 'burst', shape: 'puff', n: 7, ramp, stage: [0, 2.4], glow: 0.5, life: [260, 460], size: [0.045, 0.09], from: { k: 'disc', r: 0.12, y: 1.62 }, out: [0.4, 1.2], up: [0.4, 1.6], gravity: 13, bounce: 0, align: 'tumble' },
  { k: 'glyph', glyph: 'star', ramp, stage: [0.2, 1.8], ms: 200, size: [0.4, 1.2], y: 1.2, ease: 'outQ', hold: 0.3 }, swirl(ramp, 14), ...more,
];
const MEAL: Seq = [
  { k: 'burst', shape: 'chunk', n: 6, ramp: 'leaf', stage: [0.2, 1.6], life: [360, 620], size: [0.035, 0.07], from: { k: 'disc', r: 0.14, y: 1.5 }, out: [0.4, 1], up: [0.4, 1.4], gravity: 12, bounce: 0.1, align: 'tumble', spin: [6, 14] },
  { k: 'burst', shape: 'puff', n: 4, ramp: 'haze', stage: [0, 1.4], life: [600, 1000], size: [0.07, 0.15], curve: 'puff', from: { k: 'disc', r: 0.16, y: 1.4 }, up: [0.5, 1], drag: 0.8, over: 300 },
];
const RED: Seq = draught('rage', [{ k: 'burst', shape: 'plus', n: 4, ramp: 'rage', stage: [0.8, 2.6], glow: 0.6, life: [700, 900], size: [0.24, 0.36], curve: 'puff', from: { k: 'rim', r: 0.5, y: 1.1, jitter: 0.5 }, up: [1, 1.5], drag: 0.8, align: 'face', over: 160 }]);
const DRAUGHTS: Readonly<Record<string, Seq>> = {
  potion: RED,
  swift: draught('wind', [{ k: 'decal', style: 'shock', ramp: 'wind', stage: [0.4, 2.4], ms: 380, r: [0.3, 1.9], width: 0.4, ease: 'outQ', hold: 0.2 }]),
  bark: draught('nature', [{ k: 'burst', shape: 'shard', n: 6, ramp: 'leaf', stage: [1.6, 2.6], life: [460, 620], size: [0.34, 0.42], flat: 0.2, long: 1.6, curve: 'spike', align: 'plate', orbit: { r: [1.2, 0.76], h: [0.95, 0.95], turns: [0.05, 0.05], ease: 'out' }, over: 90, follow: true }]),
  might: draught('ember', [{ k: 'burst', shape: 'flame', n: 9, ramp: 'ember', stage: [0.4, 3.6], glow: 1, life: [340, 620], size: [0.12, 0.24], long: 2.1, tipFirst: true, from: { k: 'body' }, out: [0.2, 0.7], up: [1.4, 3], drag: 1.6 }]),
};
export function consumeSeq(good: string): Seq { return DRAUGHTS[good] ?? (GOODS[good]?.kind === 'potion' ? RED : MEAL); }

/** Coins are flat, and they fall: they jump out of the purse of whoever is dead into mine. */
export const COINS: Seq = [{ k: 'burst', shape: 'keg', n: 9, ramp: 'gold', stage: [0.4, 2.2], glow: 0.3, life: [460, 760], size: [0.13, 0.18], long: 0.14, from: { k: 'disc', r: 0.2, y: 0.5 }, out: [0.5, 1.4], up: [2.6, 4.6], gravity: 13, bounce: 0.35, align: 'tumble', spin: [8, 18], over: 120 }];
/** Things without a rarity: picked up, put away. */
export const GOODS_TAKEN: Seq = [{ k: 'burst', shape: 'shard', n: 6, ramp: 'wind', stage: [0.2, 2.6], glow: 0.5, life: [300, 500], size: [0.05, 0.08], long: 1.8, from: { k: 'rim', r: 0.3, y: 0.4 }, out: [0.3, 0.9], up: [1.4, 3], gravity: 4, drag: 1 }];
/** A tale is told to its end: warmer than loot, smaller than a level. */
export const TALE_PAID: Seq = [
  { k: 'decal', style: 'bless', ramp: 'gold', stage: [0.4, 1.2], ms: 900, r: [0.4, 1.7], width: 0.07, ease: 'outQ', grow: 0.3, hold: 0.45 },
  { k: 'glyph', glyph: 'star', ramp: 'gold', stage: [0, 1.4], ms: 220, size: [0.6, 1.9], y: 1.1, ease: 'outQ', hold: 0.28 }, swirl('gold', 16),
];

/** A lesson learned: it comes to me from outside, closes, and stays. Proud, but between two people in a yard. */
export const LEARNED: Seq = [
  { k: 'burst', shape: 'shard', n: 22, ramp: 'gold', stage: [2, 0], glow: 1, life: [420, 560], size: [0.05, 0.09], long: 2.6, curve: 'hold', orbit: { r: [2.1, 0.2], h: [0.6, 1.25], turns: [0.4, 0.7], ease: 'in', shell: true }, over: 160, follow: true },
  { k: 'glyph', at: 560, glyph: 'star', ramp: 'gold', stage: [0, 1.4], ms: 240, size: [0.8, 2.6], y: 1.25, ease: 'outQ', hold: 0.26, flash: true }, { k: 'glyph', at: 580, glyph: 'glint', ramp: 'brass', stage: [0, 0.8], ms: 420, size: [1.6, 3], y: 1.25, ease: 'outQ', hold: 0.4 },
  { k: 'decal', at: 560, style: 'bless', ramp: 'gold', stage: [0, 0.6], ms: 1200, r: [0.5, 2.1], width: 0.08, ease: 'outQ', grow: 0.3, hold: 0.5 },
  { k: 'burst', at: 570, shape: 'shard', n: 16, ramp: 'gold', stage: [0, 2.6], glow: 1, life: [700, 1100], size: [0.05, 0.1], long: 1.8, curve: 'soft', from: { k: 'rim', r: 0.6, jitter: 0.4, y: 0.3 }, up: [1.2, 3], drag: 0.6, over: 260 },
];
/** The land opens a little. Mostly the name on the screen does this; here only the grass bows. */
export const DISCOVERED: Seq = [
  { k: 'decal', style: 'shock', ramp: 'wind', stage: [0.8, 2.8], ms: 1300, r: [1, 9], width: 0.8, ease: 'outQ', hold: 0.15, alpha: 0.55 },
  { k: 'burst', shape: 'shard', n: 16, ramp: 'wind', stage: [0.4, 3], glow: 0.6, life: [1000, 1700], size: [0.04, 0.07], long: 2.4, curve: 'soft', orbit: { r: [1.2, 3.4], h: [0.2, 2.6], turns: [0.2, 0.5], ease: 'out' }, over: 300 },
];

// ── Things a tale asks for ──
const puffs = (ramp: RampName, n: number): BurstLayer => ({ k: 'burst', shape: 'puff', n, ramp, stage: [0.6, 3], life: [420, 800], size: [0.14, 0.32], curve: 'puff', from: { k: 'disc', r: 0.4, y: 0.25 }, out: [0.5, 1.5], up: [0.5, 1.6], drag: 2.6, align: 'tumble', spin: [1, 3] });
const bits = (ramp: RampName, n: number, o: Partial<BurstLayer> = {}): BurstLayer => ({ k: 'burst', shape: 'shard', n, ramp, stage: [0.4, 2.4], life: [460, 860], size: [0.05, 0.1], long: 2, from: { k: 'disc', r: 0.35, y: 0.4 }, out: [0.6, 2], up: [1.4, 3.4], gravity: 13, bounce: 0.2, align: 'tumble', spin: [5, 12], ...o });
/** The moment one of them is done with, whoever did it. */
const THING_DONE: Readonly<Record<string, Seq>> = {
  seed_sack: [puffs('dust', 6), bits('wax', 14, { size: [0.025, 0.045], long: 1.4 })],
  // Feathers take their time.
  lost_hen: [puffs('haze', 4), bits('silk', 16, { gravity: 1.6, drag: 2.4, up: [1.4, 3], life: [900, 1700], size: [0.06, 0.1], flat: 0.15, spin: [1, 4] })],
  wolf_snare: [bits('steel', 8, { glow: 0.8, long: 1.6, size: [0.04, 0.07] }), puffs('haze', 3)],
  fishing_net: [bits('brine', 18, { glow: 0.4, align: 'velocity', stretch: 0.14 }), puffs('brine', 5)],
  // Hiss: it is out.
  powder_keg: [bits('brine', 14, { glow: 0.4, align: 'velocity', stretch: 0.14 }), { k: 'burst', shape: 'puff', n: 14, ramp: 'soot', stage: [0.2, 3], life: [800, 1500], size: [0.18, 0.44], curve: 'puff', from: { k: 'disc', r: 0.35, y: 0.6 }, out: [0.2, 0.8], up: [1, 2.4], drag: 1, align: 'tumble', spin: [0.4, 1.6], over: 400 }],
  moonpetal: [{ k: 'glyph', glyph: 'star', ramp: 'arcane', stage: [0, 1.6], ms: 220, size: [0.4, 1.5], y: 0.4, ease: 'outQ', hold: 0.3 }, bits('arcane', 16, { glow: 1, gravity: -0.6, drag: 1.2, up: [0.6, 1.8], life: [900, 1600], curve: 'soft' })],
  egg_sac: [{ k: 'burst', shape: 'flame', n: 18, ramp: 'fire', stage: [0.3, 3.8], glow: 1, life: [420, 820], size: [0.16, 0.36], long: 2, tipFirst: true, from: { k: 'disc', r: 0.5, y: 0.2 }, out: [0.1, 0.6], up: [1.4, 3.6], drag: 1.4, over: 420 }, puffs('soot', 9), bits('venom', 14, { glow: 0.35 }), bits('silk', 10, { size: [0.016, 0.03], long: 11, gravity: 2 })],
  stolen_crate: [puffs('dust', 5), bits('leaf', 9, { long: 3 })],
  restless_grave: [{ k: 'line', glyph: 'shaft', axis: 'up', ramp: 'grave', stage: [0.6, 2.4], ms: 1100, len: [2, 5], width: [1.4, 0.6], alpha: 0.55, add: 0.4, hold: 0.2 }, bits('grave', 18, { glow: 1, gravity: -0.8, drag: 1, up: [0.8, 2.4], life: [900, 1700], curve: 'soft' }), puffs('soot', 5)],
};
const DONE: Seq = [puffs('dust', 6), bits('leaf', 6, { long: 2 })];
/** By its own name, or by what it looks like. */
export const thingDone = (id: ThingId): Seq => THING_DONE[id] ?? THING_DONE[THINGS[id]?.look ?? ''] ?? DONE;
/** Motes over something that wants picking up. */
export const BECKON: BurstSpec = { shape: 'shard', n: 1, ramp: 'gold', stage: [0, 2.4], glow: 1, life: [900, 1400], size: [0.045, 0.08], long: 2, curve: 'soft', from: { k: 'disc', r: 0.55, y: 0.25 }, up: [0.5, 1.1], drag: 0.3 };
