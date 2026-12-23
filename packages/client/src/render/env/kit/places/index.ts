import { PLACE_FOOTPRINTS, PLACE_KINDS, type PlaceStructureKind } from '@frontier/shared';
import { block, loft, xf } from '../../../materials/geo/index.ts';
import { stone, type Detail } from '../carpentry.ts';
import { part, type Prop } from '../prop.ts';
import type { KitEntry } from '../structures.ts';

/** What the peoples of the continent have built. One file for each of them. */
const MADE: Readonly<Partial<Record<PlaceStructureKind, KitEntry>>> = {};

/** Plain stone of the right size, where a model is still missing. */
function plain(k: PlaceStructureKind): Prop {
  const f = PLACE_FOOTPRINTS[k];
  if (f.k === 'none') return [part(block(1, 0.1, 1, { y0: 0 }), stone(1))];
  if (f.k === 'circle') return [part(loft([{ y: -0.3, r: f.r }, { y: f.h, r: f.r }], { n: 10 }), stone(f.h))];
  if (f.k === 'box') return [part(block(f.hx * 2, f.h, f.hz * 2, { y0: 0 }), stone(f.h))];
  const w = f.hx - f.open;
  return [-1, 1].map((s) => part(xf(block(w, f.h, f.hz * 2, { y0: 0 }), { p: [s * (f.open + w / 2), 0, 0] }), stone(f.h)));
}
export const PLACE_KIT = Object.fromEntries(PLACE_KINDS.map((k) => [k, MADE[k] ?? { variants: 1, build: (_v: number, _d: Detail) => plain(k) }])) as Readonly<Record<PlaceStructureKind, KitEntry>>;
/** Which of them have a model of their own by now. */
export const PLACES_MADE = Object.keys(MADE) as PlaceStructureKind[];
