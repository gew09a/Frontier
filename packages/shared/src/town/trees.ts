import type { RegionId } from '../continent/api.ts';
import { growthDef } from '../continent/growth.ts';
import type { ScatterProp } from '../frontier/layout.ts';
import type { CultureId } from '../settlements/cultures.ts';

/** What people plant: the one on the market place, fruit trees in rows, and what stands about by a house. A kind, and how big it is let grow. */
type Tree = readonly [ScatterProp['kind'], number];
export interface Planted { square: Tree; rows: Tree; about: readonly Tree[] }
export const PLANTED: Readonly<Record<CultureId, Planted>> = {
  vale: { square: ['chestnut', 0.55], rows: ['appletree', 0.85], about: [['fieldelm', 0.62], ['rowan', 0.95], ['appletree', 1]] },
  marsh: { square: ['willow', 0.72], rows: ['appletree', 0.72], about: [['willow', 0.6], ['birch', 0.5]] },
  coast: { square: ['seapine', 0.85], rows: ['hawthorn', 0.72], about: [['hawthorn', 0.95], ['rowan', 0.8]] },
  highland: { square: ['rowan', 1.25], rows: ['appletree', 0.72], about: [['rowan', 0.95], ['birch', 0.5], ['stormpine', 0.5]] },
  steppe: { square: ['poplar', 0.6], rows: ['appletree', 0.8], about: [['poplar', 0.5], ['drythorn', 1]] },
  jungle: { square: ['shorepalm', 1], rows: ['treefern', 0.72], about: [['shorepalm', 0.85], ['treefern', 1]] },
  desert: { square: ['datepalm', 0.8], rows: ['olive', 0.62], about: [['datepalm', 0.7], ['olive', 0.6]] },
  north: { square: ['larch', 0.5], rows: ['tundrabirch', 1], about: [['tundrabirch', 1.2], ['spruce', 0.36]] },
  gloom: { square: ['birch', 0.62], rows: ['appletree', 0.72], about: [['birch', 0.5], ['rowan', 0.85]] },
  ash: { square: ['burnttree', 0.55], rows: ['burnttree', 0.4], about: [['burnttree', 0.45]] },
};
const OWN: Readonly<Partial<Record<RegionId, Planted>>> = { elderwood: { square: ['mossoak', 0.6], rows: ['appletree', 0.85], about: [['mossoak', 0.4], ['rowan', 1], ['birch', 0.55]] } };
export type TreeSpot = { x: number; z: number; on: keyof Planted; roll: number };
export function plant(culture: CultureId, region: RegionId | null, { x, z, on, roll }: TreeSpot): ScatterProp {
  const like = (region && OWN[region]) ?? PLANTED[culture], [kind, size] = on === 'about' ? like.about[Math.floor(roll * like.about.length)]! : like[on], s = size * (0.88 + ((roll * 7) % 1) * 0.24), { r, h } = growthDef(kind);
  return { kind, x, z, s, r: r * s, h: h * s, yaw: roll * 40, seed: Math.floor(roll * 1e9) };
}
