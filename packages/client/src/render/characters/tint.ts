import * as THREE from 'three';
import { tone } from '../materials/index.ts';

/**
 * One body in many colours. The tint is baked into a copy of the vertex colours, not multiplied over
 * the picture: every facet keeps its own lightness, so what was light against dark stays so, and only
 * its hue moves. Positions, bones and weights are shared with the plain body; a tint costs one buffer.
 */
const LUM = [0.2126, 0.7152, 0.0722] as const;
const made = new WeakMap<THREE.BufferGeometry, Map<string, THREE.BufferGeometry>>();

/** `k` 0 leaves it alone, 1 paints it in shades of the tint. Teeth, eyes, linen and other near-white things take less of it. */
export function tinted(geo: THREE.BufferGeometry, hex: string, k: number): THREE.BufferGeometry {
  if (!(k > 0)) return geo;
  const key = `${hex}:${k.toFixed(2)}`;
  let own = made.get(geo);
  if (!own) { own = new Map(); made.set(geo, own); }
  const old = own.get(key);
  if (old) return old;
  const c = tone(hex), t = [c.r, c.g, c.b] as const, tl = Math.max(0.02, t[0] * LUM[0] + t[1] * LUM[1] + t[2] * LUM[2]);
  const from = geo.getAttribute('color').array, to = new Float32Array(from.length), amount = Math.min(1, k);
  // A dark tint darkens and a pale one lightens, but only a little: the paint underneath keeps the say.
  const lift = THREE.MathUtils.clamp((tl / 0.16) ** 0.35, 0.62, 1.45);
  for (let i = 0; i < from.length; i += 3) {
    const r = from[i]!, g = from[i + 1]!, b = from[i + 2]!, l = r * LUM[0] + g * LUM[1] + b * LUM[2], hi = Math.max(r, g, b), grey = hi > 0 ? 1 - (hi - Math.min(r, g, b)) / hi : 1;
    const q = amount * (1 - 0.6 * grey * THREE.MathUtils.smoothstep(l, 0.35, 0.7));
    for (let e = 0; e < 3; e++) {
      // Past one a strong hue would clip and lose its shape: what does not fit goes to the other two.
      const want = (t[e]! / tl) * l * lift;
      to[i + e] = from[i + e]! + (Math.min(1, want) - from[i + e]!) * q;
    }
  }
  const out = new THREE.BufferGeometry();
  for (const name in geo.attributes) out.setAttribute(name, name === 'color' ? new THREE.Float32BufferAttribute(to, 3) : geo.attributes[name]!);
  out.setIndex(geo.index); out.boundingSphere = geo.boundingSphere;
  own.set(key, out);
  return out;
}
