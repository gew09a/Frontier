import * as THREE from 'three';

/**
 * What stands on the land, is one of its kind and draws itself: no model of the kit, no batch. Whoever has one adds it, before the scenery is
 * there or after; it moves by the uniforms everybody shares. With none this is an empty group.
 */
export interface Marvel { readonly id: string; readonly object: THREE.Object3D; /** Once per picture, for what moves by itself: seconds, and where the player is. */ update?(dt: number, x: number, z: number): void; dispose(): void }
const all = new Map<string, Marvel>();
export const marvels = {
  object: Object.assign(new THREE.Group(), { name: 'marvels' }),
  add(m: Marvel): void { marvels.remove(m.id); all.set(m.id, m); marvels.object.add(m.object); },
  update(dt: number, x: number, z: number): void { for (const m of all.values()) m.update?.(dt, x, z); },
  remove(id: string): void { const m = all.get(id); if (!m) return; all.delete(id); m.object.removeFromParent(); m.dispose(); },
};
