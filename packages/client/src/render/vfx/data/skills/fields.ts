import type { BurstSpec } from '../../core/particles.ts';
import type { RampName } from '../../core/ramps.ts';
import type { Seq } from '../../core/stage.ts';
import { AT_HOME } from '@frontier/shared';
import { blast } from '../enemy.ts';
import { rubble, shaft, shock, sparks, star } from './kit.ts';

/**
 * What players leave on the ground. The outline is always the radius it really has: whoever sees
 * it knows where to stand, or where not to.
 */
export interface FieldFx {
  ramp: RampName;
  /** The mark on the ground: its style, tone and width of the line. */
  mark: { style: 'ice' | 'scorch' | 'bless' | 'shock'; stage: number; p1: number; alpha: number; add?: number };
  /** A thin line at the edge, where the mark alone does not say it. */
  edge?: { ramp: RampName; stage: number };
  /** What stirs inside, per second. `from` is scaled to the radius. */
  stir: readonly { rate: number; spec: BurstSpec }[];
  open: Seq;
  /** Again every second. */
  beat?: Seq;
  /** When its time is up. */
  close: Seq;
  /** A thing standing in it, drawn by fields.ts. */
  body?: 'lantern' | 'star' | 'moon' | 'trap' | 'thorns' | 'ice';
}

export const FIELD_FX: Readonly<Record<string, FieldFx>> = {
  hoarfrost: {
    ramp: 'frost', mark: { style: 'ice', stage: 0.7, p1: 0, alpha: 0.9 }, edge: { ramp: 'frost', stage: 0.3 }, body: 'ice',
    stir: [
      { rate: 26, spec: { shape: 'shard', n: 1, ramp: 'frost', stage: [0, 1.6], glow: 0.7, life: [700, 1000], size: [0.04, 0.08], long: 2.2, from: { k: 'disc', r: 0.95, y: 4.4 }, out: [0, 0.3], up: [-6, -4.4], drag: 0.1, bounce: 0 } },
      { rate: 5, spec: { shape: 'puff', n: 1, ramp: 'frost', stage: [0.4, 1.8], glow: 0.3, life: [700, 1200], size: [0.2, 0.45], curve: 'puff', from: { k: 'disc', r: 0.9, y: 0.1 }, out: [0.1, 0.5], up: [0.1, 0.4], drag: 1 } },
    ],
    open: [shock('frost', 0.6, 5.2, 420, { width: 1.3, ease: 'out', grow: 0.7 }), star('frost', 1, 2.6, 160, { y: 0.4 })],
    close: [{ k: 'burst', shape: 'shard', n: 34, ramp: 'frost', stage: [0, 2], glow: 0.35, life: [380, 700], size: [0.07, 0.16], long: 1.7, from: { k: 'disc', r: 4.4, y: 0.3 }, out: [0.5, 2], up: [1.6, 4], gravity: 15, bounce: 0.25, align: 'tumble', spin: [8, 16] }],
  },
  ...(AT_HOME ? {} : { slow_moon: {
    ramp: 'frost', mark: { style: 'ice', stage: 0.9, p1: 0, alpha: 0.65 }, edge: { ramp: 'frost', stage: 0.2 }, body: 'moon',
    stir: [
      { rate: 16, spec: { shape: 'shard', n: 1, ramp: 'frost', stage: [0, 1.6], glow: 0.9, life: [420, 620], size: [0.05, 0.1], long: 2.6, stretch: 0.3, from: { k: 'disc', r: 0.08, y: 2.9 }, out: [6, 10], up: [-6, -3], drag: 0.2 } },
      { rate: 5, spec: { shape: 'puff', n: 1, ramp: 'frost', stage: [0.4, 1.8], glow: 0.3, life: [700, 1200], size: [0.2, 0.45], curve: 'puff', from: { k: 'disc', r: 0.9, y: 0.1 }, out: [0.1, 0.5], up: [0.1, 0.4], drag: 1 } },
    ],
    open: [shock('frost', 0.6, 6.2, 460, { width: 0.8, ease: 'out', grow: 0.6 }), star('frost', 1.4, 3.4, 220, { y: 2.6 })],
    beat: [star('frost', 0.6, 1.5, 140, { y: 2.6, flash: false }), shock('frost', 0.8, 5.8, 420, { width: 0.35, ease: 'out', alpha: 0.6 })],
    close: [star('frost', 2.4, 6, 260, { y: 0.8 }), shock('frost', 0.8, 6.2, 520, { width: 2, ease: 'outQ' }), { k: 'burst', shape: 'shard', n: 44, ramp: 'frost', stage: [0, 2], glow: 0.5, life: [480, 900], size: [0.1, 0.26], long: 1.9, from: { k: 'disc', r: 3.2, y: 0.4 }, out: [1.5, 5], up: [3, 7.5], gravity: 17, bounce: 0.25, align: 'tumble', spin: [8, 16] }, { k: 'shake', amount: 0.3 }],
  } satisfies FieldFx,
  // Marks on gear (shared/src/frontline/gear/marks). Boots that leave ice behind, and a nail through somebody's tongue.
  mark_ice: {
    ramp: 'frost', mark: { style: 'ice', stage: 1.1, p1: 0, alpha: 0.8 }, edge: { ramp: 'frost', stage: 0.4 },
    stir: [{ rate: 5, spec: { shape: 'puff', n: 1, ramp: 'frost', stage: [0.4, 1.8], glow: 0.3, life: [700, 1200], size: [0.2, 0.45], curve: 'puff', from: { k: 'disc', r: 0.9, y: 0.1 }, out: [0.1, 0.5], up: [0.1, 0.4], drag: 1 } }],
    open: [shock('frost', 0.4, 4.6, 320, { width: 1, ease: 'out', grow: 0.6 })],
    close: [{ k: 'burst', shape: 'shard', n: 16, ramp: 'frost', stage: [0, 2], glow: 0.35, life: [320, 560], size: [0.06, 0.12], long: 1.7, from: { k: 'disc', r: 3.8, y: 0.2 }, out: [0.4, 1.4], up: [1, 2.6], gravity: 15, bounce: 0.25, align: 'tumble', spin: [8, 16] }],
  } satisfies FieldFx,
  mark_silence: {
    ramp: 'arcane', mark: { style: 'shock', stage: 0.6, p1: 0, alpha: 0.7 }, stir: [],
    open: [star('arcane', 0.8, 2.6, 160, { y: 1.8 }), shock('arcane', 0.4, 6.1, 300, { width: 1.4, ease: 'out', grow: 0.7 }), { k: 'shake', amount: 0.14 }], close: [],
  } satisfies FieldFx }),
  pyre: {
    ramp: 'fire', mark: { style: 'scorch', stage: 1.9, p1: 0, alpha: 0.95 }, edge: { ramp: 'fire', stage: 0.7 },
    stir: [
      { rate: 74, spec: { shape: 'flame', n: 1, ramp: 'fire', stage: [0.2, 3.6], glow: 1, life: [460, 900], size: [0.34, 0.78], long: 2, tipFirst: true, from: { k: 'disc', r: 0.92, y: 0.05 }, out: [0, 0.3], up: [1.6, 4], drag: 0.8 } },
      { rate: 16, spec: { shape: 'shard', n: 1, ramp: 'ember', stage: [0, 3], glow: 1, life: [700, 1300], size: [0.04, 0.08], long: 2, from: { k: 'disc', r: 0.9, y: 0.3 }, out: [0.1, 0.7], up: [2, 5], gravity: -1, drag: 0.6 } },
      { rate: 6, spec: { shape: 'puff', n: 1, ramp: 'soot', stage: [1.4, 4], life: [900, 1500], size: [0.4, 0.8], curve: 'puff', from: { k: 'disc', r: 0.7, y: 1.4 }, out: [0.1, 0.4], up: [1.4, 2.6], drag: 0.5, align: 'tumble', spin: [0.4, 1.4] } },
    ],
    open: [...blast(6), { k: 'shake', amount: 0.34 }],
    beat: [shock('ember', 2, 6, 520, { width: 0.6, alpha: 0.7 })],
    close: [{ k: 'burst', shape: 'puff', n: 14, ramp: 'soot', stage: [1.2, 4], life: [800, 1400], size: [0.4, 0.9], curve: 'puff', from: { k: 'disc', r: 4.6, y: 0.3 }, out: [0.2, 0.8], up: [1, 2.4], drag: 1.2, align: 'tumble', spin: [0.4, 1.4] }],
  },
  hollow_star: {
    ramp: 'arcane', mark: { style: 'bless', stage: 0.5, p1: 0.05, alpha: 0.85 }, body: 'star',
    stir: [
      { rate: 44, spec: { shape: 'shard', n: 1, ramp: 'arcane', stage: [2.6, 0.2], glow: 1, life: [620, 900], size: [0.06, 0.12], long: 2.6, curve: 'hold', orbit: { r: [0.98, 0.04], h: [0.1, 3], turns: [0.45, 0.8], ease: 'in' } } },
      { rate: 10, spec: { shape: 'chunk', n: 1, ramp: 'obsidian', stage: [0.4, 1.8], life: [800, 1100], size: [0.08, 0.2], curve: 'hold', orbit: { r: [0.85, 0.06], h: [0, 3], turns: [0.3, 0.6], ease: 'in' }, align: 'tumble', spin: [3, 8] } },
    ],
    open: [shock('arcane', 7, 1, 420, { width: 1.2, ease: 'in' }), star('arcane', 1.4, 3.4, 220, { y: 3 })],
    beat: [shock('arcane', 6.6, 1.4, 700, { width: 0.5, ease: 'in', alpha: 0.8 })],
    // It closes. That is worse.
    close: [
      star('arcane', 3, 7, 280, { y: 2 }), shock('arcane', 1, 7.4, 460, { width: 2, ease: 'out', grow: 0.7 }), { k: 'line', glyph: 'shaft', axis: 'up', ramp: 'arcane', stage: [0.2, 2.6], ms: 420, len: [4, 9], width: [3, 0.6], alpha: 0.6, add: 0.5, hold: 0.1 },
      { k: 'burst', shape: 'shard', n: 48, ramp: 'arcane', stage: [0, 3.2], glow: 1, life: [320, 720], size: [0.12, 0.3], long: 2.2, stretch: 0.12, from: { k: 'ball', r: 0.6 }, out: [9, 20], up: [1, 6], drag: 4 },
      rubble('obsidian', 14, { from: { k: 'disc', r: 3 }, out: [2, 6], up: [4, 9], size: [0.12, 0.3] }), { k: 'shake', amount: 0.6 },
    ],
  },
  last_lantern: {
    ramp: 'gold', mark: { style: 'bless', stage: 0.4, p1: 0.03, alpha: 0.8 }, body: 'lantern',
    stir: [{ rate: 18, spec: { shape: 'shard', n: 1, ramp: 'gold', stage: [0.2, 2.4], glow: 1, life: [1200, 2000], size: [0.05, 0.1], long: 1.6, curve: 'soft', from: { k: 'disc', r: 0.95, y: 0.1 }, out: [0, 0.2], up: [0.5, 1.1], drag: 0.3 } }],
    open: [star('gold', 1, 3, 240, { y: 1.3 }), shaft('gold', 1.8, 620)],
    beat: [{ k: 'decal', style: 'bless', ramp: 'holy', stage: [0.4, 1.4], ms: 900, r: [0.8, 8.8], width: 0.025, ease: 'out', hold: 0.4, alpha: 0.6 }],
    close: [star('gold', 1.4, 0.4, 260, { y: 1.3, flash: false }), { k: 'burst', shape: 'puff', n: 6, ramp: 'haze', stage: [0.4, 2.4], life: [700, 1200], size: [0.12, 0.28], curve: 'puff', from: { k: 'disc', r: 0.2, y: 1.2 }, up: [0.6, 1.4], drag: 0.6 }],
  },
  jaw_trap: {
    ramp: 'steel', mark: { style: 'bless', stage: 1.6, p1: 0.03, alpha: 0.45 }, body: 'trap', stir: [],
    open: [{ k: 'glyph', at: 640, glyph: 'glint', ramp: 'steel', ms: 260, size: [0.5, 1.5], y: 0.15, hold: 0.4 }],
    close: [shock('haze', 0.2, 1.6, 320, { width: 0.6 }), sparks('steel', 10, { from: { k: 'point' }, out: [2, 5], along: [0, 0], up: [2, 5] })],
  },
  thornbed: {
    ramp: 'nature', mark: { style: 'scorch', stage: 2.6, p1: 0, alpha: 0.7 }, edge: { ramp: 'nature', stage: 1 }, body: 'thorns',
    stir: [{ rate: 7, spec: { shape: 'shard', n: 1, ramp: 'nature', stage: [1, 3], life: [500, 900], size: [0.05, 0.09], flat: 0.2, long: 1.8, curve: 'soft', from: { k: 'disc', r: 0.9, y: 0.4 }, out: [0.1, 0.6], up: [0.3, 1.2], gravity: 2, align: 'tumble', spin: [2, 6] } }],
    open: [shock('haze', 0.5, 5.2, 420, { width: 1 }), rubble('mud', 14, { from: { k: 'disc', r: 3.6 }, out: [0.5, 2], along: [0, 0], up: [2.4, 5.5], size: [0.06, 0.16] })],
    close: [{ k: 'burst', shape: 'shard', n: 26, ramp: 'nature', stage: [1.4, 3.4], life: [400, 800], size: [0.06, 0.12], long: 2.6, from: { k: 'disc', r: 4.2, y: 0.3 }, out: [0.4, 1.6], up: [0.6, 2.4], gravity: 13, bounce: 0.2, align: 'tumble', spin: [6, 14] }],
  },
};
