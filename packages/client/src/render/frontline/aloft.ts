import * as THREE from 'three';
import { mulberry32 } from '@frontier/shared';
import { createWorldMaterial } from '../materials/index.ts';
import type { Marvel } from '../env/continent/marvels.ts';

/**
 * The mountain that has forgotten how to fall. It hangs out over the sea behind the High Seat, larger than anything that stands, and nobody gets
 * there: something to look at from the first evening on. A torn root of rock below, a shelf with a little grass on it, a crest with snow, and
 * what broke off and did not fall either. One mesh, drawn once; it wears the land's own air.
 */
export const ALOFT = { x: 2520, z: -340, /** How high the shelf lies. */ y: 770, r: 215, /** So many times as large as it was modelled: it has to be seen from the portal, five kilometres off. */ grow: 1.75 } as const;
const AROUND = 168, RINGS = 46;

const cell = (x: number, y: number, z: number): number => { let h = Math.imul(x, 0x9e3779b1) ^ Math.imul(y, 0x2c1b3c6d) ^ Math.imul(z, 0x85ebca77); h = Math.imul(h ^ (h >>> 15), 0x297a2d39); h = Math.imul(h ^ (h >>> 12), 0x2c1b3c6d); return ((h ^ (h >>> 15)) >>> 0) / 2147483648 - 1; };
const ease = (t: number): number => t * t * (3 - 2 * t), mix = (a: number, b: number, t: number): number => a + (b - a) * t, smooth = (a: number, b: number, v: number): number => ease(Math.min(1, Math.max(0, (v - a) / (b - a))));
/** Soft noise, -1 to 1. */
function soft(x: number, y: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = ease(x - i), v = ease(y - j), w = ease(z - k), row = (b: number, c: number): number => mix(cell(i, b, c), cell(i + 1, b, c), u);
  return mix(mix(row(j, k), row(j + 1, k), v), mix(row(j, k + 1), row(j + 1, k + 1), v), w);
}
/** Crests: 0 in the valleys, 1 along an edge. */
function crest(x: number, y: number, z: number): number { let s = 0, a = 0.56, f = 1; for (let o = 0; o < 4; o++) { const q = 1 - Math.abs(soft(x * f, y * f + o * 7.3, z * f)); s += a * q * q; a *= 0.5; f *= 2.1; } return s; }

const ROCK = new THREE.Color('#6f6a72'), DARK = new THREE.Color('#454049'), BAND = new THREE.Color('#8b6f66'), SNOW = new THREE.Color('#e6e8ee'), GRASS = new THREE.Color('#7d7a4c'), SCREE = new THREE.Color('#86808a');

export function createAloft(): Marvel {
  const at: number[] = [], paint: number[] = [], index: number[] = [], c = new THREE.Color();
  const rim = (a: number): number => ALOFT.r * (1 + 0.2 * soft(Math.sin(a) * 1.3, 3, Math.cos(a) * 1.3) + 0.12 * soft(Math.sin(a) * 4, 9, Math.cos(a) * 4) + 0.05 * soft(Math.sin(a) * 13, 5, Math.cos(a) * 13));
  const put = (x: number, y: number, z: number): void => { at.push(x, y, z); paint.push(c.r, c.g, c.b); };
  /** `up`: the upper side or the lower one; from the rim inwards. */
  const side = (up: boolean): void => {
    const first = at.length / 3;
    for (let k = 0; k <= RINGS; k++) for (let i = 0; i < AROUND; i++) {
      // More rings where it is steep: near the rim below, towards the top above.
      const t = k / RINGS, inwards = up ? t : t ** 1.35, a = (i / AROUND) * Math.PI * 2, R = rim(a), out = 1 - inwards, x = Math.sin(a) * R * out, z = Math.cos(a) * R * out;
      if (up) {
        // The summit stands to one side, and a lesser one opposite.
        const d1 = Math.hypot(x + 34, z - 22) / ALOFT.r, d2 = Math.hypot(x - 84, z + 62) / ALOFT.r, peak = Math.max(0, 1 - d1 * 1.28) ** 1.25 * 285 + Math.max(0, 1 - d2 * 2.1) ** 1.2 * 128, q = crest(x / 118, 1, z / 118);
        const y = 7 * Math.sin(Math.min(1, inwards * 9) * Math.PI / 2) + 9 * soft(x / 40, 2, z / 40) * smooth(0, 0.12, inwards) + peak * (0.44 + 0.9 * q) + 16 * smooth(20, 90, peak) * soft(x / 17, 4, z / 17), snow = smooth(120, 185, y + 34 * soft(x / 30, 8, z / 30)) * smooth(0.18, 0.4, q + 0.1);
        c.copy(GRASS).lerp(SCREE, smooth(14, 46, y + 12 * soft(x / 22, 6, z / 22))).lerp(ROCK, smooth(40, 90, y) * (1 - 0.6 * q)).lerp(SNOW, snow); c.multiplyScalar(0.82 + 0.3 * q);
        put(x, y, z);
      } else {
        // A wall first, then the torn root: beds of rock, clefts between them, and points that hang lower than the rest.
        const q = crest(Math.sin(a) * 2.1 + x / 190, out * 1.4, Math.cos(a) * 2.1 + z / 190), deep = 34 * smooth(0, 0.05, inwards) + 268 * inwards ** 0.78 * (0.42 + 0.82 * q) * (0.75 + 0.25 * soft(x / 60, 11, z / 60)), bed = deep / 23 + 0.8 * soft(x / 70, 12, z / 70), step = (Math.floor(bed) + smooth(0.55, 1, bed - Math.floor(bed))) * 23, y = -mix(deep, step, 0.6);
        c.copy(ROCK).lerp(BAND, smooth(0.55, 0.8, Math.sin(bed * 2.1) * 0.5 + 0.5) * 0.7).lerp(DARK, 0.25 + 0.6 * (1 - q)); c.multiplyScalar(1 - 0.32 * inwards);
        const pull = 1 + 0.05 * soft(a * 5, y / 30, 3); put(x * pull, y, z * pull);
      }
    }
    for (let k = 0; k < RINGS; k++) for (let i = 0; i < AROUND; i++) { const j = (i + 1) % AROUND, p = first + k * AROUND + i, q = first + k * AROUND + j, r = p + AROUND, s = q + AROUND; if (up) index.push(p, q, r, q, s, r); else index.push(p, r, q, q, r, s); }
  };
  side(true); side(false);
  // What broke off: thick below it, a few far out, none of them falling.
  const dice = mulberry32(4711), ball = new THREE.IcosahedronGeometry(1, 2), p = ball.getAttribute('position');
  for (let n = 0; n < 46; n++) {
    const a = dice() * Math.PI * 2, far = dice() ** 0.7 * ALOFT.r * (n < 30 ? 0.8 : 1.55), y = n < 30 ? -150 - dice() * 190 : -90 + dice() * 120, s = 3 + 15 * dice() ** 2.4, X = Math.sin(a) * far, Z = Math.cos(a) * far, first = at.length / 3, k = dice() * 90;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), h = p.getY(i), z = p.getZ(i), w = s * (0.72 + 0.5 * crest(x * 0.8 + k, h * 0.8, z * 0.8)); c.copy(h > 0.45 && n % 3 === 0 ? GRASS : ROCK).multiplyScalar(0.72 + 0.25 * h); put(X + x * w, y + h * w * 1.25, Z + z * w); }
    for (let i = 0; i < p.count; i++) index.push(first + i);
  }
  ball.dispose();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3)); g.setIndex(index); g.computeVertexNormals(); g.computeBoundingSphere();
  const m = createWorldMaterial({ key: 'aloft', surfaced: false }), mesh = new THREE.Mesh(g, m); mesh.name = 'aloft'; mesh.position.set(ALOFT.x, ALOFT.y, ALOFT.z); mesh.scale.setScalar(ALOFT.grow); mesh.updateMatrix(); mesh.matrixAutoUpdate = false;
  return { id: 'aloft', object: mesh, dispose() { g.dispose(); m.dispose(); } };
}
