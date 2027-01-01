import { AUTUMN, deadTree, fence, house, pine, stamp, tree, type Prop } from '../kit/index.ts';
import type { MeshBuilder } from '../../materials/geo/index.ts';

/**
 * Who lives beside the field: some low houses behind the wall in the north-west and the east, and trees in loose groups. Seen only
 * over the wall, from thirty metres and more, so everything here is the plain form of itself. Further out on one side than on the
 * other, so that the sky line tells north from south.
 */
type Place = readonly [x: number, z: number, yaw: number];
const SLATE = '#4c4a47', THATCH = '#6d5b3e';

const HOUSES: readonly (readonly [...Place, w: number, d: number, roof: string])[] = [
  [-47, -53, 0.5, 5.2, 7, SLATE], [-38, -57, 0.2, 4.6, 5.6, THATCH], [-56, -46, 0.9, 4.4, 5, THATCH], [-30, -61, -0.3, 5, 8, SLATE],
  [72, -2, -1.5, 4.8, 7.4, SLATE], [74, 9, -1.8, 4.4, 5.4, THATCH], [29, 57, 3.4, 4.8, 6.6, THATCH],
];
const TREES: readonly (readonly [...Place, h: number, kind: 'tree' | 'autumn' | 'pine' | 'dead'])[] = [
  [-18, -57, 0, 7.5, 'tree'], [-63, -38, 2, 7, 'autumn'], [14, -56, 3, 8.5, 'pine'], [21, -58, 1, 10, 'pine'], [27, -54, 4, 7, 'tree'],
  [47, -49, 5, 6.5, 'autumn'], [66, -24, 2, 8, 'pine'], [71, -18, 0, 6, 'dead'], [69, 23, 1, 7.5, 'tree'], [57, 39, 3, 8, 'autumn'],
  [13, 58, 2, 7.5, 'tree'], [-20, 56, 4, 9, 'pine'], [-52, 43, 0, 7, 'tree'], [-72, -2, 2, 7.5, 'autumn'],
];
const FENCES: readonly Place[] = [[-43, -50.5, 0.35], [-52, -43.5, 0.8], [68, 3.5, -1.5]];

function grown(kind: (typeof TREES)[number][4], h: number, seed: number): Prop {
  if (kind === 'pine') return pine(h, seed);
  if (kind === 'dead') return deadTree(h, seed);
  return tree(h, seed, kind === 'autumn' ? AUTUMN : undefined);
}

export function beyond(mb: MeshBuilder, height: (x: number, z: number) => number): void {
  // A little into the ground: the slope is never quite level under a whole house.
  HOUSES.forEach(([x, z, yaw, w, d, roof], i) => stamp(mb, house(w, d, 820 + i, 1, roof), { p: [x, height(x, z) - 0.15, z], yaw }));
  TREES.forEach(([x, z, yaw, h, kind], i) => stamp(mb, grown(kind, h, 840 + i), { p: [x, height(x, z) - 0.1, z], yaw }));
  FENCES.forEach(([x, z, yaw], i) => stamp(mb, fence(2.6, 1.1, 860 + i), { p: [x, height(x, z), z], yaw }));
}
