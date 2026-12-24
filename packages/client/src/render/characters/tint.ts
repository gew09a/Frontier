import * as THREE from 'three';
import { tone } from '../materials/index.ts';

/**
 * One body in many colours. The tint is baked into a copy of the vertex colours, not multiplied over
 * the picture: every facet keeps its own lightness, so what was light against dark stays so, and only
 * its hue moves. Positions, bones and weights are shared with the plain body; a tint costs one buffer.
 */
const LUM = [0.2126, 0.7152, 0.0722] as const;
const made = new WeakMap<THREE.BufferGeometry, Map<string, THREE.BufferGeometry>>();

/** Half way between two far colours lies mud: past the middle the tint takes over faster than it is asked to. */
const share = (k: number): number => Math.min(1, k < 0.5 ? k : 0.5 + (k - 0.5) * 1.6);

/** `k` 0 leaves it alone, 1 paints it in shades of the tint. Teeth, eyes, linen and other near-white things take less of it. */
export function tinted(geo: THREE.BufferGeometry, hex: string, k: number): THREE.BufferGeometry {
  if (!(k > 0)) return geo;
  const key = `${hex}:${k.toFixed(2)}`;
  let own = made.get(geo);
  if (!own) { own = new Map(); made.set(geo, own); }
  const old = own.get(key);
  if (old) return old;
  const c = tone(hex), t = [c.r, c.g, c.b] as const, tl = Math.max(0.02, t[0] * LUM[0] + t[1] * LUM[1] + t[2] * LUM[2]);
  const from = geo.getAttribute('color').array, to = new Float32Array(from.length), amount = share(k);
  // A pale tint lifts the darks more than the lights, a dark one sinks them: a white drake has to be white. As a power, so that no two shades ever change places.
  const bend = THREE.MathUtils.clamp(1 - 0.27 * Math.log2(tl / 0.16), 0.42, 1.22);
  for (let i = 0; i < from.length; i += 3) {
    const r = from[i]!, g = from[i + 1]!, b = from[i + 2]!, l = r * LUM[0] + g * LUM[1] + b * LUM[2], hi = Math.max(r, g, b), grey = hi > 0 ? 1 - (hi - Math.min(r, g, b)) / hi : 1;
    const q = amount * (1 - 0.6 * grey * THREE.MathUtils.smoothstep(l, 0.35, 0.7));
    for (let e = 0; e < 3; e++) {
      // Past one a strong hue would clip and lose its shape: what does not fit goes to the other two.
      const want = (t[e]! / tl) * l ** bend;
      to[i + e] = from[i + e]! + (Math.min(1, want) - from[i + e]!) * q;
    }
  }
  const out = new THREE.BufferGeometry();
  for (const name in geo.attributes) out.setAttribute(name, name === 'color' ? new THREE.Float32BufferAttribute(to, 3) : geo.attributes[name]!);
  out.setIndex(geo.index); out.boundingSphere = geo.boundingSphere;
  own.set(key, out);
  return out;
}

/** Darks are raised by this power of what they were, and colours keep that much more of themselves. */
const LIFT = 0.74, RICHER = 1.12;
const airedOf = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
/**
 * A coat that was mixed on a grey table is mud in front of a wood. Whoever one has to find before he finds one wears it
 * with the dark shades lifted and the colours a little fuller; what is light already stays, and no two shades change
 * places. For enemies only: people in a street are to look like people, and nobody has to pick them out of the ferns.
 */
export function aired(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const old = airedOf.get(geo);
  if (old) return old;
  const from = geo.getAttribute('color').array, to = new Float32Array(from.length);
  for (let i = 0; i < from.length; i += 3) {
    const l = from[i]! * LUM[0] + from[i + 1]! * LUM[1] + from[i + 2]! * LUM[2], k = l > 0.0005 ? l ** LIFT / l : 1;
    for (let e = 0; e < 3; e++) to[i + e] = Math.min(1, Math.max(0, (l + (from[i + e]! - l) * RICHER) * k));
  }
  const out = new THREE.BufferGeometry();
  for (const name in geo.attributes) out.setAttribute(name, name === 'color' ? new THREE.Float32BufferAttribute(to, 3) : geo.attributes[name]!);
  out.setIndex(geo.index); out.boundingSphere = geo.boundingSphere;
  airedOf.set(geo, out);
  return out;
}
