import { HOST_FOOTPRINTS, HOST_KINDS, type HostStructureKind } from '@frontier/shared';
import { block, loft, xf } from '../../../materials/geo/index.ts';
import type { Detail } from '../carpentry.ts';
import { part, type Prop } from '../prop.ts';
import type { KitEntry } from '../structures.ts';
import { AFTER_KIT } from './after.ts';
import { BRICK_KIT } from './brick.ts';
import { CAMP_KIT } from './camp.ts';
import { KILN_KIT } from './kiln.ts';
import { TIMBER_KIT } from './timber.ts';

/** What the Host builds, what it leaves behind, and what is put up in its place. */
const MADE: Readonly<Partial<Record<HostStructureKind, KitEntry>>> = { ...TIMBER_KIT, ...CAMP_KIT, ...AFTER_KIT, ...BRICK_KIT, ...KILN_KIT };

/** Something of the right size where a model is still missing. */
function plain(k: HostStructureKind): Prop {
  const f = HOST_FOOTPRINTS[k], paint = { c: '#6a5a4c', v: 0.06, surf: 'timber' } as const;
  if (f.k === 'none') return [part(block(2, 0.2, 2, { y0: 0 }), paint)];
  if (f.k === 'circle') return [part(loft([{ y: -0.3, r: f.r }, { y: f.h, r: f.r * 0.8 }], { n: 9 }), paint)];
  if (f.k === 'box') return [part(block(f.hx * 2, f.h, f.hz * 2, { y0: 0 }), paint)];
  const w = f.hx - f.open;
  return [-1, 1].map((s) => part(xf(block(w, f.h, f.hz * 2, { y0: 0 }), { p: [s * (f.open + w / 2), 0, 0] }), paint));
}
export const HOST_KIT = Object.fromEntries(HOST_KINDS.map((k) => [k, MADE[k] ?? { variants: 1, build: (_v: number, _d: Detail) => plain(k) }])) as Readonly<Record<HostStructureKind, KitEntry>>;
export const HOST_MADE = Object.keys(MADE) as HostStructureKind[];
