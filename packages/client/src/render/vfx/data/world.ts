import type { Seq } from '../core/stage.ts';

/** Effects that belong to no ability. Everything here is played at the feet unless noted. */

/** An enemy falls: heat leaves it first, then the body starts to flake. Sizes scale with the body. */
export const DEATH_ENEMY: Seq = [
  { k: 'burst', shape: 'shard', n: 20, ramp: 'ember', stage: [0, 3], glow: 1, life: [420, 900], size: [0.07, 0.13], long: 2, stretch: 0.2, from: { k: 'body' }, out: [1.2, 3.4], up: [1.6, 4.6], gravity: 7, drag: 1 },
  { k: 'burst', shape: 'chunk', n: 6, ramp: 'obsidian', stage: [0.4, 1.6], life: [600, 1000], size: [0.09, 0.2], from: { k: 'body' }, out: [1.4, 3], up: [2, 4], gravity: 19, bounce: 0.3, align: 'tumble', spin: [6, 14] },
  // Ash lifts off for a while after the body is down.
  { k: 'burst', at: 420, shape: 'chunk', n: 26, ramp: 'ash', stage: [1, 3.4], life: [900, 1500], size: [0.07, 0.17], curve: 'soft', from: { k: 'disc', r: 0.8, y: 0.2 }, up: [0.7, 1.9], out: [0.1, 0.5], drag: 0.5, align: 'tumble', spin: [1, 4], over: 900 },
  { k: 'burst', at: 420, shape: 'shard', n: 14, ramp: 'ember', stage: [0.4, 3.2], glow: 1, life: [700, 1200], size: [0.045, 0.09], long: 1.8, curve: 'soft', from: { k: 'disc', r: 0.7, y: 0.2 }, up: [1, 2.6], out: [0.1, 0.5], drag: 0.4, over: 900 },
];
/** The corpse goes: a last crumble in its own size. */
export const CRUMBLE: Seq = [
  { k: 'burst', shape: 'chunk', n: 20, ramp: 'ash', stage: [0.4, 3], life: [600, 1100], size: [0.06, 0.18], from: { k: 'disc', r: 0.9, y: 0.25 }, out: [0.2, 0.9], up: [0.8, 2.2], gravity: 3, drag: 1, align: 'tumble', spin: [2, 6], over: 500 },
  { k: 'burst', shape: 'shard', n: 14, ramp: 'ember', stage: [0.2, 3.4], glow: 1, life: [600, 1100], size: [0.03, 0.07], long: 1.8, curve: 'soft', from: { k: 'disc', r: 0.8, y: 0.2 }, up: [1.4, 3], drag: 0.6, over: 500 },
  { k: 'burst', shape: 'puff', n: 5, ramp: 'soot', stage: [1.4, 3.4], life: [600, 900], size: [0.25, 0.5], curve: 'puff', from: { k: 'rim', r: 0.6, jitter: 0.4, y: 0.1 }, out: [0.4, 1], up: [0.3, 0.7], drag: 2, align: 'tumble', spin: [0.6, 2], over: 300 },
];
export const DEATH_PLAYER: Seq = [
  { k: 'decal', style: 'shock', ramp: 'haze', stage: [0.6, 2.2], ms: 460, r: [0.4, 2.1], width: 0.5, ease: 'outQ', hold: 0.25 },
  { k: 'burst', shape: 'shard', n: 14, ramp: 'holy', stage: [0, 3], glow: 1, life: [900, 1500], size: [0.05, 0.09], long: 1.8, curve: 'soft', from: { k: 'body' }, up: [0.7, 1.8], drag: 0.3, over: 700 },
];
export const RESPAWN_PLAYER: Seq = [
  { k: 'line', glyph: 'shaft', axis: 'up', ramp: 'holy', stage: [0.6, 1.6], ms: 900, len: [5, 7.5], width: [2.2, 1.2], alpha: 0.6, add: 0.45, hold: 0.3 },
  { k: 'decal', style: 'bless', ramp: 'holy', stage: [0, 0.4], ms: 1100, r: [0.4, 2.2], width: 0.09, ease: 'outQ', grow: 0.3, hold: 0.5 },
  { k: 'burst', shape: 'shard', n: 22, ramp: 'holy', stage: [0, 2.8], glow: 1, life: [700, 1200], size: [0.07, 0.13], long: 1.8, curve: 'soft', orbit: { r: [1.5, 0.5], h: [0, 3.2], turns: [0.6, 1], ease: 'out' }, over: 350 },
];
/** Enemies do not get heaven's light: they are pushed up out of the ash. */
export const RESPAWN_ENEMY: Seq = [
  { k: 'decal', style: 'scorch', ramp: 'ash', stage: [2, 2.4], ms: 1500, r: [0.5, 1.4], ease: 'outQ', hold: 0.4, hot: 0.7 },
  { k: 'burst', shape: 'flame', n: 14, ramp: 'ember', stage: [0.5, 3.6], glow: 1, life: [360, 680], size: [0.2, 0.4], long: 2.1, stretch: 0.1, tipFirst: true, from: { k: 'rim', r: 0.6, jitter: 0.4 }, up: [2, 5], out: [0.1, 0.6], drag: 2.4, over: 200 },
  { k: 'burst', shape: 'chunk', n: 9, ramp: 'ash', stage: [0.6, 2], life: [500, 860], size: [0.08, 0.18], from: { k: 'rim', r: 0.6, jitter: 0.3 }, out: [0.8, 2.2], up: [2.4, 5], gravity: 18, bounce: 0.3, align: 'tumble', spin: [6, 14] },
];
export const LEVEL_UP: Seq = [
  { k: 'line', glyph: 'shaft', axis: 'up', ramp: 'gold', stage: [0.6, 1.2], ms: 1500, len: [4, 11], width: [2.6, 1.3], ease: 'outQ', alpha: 0.75, add: 0.4, hold: 0.35 },
  { k: 'glyph', glyph: 'star', ramp: 'gold', stage: [0, 1.4], ms: 260, size: [1.2, 3.8], y: 1.1, ease: 'outQ', hold: 0.25, flash: true },
  { k: 'decal', style: 'bless', ramp: 'gold', stage: [0, 0.4], ms: 1700, r: [0.5, 3.4], width: 0.13, ease: 'outQ', grow: 0.25, hold: 0.55 },
  { k: 'decal', style: 'shock', ramp: 'gold', stage: [0, 1.8], ms: 620, r: [0.6, 5.5], width: 0.9, ease: 'outQ', hold: 0.2 },
  // Two rings of gold climb the column, the second chasing the first.
  { k: 'burst', shape: 'shard', n: 22, ramp: 'gold', stage: [0, 2.2], glow: 1, life: [1000, 1400], size: [0.1, 0.17], long: 2, curve: 'soft', orbit: { r: [1.9, 0.9], h: [0, 4.8], turns: [1, 1.5], ease: 'out' }, over: 200, follow: true },
  { k: 'burst', at: 260, shape: 'shard', n: 18, ramp: 'gold', stage: [0, 2.2], glow: 1, life: [900, 1200], size: [0.08, 0.14], long: 2, curve: 'soft', orbit: { r: [1.4, 0.7], h: [0, 5.6], turns: [1.2, 1.8], ease: 'out' }, over: 160, follow: true },
  { k: 'shake', amount: 0.16 },
];

export const FOOT_DUST: Seq = [{ k: 'burst', shape: 'puff', n: 2, ramp: 'haze', stage: [0.6, 2.4], life: [240, 400], size: [0.07, 0.14], curve: 'puff', from: { k: 'rim', r: 0.12, jitter: 0.6 }, out: [0.2, 0.7], along: [-1.6, -0.7], cone: 0.6, up: [0.3, 0.8], drag: 3.5, align: 'tumble', spin: [1, 3] }];
export const FOOT_ASH: Seq = [{ k: 'burst', shape: 'puff', n: 2, ramp: 'soot', stage: [0.6, 2.4], life: [260, 440], size: [0.07, 0.15], curve: 'puff', from: { k: 'rim', r: 0.12, jitter: 0.6 }, out: [0.2, 0.7], along: [-1.6, -0.7], cone: 0.6, up: [0.3, 0.9], drag: 3.2, align: 'tumble', spin: [1, 3] }];
/** A world boss puts a foot down: you should know where he is without looking. Metres, not body sizes. */
export const GIANT_STEP: Seq = [
  { k: 'decal', style: 'shock', ramp: 'haze', stage: [0.4, 2.2], ms: 420, r: [0.8, 2.6], width: 0.6, ease: 'outQ', hold: 0.2, alpha: 0.8 },
  { k: 'burst', shape: 'puff', n: 9, ramp: 'haze', stage: [0.3, 2.8], life: [420, 760], size: [0.3, 0.62], curve: 'puff', from: { k: 'rim', r: 1.0, jitter: 0.3 }, out: [1.4, 3], up: [0.3, 1], drag: 4, align: 'tumble', spin: [0.6, 2] },
  { k: 'burst', shape: 'chunk', n: 5, ramp: 'ash', stage: [0.4, 1.8], life: [360, 640], size: [0.07, 0.16], from: { k: 'rim', r: 0.9, jitter: 0.3 }, out: [0.6, 2], up: [1.6, 3.4], gravity: 18, align: 'tumble', spin: [6, 14] },
  { k: 'shake', amount: 0.09 },
];
/** And goes down: the furnace splits first, then two tonnes of plate hit the ground about a second later. */
export const GIANT_FALL: Seq = [
  { k: 'glyph', glyph: 'star', ramp: 'ember', stage: [0, 1.4], ms: 320, size: [2.5, 7], y: 2.8, ease: 'outQ', hold: 0.25, flash: true },
  { k: 'burst', shape: 'flame', n: 30, ramp: 'ember', stage: [0.4, 3.8], glow: 1, life: [500, 950], size: [0.35, 0.8], long: 2.2, stretch: 0.12, tipFirst: true, from: { k: 'body' }, out: [2, 6], up: [3, 8], drag: 2.2, over: 700 },
  { k: 'decal', at: 1040, style: 'shock', ramp: 'haze', stage: [0, 2.2], ms: 700, r: [1.6, 10], width: 2.2, ease: 'outQ', hold: 0.2 },
  { k: 'decal', at: 1040, style: 'scorch', ramp: 'ash', stage: [1.6, 2.4], ms: 5200, r: [2.4, 4.6], ease: 'outQ', grow: 0.2, hold: 0.6, hot: 0.7, alpha: 0.9 },
  { k: 'burst', at: 1040, shape: 'puff', n: 34, ramp: 'haze', stage: [0, 3], life: [800, 1500], size: [0.9, 1.9], curve: 'puff', from: { k: 'rim', r: 2.6, jitter: 0.3, y: 0.1 }, out: [3, 7], up: [0.4, 2], drag: 2.6, align: 'tumble', spin: [0.4, 1.6] },
  { k: 'burst', at: 1040, shape: 'chunk', n: 18, ramp: 'slag', stage: [0.4, 1.8], life: [800, 1300], size: [0.2, 0.55], from: { k: 'rim', r: 1.8, jitter: 0.3, y: 0.2 }, out: [2, 5.5], up: [4, 9], gravity: 19, bounce: 0.3, align: 'tumble', spin: [5, 13] },
  // The fire inside takes a while to go out.
  { k: 'burst', at: 1300, shape: 'shard', n: 48, ramp: 'ember', stage: [0, 3], glow: 1, life: [1300, 2300], size: [0.16, 0.34], long: 2, curve: 'soft', from: { k: 'disc', r: 2.8, y: 1.2 }, up: [1.6, 4.6], out: [0.1, 0.7], drag: 0.4, over: 2400 },
  { k: 'shake', amount: 0.3 }, { k: 'shake', at: 1040, amount: 0.7 },
];
export const LAND_DUST: Seq = [
  { k: 'burst', shape: 'puff', n: 9, ramp: 'haze', stage: [0.4, 2.6], life: [300, 520], size: [0.13, 0.26], curve: 'puff', from: { k: 'rim', r: 0.35, jitter: 0.3 }, out: [1.6, 3], up: [0.2, 0.7], drag: 5, align: 'tumble', spin: [1, 3] },
  { k: 'decal', style: 'shock', ramp: 'haze', stage: [0.2, 1.8], ms: 280, r: [0.25, 1.15], width: 0.3, ease: 'outQ', hold: 0.2, alpha: 0.75 },
];
export const JUMP_DUST: Seq = [{ k: 'burst', shape: 'puff', n: 4, ramp: 'haze', stage: [0.6, 2.4], life: [220, 380], size: [0.09, 0.17], curve: 'puff', from: { k: 'rim', r: 0.22, jitter: 0.4 }, out: [0.8, 1.6], up: [0.2, 0.6], drag: 5, align: 'tumble', spin: [1, 3] }];

/** Running home: pale slats sweep up the body, nothing you do matters now. At the feet. */
export const EVADE: Seq = [
  { k: 'arc', style: 'ring', ramp: 'wind', stage: [0.4, 2], ms: 520, r: [0.9, 0.7], width: [0.16, 0.05], y: 0.1, hold: 0.4 },
  { k: 'arc', at: 90, style: 'ring', ramp: 'wind', stage: [0.4, 2], ms: 520, r: [0.9, 0.7], width: [0.16, 0.05], y: 0.8, hold: 0.4 },
  { k: 'arc', at: 180, style: 'ring', ramp: 'wind', stage: [0.4, 2], ms: 520, r: [0.9, 0.7], width: [0.16, 0.05], y: 1.5, hold: 0.4 },
  { k: 'burst', shape: 'shard', n: 12, ramp: 'wind', stage: [0.6, 3], life: [500, 800], size: [0.04, 0.08], long: 3, curve: 'soft', orbit: { r: [0.9, 0.7], h: [0, 2.2], turns: [0.3, 0.6], ease: 'out' }, over: 240, follow: true },
];

/** Cast broken. The build-up shatters, and a white-gold X says "you did that". At the caster's focus. */
export const INTERRUPT: Seq = [
  { k: 'glyph', glyph: 'star', ramp: 'brass', stage: [0, 1.4], ms: 200, size: [1.0, 3.0], ease: 'outQ', hold: 0.28, flash: true },
  { k: 'glyph', glyph: 'glint', ramp: 'brass', stage: [0, 0.6], ms: 300, size: [3.4, 4.8], rot: Math.PI / 4, ease: 'outQ', hold: 0.45 },
  { k: 'glyph', at: 60, glyph: 'ring', ramp: 'brass', stage: [0.4, 1.8], ms: 300, size: [2.8, 4.8], hold: 0.12 },
  { k: 'burst', shape: 'crystal', n: 11, ramp: 'steel', stage: [0, 1.6], life: [460, 820], size: [0.1, 0.2], long: 2, out: [3.5, 8], up: [1, 4], gravity: 17, bounce: 0.25, align: 'tumble', spin: [8, 18] },
];
/** The caster's own magic, coming apart in its school's colours. */
export const CAST_BREAK_BITS = 14;

/** Defensive Stance comes up: six brass kite plates slam shut round the body. At the feet. */
export const STANCE_UP: Seq = [
  { k: 'burst', shape: 'shard', n: 6, ramp: 'brass', stage: [0.4, 1.2], glow: 0.12, life: [560, 600], size: [0.74, 0.8], flat: 0.16, long: 1.75, curve: 'spike', align: 'plate', orbit: { r: [1.75, 1.08], h: [1.0, 1.0], turns: [0.05, 0.05], ease: 'out' }, over: 110, follow: true },
  { k: 'decal', style: 'shock', ramp: 'brass', stage: [0.4, 1.8], ms: 320, r: [0.5, 1.9], width: 0.35, ease: 'outQ', hold: 0.25 },
];
export const STANCE_DOWN: Seq = [{ k: 'burst', shape: 'shard', n: 8, ramp: 'steel', stage: [0.6, 2.4], life: [260, 420], size: [0.06, 0.1], long: 1.6, from: { k: 'rim', r: 1, y: 1 }, out: [0.6, 1.6], up: [-0.5, 0.5], gravity: 12, align: 'tumble' }];
export const RENEW_UP: Seq = [
  { k: 'decal', style: 'bless', ramp: 'holy', stage: [0.4, 1.4], ms: 560, r: [0.3, 1.15], width: 0.05, ease: 'outQ', hold: 0.4 },
  { k: 'burst', shape: 'shard', n: 12, ramp: 'holy', stage: [0.4, 3], glow: 1, life: [560, 820], size: [0.07, 0.11], long: 1.8, curve: 'soft', orbit: { r: [0.95, 0.5], h: [0.1, 2.1], turns: [0.7, 1], ease: 'out' }, over: 120, follow: true },
];
export const ENRAGE_UP: Seq = [
  { k: 'glyph', glyph: 'star', ramp: 'ember', stage: [0, 1.4], ms: 260, size: [1.4, 3.8], y: 1.6, ease: 'outQ', hold: 0.25, flash: true },
  { k: 'burst', shape: 'flame', n: 18, ramp: 'ember', stage: [0.4, 3.6], glow: 1, life: [380, 700], size: [0.22, 0.46], long: 2.1, stretch: 0.1, tipFirst: true, from: { k: 'body' }, out: [0.6, 1.6], up: [2, 5], drag: 2 },
];
export const LOOT_TAKEN: Seq = [
  { k: 'burst', shape: 'shard', n: 14, ramp: 'gold', stage: [0, 2.4], glow: 1, life: [360, 620], size: [0.07, 0.12], long: 1.8, from: { k: 'rim', r: 0.3, y: 0.3 }, out: [0.6, 1.6], up: [2, 4.4], gravity: 5, drag: 1 },
  { k: 'glyph', glyph: 'star', ramp: 'gold', stage: [0, 1.4], ms: 180, size: [0.5, 1.5], y: 0.6, ease: 'outQ', hold: 0.3 },
];
