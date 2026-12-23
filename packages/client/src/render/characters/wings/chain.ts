import * as THREE from 'three';
import { CH, type Pose } from '../channels.ts';
import { B, type Rig, type SkeletonInstance } from '../rig.ts';
import type { FlightStyle } from './style.ts';

/** Long necks and long tails. Both are chains whose parts are told how much to bend, never where to be. */

const E = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), fix = new THREE.Quaternion();
const dir = new THREE.Vector3(), down = new THREE.Vector3(), at = new THREE.Vector3(), acc = new THREE.Quaternion();

/** Shares the bend of the neck among its links; the S goes in on top and cancels out at the head. */
export function solveNeck(inst: SkeletonInstance, links: readonly number[], p: Pose): void {
  const n = links.length;
  for (let i = 0; i < n; i++) {
    const s = Math.cos((Math.PI * (i + 0.5)) / n) * p[CH.neckS]!;
    inst.bones[links[i]!]!.quaternion.setFromEuler(E.set(p[CH.chRx]! / n - s, p[CH.chRy]! / n, p[CH.chRz]! / n));
  }
}

/**
 * A neck nothing holds up any more. Link by link it bows down from the shoulders until it touches the
 * ground, and the skull comes to rest on its cheek. `w` 0 alive, 1 lying; `girth` half its thickness
 * at the shoulders and behind the skull. After `solveNeck` and after the legs have placed the body.
 */
export function layNeck(rig: Rig, inst: SkeletonInstance, links: readonly number[], girth0: number, girth1: number, w: number): void {
  const { rest } = rig, { hips, root, spine, head } = { hips: inst.bones[B.hips]!, root: inst.bones[B.root]!, spine: inst.bones[B.spine]!, head: inst.bones[B.head]! }, n = links.length;
  acc.copy(root.quaternion).multiply(hips.quaternion);
  at.copy(hips.position).multiply(root.scale).applyQuaternion(root.quaternion).add(root.position).add(dir.copy(spine.position).applyQuaternion(acc));
  acc.multiply(spine.quaternion);
  at.add(dir.copy(inst.bones[links[0]!]!.position).applyQuaternion(acc));
  for (let i = 0; i < n; i++) {
    const l = links[i]!, c = i + 1 < n ? links[i + 1]! : B.head, b = inst.bones[l]!, dy = rest[c * 3 + 1]! - rest[l * 3 + 1]!, dz = rest[c * 3 + 2]! - rest[l * 3 + 2]!, len = Math.hypot(dy, dz) || 1;
    fix.copy(acc).multiply(b.quaternion);
    dir.set(0, dy / len, dz / len).applyQuaternion(fix);
    // Never steeper than a thick neck bends, never through the floor.
    const r = girth0 + (girth1 - girth0) * ((i + 1) / n), fall = Math.max(-0.2 - 0.32 * i, (r - at.y) / len), y = dir.y + (THREE.MathUtils.clamp(fall, -0.9, 0.9) - dir.y) * w, flat = Math.hypot(dir.x, dir.z) || 1, k = Math.sqrt(Math.max(0, 1 - y * y)) / flat;
    down.set(dir.x * k, y, dir.z * k);
    fix.premultiply(q.setFromUnitVectors(dir, down));
    b.quaternion.copy(acc).invert().multiply(fix);
    at.addScaledVector(down, len); acc.copy(fix);
  }
  // Level, turned a little further than the neck, chin down on one side.
  q.setFromEuler(E.set(0.04, Math.atan2(down.x, down.z) + 0.3, 0.42));
  fix.copy(acc).multiply(head.quaternion).slerp(q, w);
  head.quaternion.copy(acc).invert().multiply(fix);
}

export interface TailMove { dt: number; time: number; /** Turning, rad/s. */ spin: number; /** Hips swinging with the stride. */ stride: number; /** Wing beat: phase and how strong. */ beat: number; row: number; fly: number; /** 1 dead. */ dead: number; vy: number }

export interface Tail { step(p: Pose, m: TailMove): void; solve(fly: number): void }

/** Every link follows the one before it a moment late. On the ground none of it sinks in: what hangs too low is laid down flat. */
export function createTail(rig: Rig, inst: SkeletonInstance, st: FlightStyle, tip: readonly [number, number], seed: number): Tail {
  const bones: number[] = [], { rest } = rig, n0 = seed % 50;
  for (let i = 0; rig.index[`t${i}`] !== undefined; i++) bones.push(rig.index[`t${i}`]!);
  const n = bones.length, a = new Float32Array(n * 4);
  /** Rest direction (y, z) and length of every link. */
  const line = bones.map((b, i) => { const c = bones[i + 1], y1 = c === undefined ? tip[0] : rest[c * 3 + 1]!, z1 = c === undefined ? tip[1] : rest[c * 3 + 2]!, dy = y1 - rest[b * 3 + 1]!, dz = z1 - rest[b * 3 + 2]!, len = Math.hypot(dy, dz); return { y: dy / len, z: dz / len, len }; });
  const { hips, root } = { hips: inst.bones[B.hips]!, root: inst.bones[B.root]! };
  return {
    step(p, m) {
      const dt = Math.min(m.dt, 1 / 20), alive = 1 - m.dead;
      if (dt <= 0) return;
      for (let i = 0; i < n; i++) {
        const t = (i + 1) / n, o = i * 4;
        const wave = 0.05 * Math.sin(m.time * 0.9 - i * 0.7 + n0) * (0.3 + t) + m.stride * 0.07 * (0.4 + t);
        const tx = ((st.tail[i] ?? 0) * (1 - 0.75 * m.fly) + 0.03 * Math.sin(m.time * 1.3 - i * 0.8) - 0.10 * m.row * Math.sin(m.beat - 0.6 - i * 0.55) * (0.35 + t) + THREE.MathUtils.clamp(m.vy * 0.012, -0.1, 0.1) * m.fly) * alive - 0.1 * m.dead + (p[CH.tailX]! / n) * (0.6 + 0.8 * t);
        const ty = (wave - THREE.MathUtils.clamp(m.spin * 0.075, -0.26, 0.26) * (0.5 + t)) * alive - (p[CH.tailY]! / n) * (0.6 + 0.8 * t);
        const k = st.whip * (1.25 - 0.75 * t), damp = 2 * Math.sqrt(k) * 0.42, h = dt / 2;
        for (let s = 0; s < 2; s++) {
          a[o + 1] = a[o + 1]! + ((tx - a[o]!) * k - a[o + 1]! * damp) * h; a[o] = a[o]! + a[o + 1]! * h;
          a[o + 3] = a[o + 3]! + ((ty - a[o + 2]!) * k - a[o + 3]! * damp) * h; a[o + 2] = a[o + 2]! + a[o + 3]! * h;
        }
      }
    },
    solve(fly) {
      // In the space of the object: there the ground is at zero, whichever way the body lies.
      acc.copy(root.quaternion).multiply(hips.quaternion);
      const first = inst.bones[bones[0]!]!;
      at.copy(first.position).applyQuaternion(hips.quaternion).add(hips.position).multiply(root.scale).applyQuaternion(root.quaternion).add(root.position);
      const care = Math.max(0, 1 - fly * 1.6);
      for (let i = 0; i < n; i++) {
        const b = inst.bones[bones[i]!]!, l = line[i]!, o = i * 4, r = st.girth[0] + (st.girth[1] - st.girth[0]) * ((i + 1) / n);
        q.setFromEuler(E.set(a[o]!, a[o + 2]!, 0));
        fix.copy(acc).multiply(q);
        dir.set(0, l.y, l.z).applyQuaternion(fix);
        const low = r - (at.y + dir.y * l.len);
        if (low > 0 && care > 0) {
          const y = Math.min(0.95, dir.y + (low / l.len) * care), flat = Math.hypot(dir.x, dir.z) || 1, k = Math.sqrt(1 - y * y) / flat;
          down.set(dir.x * k, y, dir.z * k);
          fix.premultiply(q.setFromUnitVectors(dir, down)); dir.copy(down);
        }
        b.quaternion.copy(acc).invert().multiply(fix);
        at.addScaledVector(dir, l.len);
        acc.copy(fix);
      }
    },
  };
}
