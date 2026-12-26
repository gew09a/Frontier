import { PLAIN } from '../../graphics.ts';
import type { Prop } from './prop.ts';
import { KIT, type KitId } from './structures.ts';

/** More triangles than this and Potato (graphics.ts) shows the shape for far off from close by too: at half the points hardly anybody can tell, and it is two thirds of the memory. */
export const PLAIN_TRIS = 900;
/** A far shape of less than this is a box: too little for something at one's elbow. */
const BOX_TRIS = 125;
/** Whatever one walks on, stands in or climbs keeps its own shape, or feet would hang in the air. */
const OWN = /_open$|_room$|_rooms$|_in$|_top$|_base$|stair|^oak_|tree_house|dock|jetty|quay|walk|bridge|gallery|vault|outlook|^mill$|red_tower|broken_tower|^keep$|mage_tower|tree_ring|thorn_hall|crypt|^barrels$|^well$/;
export const keepsShape = (kind: string): boolean => OWN.test(kind);

const trisOf = (prop: Prop): number => { let n = 0; for (const q of prop) n += q.poly.f.length / 3; return n; };
/** One model of the kit, near (0) or far (1), as this page draws it. */
export function drawn(kind: KitId, v: number, d: 0 | 1): Prop {
  const prop = KIT[kind].build(v, d); if (!PLAIN || d === 1 || keepsShape(kind)) return prop;
  const tris = trisOf(prop); if (tris <= PLAIN_TRIS) return prop;
  const far = KIT[kind].build(v, 1);
  return trisOf(far) < BOX_TRIS && tris < 3500 ? prop : far;
}
