import type * as THREE from 'three';

/**
 * What stands in front is painted first. A card works out the colour of a point only if nothing nearer is there already, and the paint of
 * the world is dear: three looks into two pictures, bumps, light, haze. three.js goes by the number of the material and so by chance, and
 * laid the ground before the houses that hide it. The picture is the same either way, for what is nearer wins in any order; in a town
 * a fifth of the paint went under something else.
 *
 * Things of one material stay together, because changing it costs the processor more than the order gains.
 */
export const LATE = { /** Lies on the ground and hides it. */ laid: 1, ground: 2, /** Hills on the horizon, and what else is behind everything. */ far: 3 } as const;
const late = new WeakMap<THREE.Material, number>();
/** Most of what wears this lies behind the rest. */
export function paintLate<M extends THREE.Material>(m: M, when: number): M { late.set(m, when); return m; }

export interface Painted { id: number; groupOrder: number; renderOrder: number; z: number; materialVariant?: number; material: THREE.Material; object: THREE.Object3D }
/** A batch lies where the world does, whatever is in it: it says itself how near its nearest thing is. */
export interface KnowsHowNear { /** Metres in front of the eye. */ readonly nearest: number }
const near = (p: Painted): number => (p.object as unknown as Partial<KnowsHowNear>).nearest ?? p.z;

/** For `setOpaqueSort`. */
export const nearestFirst = (a: Painted, b: Painted): number =>
  a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder
  || (a.material === b.material ? 0 : (late.get(a.material) ?? 0) - (late.get(b.material) ?? 0) || a.material.id - b.material.id)
  || (a.materialVariant ?? 0) - (b.materialVariant ?? 0) || near(a) - near(b) || a.id - b.id;
