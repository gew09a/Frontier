import * as THREE from 'three';
import { CH, type Pose } from './channels.ts';
import type { MoreDrive } from './plansMore.ts';
import type { Joint } from './rig.ts';
import type { SecondaryInput } from './secondary.ts';

const E = new THREE.Euler(0, 0, 0, 'YXZ');
const AXIS = new THREE.Vector3(), R3 = new THREE.Vector3();
const clamp = THREE.MathUtils.clamp;
const back = new THREE.Quaternion(), R = new THREE.Euler(0, 0, 0, 'YXZ');

/** The drives of plansMore.ts. `px, py, pz` is the bone's own place under its parent, `y0` its height in the rest pose. No state: everything follows from time and pose. */
export function driveMore(d: MoreDrive, b: Joint, px: number, py: number, pz: number, y0: number, t: number, slot: number, i: SecondaryInput, p: Pose): void {
  const alive = 1 - i.dead;
  switch (d.k) {
    case 'curl': {
      const k = clamp(p[CH.draw]!, -1, 1.2), sway = d.sway ?? 0.05, live = d.rest + (d.strike - d.rest) * k + Math.sin(t * 1.9 + slot * 0.8) * sway * (1 - Math.abs(k)) + Math.min(0.12, i.fwd * 0.012);
      b.quaternion.setFromEuler(E.set(live * alive + (d.dead ?? d.rest * 0.3) * i.dead, Math.sin(t * 1.1 + slot * 0.6) * sway * 0.7 * alive, Math.sin(t * 1.3 + slot * 0.7) * sway * alive));
      break;
    }
    case 'whip': {
      const go = Math.min(1, Math.abs(i.fwd) * 0.5), a = Math.sin(t * d.rate * (1 + 3.2 * go) - d.lag * 1.4) * d.amount * (0.28 + 0.5 * go) * alive - p[CH.draw]! * d.amount * 0.9;
      b.quaternion.setFromEuler(E.set(-0.04 * i.dead, a * 0.7, 0));
      break;
    }
    case 'spin': {
      // A cast winds it up; phase may jump by nothing, so the extra speed is an extra angle that grows with the cast.
      const a = t * d.rate * (0.15 + 0.85 * alive) + i.cast * i.cast * d.rate * 0.6;
      b.quaternion.setFromEuler(E.set((d.tilt ?? 0) * Math.sin(t * 0.9 + slot), a, (d.tilt ?? 0) * Math.cos(t * 0.7 + slot)));
      b.position.set(px, py + Math.sin(t * 1.6 + slot * 1.3) * (d.bob ?? 0) * alive, pz);
      break;
    }
    case 'orbit': {
      const r = Math.sqrt(px * px + pz * pz), a = Math.atan2(px, pz) + t * d.rate * alive + i.cast * d.rate * 0.8, k = i.dead * i.dead;
      // Down where it was, a little further out.
      b.position.set(Math.sin(a) * r * (1 + 0.3 * k), py + Math.sin(t * 1.7 + slot * 2.1) * d.bob * alive - k * Math.max(0, y0 - 0.08), Math.cos(a) * r * (1 + 0.3 * k));
      // A body that has fallen over has turned `root` with it; what falls off it still falls straight down.
      if (k > 0.001 && Math.abs(py - y0) < 1e-5) {
        const sq = 1 + p[CH.squash]!, wide = Math.sqrt(sq);
        back.setFromEuler(R.set(p[CH.rootRx]!, p[CH.rootRy]!, p[CH.rootRz]!)).invert();
        AXIS.set(b.position.x - p[CH.rootX]!, b.position.y - p[CH.rootY]!, b.position.z - p[CH.rootZ]!).applyQuaternion(back).multiply(R3.set(wide, 1 / sq, wide));
        b.position.lerp(AXIS, k);
      }
      const w = (d.tumble ?? 0) * t * alive;
      b.quaternion.setFromEuler(E.set(w * 0.7 + k, a + w, w * 0.4 + k * 0.6));
      break;
    }
    case 'pulse': {
      const ph = t * d.rate + slot * 1.7, s = d.beat ? Math.max(0, Math.sin(ph)) ** 6 + 0.6 * Math.max(0, Math.sin(ph - 0.9)) ** 6 : Math.sin(ph);
      b.scale.setScalar(Math.max(0.05, 1 + s * d.amount * alive + i.cast * d.amount * 1.6 - i.dead * d.amount));
      break;
    }
    case 'flicker': {
      const c = Math.floor(t * d.rate) + slot * 7, h = Math.sin(c * 127.1 + slot * 31.7) * 43758.5453, on = alive > 0.4 && h - Math.floor(h) < d.duty + i.cast * 0.45;
      b.scale.setScalar(on ? 1 : 0.0001);
      b.quaternion.setFromEuler(E.set(0, (h - Math.floor(h)) * 9, 0));
      break;
    }
    case 'petal': {
      const a = p[CH.jaw]! * d.wide + 0.04 * Math.sin(t * 2.3 + slot) * alive;
      b.quaternion.setFromAxisAngle(AXIS.set(Math.cos(d.yaw), 0, -Math.sin(d.yaw)), a);
      break;
    }
    case 'stretch': {
      const k = Math.max(0, p[CH.draw]!);
      b.scale.set(k > 0.01 ? 0.7 + 0.3 * Math.min(1, k) : 0.0001, k > 0.01 ? 0.7 + 0.3 * Math.min(1, k) : 0.0001, Math.max(0.0001, k * d.len));
      break;
    }
  }
}
