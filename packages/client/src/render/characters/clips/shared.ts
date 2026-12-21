import { clip, type Clip, type Key } from '../clip.ts';
import { fitKeys, type Fit } from '../fit.ts';

/** Clips that do not depend on the weapon. */

/**
 * Death as one held clip: jolt, knees go, body topples under gravity, bounces once, settles.
 * `thick` is how high the spine lies above the ground once down.
 */
export function deathClip(f: Fit, o: { dir: 'back' | 'front'; thick: number; dur?: number; twist?: number; weaponFlat?: boolean; /** Raises the weapon hand off the ground for thick weapon heads. */ gripUp?: number }): Clip {
  const d = o.dir === 'back' ? -1 : 1, flat = d * 1.5, tw = o.twist ?? 0.25, L = 1 / f.leg;
  const keys: Key[] = [
    { t: 0, rootRx: 0, rootY: 0, rootRy: 0, rootRz: 0, rootZ: 0, hipY: 0, hipRx: 0, spRx: 0, chRx: 0, hdRx: 0, hdRz: 0, chRy: 0, fRz: 0, fLz: 0, fRx: 0, fLx: 0, fRy: 0, fLy: 0, fRh: 0, fLh: 0 },
    // Jolt: the hit throws the chest, the head snaps the other way.
    { t: 0.13, e: 'out', hipY: -0.05, spRx: -d * -0.12, chRx: d * 0.3, hdRx: -d * 0.35, chRy: tw, rx: -0.55, ry: 0.12, rz: 0.2, lx: 0.55, ly: 0.18, lz: 0.2 },
    // Knees buckle, weight goes past the feet.
    { t: 0.34, e: 'in', rootRx: d * 0.2, hipY: -0.24, hipRx: d * 0.1, spRx: d * 0.15, hdRx: d * 0.25, rootRy: tw * 0.4, rx: -0.6, ry: 0.2, rz: 0.15, lx: 0.6, ly: 0.25, lz: 0.1, rootY: 0 },
    // Impact.
    { t: 0.68, e: 'in', rootRx: flat * 1.02, rootY: o.thick * L, rootZ: -d * 0.12, hipY: -0.06, hipRx: 0, spRx: -d * 0.06, chRx: -d * 0.05, hdRx: -d * 0.18, rootRy: tw, rootRz: tw * 0.2, rx: -0.62, ry: 0.22, rz: d > 0 ? 0.12 : 0.02, lx: 0.66, ly: 0.12, lz: d > 0 ? 0.1 : 0.0, fRz: 0.05, fLz: 0.14, fRx: -0.06, fLx: 0.08, fLy: 0.1, fRh: -0.6, fLh: 0.5 },
    // One small bounce, then nothing.
    { t: 0.8, e: 'out', rootRx: flat * 0.95, rootY: (o.thick + 0.035) * L, hdRx: d * 0.05, fLy: 0.16, ry: 0.27, ly: 0.18 },
    { t: 1, e: 'in', rootRx: flat, rootY: o.thick * L, hdRx: -d * 0.12, hdRz: 0.22, chRy: tw * 0.4, fLy: 0.1, ry: 0.2, ly: 0.12, rx: -0.62, rz: d > 0 ? 0.12 : 0.02, lx: 0.66, lz: d > 0 ? 0.1 : 0.0 },
  ];
  if (o.weaponFlat !== false) {
    // The weapon ends lying beside the body, not standing up out of it.
    keys[1]!.rh = -0.6; keys[1]!.rp = -0.7; keys[1]!.rr = 0; keys[2]!.rh = -0.9; keys[2]!.rp = -1.1;
    keys[3]!.rh = -0.5; keys[3]!.rp = -1.55; keys[3]!.rr = 1.5; keys[5]!.rh = -0.5; keys[5]!.rp = -1.55; keys[5]!.rr = 1.5;
    keys[1]!.two = 0; keys[1]!.lh = 0.6; keys[1]!.lp = -0.5; keys[1]!.lr = 0; keys[3]!.lh = 0; keys[3]!.lp = d < 0 ? 0 : 3.1; keys[3]!.lr = 0;
  }
  if (o.gripUp) for (const k of [keys[3]!, keys[5]!]) k.rz = -d * o.gripUp;
  return clip(o.dur ?? 820, fitKeys(f, keys), { out: 1 });
}

export function lootClip(f: Fit): Clip {
  return clip(750, fitKeys(f, [
    { t: 0, hipY: 0, spRx: 0, chRx: 0, hdRx: 0, chRy: 0, hipRx: 0 },
    { t: 0.35, e: 'out', hipY: -0.24, hipRx: 0.3, spRx: 0.35, chRx: 0.25, hdRx: -0.25, chRy: -0.35, lx: 0.12, ly: -0.36, lz: 0.42, lp: 0.8, lh: 0, le: 0.1 },
    { t: 0.6, hipY: -0.24, hipRx: 0.3, spRx: 0.32, chRx: 0.25, hdRx: -0.25, chRy: -0.3, lx: 0.05, ly: -0.3, lz: 0.44, lp: 0.6 },
  ]), { out: 0.62 });
}
