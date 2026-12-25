import * as THREE from 'three';
import type { BuiltBody } from './body.ts';
import { B, type Rig, type RigSpec } from './rig.ts';

/**
 * Proposal D: the people there are, in the proportions of grown people. Nothing is drawn anew: every part is scaled round its own joint
 * and the joints move, for all two-legged bodies alike. Heads, fists and boots shrink most, legs grow, shoulders come in.
 */
export const SOBER = typeof location !== 'undefined' && new URLSearchParams(location.search).has('sober');
type V3 = readonly [number, number, number];

function numbers(s: RigSpec): { spec: RigSpec; k: Record<string, V3> } {
  const mix = (a: number, b: number, t: number): number => a + (b - a) * t, sx = mix(s.shoulderX, 0.205, 0.72), kw = sx / s.shoulderX, r = Math.min(1, mix(kw, 1, 0.12)), legs = (s.thigh + s.shin) || 1, want = mix(legs, 0.88, 0.85) / legs, an = Math.min(1, 0.095 / s.ankle);
  const ankle = s.ankle * an, thigh = s.thigh * want, shin = s.shin * want, hipY = ankle + thigh + shin + (s.hipY - s.ankle - s.thigh - s.shin) * 0.9, t = 0.93, spineY = hipY + (s.spineY - s.hipY) * t, chestY = spineY + (s.chestY - s.spineY) * t, neckY = chestY + (s.neckY - s.chestY) * 0.96, shoulderY = chestY + (s.shoulderY - s.chestY) * 0.94;
  const spec: RigSpec = { ...s, hipY, hipW: mix(s.hipW, 0.098, 0.7), thigh, shin, ankle, toe: s.toe * 0.86, heel: s.heel * 0.82, spineY, chestY, neckY, shoulderX: sx, shoulderY, upperArm: s.upperArm * 1.07, foreArm: s.foreArm * 0.98 };
  const u = (a: number): V3 => [a, a, a], hw = mix(kw, 1, 0.1);
  return { spec, k: { head: u(0.665), hips: [hw, 0.98, hw], spine: [hw * 0.97, t, hw * 0.97], chest: [kw * 0.98, 0.95, hw], pad: u(kw * 0.92), arm: [r, 1.07, r], fore: [r * 0.96, 0.98, r * 0.96], hand: u(0.64), leg: [r, want, r], shin: [r * 0.95, want, r * 0.95], foot: [0.70, an, 0.84], glow: u(0.8) } };
}
const DEFAULT: V3 = [1, 1, 1], rigs = new WeakMap<Rig, { rig: Rig; k: Float32Array }>(), shapes = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();

function slimRig(rig: Rig): { rig: Rig; k: Float32Array } {
  let m = rigs.get(rig);
  if (m) return m;
  const { spec, k } = numbers(rig.spec), n = rig.names.length, kk = new Float32Array(n * 3).fill(1), rest = Float32Array.from(rig.rest), put = (i: number, x: number, y: number, z: number): void => { rest[i * 3] = x; rest[i * 3 + 1] = y; rest[i * 3 + 2] = z; }, sz = (spec.shoulderZ ?? 0) * 0.8;
  put(B.hips, 0, spec.hipY, 0); put(B.spine, 0, spec.spineY, 0); put(B.chest, 0, spec.chestY, 0); put(B.head, 0, spec.neckY, (spec.neckZ ?? 0) * 0.8);
  for (const d of [-1, 1]) {
    const L = d < 0 ? 'R' : 'L', x = d * spec.shoulderX, y = spec.shoulderY, at = (b: string): number => rig.index[b + L]!, hand = y - spec.upperArm - spec.foreArm, hy = spec.ankle + spec.shin + spec.thigh;
    put(at('pad'), x, y, sz); put(at('arm'), x, y, sz); put(at('fore'), x, y - spec.upperArm, sz); put(at('hand'), x, hand, sz); put(at('glow'), x, hand, sz); put(at('leg'), d * spec.hipW, hy, 0); put(at('shin'), d * spec.hipW, spec.ankle + spec.shin, 0); put(at('foot'), d * spec.hipW, spec.ankle, 0);
  }
  for (const i of rig.order) {
    const name = rig.names[i]!, own = k[name] ?? k[name.replace(/[RL]$/, '')], p = rig.parent[i]!;
    if (own && i < 22) kk.set(own, i * 3);
    // What hangs from a joint keeps its place on it. Things that are held keep their size: a sword is as long as it is.
    else if (p >= 0 && i >= 22) { const held = p === B.handR || p === B.handL || /grip|string|arrow|orb|gem/.test(rig.names[p]!) || /^grip/.test(name), cloth = /cape|skirt/.test(name); kk.set(held ? [0.86, 0.86, 0.94] : cloth ? [kk[p * 3]!, (spec.hipY / rig.spec.hipY + 1) / 2, kk[p * 3 + 2]!] : [kk[p * 3]!, kk[p * 3 + 1]!, kk[p * 3 + 2]!], i * 3); for (let e = 0; e < 3; e++) rest[i * 3 + e] = rest[p * 3 + e]! + (rig.rest[i * 3 + e]! - rig.rest[p * 3 + e]!) * kk[p * 3 + e]!; }
    else kk.set(DEFAULT, i * 3);
  }
  m = { rig: { ...rig, spec, rest }, k: kk }; rigs.set(rig, m); return m;
}
export const isTwoLegged = (rig: Rig): boolean => !rig.spec.plan && rig.spec.thigh > 0.2 && rig.spec.thigh < 0.6;
export const soberRig = (rig: Rig): Rig => (isTwoLegged(rig) ? slimRig(rig).rig : rig);
export function soberShape(rig: Rig, geo: THREE.BufferGeometry): THREE.BufferGeometry {
  if (!isTwoLegged(rig) || !geo.getAttribute('position')) return geo;
  const old = shapes.get(geo); if (old) return old;
  const { rig: to, k } = slimRig(rig), pos = geo.getAttribute('position'), si = geo.getAttribute('skinIndex'), sw = geo.getAttribute('skinWeight'), out = new Float32Array(pos.count * 3), names = ['normal', 'aSmooth'].filter((a) => geo.getAttribute(a)), turned = names.map(() => new Float32Array(pos.count * 3)), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) for (let j = 0; j < 4; j++) {
    const w = sw.getComponent(i, j); if (w === 0) continue; const b = si.getComponent(i, j);
    for (let e = 0; e < 3; e++) out[i * 3 + e]! += w * (to.rest[b * 3 + e]! + (pos.getComponent(i, e) - rig.rest[b * 3 + e]!) * k[b * 3 + e]!);
    names.forEach((a, q) => { const at = geo.getAttribute(a); for (let e = 0; e < 3; e++) turned[q]![i * 3 + e]! += (w * at.getComponent(i, e)) / k[b * 3 + e]!; });
  }
  const g = new THREE.BufferGeometry();
  for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]!);
  g.setAttribute('position', new THREE.BufferAttribute(out, 3)); names.forEach((a, q) => { const t = turned[q]!; for (let i = 0; i < pos.count; i++) { n.fromArray(t, i * 3).normalize().toArray(t, i * 3); } g.setAttribute(a, new THREE.BufferAttribute(t, 3)); });
  g.setIndex(geo.index); shapes.set(geo, g); return g;
}
export const soberBody = (b: BuiltBody): BuiltBody => ({ rig: soberRig(b.rig), geometry: soberShape(b.rig, b.geometry), triangles: b.triangles });
