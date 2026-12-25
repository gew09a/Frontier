import type { ClassId } from '@frontier/shared';
import type { V3 } from '../../materials/geo/index.ts';
import type { ExtraBone, RigSpec } from '../rig.ts';

/**
 * The three bodies that wear things. All have the same joints in the same order, so one garment
 * fits everybody and changing clothes never touches the skeleton.
 */
export interface Frame {
  id: ClassId;
  rig: RigSpec;
  /** Half widths of the bare body: across, front to back. */
  hip: readonly [number, number]; waist: readonly [number, number]; chest: readonly [number, number];
  /** Radii at the top of each limb. */
  arm: number; fore: number; thigh: number; shin: number;
  fist: number; foot: { w: number; len: number; ankle: number };
  /** Size of the head, and of whatever sits on the shoulders. */
  head: number; pad: number;
  /** Top of a bare head at scale 1. */
  height: number;
}

type Bones = Omit<RigSpec, 'extras'>;

/** Everything about a hero that swings, floats or lights up. Unused joints cost nothing: see `used` in dress.ts. */
export function extras(s: Bones, hip: readonly [number, number], chest: readonly [number, number], head: number): ExtraBone[] {
  const x = s.shoulderX, handY = s.shoulderY - s.upperArm - s.foreArm, low = s.hipY + 0.05, cz = -(chest[1] + 0.03), cy = s.shoulderY + 0.02, link = capeLink(s);
  return [
    { name: 'carry', parent: 'chest', pos: [0, s.shoulderY - 0.01, -(chest[1] + 0.07)], drive: { k: 'glow' } },
    { name: 'skirtF', parent: 'hips', pos: [0, low, hip[1] * 0.8], drive: { k: 'skirt', face: 'F', amount: 0.72 } },
    { name: 'skirtB', parent: 'hips', pos: [0, low, -hip[1] * 0.8], drive: { k: 'skirt', face: 'B', amount: 0.76 } },
    { name: 'skirtR', parent: 'hips', pos: [-hip[0] * 0.7, low, 0], drive: { k: 'skirt', face: 'R', amount: 0.5 } },
    { name: 'skirtL', parent: 'hips', pos: [hip[0] * 0.7, low, 0], drive: { k: 'skirt', face: 'L', amount: 0.5 } },
    { name: 'cape0', parent: 'chest', pos: [0, cy, cz], drive: { k: 'cloth', stiff: 58, lift: 0.062, back: 0.08, min: 0.02, max: 1.05 } },
    { name: 'cape1', parent: 'cape0', pos: [0, cy - link, cz], drive: { k: 'cloth', stiff: 42, lift: 0.03, back: 0.03, min: -0.15, max: 0.65 } },
    { name: 'cape2', parent: 'cape1', pos: [0, cy - link * 2, cz], drive: { k: 'cloth', stiff: 30, lift: 0.03, back: 0.02, min: -0.25, max: 0.7, flutter: 1.5 } },
    { name: 'hat1', parent: 'head', pos: [0, s.neckY + 0.48 * head, -0.03 * head], drive: { k: 'cloth', stiff: 70, lift: 0.03, back: 0, min: -0.3, max: 0.5, flutter: 0.6 } },
    { name: 'hat2', parent: 'hat1', pos: [0.03 * head, s.neckY + 0.66 * head, -0.12 * head], drive: { k: 'cloth', stiff: 40, lift: 0.04, back: 0, min: -0.4, max: 0.7, flutter: 1 } },
    { name: 'sash0', parent: 'hips', pos: [hip[0], s.hipY + 0.11, hip[1] * 0.7], drive: { k: 'cloth', stiff: 45, lift: 0.09, back: -0.12, min: -0.4, max: 1.1 } },
    // What the hands hold, on joints of its own: it goes onto the back when both hands are needed for swimming.
    { name: 'gripR', parent: 'handR', pos: [-x, handY, s.shoulderZ ?? 0], drive: { k: 'none' } },
    { name: 'gripL', parent: 'handL', pos: [x, handY, s.shoulderZ ?? 0], drive: { k: 'none' } },
    { name: 'gem', parent: 'gripR', pos: [-x, handY, HEAD_OF_STAFF], drive: { k: 'float', bob: 0.012, rate: 2.2, spin: 1.4 } },
    { name: 'glowS', parent: 'gripR', pos: [-x, handY, HEAD_OF_STAFF], drive: { k: 'glow' } },
    // Order matters: the string drive also places the bone right after it (the arrow).
    { name: 'string', parent: 'gripL', pos: [x, handY + 0.2, 0], drive: { k: 'string', axis: 'y', pull: 1 } },
    { name: 'arrow', parent: 'gripL', pos: [x, handY + 0.2, 0], drive: { k: 'none' } },
    { name: 'orb', parent: 'gripL', pos: [x, handY + 0.24, 0.03], drive: { k: 'float', bob: 0.018, rate: 1.9, spin: 0.9 } },
    { name: 'haloR', parent: 'padR', pos: [-x, s.shoulderY, 0], drive: { k: 'float', bob: 0.022, rate: 1.7 } },
    { name: 'haloL', parent: 'padL', pos: [x, s.shoulderY, 0], drive: { k: 'float', bob: 0.022, rate: 1.7 } },
  ];
}
/** A staff's head sits here, along the shaft from the hand. */
export const HEAD_OF_STAFF = 0.98;
/** Length of one of a cloak's three links; all three together end just above the ground. */
export const capeLink = (s: Pick<RigSpec, 'shoulderY'>): number => (s.shoulderY - 0.36) / 3;

const make = (id: ClassId, s: Bones, m: Omit<Frame, 'id' | 'rig'>): Frame => ({ id, rig: { ...s, extras: extras(s, m.hip, m.chest, m.head) }, ...m });

export const FRAMES: Readonly<Record<ClassId, Frame>> = {
  // A walking wall.
  warrior: make('warrior', {
    hipY: 0.86, hipW: 0.15, thigh: 0.36, shin: 0.34, ankle: 0.13, toe: 0.17, heel: 0.08,
    spineY: 1.0, chestY: 1.17, neckY: 1.53, shoulderX: 0.34, shoulderY: 1.43, upperArm: 0.29, foreArm: 0.28,
  }, { hip: [0.215, 0.165], waist: [0.205, 0.155], chest: [0.305, 0.205], arm: 0.093, fore: 0.078, thigh: 0.126, shin: 0.098, fist: 0.17, foot: { w: 0.1, len: 0.25, ankle: 0.13 }, head: 1.12, pad: 1, height: 2.02 }),
  // All soft curves against one hard gem.
  mage: make('mage', {
    hipY: 0.84, hipW: 0.12, thigh: 0.36, shin: 0.34, ankle: 0.12, toe: 0.15, heel: 0.07,
    spineY: 0.98, chestY: 1.14, neckY: 1.44, shoulderX: 0.25, shoulderY: 1.37, upperArm: 0.28, foreArm: 0.27,
  }, { hip: [0.17, 0.142], waist: [0.165, 0.138], chest: [0.205, 0.162], arm: 0.08, fore: 0.064, thigh: 0.1, shin: 0.082, fist: 0.145, foot: { w: 0.085, len: 0.23, ankle: 0.12 }, head: 1.04, pad: 0.76, height: 1.86 }),
  // Lean and long-legged.
  ranger: make('ranger', {
    hipY: 0.92, hipW: 0.115, thigh: 0.4, shin: 0.38, ankle: 0.12, toe: 0.15, heel: 0.07,
    spineY: 1.05, chestY: 1.21, neckY: 1.5, shoulderX: 0.25, shoulderY: 1.45, upperArm: 0.29, foreArm: 0.28,
  }, { hip: [0.158, 0.13], waist: [0.148, 0.118], chest: [0.19, 0.148], arm: 0.075, fore: 0.062, thigh: 0.104, shin: 0.078, fist: 0.133, foot: { w: 0.08, len: 0.23, ankle: 0.12 }, head: 1, pad: 0.74, height: 1.9 }),
};

const TORSO = new Set(['skirtF', 'skirtB', 'skirtR', 'skirtL', 'sash0']), CAPE = new Set(['cape0', 'cape1', 'cape2']), HEAD = new Set(['head', 'hat1', 'hat2']);
const div = (a: number, b: number): number => a / b;

/** How much a part drawn for `home` has to grow, per axis of its bone, to sit as well on `f`. */
export function fitOf(home: Frame, f: Frame, bone: string): V3 {
  // Heads are all drawn alike, whoever's helmet it is, and then sized.
  if (HEAD.has(bone)) return [f.head, f.head, f.head];
  if (home === f) return [1, 1, 1];
  const a = f.rig, b = home.rig, side = bone.slice(0, -1);
  if (bone === 'hips') return [div(f.hip[0], home.hip[0]), div(a.hipY, b.hipY), div(f.hip[1], home.hip[1])];
  if (bone === 'spine') return [div(f.waist[0], home.waist[0]), div(a.chestY - a.spineY, b.chestY - b.spineY), div(f.waist[1], home.waist[1])];
  if (bone === 'chest') return [div(f.chest[0], home.chest[0]), div(a.neckY - a.chestY, b.neckY - b.chestY), div(f.chest[1], home.chest[1])];
  // Skirts belong to the hips and reach for the ground; capes hang from the shoulders and do the same.
  if (TORSO.has(bone)) return [div(f.hip[0], home.hip[0]), div(a.hipY, b.hipY), div(f.hip[1], home.hip[1])];
  if (CAPE.has(bone)) { const k = div(a.shoulderX + 0.1, b.shoulderX + 0.1); return [k, div(capeLink(a), capeLink(b)), k]; }
  const u = (k: number): V3 => [k, k, k], limb = (len: number, r: number): V3 => [r, len, r];
  switch (side) {
    case 'pad': case 'halo': return u(div(f.pad, home.pad));
    case 'arm': return limb(div(a.upperArm, b.upperArm), div(f.arm, home.arm));
    case 'fore': return limb(div(a.foreArm, b.foreArm), div(f.fore, home.fore));
    case 'leg': return limb(div(a.thigh, b.thigh), div(f.thigh, home.thigh));
    case 'shin': return limb(div(a.shin, b.shin), div(f.shin, home.shin));
    case 'foot': { const k = div(f.foot.ankle, home.foot.ankle); return [div(f.foot.w, home.foot.w), k, div(f.foot.len, home.foot.len)]; }
    case 'hand': return u(div(f.fist, home.fist));
    default: return [1, 1, 1];
  }
}
