import type * as THREE from 'three';

/**
 * What stands in front is painted first. A card works out the colour of a point only if nothing nearer is there already, and the paint of
 * the world is dear: three looks into two pictures, bumps, light, haze. three.js goes by the number of the material and so by chance, and
 * laid the ground before the houses that hide it. The picture is the same either way, for what is nearer wins in any order; in a town
 * a fifth of the paint went under something else.
 *
 * Things of one material stay together, because changing it costs the processor more than the order gains.
 */
export const LATE = { /** Lies on the ground and hides it. */ laid: 1, ground: 2, /** Ground in pieces that lie where their corners say (env/frontier/groundMesh.ts). */ land: 3, /** Hills on the horizon, and what else is behind everything. */ far: 4 } as const;
const late = new WeakMap<THREE.Material, number>();
/** Most of what wears this lies behind the rest. */
export function paintLate<M extends THREE.Material>(m: M, when: number): M { late.set(m, when); return m; }

export interface Painted { id: number; groupOrder: number; renderOrder: number; z: number; materialVariant?: number; material: THREE.Material; object: THREE.Object3D }
/** A batch lies where the world does, whatever is in it: it says itself how near its nearest thing is. */
export interface KnowsHowNear { /** Metres in front of the eye. */ readonly nearest: number }
const near = (p: Painted): number => (p.object as unknown as Partial<KnowsHowNear>).nearest ?? p.z;


/**
 * Land lies behind what stands on it, but not in a hollow: there the slope one stands at hides a whole wood. So the piece under the eye comes
 * before everything if it rises this many metres above the eye. Only that piece: of those further off one sees mostly the flat part, and to
 * lay them first costs more than it saves.
 */
const RISES_M = 6;
let eyeX = 0, eyeY = 0, eyeZ = 0;
/** To be told before every picture. */
export function paintFrom(eye: { x: number; y: number; z: number }): void { eyeX = eye.x; eyeY = eye.y; eyeZ = eye.z; }
function rises(o: THREE.Object3D): boolean {
  const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; if (!g) return false;
  if (!g.boundingBox) g.computeBoundingBox();
  const { min, max } = g.boundingBox!, m = o.matrixWorld.elements, x = eyeX - m[12]!, z = eyeZ - m[14]!;
  return x >= min.x && x <= max.x && z >= min.z && z <= max.z && max.y + m[13]! - eyeY > RISES_M;
}
const when = (p: Painted): number => { const l = late.get(p.material) ?? 0; return l === LATE.land && rises(p.object) ? -1 : l; };

/** For `setOpaqueSort`. */
export const nearestFirst = (a: Painted, b: Painted): number =>
  a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder
  || when(a) - when(b) || (a.material === b.material ? 0 : a.material.id - b.material.id)
  || (a.materialVariant ?? 0) - (b.materialVariant ?? 0) || near(a) - near(b) || a.id - b.id;
