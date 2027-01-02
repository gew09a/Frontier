import * as THREE from 'three';
import { CUT_M, stumpOut, type TreeForm } from '@frontier/shared/frontline';
import { layerOf } from '../../../env/giants/skin.ts';
import { noise2 } from '../../../env/noise.ts';

/** What the Vhar leave of a giant: her foot with the roots going out from it, solid all round, and a cut face as broad as a market square with hundreds of rings in it. `rings`: how finely the face is made. Takes the whole trunk and gives back what stands. */
export function sawn(g: THREE.BufferGeometry, f: TreeForm, rings: number): THREE.BufferGeometry {
  const { x: X, z: Z, thick } = f.giant, y = f.y + CUT_M * (thick / 54) + 3, pos = g.getAttribute('position') as THREE.BufferAttribute, idx = g.index!, keep: number[] = [], A = rings > 20 ? 160 : rings > 8 ? 80 : 32, DOWN = rings > 20 ? 9 : 4, LOW = y - f.y + 7;
  for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2); if (Math.min(pos.getY(a), pos.getY(b), pos.getY(c)) < y) keep.push(a, b, c); }
  for (let i = 0; i < pos.count; i++) if (pos.getY(i) > y - 0.4) pos.setY(i, y - 0.4);
  const from = pos.count, n = 1 + A * (rings + 1 + DOWN), had = (k: string): THREE.BufferAttribute => g.getAttribute(k) as THREE.BufferAttribute, grown = (k: string): THREE.BufferAttribute => { const a = had(k), v = new (a.array.constructor as new (m: number) => THREE.TypedArray)((from + n) * a.itemSize); v.set(a.array as never); return new THREE.BufferAttribute(v, a.itemSize, a.normalized); };
  const P = grown('position'), N = grown('normal'), C = grown('color'), T = grown('aTex'), L = grown('aTexN'), F = grown('aFx'), B = grown('aBark'), pale = new THREE.Color('#d2b384'), late = new THREE.Color('#94704a'), crack = new THREE.Color('#4c3222'), c = new THREE.Color(), timber = layerOf('timber');
  const rib = (t: number): number => { const q = Math.abs(2 * (t - Math.floor(t)) - 1); return 1 - q * q * q; }, high = (a: number, down: number): number => Math.min(rib(a * 3.8197 + 0.12 * Math.sin(down * 0.3 + a * 5)), 0.35 + 0.65 * rib(a * 6.0479 - 0.1 * Math.sin(down * 0.5))), side = (a: number, down: number): number => stumpOut(f.tree, down) * (1 + 0.045 * Math.sin(a * 3 + X) + 0.03 * Math.sin(a * 5 - Z)) + 1.6 * (high(a, down) - 0.7);
  const rim = Array.from({ length: A }, (_, i) => side((i / A) * Math.PI * 2, 0)), hide = new THREE.Color('#a8957f'), deep = new THREE.Color('#4c4145'), moss = new THREE.Color('#7c9f3c'), bark = layerOf('bark'); let o = from;
  const put = (r: number, a: number, yy: number, up: number): void => {
    const sx = Math.sin(a), cz = Math.cos(a), w = r + 1.1 * noise2(a * 2 + 9, r / 9) + 0.5 * noise2(a * 7, r / 5 + 4), ring = 0.5 + 0.5 * Math.sin(w * 4.6); P.setXYZ(o, X + sx * r, yy, Z + cz * r); N.setXYZ(o, sx * (1 - up), up, cz * (1 - up));
    c.copy(pale).lerp(late, 0.2 + 0.65 * ring * (0.6 + 0.4 * Math.sin(w * 0.9))).lerp(crack, 0.8 * Math.max(0, 1 - Math.abs(Math.sin(a * 5.5 + 0.7 * noise2(r / 5, a * 2))) * r / 2.2) * Math.min(1, r / 6)).multiplyScalar(up > 0.5 ? 1 : 0.45); C.setXYZ(o, c.r, c.g, c.b); T.setXYZ(o, sx * r / 2, cz * r / 2, 0); L.setXYZW(o, 0, 0, 127, timber); F.setXYZ(o, 0, 0, 0); B.setXYZW(o, 0, 0, 0, 0); o++;
  };
  put(0, 0, y, 1); for (let j = 1; j <= rings; j++) for (let i = 0; i < A; i++) { const a = (i / A) * Math.PI * 2, r = rim[i]! * (j / rings); put(r, a, y + 0.12 * noise2(r * 1.3, a * 4), 1); }
  // Over its edge her bark goes down to the ground all round.
  for (let j = 0; j <= DOWN; j++) for (let i = 0; i < A; i++) {
    const a = (i / A) * Math.PI * 2, down = (j / DOWN) * LOW, h = high(a, down), r = side(a, down) + (j ? 0 : 0.15), sx = Math.sin(a), cz = Math.cos(a); P.setXYZ(o, X + sx * r, y - 0.05 - down, Z + cz * r); N.setXYZ(o, sx * 0.96, 0.25, cz * 0.96); c.copy(deep).lerp(hide, 0.25 + 0.75 * h).lerp(moss, 0.6 * Math.min(1, down / LOW) * (0.5 + 0.5 * noise2(a * 6, down / 5))); C.setXYZ(o, c.r, c.g, c.b); T.setXYZ(o, a * 14, down * 0.5, 0); L.setXYZW(o, 0, 0, 127, bark); F.setXYZ(o, 0, 0, 0); B.setXYZW(o, (i / A) * 18, down / 19, 0.9, 0); o++;
  }
  for (let i = 0; i < A; i++) keep.push(from, from + 1 + i, from + 1 + ((i + 1) % A)); for (let j = 1; j < rings + 1 + DOWN; j++) for (let i = 0; i < A; i++) { const a = from + 1 + (j - 1) * A + i, b = from + 1 + (j - 1) * A + ((i + 1) % A); keep.push(a, a + A, b, b, a + A, b + A); }
  const out = new THREE.BufferGeometry(); for (const [k, v] of [['position', P], ['normal', N], ['color', C], ['aFx', F], ['aTex', T], ['aTexN', L], ['aBark', B]] as const) out.setAttribute(k, v); out.setIndex(new THREE.Uint32BufferAttribute(keep, 1)); out.computeBoundingSphere(); g.dispose(); return out;
}
