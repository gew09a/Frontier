import * as THREE from 'three';
import { CH, type Pose } from './channels.ts';
import { B, type Joint, type Rig, type SkeletonInstance } from './rig.ts';
import { driveMore } from './secondaryMore.ts';

/**
 * Everything that follows rather than leads: capes, skirts, tails, bowstrings, floating charms.
 * Cloth links are damped springs on two angles; cheap, stable at any frame rate, and never NaN.
 */
export interface SecondaryState { a: Float32Array; /** Last hand z per slot, for pendulums. */ hand: Float32Array; yaw: number; t: number }
export const newSecondary = (rig: Rig, seed: number): SecondaryState => ({ a: new Float32Array(rig.extras.length * 4), hand: new Float32Array(rig.extras.length).fill(NaN), yaw: NaN, t: (seed % 97) * 0.37 });

export interface SecondaryInput {
  dt: number;
  /** Forward and sideways speed (rig units), vertical speed, object yaw. */
  fwd: number; side: number; vy: number; yaw: number;
  /** 0 alive … 1 dead: cloth falls limp and floats sink. */
  dead: number;
  /** 0 upright … 1 stretched out in the water: skirts close round the legs, or one would look up into them from behind. */
  lying?: number;
  cast: number;
  /** Per extra joint, by slot: 0 = nothing hangs from it, leave it alone. */
  used: Uint8Array | null;
  /** In a saddle, legs apart. */
  seated?: boolean;
}

const E = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), q = new THREE.Quaternion(), qs = new THREE.Quaternion(), d = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0), FWD = new THREE.Vector3(0, 0, 1), UP = new THREE.Vector3(0, 1, 0);

export function updateSecondary(rig: Rig, inst: SkeletonInstance, st: SecondaryState, p: Pose, i: SecondaryInput): void {
  const { bones } = inst, { rest } = rig;
  const dt = Math.min(i.dt, 1 / 20);
  st.t += i.dt;
  if (Number.isNaN(st.yaw)) st.yaw = i.yaw;
  let dy = i.yaw - st.yaw;
  while (dy > Math.PI) dy -= Math.PI * 2;
  while (dy < -Math.PI) dy += Math.PI * 2;
  st.yaw = i.yaw;
  const yawRate = dt > 0 ? THREE.MathUtils.clamp(dy / dt, -12, 12) : 0;
  const torso = p[CH.rootRx]! + p[CH.hipRx]! + p[CH.spRx]! + p[CH.chRx]!;
  const torsoZ = p[CH.hipRz]! + p[CH.spRz]! + p[CH.chRz]!;

  // Thigh directions in hip space, for skirts.
  const rz = v.copy(DOWN).applyQuaternion(bones[B.legR]!.quaternion).z, rx = v.x;
  const lz = v.copy(DOWN).applyQuaternion(bones[B.legL]!.quaternion).z, lx = v.x;
  const alive = 1 - i.dead;

  for (const x of rig.extras) {
    if (i.used && !i.used[x.slot]) continue;
    const b = bones[x.bone]!, o = x.slot * 4, dr = x.drive, a = st.a;
    const px = rest[x.bone * 3]! - rest[rig.parent[x.bone]! * 3]!, py = rest[x.bone * 3 + 1]! - rest[rig.parent[x.bone]! * 3 + 1]!, pz = rest[x.bone * 3 + 2]! - rest[rig.parent[x.bone]! * 3 + 2]!;
    switch (dr.k) {
      case 'cloth': {
        const link = x.slot * 0.9, fl = dr.flutter ?? 1;
        const flap = Math.sin(st.t * (5 + i.fwd * 0.9) + link * 1.7) * (0.02 + Math.min(0.09, i.fwd * 0.014)) * fl + Math.sin(st.t * 1.3 + link) * 0.03 * fl;
        // Chest links hang in world space, so the torso's own lean is cancelled out.
        const cancel = rig.parent[x.bone] === B.chest || rig.parent[x.bone] === B.head ? torso * alive : 0;
        const tx = THREE.MathUtils.clamp(dr.back + dr.lift * i.fwd - i.vy * 0.05 - cancel + flap, dr.min ?? -0.3, dr.max ?? 1.5) * (0.25 + 0.75 * alive);
        const wag = dr.wag ? dr.wag * (Math.sin(st.t * 2.3 + link) + 0.6 * Math.sin(st.t * 0.9 + 2)) * alive : 0;
        const tz = THREE.MathUtils.clamp((dr.side ?? 0) + wag - yawRate * 0.07 - i.side * 0.04 - (cancel ? torsoZ : 0), -0.6, 0.6);
        const n = 2, h = dt / n, damp = 2 * Math.sqrt(dr.stiff) * 0.55;
        for (let s = 0; s < n; s++) {
          a[o + 1] = a[o + 1]! + ((tx - a[o]!) * dr.stiff - a[o + 1]! * damp) * h; a[o] = a[o]! + a[o + 1]! * h;
          a[o + 3] = a[o + 3]! + ((tz - a[o + 2]!) * dr.stiff - a[o + 3]! * damp) * h; a[o + 2] = a[o + 2]! + a[o + 3]! * h;
        }
        b.quaternion.setFromEuler(E.set(Math.max(dr.min ?? -0.3, a[o]!), 0, a[o + 2]!));
        break;
      }
      case 'roll': a[o] = (a[o]! + (i.fwd * i.dt) / dr.r) % (Math.PI * 2); b.quaternion.setFromEuler(E.set(a[o]!, 0, 0)); break;
      case 'ear': {
        // Two clocks that rarely agree: a flick every few seconds, never on the beat.
        const n = Math.sin(st.t * 1.7 + x.slot * 2.4) * Math.sin(st.t * 0.63 + x.slot), flick = n > 0.86 ? Math.sin(st.t * 38) * (n - 0.86) * 4 : 0;
        const fold = dr.back * THREE.MathUtils.clamp(i.fwd * 0.11 + i.cast + i.dead, 0, 1), s = 1 - Math.exp(-dt * 14);
        a[o] = a[o]! + (fold - a[o]!) * s;
        b.quaternion.setFromEuler(E.set(-a[o]! + flick * 0.5, 0, dr.side * (-0.25 * a[o]! + flick)));
        break;
      }
      case 'twitch': {
        const ph = st.t * dr.rate + x.slot * 1.9, k = dr.amount * alive * Math.max(0, Math.sin(ph) * Math.sin(ph * 0.37 + 1)) ** 2;
        b.quaternion.setFromEuler(E.set(k * Math.sin(ph * 13), 0, k * Math.cos(ph * 11)));
        break;
      }
      case 'skirt': {
        const flap = Math.sin(st.t * 6 + x.slot) * Math.min(0.06, i.fwd * 0.01) + Math.sin(st.t * 1.6 + x.slot * 2) * 0.02;
        let tx = 0, tz = 0;
        // In the saddle the knees are wide apart: the sides go out as far as the thighs do, and the back falls over the cantle.
        const wide = i.seated ? 1.05 : dr.amount, fore = i.seated ? 0.6 : 0.35;
        if (dr.face === 'F') tx = -Math.max(0, rz, lz) * dr.amount - flap;
        else if (dr.face === 'B') tx = Math.max(0, -rz, -lz) * dr.amount + i.fwd * 0.018 + flap + (i.seated ? 0.3 : 0);
        else if (dr.face === 'R') { tz = Math.min(0, rx) * wide - Math.abs(flap); tx = -(rz) * fore; }
        else { tz = Math.max(0, lx) * wide + Math.abs(flap); tx = -(lz) * fore; }
        const k = i.lying ?? 0; if (k > 0) { const shut = 0.2 * k, stay = 1 - 0.75 * k; tx *= stay; tz *= stay; if (dr.face === 'F') tx += shut; else if (dr.face === 'B') tx -= shut; else tz += dr.face === 'R' ? shut : -shut; }
        const s = 1 - Math.exp(-dt * 26);
        a[o] = a[o]! + (tx - a[o]!) * s; a[o + 2] = a[o + 2]! + (tz - a[o + 2]!) * s;
        b.quaternion.setFromEuler(E.set(a[o]!, 0, a[o + 2]!));
        break;
      }
      case 'float': {
        const ph = st.t * dr.rate + x.slot * 2.1;
        const orb = dr.orbit ?? 0;
        b.position.set(px + Math.sin(ph * 0.8) * orb, py + Math.sin(ph) * dr.bob * alive - (rig.parent[x.bone] === B.root ? i.dead * Math.max(0, rest[x.bone * 3 + 1]! - 0.06) : 0), pz + Math.cos(ph * 0.8) * orb);
        b.scale.setScalar(Math.max(0.001, 1 - i.dead * 0.75 + i.cast * 0.15));
        b.quaternion.setFromEuler(E.set(Math.sin(ph * 0.7) * 0.15, (dr.spin ?? 0) * st.t, Math.cos(ph * 0.6) * 0.15));
        break;
      }
      case 'hang': {
        const wob = Math.sin(st.t * 2.3 + x.slot) * 0.07;
        const tx = THREE.MathUtils.clamp(i.fwd * 0.1 - i.vy * 0.03, -0.9, 0.9) + wob, tz = THREE.MathUtils.clamp(-i.side * 0.1 - yawRate * 0.08, -0.8, 0.8) + wob * 0.6;
        // Whipping the hand around throws the weight outward.
        chestSpace(bones, B.padR, v);
        const n = 2, h = dt / n, damp = 2 * Math.sqrt(dr.stiff) * 0.16;
        const kx = THREE.MathUtils.clamp((v.z - (Number.isNaN(st.hand[x.slot]!) ? v.z : st.hand[x.slot]!)) / Math.max(dt, 0.004), -8, 8) * dr.swing;
        st.hand[x.slot] = v.z;
        for (let s = 0; s < n; s++) {
          a[o + 1] = a[o + 1]! + ((tx - a[o]!) * dr.stiff - a[o + 1]! * damp - kx * 9) * h; a[o] = THREE.MathUtils.clamp(a[o]! + a[o + 1]! * h, -1.9, 1.9);
          a[o + 3] = a[o + 3]! + ((tz - a[o + 2]!) * dr.stiff - a[o + 3]! * damp) * h; a[o + 2] = a[o + 2]! + a[o + 3]! * h;
        }
        q.identity();
        for (let j = b.parent; j && j !== inst.root; j = j.parent) q.premultiply(j.quaternion);
        b.quaternion.copy(q.invert()).multiply(qs.setFromEuler(E.set(a[o]!, 0, a[o + 2]!)));
        break;
      }
      case 'puff': {
        // By the clock on the wall: somebody counts them aloud, and he does not wait for a slow picture.
        const now = performance.now() / 1000;
        a[o] = a[o]! + Math.max(i.dt, a[o + 1]! > 0 ? now - a[o + 1]! : 0); a[o + 1] = now;
        const t = (a[o]! - dr.at) / dr.secs, k = THREE.MathUtils.clamp(t, 0, 1);
        // Quick out of the fire, then a little slower, leaning with what wind there is. They widen like rings and hardly grow taller, so that there is sky between one and the next and one can count them.
        const up = 1 - (1 - k) ** 1.25, wide = Math.max(0.0001, t <= 0 || t >= 1 ? 0 : dr.size * Math.min(1, k * 9) * (0.5 + k * 0.8) * Math.min(1, (1 - k) * 5));
        b.scale.set(wide, wide * 0.55, wide);
        b.position.set(px + k * k * 3.4, py + up * dr.h, pz + k * k * 1.6);
        break;
      }
      case 'topple': case 'fire': case 'smoke': case 'gone': case 'left': {
        // Seconds since death; someone who arrives later sees the end of it, not a replay.
        a[o] = i.dead <= 0 ? 0 : a[o] === 0 && i.dead > 0.99 ? 99 : a[o]! + dt;
        const dead = a[o]!;
        if (dr.k === 'topple') {
          const t = Math.max(0, dead - dr.after) / dr.secs, k = t < 1 ? t * t : 1 - 0.09 * Math.abs(Math.sin((t - 1) * 6)) * Math.exp((1 - t) * 3.2);
          b.quaternion.setFromEuler(E.set((dr.rx ?? 0) * k, 0, (dr.rz ?? 0) * k));
          b.position.set(px, py - (dr.drop ?? 0) * Math.min(1, t * t), pz);
        } else if (dr.k === 'gone' || dr.k === 'left') {
          const t = THREE.MathUtils.clamp((dead - dr.after) / dr.secs, 0, 1), k = dead <= 0 ? 0 : t * t * (3 - 2 * t);
          b.scale.setScalar(Math.max(0.0001, dr.k === 'gone' ? 1 - k : k));
        } else if (dr.k === 'fire') {
          const lit = dr.dies ? alive : dr.after === undefined ? 1 : THREE.MathUtils.clamp((dead - dr.after) / 0.9, 0, 1) * (dr.lasts === undefined ? 1 : THREE.MathUtils.clamp((dr.after + dr.lasts - dead) / 1.2, 0, 1)), f = st.t * 9 + x.slot * 2.3;
          b.scale.set(0.0001 + lit * (0.96 + 0.07 * Math.sin(f * 1.3)), 0.0001 + lit * (0.94 + 0.13 * Math.sin(f) + 0.08 * Math.sin(f * 2.3)), 0.0001 + lit * (0.96 + 0.07 * Math.cos(f * 1.1)));
          b.quaternion.setFromEuler(E.set(0.07 * Math.sin(f * 0.6), 0, 0.09 * Math.sin(f * 0.45 + 1)));
        } else {
          const k = (st.t * 0.42 + dr.phase) % 1, lit = THREE.MathUtils.clamp((dead - 0.5) / 1.2, 0, 1);
          b.scale.setScalar(0.0001 + lit * Math.sin(Math.min(1, k * 1.15) * Math.PI) ** 0.6 * (0.55 + k));
          b.position.set(px + k * k * 0.9, py + k * dr.h, pz + k * 0.4);
        }
        break;
      }
      case 'jaw': b.quaternion.setFromEuler(E.set(p[CH.jaw]!, 0, 0)); break;
      case 'prop': b.scale.setScalar(Math.max(0.0001, dr.alt ? -p[CH.prop]! : p[CH.prop]!)); break;
      case 'string': {
        // Bowstring midpoint and arrow: pinned exactly to the draw hand, wherever the clip put it.
        const k = THREE.MathUtils.clamp(p[CH.draw]!, 0, 1);
        const hl = bones[B.handL]!;
        chestSpace(bones, B.padL, v); chestSpace(bones, B.padR, d);
        q.copy(bones[B.armL]!.quaternion).multiply(bones[B.foreL]!.quaternion).multiply(hl.quaternion).invert();
        d.sub(v).applyQuaternion(q);
        b.position.set(px + (d.x - px) * k, py + (d.y - py) * k, pz + (d.z - pz) * k);
        const arrow = bones[x.bone + 1];
        if (arrow && arrow.parent === b.parent) {
          arrow.position.copy(b.position);
          arrow.quaternion.setFromUnitVectors(FWD, v.set(px, py - 0.2, pz).sub(b.position).normalize());
          arrow.scale.setScalar(k > 0.04 ? 1 : 0.0001);
        }
        break;
      }
      case 'echo': {
        // The other bone, seen through a slow spring; what it had last frame is kept as a quaternion.
        const o2 = bones[B[dr.of]]!.quaternion, w = 1 - Math.exp(-dt / Math.max(0.01, dr.lag));
        if (a[o + 3] === 0) a[o + 3] = 1;
        q.set(a[o]!, a[o + 1]!, a[o + 2]!, a[o + 3]!).slerp(qs.identity().slerp(o2, dr.mul), w);
        a[o] = q.x; a[o + 1] = q.y; a[o + 2] = q.z; a[o + 3] = q.w;
        b.quaternion.copy(q);
        if (dr.add) b.quaternion.premultiply(qs.setFromEuler(E.set(...dr.add)));
        break;
      }
      case 'flap': {
        const ph = st.t * dr.rate * 6.283 + (x.slot >> 1) * 1.7, up = (Math.sin(ph) + 0.25 * Math.sin(ph * 2 + 0.6)) * dr.amp * alive + (dr.rise ?? 0.1) * alive - i.dead * 0.5;
        b.quaternion.setFromEuler(E.set(-0.25 * Math.cos(ph) * alive, 0, dr.side * up));
        if (i.dead > 0) {
          // Whichever way the body came down, its wings lie flat on the ground beside it, their upper side up.
          q.identity();
          for (let j = b.parent; j && j !== inst.root; j = j.parent) q.premultiply(j.quaternion);
          v.copy(UP).applyQuaternion(q.premultiply(inst.root.quaternion).invert());
          b.quaternion.slerp(qs.setFromUnitVectors(UP, v).multiply(q.setFromEuler(E.set(0, 0, -0.1 * dr.side))), i.dead);
        }
        break;
      }
      case 'glow': case 'none': break;
      default: driveMore(dr, b, px, py, pz, rest[x.bone * 3 + 1]!, st.t, x.slot, i, p);
    }
  }
}

/** Position of a hand in chest space from its solved arm chain. `pad` is the pauldron bone index. */
function chestSpace(bones: readonly Joint[], pad: number, out: THREE.Vector3): void {
  const arm = bones[pad + 1]!, fore = bones[pad + 2]!, hand = bones[pad + 3]!;
  out.copy(hand.position).applyQuaternion(fore.quaternion).add(fore.position).applyQuaternion(arm.quaternion).add(arm.position);
}
