import * as THREE from 'three';

/**
 * Potato stores where a corner looks and its colour in a few bytes (worldMesh.ts). Whoever takes shapes apart to put many into one, or lays
 * light on them that may be brighter than white, wants plain numbers, three to a corner. Otherwise the shape is handed back as it is.
 */
export function loosened(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  for (const name of ['normal', 'color']) {
    const a = geo.getAttribute(name) as THREE.BufferAttribute; if (!a.normalized) continue;
    const to = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { to[i * 3] = a.getX(i); to[i * 3 + 1] = a.getY(i); to[i * 3 + 2] = a.getZ(i); }
    geo.setAttribute(name, new THREE.BufferAttribute(to, 3));
  }
  return geo;
}
