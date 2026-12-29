import type { AnchorName } from '../../../../contracts.ts';
import type { RampName } from '../../core/ramps.ts';
import type { BurstSpec } from '../../core/particles.ts';

/**
 * What others see of a mark (shared/src/frontline/gear/marks), wherever its bearer goes: a little of its own stuff comes off the weapon, the chest or the
 * heels, a few times a second. Thin on purpose: a camp full of people wears them.
 */
export interface MarkSign { at: AnchorName; rate: number; spec: BurstSpec }
const off = (at: AnchorName, ramp: RampName, rate: number, more: Partial<BurstSpec> = {}): MarkSign => ({ at, rate, spec: { shape: 'shard', n: 1, ramp, stage: [0, 2.4], glow: 0.9, life: [380, 680], size: [0.035, 0.07], long: 1.8, from: { k: 'ball', r: at === 'muzzle' ? 0.12 : 0.3 }, out: [0.05, 0.35], up: [-0.5, 0.2], gravity: 2.5, ...more } as BurstSpec });
const puff: Partial<BurstSpec> = { shape: 'puff', glow: 0.2, size: [0.07, 0.15], curve: 'puff', long: 1, gravity: 0, up: [0.1, 0.4], drag: 1, life: [500, 900] };
export const MARK_SIGNS: Readonly<Record<string, MarkSign>> = {
  spill: off('muzzle', 'blood', 9), mercy: off('muzzle', 'steel', 6, { gravity: 0, up: [-0.1, 0.1] }), tongue: off('muzzle', 'arcane', 8, { gravity: -0.6 }), one_blow: off('muzzle', 'brass', 7, { size: [0.05, 0.1] }), bread: off('muzzle', 'holy', 6, { gravity: -0.8 }),
  counterweight: off('muzzle', 'gold', 5, { size: [0.05, 0.09] }), open_ring: off('muzzle', 'steel', 8, { life: [200, 380], out: [0.3, 0.9] }),
  give_back: off('chest', 'steel', 2.5), last_candle: off('chest', 'gold', 2.5, { gravity: -1 }), broad_back: off('chest', 'dust', 2, puff), nobody: off('chest', 'haze', 3, puff), blood_price: off('chest', 'blood', 3),
  restless: off('feet', 'ember', 4, { gravity: -1 }), cold_feet: off('feet', 'frost', 4, puff), not_there: off('feet', 'ash', 4, puff),
  ash_lining: off('head', 'ember', 1.4, { gravity: -1 }), night_lining: off('head', 'arcane', 1.4, { gravity: -0.8 }),
};
