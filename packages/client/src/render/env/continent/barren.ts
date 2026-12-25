import * as THREE from 'three';
import { FEET_IN, FEET_OUT } from '../feet.ts';
import { feetUniforms } from './feetNear.ts';
import { landUniforms } from './ground.ts';

/**
 * Where nothing at all can grow: paving and trodden ways from edge to edge, and no wall near enough for weeds at its foot. In the
 * middle of a town that is half of the ground, and every tuft that would fall on it is one nobody has to hand to the graphics card.
 * It asks the same two pictures as the shader of the cover does (cover.ts, PLACE), and is always on the safe side.
 */
/** From here on the ground counts as worn through: g of the ways, and their r on a road. */
const WORN = 175, ROAD = 226, STEP = 1.25;
const near = (m: number): number => Math.ceil(((m + FEET_IN) / (FEET_IN + FEET_OUT)) * 255), WALL = near(1.8), TRUNK = near(3.3);
const pixels = (t: unknown): { data: Uint8Array; n: number } | null => { const i = (t as THREE.DataTexture | null)?.image as { data?: unknown; width: number } | undefined; return i?.data instanceof Uint8Array ? { data: i.data, n: i.width } : null; };

/** `half`: of a square round x, z. What it has once been asked is kept until one of the pictures is another. */
export interface Barren { (x: number, z: number, half: number): boolean; /** Counts up whenever the ground has become another. */ version: number }
export function createBarren(): Barren {
  const known = new Map<number, boolean>(); let ways = -1, feet = -1, wx = 0, fx = 0;
  const ask: Barren = Object.assign((x: number, z: number, half: number): boolean => {
    const w = landUniforms.uNear.value as THREE.DataTexture | null, f = feetUniforms.uFeet.value as THREE.DataTexture | null, wa = landUniforms.uNearAt.value, fa = feetUniforms.uFeetAt.value;
    if (!w || !f) return false;
    if (w.version !== ways || f.version !== feet || wa.x !== wx || fa.x !== fx) { known.clear(); ask.version++; ways = w.version; feet = f.version; wx = wa.x; fx = fa.x; }
    const key = Math.round((x + 6000) * 4) * 65536 + Math.round((z + 6000) * 4) + (half > 2.6 ? 0.5 : 0), had = known.get(key); if (had !== undefined) return had;
    const W = pixels(w), F = pixels(f); let bare = W !== null && F !== null;
    // The edge of a way frays by a metre. Nobody moves to a trunk or a wall if there is none within his reach.
    const r = half + 1;
    // From edge to edge, both of them included.
    const n = Math.ceil((2 * r) / STEP);
    for (let p = 0; bare && p <= n; p++) for (let q = 0; q <= n; q++) {
      const dx = -r + (2 * r * p) / n, dz = -r + (2 * r * q) / n;
      const a = Math.floor((x + dx - wa.x) * wa.w * W!.n), b = Math.floor((z + dz - wa.y) * wa.w * W!.n), c = Math.floor((x + dx - fa.x) * fa.z * F!.n), d = Math.floor((z + dz - fa.y) * fa.z * F!.n);
      if (a < 1 || b < 1 || a >= W!.n - 1 || b >= W!.n - 1 || c < 1 || d < 1 || c >= F!.n - 1 || d >= F!.n - 1) { bare = false; break; }
      const i = (b * W!.n + a) * 4, j = (d * F!.n + c) * 4;
      if ((W!.data[i + 1]! < WORN && W!.data[i]! < ROAD) || (Math.abs(dx) <= half + 0.6 && Math.abs(dz) <= half + 0.6 && F!.data[j]! < (F!.data[j + 1]! > 76 ? TRUNK : WALL))) { bare = false; break; }
    }
    known.set(key, bare); return bare;
  }, { version: 0 });
  return ask;
}
