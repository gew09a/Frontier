import * as THREE from 'three';
import type { Steps } from '../../../steps.ts';
import type { LightAt } from '../dungeon/light.ts';

const P = new THREE.Vector3(), N = new THREE.Vector3(), L = new Float32Array(3), D = new Float32Array(3);
/** A shape put in its place, for good: with the light of that place on every corner, and beside it how much more daylight would make of it. Flames keep their own. */
export function* paintSteps(geo: THREE.BufferGeometry, m: THREE.Matrix4, light: LightAt, day: LightAt): Steps<THREE.BufferGeometry> {
  const out = new THREE.BufferGeometry(), pos = geo.getAttribute('position'), nor = geo.getAttribute('normal'), col = geo.getAttribute('color'), fx = geo.getAttribute('aFx'), n = pos.count, p = new Float32Array(n * 3), q = new Float32Array(n * 3), c = new Float32Array(n * 3), d = new Float32Array(n * 3);
  // Its own: somebody else may be painted in between.
  const Q = new THREE.Quaternion().setFromRotationMatrix(m);
  for (let i = 0; i < n; i++) {
    if (i % 400 === 399) yield i / n;
    P.fromBufferAttribute(pos, i).applyMatrix4(m).toArray(p, i * 3); N.fromBufferAttribute(nor, i).applyQuaternion(Q).toArray(q, i * 3);
    if (fx.getX(i) >= 0.3) { c[i * 3] = col.getX(i); c[i * 3 + 1] = col.getY(i); c[i * 3 + 2] = col.getZ(i); continue; }
    light(P.x, P.y, P.z, N.x, N.y, N.z, '', L); day(P.x, P.y, P.z, N.x, N.y, N.z, '', D);
    c[i * 3] = col.getX(i) * L[0]!; c[i * 3 + 1] = col.getY(i) * L[1]!; c[i * 3 + 2] = col.getZ(i) * L[2]!;
    for (let k = 0; k < 3; k++) d[i * 3 + k] = D[k]! / L[k]!;
  }
  for (const [name, a] of Object.entries(geo.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'color') out.setAttribute(name, (a as THREE.BufferAttribute).clone());
  out.setAttribute('position', new THREE.BufferAttribute(p, 3)); out.setAttribute('normal', new THREE.BufferAttribute(q, 3)); out.setAttribute('color', new THREE.BufferAttribute(c, 3)); out.setAttribute('aDay', new THREE.BufferAttribute(d, 3));
  out.setIndex(geo.index);
  return out;
}
