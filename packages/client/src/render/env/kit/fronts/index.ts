import * as THREE from 'three';
import { DUNGEONS, isDungeon } from '@frontier/shared';
import { block, join, tube, xf, type V3 } from '../../../materials/geo/index.ts';
import { toonBatchMaterial } from '../../../materials/index.ts';
import { iron, stone, timber, type Detail } from '../carpentry.ts';
import { loosened } from '../../../materials/geo/loose.ts';
import { part, propGeometry, type Prop } from '../prop.ts';
import { abbeyFront } from './abbey.ts';
import { keepFront } from './keep.ts';
import { lightFront } from './light.ts';
import { millFront } from './mill.ts';
import { silkFront } from './silk.ts';

/**
 * What stands over the door of a dungeon in the country, by the dungeon's id: one line each. What one bumps into is written
 * on the same numbers in shared/src/dungeons/fronts.ts, and fronts.test.ts holds the two against each other. A front may stand
 * here before its dungeon does: the door comes with the line in shared/src/dungeons/list.ts, not with this one.
 */
export const FRONTS_DRAWN: Readonly<Record<string, (v?: number, d?: Detail) => Prop>> = {
  drowned_abbey: abbeyFront, sunken_mill: millFront, silkfall: silkFront, stormglass_light: lightFront, deserters_keep: keepFront,
};

/** For whoever has none of his own yet: a doorway of cut stones in a bank. */
function plainFront(_v = 0, _d: Detail = 0): Prop {
  const arch: V3[] = [[-1.5, 2.6, 0.1], [-0.9, 3.4, 0.1], [0, 3.7, 0.1], [0.9, 3.4, 0.1], [1.5, 2.6, 0.1]];
  return [
    part(join(...[-1, 1].flatMap((s) => [0, 1, 2, 3, 4].map((i) => xf(block(2.9 - (i % 2) * 0.24, 0.92, 2.5 - i * 0.14, { bev: 0.07 }), { p: [s * (3.05 - (i % 2) * 0.08), 0.3 + i * 0.93, -1.2] }))), ...[0, 1].map((i) => xf(block(4 - i, 0.7, 2 - i * 0.3, { bev: 0.07 }), { p: [0, 4.2 + i * 0.7, -1.3] })), tube(arch, arch.map(() => 0.3), 7)), stone(4)),
    part(xf(block(3.2, 3.9, 0.1, { y0: -0.2 }), { p: [0, 0, -1.7] }), { c: '#07090a', v: 0, top: 0, surf: 'none' }),
    part(join(...[-1, 1].map((s) => xf(block(0.2, 2.9, 0.24, { y0: 0 }), { p: [s * 1.45, 0, 0.1] }))), timber), part(xf(block(3.1, 0.12, 0.2), { p: [0, 2.7, 0.2] }), iron),
  ];
}
/** A hall of the second world stands behind the front of another. */
const likeWhich = (id: string): string => (isDungeon(id) ? DUNGEONS[id].front ?? id : id);
export const frontDrawn = (id: string, d: Detail = 0): Prop => { const like = likeWhich(id); return (FRONTS_DRAWN[like] ?? plainFront)(like === id ? 0 : 1, d); };

const made = new Map<string, THREE.BufferGeometry>();
const shape = (id: string, d: Detail): THREE.BufferGeometry => { const key = `${id}:${d}`; let g = made.get(key); if (!g) made.set(key, g = loosened(propGeometry(frontDrawn(id, d)))); return g; };
/** From here on the plain version: the outline, the large masses and what is lit. */
const FAR_M = 95;
/** The front as a building among buildings, of the same stuff as a house beside it. Whoever stands in the doorway is drawn by the bodies. */
export function frontOver(id: string): THREE.LOD {
  const lod = new THREE.LOD();
  for (const d of [0, 1] as const) { const m = new THREE.Mesh(shape(id, d), toonBatchMaterial()); m.castShadow = m.receiveShadow = true; m.name = `front:${id}:${d}`; lod.addLevel(m, d ? FAR_M : 0, 0.05); }
  return lod;
}
