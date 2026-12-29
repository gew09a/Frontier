import type { Seq } from '../../core/stage.ts';
import type { AbilityFx } from '../types.ts';
import { cut, footing, rubble, shock, sparks, star } from './kit.ts';

/** What the weapons of the second world do (shared/src/frontline/gear/kits.ts). */
export const KIT_FX: Readonly<Record<string, AbilityFx>> = {
  // The beard of the axe goes out flat and far, bites, and comes back with somebody in it: everything after the bite runs towards me.
  hook_and_haul: {
    ground: [footing(7, 1.2)],
    swing: [
      { k: 'arc', style: 'slash', plane: 'wall', ramp: 'steel', stage: [0, 1.8], ms: 260, r: [1.5, 1.8], width: [0.9, 0.35], span: [1.9, -1.2], slide: [1.2, 3.2], y: 0.05, hold: 0.35 },
      { k: 'arc', style: 'slash', plane: 'wall', ramp: 'steel', stage: [0, 1.4], ms: 170, r: [0.7, 0.9], width: [0.5, 0.36], span: [2.4, -0.6], slide: [0.05, 0.95], toTarget: true, hold: 0.8, ease: 'out' },
      { k: 'arc', at: 30, style: 'slash', plane: 'wall', ramp: 'bone', stage: [0.6, 2], ms: 170, r: [0.6, 0.7], width: [0.24, 0.12], span: [2.2, -0.4], slide: [0, 0.8], toTarget: true, hold: 0.7, ease: 'out' },
    ],
    contact: [
      { k: 'arc', style: 'ring', plane: 'wall', ramp: 'steel', stage: [0.2, 2], ms: 420, r: [0.9, 0.4], width: [0.22, 0.12], slide: [0.95, 0.1], toTarget: true, hold: 0.6, ease: 'in' },
      { k: 'arc', at: 70, style: 'ring', plane: 'wall', ramp: 'rage', stage: [0.4, 2.2], ms: 420, r: [1.2, 0.4], width: [0.18, 0.1], slide: [0.98, 0.12], toTarget: true, hold: 0.6, ease: 'in' },
    ],
    impact: [
      star('steel', 1.3, 2.9, 180), sparks('steel', 16, { along: [-12, -4], cone: 0.7 }),
      { k: 'burst', shape: 'puff', n: 14, ramp: 'dust', stage: [0.8, 2.8], life: [360, 640], size: [0.2, 0.44], curve: 'puff', from: { k: 'ball', r: 0.35 }, along: [-2.5, -0.5], cone: 0.8, up: [0.2, 1], drag: 3, over: 380, follow: true },
      { k: 'shake', amount: 0.16 },
    ],
    impactGround: [shock('haze', 0.5, 2.2, 320)],
  },
  // Off the rim of the orb, one after the other, flat and quick.
  cold_needles: {
    release: [{ k: 'arc', style: 'ring', plane: 'wall', ramp: 'frost', stage: [0, 2], ms: 200, r: [0.6, 0.15], width: [0.14, 0.05], hold: 0.3 }, star('frost', 0.3, 0.9, 110)],
    bolt: { head: 'prism', ramp: 'frost', size: 0.2, spin: 3, streak: [2.8, 0.14], halo: 0.5, trail: { every: 1.1, spec: { shape: 'shard', n: 1, ramp: 'frost', stage: [0, 1.8], glow: 0.7, life: [240, 420], size: [0.03, 0.06], long: 1.8, from: { k: 'ball', r: 0.05 }, out: [0.1, 0.6], up: [-0.4, 0.2], gravity: 3 } } },
    impact: [star('frost', 0.5, 1.3, 120), sparks('frost', 6, { size: [0.04, 0.09], along: [2, 7], cone: 1.1 })],
  },
  slow_moon: { release: [{ k: 'arc', style: 'ring', plane: 'wall', ramp: 'frost', stage: [0, 2.2], ms: 320, r: [0.3, 1.6], width: [0.4, 0.08], hold: 0.25 }, star('frost', 0.8, 2.2, 180)], ground: [shock('frost', 0.4, 2, 340, { width: 0.6 })] },
  // Two turns of the crank, a clap, and somebody a step further off.
  crank_bolt: {
    cast: { anchor: 'muzzle', gather: { shape: 'shard', ramp: 'steel', rate: [6, 18], r: 0.8, size: 0.05, long: 3, glow: 0.6, stage: [2.4, 0.2] }, focus: { ramp: 'steel', r: [1, 0.2] } },
    ground: [footing(5, 1.1)],
    release: [star('steel', 0.4, 1.5, 120), { k: 'arc', style: 'ring', plane: 'wall', ramp: 'steel', stage: [0, 2], ms: 170, r: [0.15, 0.8], width: [0.24, 0.06], hold: 0.3 }, { k: 'shake', amount: 0.07 }],
    bolt: { head: 'arrow', ramp: 'steel', size: 1.5, streak: [3.6, 0.22], lob: 0.004 },
    impact: [star('steel', 1.1, 2.5, 160), sparks('steel', 12), { k: 'line', glyph: 'streak', axis: 'back', ramp: 'bone', stage: [0, 1.8], ms: 170, len: [0.8, 2.2], width: [0.5, 0.15], hold: 0.1 }, { k: 'shake', amount: 0.12 }],
    impactGround: [{ k: 'burst', shape: 'puff', n: 8, ramp: 'dust', stage: [0.8, 2.8], life: [300, 560], size: [0.16, 0.34], curve: 'puff', from: { k: 'rim', r: 0.4, jitter: 0.4 }, out: [0.8, 2.2], up: [0.3, 0.9], drag: 3 }],
  },
  through_the_lot: {
    cast: { anchor: 'muzzle', gather: { shape: 'shard', ramp: 'brass', rate: [10, 34], r: 1.3, size: 0.06, long: 4, glow: 1, stage: [2.4, 0] }, focus: { ramp: 'brass', r: [1.8, 0.24] } },
    ground: [footing(12, 1.6), shock('haze', 0.4, 2.6, 400)],
    // 23 m at once, as far as it goes.
    swing: [
      star('brass', 1, 3.2, 170),
      { k: 'line', glyph: 'streak', axis: 'back', ramp: 'bone', stage: [0, 1.8], ms: 300, len: [20, 23], width: [1.2, 0.25], hold: 0.12, add: 0.4 },
      { k: 'line', at: 30, glyph: 'streak', axis: 'back', ramp: 'wind', stage: [0.6, 2.6], ms: 460, len: [21, 23], width: [2.4, 1.5], hold: 0.1, alpha: 0.5 },
      { k: 'arc', style: 'ring', plane: 'wall', ramp: 'brass', stage: [0, 2], ms: 300, r: [0.2, 1.6], width: [0.4, 0.08], hold: 0.25 },
      { k: 'shake', amount: 0.3 },
    ],
    impact: [star('brass', 1.5, 3.4, 190), sparks('steel', 14), rubble('dust', 5), { k: 'shake', amount: 0.14 }],
    impactGround: [shock('dust', 0.5, 2.2, 340)],
  },
  // Many voices: each one's word goes over to it in a low arc, and the last one takes it out of the air.
  use_speaking_circle: { cast: { anchor: 'muzzle', gather: { shape: 'shard', ramp: 'arcane', rate: [8, 14], r: 1.1, size: 0.06, long: 2.4, glow: 1, stage: [2.2, 0] }, focus: { ramp: 'arcane', r: [0.9, 0.5] } } },
  chorus_word: {
    release: [star('arcane', 0.35, 1.1, 130), { k: 'arc', style: 'ring', plane: 'wall', ramp: 'arcane', stage: [0, 2], ms: 240, r: [0.15, 0.7], width: [0.18, 0.05], hold: 0.3 }],
    bolt: { head: 'prism', ramp: 'arcane', size: 0.3, spin: 2.4, streak: [3.4, 0.24], halo: 0.9, lob: 0.05, trail: { every: 0.9, spec: { shape: 'shard', n: 1, ramp: 'arcane', stage: [0, 2], glow: 0.9, life: [260, 480], size: [0.04, 0.08], long: 1.8, from: { k: 'ball', r: 0.08 }, out: [0.1, 0.8], up: [-0.2, 0.6] } } },
  },
  chorus_last: {
    release: [
      star('arcane', 3, 9, 420, { y: 1.4 }), { k: 'glyph', glyph: 'ring', ramp: 'arcane', stage: [0, 2.2], ms: 620, size: [2, 11], y: 1.4, hold: 0.2, alpha: 0.9 },
      { k: 'burst', shape: 'chunk', n: 40, ramp: 'obsidian', stage: [0.4, 2.4], life: [900, 1700], size: [0.14, 0.42], from: { k: 'ball', r: 1.6 }, out: [4, 12], up: [4, 11], gravity: 18, bounce: 0.36, align: 'tumble', spin: [6, 18] },
      { k: 'burst', shape: 'shard', n: 46, ramp: 'arcane', stage: [0, 2.6], glow: 1, life: [500, 1100], size: [0.08, 0.2], long: 2.6, from: { k: 'ball', r: 1.8 }, out: [5, 15], up: [1, 9], gravity: 7, drag: 1.2 },
      { k: 'shake', amount: 0.7 },
    ],
    ground: [shock('arcane', 1, 9, 760, { width: 2.4 }), shock('dust', 0.8, 7, 900, { width: 2 }), { k: 'burst', shape: 'puff', n: 34, ramp: 'dust', stage: [0.8, 2.8], life: [700, 1400], size: [0.5, 1.2], curve: 'puff', from: { k: 'rim', r: 1.4, jitter: 0.5 }, out: [2.5, 9], up: [0.6, 3], drag: 2.4 }],
  },
  // A skin gives way, and half a tree with it: staves, lacing, chalk out of the seams, and the fire that stood behind it.
  drum_burst: {
    release: [
      star('fire', 1.2, 4.2, 260, { y: 1.7 }), { k: 'burst', shape: 'chunk', n: 26, ramp: 'leaf', stage: [1.6, 3.4], life: [900, 1700], size: [0.1, 0.34], from: { k: 'ball', r: 1.1 }, out: [3, 9], up: [4, 10], gravity: 18, bounce: 0.34, align: 'tumble', spin: [6, 18] },
      { k: 'burst', shape: 'puff', n: 26, ramp: 'dust', stage: [0.2, 2.6], life: [800, 1700], size: [0.4, 1.1], curve: 'puff', from: { k: 'ball', r: 1 }, out: [1.6, 6], up: [0.8, 3.4], drag: 2.2 }, { k: 'burst', shape: 'shard', n: 22, ramp: 'ember', stage: [0, 2.6], glow: 1, life: [500, 1100], size: [0.04, 0.1], long: 2, from: { k: 'ball', r: 1.1 }, out: [3, 10], up: [2, 8], gravity: 9, drag: 1 },
      { k: 'shake', amount: 0.45 },
    ],
    ground: [shock('dust', 0.8, 6, 700, { width: 1.8 }), { k: 'burst', shape: 'puff', n: 18, ramp: 'dust', stage: [0.8, 2.8], life: [700, 1300], size: [0.5, 1.1], curve: 'puff', from: { k: 'rim', r: 1.2, jitter: 0.5 }, out: [2, 7], up: [0.4, 2], drag: 2.4 }],
  },
  // It goes up slowly, and there is no stopping it on the way down.
  maul_crush: {
    ground: [footing(10, 1.6)],
    swing: [
      { k: 'arc', style: 'slash', plane: 'wall', ramp: 'dust', stage: [0, 1.6], ms: 260, r: [3, 3.3], width: [2.6, 1.6], span: [1.6, -1.2], roll: 1.5, slide: [0.7, 1.2], y: 0.8, hold: 0.36 },
      { k: 'arc', at: 30, style: 'slash', plane: 'wall', ramp: 'bone', stage: [0, 2], ms: 260, r: [2.2, 2.5], width: [0.7, 0.3], span: [1.5, -1.2], roll: 1.5, slide: [0.8, 1.3], y: 0.8, hold: 0.3 },
    ],
    contact: [
      { k: 'decal', style: 'shock', ramp: 'dust', stage: [0, 1.8], ms: 560, r: [1, 5.2], width: 2, ease: 'outQ', grow: 0.4, hold: 0.3 },
      { k: 'burst', shape: 'chunk', n: 34, ramp: 'dust', stage: [0.6, 2.4], life: [620, 1200], size: [0.12, 0.36], along: [1, 9], cone: 0.9, up: [4, 9], gravity: 21, bounce: 0.36, align: 'tumble', spin: [6, 16] },
      { k: 'burst', shape: 'puff', n: 26, ramp: 'dust', stage: [0.8, 2.8], life: [520, 1000], size: [0.4, 0.95], curve: 'puff', along: [0.5, 8], cone: 1.1, up: [0.6, 2.6], drag: 3 },
      { k: 'shake', amount: 0.55 },
    ],
    impact: [star('bone', 2, 4.6, 220), rubble('dust', 6)],
    impactGround: [{ k: 'decal', style: 'scorch', ramp: 'ash', stage: [2, 2.6], ms: 2600, r: [0.6, 1.7], ease: 'outQ', hold: 0.55, alpha: 0.7 }],
  },
  maul_hurl: {
    ground: [footing(8, 1.3), shock('haze', 0.6, 2.4, 340)],
    release: [{ k: 'arc', style: 'slash', ramp: 'dust', stage: [0, 1.8], ms: 300, r: [2, 2.6], width: [1.2, 0.6], span: [-2.8, 1.2], y: 0.1, roll: 0.1 }],
    bolt: { head: 'boulder', ramp: 'dust', size: 0.62, spin: 2.6, streak: [1.6, 0.5], lob: 0.12, trail: { every: 0.7, spec: { shape: 'puff', n: 1, ramp: 'dust', stage: [0.8, 2.8], life: [300, 560], size: [0.14, 0.3], curve: 'puff', from: { k: 'ball', r: 0.15 }, out: [0.2, 0.8], up: [0.1, 0.6], drag: 2 } } },
    impact: [star('bone', 2.2, 5, 240), rubble('dust', 16, { size: [0.14, 0.36], up: [3, 8] }), rubble('dust', 10), { k: 'shake', amount: 0.42 }],
    impactGround: [shock('dust', 0.8, 4.4, 520, { width: 1.8 }), { k: 'burst', shape: 'puff', n: 18, ramp: 'dust', stage: [0.8, 2.8], life: [480, 900], size: [0.35, 0.8], curve: 'puff', from: { k: 'rim', r: 0.6, jitter: 0.4 }, out: [1.5, 5], up: [0.5, 2], drag: 3 }],
  },
  // Over the shoulder, a breath of nothing, and down through whoever stands there into the ground, which splits as far as the blade reaches.
  fell: {
    ground: [
      footing(8, 1.4),
      { k: 'burst', shape: 'puff', n: 10, ramp: 'haze', stage: [1.8, 0.6], life: [420, 520], size: [0.1, 0.22], curve: 'puff', from: { k: 'rim', r: 1.5, jitter: 0.3 }, out: [-2.6, -1.4], up: [0.4, 1.2], drag: 1.5, align: 'tumble', spin: [1, 3] },
    ],
    swing: [
      { k: 'arc', style: 'slash', plane: 'wall', ramp: 'bone', stage: [0, 1.4], ms: 300, r: [2.9, 3.3], width: [1.9, 1], span: [1.7, -1.25], roll: 1.5, slide: [0.9, 1.6], y: 0.7, hold: 0.36 },
      { k: 'arc', at: 26, style: 'slash', plane: 'wall', ramp: 'brass', stage: [0, 2.2], ms: 320, r: [2.3, 2.6], width: [0.8, 0.3], span: [1.6, -1.25], roll: 1.5, slide: [1, 1.8], y: 0.7, hold: 0.3 },
    ],
    contact: [
      // Splinters of the ground standing up one behind the other, as deep as it reaches.
      { k: 'burst', shape: 'shard', n: 14, ramp: 'dust', stage: [0.4, 2.4], life: [380, 620], size: [0.2, 0.42], long: 2.6, tipFirst: true, along: [3, 14], cone: 0.12, up: [1.5, 3.5], gravity: 9, drag: 2.4 },
      { k: 'burst', shape: 'chunk', n: 26, ramp: 'dust', stage: [0.8, 2.6], life: [520, 980], size: [0.09, 0.26], along: [2, 13], cone: 0.22, up: [2.5, 6.5], gravity: 20, bounce: 0.34, align: 'tumble', spin: [8, 18] },
      { k: 'burst', shape: 'puff', n: 22, ramp: 'dust', stage: [0.8, 2.8], life: [480, 900], size: [0.3, 0.75], curve: 'puff', along: [1, 12], cone: 0.25, up: [0.4, 2], drag: 3.2 },
      { k: 'shake', amount: 0.42 },
    ],
    impact: [star('bone', 1.9, 4.2, 220), rubble('obsidian', 8), sparks('brass', 14), cut('blood', 1.5, -1.3, { r: [1.5, 1.8], roll: 1.5 })],
    impactGround: [shock('haze', 0.6, 3.4, 460, { width: 1.2 }), { k: 'decal', style: 'scorch', ramp: 'ash', stage: [2, 2.6], ms: 2600, r: [0.5, 1.5], ease: 'outQ', hold: 0.55, alpha: 0.7 }],
  },
};

/** What comes and goes with them: a maul that has struck its last blow comes apart in the hands. */
export const KIT_MOMENTS: Readonly<Record<string, { on?: Seq; off?: Seq }>> = {
  arms_brutes_maul: {
    on: [shock('haze', 0.4, 2, 340), { k: 'burst', shape: 'puff', n: 10, ramp: 'dust', stage: [0.8, 2.8], life: [340, 620], size: [0.16, 0.36], curve: 'puff', from: { k: 'rim', r: 0.7, jitter: 0.4 }, out: [0.6, 2], up: [0.4, 1.4], drag: 3 }],
    off: [
      star('bone', 2, 5, 240, { y: 1.2 }), { k: 'glyph', glyph: 'ring', ramp: 'dust', stage: [0.4, 2.4], ms: 260, size: [1.6, 4.4], y: 1.1, hold: 0.15, alpha: 0.8 },
      { k: 'burst', shape: 'chunk', n: 28, ramp: 'dust', stage: [0.6, 2.4], life: [600, 1200], size: [0.12, 0.34], from: { k: 'body' }, out: [2.5, 7], up: [2.5, 7], gravity: 20, bounce: 0.36, align: 'tumble', spin: [6, 18] },
      { k: 'burst', shape: 'shard', n: 14, ramp: 'steel', stage: [0, 2.6], glow: 0.8, life: [320, 620], size: [0.07, 0.15], long: 1.8, from: { k: 'body' }, out: [3, 8], up: [1, 5], gravity: 18, bounce: 0.3 },
      { k: 'shake', amount: 0.38 },
    ],
  },
};
