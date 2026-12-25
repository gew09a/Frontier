import * as THREE from 'three';
import { layBeast, layCrawler, type BeastPlan, type CrawlerPlan } from './plans.ts';
import { layMore, type MoreDrive, type MorePlan } from './plansMore.ts';
import { layFlyer } from './wings/plan.ts';
import { sendRows, type Card } from '../straight.ts';

/**
 * Rest pose: standing straight, arms and legs hanging along -y, every bone axis-aligned. Limb
 * geometry can therefore be authored in bone-local space from (0,0,0) down to (0,-length,0).
 * Posture (hunches, combat stances) lives in poses, never in the rest geometry.
 */
export const BONE_NAMES = [
  'fx', 'root', 'hips', 'spine', 'chest', 'head',
  'padR', 'armR', 'foreR', 'handR', 'padL', 'armL', 'foreL', 'handL',
  'legR', 'shinR', 'footR', 'legL', 'shinL', 'footL', 'glowR', 'glowL',
] as const;
export type BoneName = (typeof BONE_NAMES)[number];
export const B: Readonly<Record<BoneName, number>> = Object.fromEntries(BONE_NAMES.map((n, i) => [n, i])) as Record<BoneName, number>;

/** How an extra bone moves. Springs react to speed, turning and vertical motion. */
export type Drive =
  /** Hanging cloth/tail link. `k` stiffness, `lift` radians per m/s, `back` rest angle, `rest` clamp toward the body. */
  | { k: 'cloth'; stiff: number; lift: number; back: number; min?: number; max?: number; side?: number; flutter?: number; /** Swings lazily from side to side: tails. */ wag?: number }
  /** An ear: laid back by speed, flicking at flies. `side` -1 right, +1 left; `back` how far it folds. */
  | { k: 'ear'; side: -1 | 1; back: number }
  /** Twitches now and then, all by itself: feelers, things that should not move. */
  | { k: 'twitch'; amount: number; rate: number }
  /** Skirt panel pushed by the thighs: which way it faces. */
  | { k: 'skirt'; face: 'F' | 'B' | 'L' | 'R'; amount: number }
  /** Free-floating object: bob height/speed. */
  | { k: 'float'; bob: number; rate: number; spin?: number; orbit?: number }
  /** Pendulum: hangs toward the ground whatever its parent hand is doing. */
  | { k: 'hang'; stiff: number; swing: number }
  /** Falls over once its owner is dead: angles, how far it drops, seconds before it starts and seconds it takes. */
  | { k: 'topple'; rx?: number; rz?: number; drop?: number; after: number; secs: number }
  /** Vanishes, or turns up, once its owner has been used up: what was taken, what is left in its place. */
  | { k: 'gone'; after: number; secs: number } | { k: 'left'; after: number; secs: number }
  /** Flames: always burning, or only `after` seconds dead, and then for `lasts` seconds. */
  | { k: 'fire'; after?: number; lasts?: number; /** Goes out with its owner: candles. */ dies?: boolean }
  /** Puff of smoke climbing `h` in a loop, once dead. */
  | { k: 'smoke'; h: number; phase: number }
  /** Let go once, so long after it is first seen: comes up out of nothing, climbs, swells, and is gone at the top. */
  | { k: 'puff'; at: number; secs: number; h: number; size: number }
  | { k: 'jaw' } | { k: 'string'; axis: 'y'; pull: number } 
  /** Shown by the `prop` channel. A hand can hold one of two things: `alt` appears for negative values. */
  | { k: 'prop'; alt?: boolean }
  /** Does what another bone does, `lag` seconds late and `mul` times as much: second pairs of arms, borrowed ones. `add` is how it hangs meanwhile. */
  | { k: 'echo'; of: BoneName; lag: number; mul: number; add?: readonly [number, number, number] }
  /** Beats like a wing about the long axis of its owner: `side` -1 right, +1 left. For small things; real wings have a motor. */
  | { k: 'flap'; side: -1 | 1; rate: number; amp: number; rise?: number }
  /** Scaled by the view with cast intensity. */
  | { k: 'glow' } | { k: 'none' }
  /** Tails, whirls, orbits, lightning: see plansMore.ts. */
  | MoreDrive;

export interface ExtraBone { name: string; parent: BoneName | string; /** Rest position in model space. */ pos: readonly [number, number, number]; drive: Drive }

export interface RigSpec {
  hipY: number; hipW: number;
  thigh: number; shin: number; ankle: number; toe: number; heel: number;
  spineY: number; chestY: number; neckY: number; neckZ?: number;
  shoulderX: number; shoulderY: number; shoulderZ?: number;
  upperArm: number; foreArm: number;
  /** Hands with a wrist: the joint is the wrist, and the middle of what they hold lies so far towards the palm and towards the fingers. Left out: the joint is the grip. */
  palm?: readonly [side: number, down: number];
  /** Knees bend this way: 1 forward (default), -1 digitigrade look handled by foot geometry. */
  extras?: readonly ExtraBone[];
  /** Four or eight legs: joints are laid out from this instead, and another motor drives them. See plans.ts. */
  plan?: BeastPlan | CrawlerPlan | MorePlan;
}

export interface Rig {
  spec: RigSpec;
  names: string[];
  index: Readonly<Record<string, number>>;
  parent: Int16Array;
  /** Model-space rest positions, 3 per bone. */
  rest: Float32Array;
  extras: { bone: number; drive: Drive; slot: number }[];
  /** Every bone after its parent. A long neck puts a base bone, the head, behind bones that came later. */
  order: Int16Array;
  /** A body modelled in another stance than ours (arms held off): where its joints are there, and how they are turned (rows of 9). */
  bind?: { at: Float32Array; turn: Float32Array };
}

function parentsFirst(parents: readonly number[]): Int16Array {
  const out: number[] = [], done = new Uint8Array(parents.length);
  const visit = (i: number): void => { if (done[i]) return; done[i] = 1; if (parents[i]! >= 0) visit(parents[i]!); out.push(i); };
  for (let i = 0; i < parents.length; i++) visit(i);
  return Int16Array.from(out);
}

export function createRig(spec: RigSpec): Rig {
  const names: string[] = [...BONE_NAMES], parents: number[] = [], rest: number[] = [];
  const at = (p: number, x: number, y: number, z: number) => { parents.push(p); rest.push(x, y, z); };
  const index: Record<string, number> = { ...B };
  const more = (name: string, p: number, x: number, y: number, z: number): number => { index[name] = names.length; names.push(name); at(p, x, y, z); return index[name]; };
  if (spec.plan?.k === 'beast') { layBeast(spec.plan, at, more); if (spec.plan.flyer) layFlyer(spec.plan, spec.plan.flyer, more, (bone, p) => { parents[bone] = p; }); }
  else if (spec.plan?.k === 'crawler') layCrawler(spec.plan, at, more);
  else if (!spec.plan || !layMore(spec, spec.plan, at, more)) layBiped(spec, at);

  const extras: Rig['extras'] = [];
  for (const e of spec.extras ?? []) {
    const p = index[e.parent];
    if (p === undefined) throw new Error(`extra bone ${e.name}: unknown parent ${e.parent}`);
    extras.push({ bone: more(e.name, p, ...e.pos), drive: e.drive, slot: extras.length });
  }
  return { spec, names, index, parent: Int16Array.from(parents), rest: Float32Array.from(rest), extras, order: parentsFirst(parents) };
}

/** Pushes one base bone: parent, then its place in the rest pose. In the order of BONE_NAMES. */
export type PutBone = (parent: number, x: number, y: number, z: number) => void;
/** Adds a named bone after the base ones and says which index it got. */
export type AddBone = (name: string, parent: number, x: number, y: number, z: number) => number;

function layBiped(s: RigSpec, at: PutBone): void {
  const sz = s.shoulderZ ?? 0;
  at(-1, 0, 0, 0); at(-1, 0, 0, 0); at(B.root, 0, s.hipY, 0);
  at(B.hips, 0, s.spineY, 0); at(B.spine, 0, s.chestY, 0); at(B.chest, 0, s.neckY, s.neckZ ?? 0);
  for (const d of [-1, 1]) {
    const x = d * s.shoulderX, pad = d < 0 ? B.padR : B.padL;
    at(B.chest, x, s.shoulderY, sz); at(B.chest, x, s.shoulderY, sz);
    at(pad + 1, x, s.shoulderY - s.upperArm, sz); at(pad + 2, x, s.shoulderY - s.upperArm - s.foreArm, sz);
  }
  for (const d of [-1, 1]) {
    const x = d * s.hipW, leg = d < 0 ? B.legR : B.legL, hy = s.ankle + s.shin + s.thigh;
    at(B.hips, x, hy, 0); at(leg, x, s.ankle + s.shin, 0); at(leg + 1, x, s.ankle, 0);
  }
  const hand = s.shoulderY - s.upperArm - s.foreArm;
  at(B.handR, -s.shoulderX, hand, sz); at(B.handL, s.shoulderX, hand, sz);
}

/**
 * A joint is not a scene object. As THREE.Bones, forty per character, they were walked by the scene's
 * matrix update, by the visibility pass and by the shadow pass, every frame, whether anyone moved or not.
 */
export interface Joint { readonly name: string; readonly parent: Joint | null; readonly position: THREE.Vector3; readonly quaternion: THREE.Quaternion; readonly scale: THREE.Vector3 }

export interface SkeletonInstance {
  skeleton: PoseSkeleton;
  bones: Joint[];
  root: Joint;
  /** 16 floats read by the shaders: see toon.ts for the layout. */
  fx: Float32Array;
  /** Joints to matrices, in model space. Call after posing; the upload happens when it is next drawn. */
  commit(): void;
  /** Where a point given in the rest pose has gone with its bone, in model space. */
  carry(bone: number, x: number, y: number, z: number, out: THREE.Vector3): THREE.Vector3;
}

/** What the renderer needs of a skeleton: a texture of matrices. It is only sent again when a pose changed, and then straight. */
class PoseSkeleton extends THREE.Skeleton {
  dirty = true;
  private readonly rows: number;
  constructor(count: number) {
    super([], []);
    const size = Math.max(4, Math.ceil(Math.sqrt(count * 4) / 4) * 4);
    this.rows = Math.ceil((count * 4) / size);
    this.boneMatrices = new Float32Array(size * size * 4);
    this.boneTexture = new THREE.DataTexture(this.boneMatrices, size, size, THREE.RGBAFormat, THREE.FloatType);
    this.boneTexture.needsUpdate = true;
  }
  /** The renderer asks before every frame; `send` does it, when it is really drawn. */
  override update(): void {}
  /** Just before one of its meshes is drawn. */
  send(card: Card): void {
    if (!this.dirty || !this.boneTexture) return;
    this.dirty = false;
    if (!sendRows(card, this.boneTexture, 0, this.rows)) this.boneTexture.needsUpdate = true;
  }
}

/** One live skeleton. Bone 0 is detached: its "matrix" carries shader state, not a transform. */
export function instantiateRig(rig: Rig): SkeletonInstance {
  const n = rig.names.length, bones: Joint[] = [], { parent, rest, order } = rig;
  for (const i of order) {
    const p = parent[i]!, position = new THREE.Vector3();
    if (p >= 0) position.set(rest[i * 3]! - rest[p * 3]!, rest[i * 3 + 1]! - rest[p * 3 + 1]!, rest[i * 3 + 2]! - rest[p * 3 + 2]!);
    bones[i] = { name: rig.names[i]!, parent: p >= 0 ? bones[p]! : null, position, quaternion: new THREE.Quaternion(), scale: new THREE.Vector3(1, 1, 1) };
  }
  const skeleton = new PoseSkeleton(n), out = skeleton.boneMatrices as Float32Array;
  // Model-space joint origins; the rotation part is shared with `out`.
  const org = new Float32Array(n * 3), { bind } = rig, own = bind ? new Float32Array(n * 16) : out;
  // Not bone 0: its last number is the affix, and nobody is born with one.
  for (let i = 1; i < n; i++) out[i * 16 + 15] = 1;

  return {
    skeleton, bones, root: bones[B.root]!, fx: out.subarray(0, 16),
    commit() {
      for (let k = 0; k < n; k++) {
        const i = order[k]!;
        if (i === 0) continue;
        const { position: t, quaternion: q, scale: s } = bones[i]!, o = i * 16, p = parent[i]!;
        const { x, y, z, w } = q, x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
        const a0 = (1 - yy - zz) * s.x, a1 = (xy + wz) * s.x, a2 = (xz - wy) * s.x, b0 = (xy - wz) * s.y, b1 = (1 - xx - zz) * s.y, b2 = (yz + wx) * s.y, c0 = (xz + wy) * s.z, c1 = (yz - wx) * s.z, c2 = (1 - xx - yy) * s.z;
        let tx = t.x, ty = t.y, tz = t.z;
        if (p < 0) { out[o] = a0; out[o + 1] = a1; out[o + 2] = a2; out[o + 4] = b0; out[o + 5] = b1; out[o + 6] = b2; out[o + 8] = c0; out[o + 9] = c1; out[o + 10] = c2; } else {
          // Parents come before their children, so their matrix is already this frame's.
          const j = p * 16, m0 = out[j]!, m1 = out[j + 1]!, m2 = out[j + 2]!, m4 = out[j + 4]!, m5 = out[j + 5]!, m6 = out[j + 6]!, m8 = out[j + 8]!, m9 = out[j + 9]!, m10 = out[j + 10]!;
          out[o] = m0 * a0 + m4 * a1 + m8 * a2; out[o + 1] = m1 * a0 + m5 * a1 + m9 * a2; out[o + 2] = m2 * a0 + m6 * a1 + m10 * a2;
          out[o + 4] = m0 * b0 + m4 * b1 + m8 * b2; out[o + 5] = m1 * b0 + m5 * b1 + m9 * b2; out[o + 6] = m2 * b0 + m6 * b1 + m10 * b2;
          out[o + 8] = m0 * c0 + m4 * c1 + m8 * c2; out[o + 9] = m1 * c0 + m5 * c1 + m9 * c2; out[o + 10] = m2 * c0 + m6 * c1 + m10 * c2;
          tx = m0 * t.x + m4 * t.y + m8 * t.z + org[p * 3]!; ty = m1 * t.x + m5 * t.y + m9 * t.z + org[p * 3 + 1]!; tz = m2 * t.x + m6 * t.y + m10 * t.z + org[p * 3 + 2]!;
        }
        org[i * 3] = tx; org[i * 3 + 1] = ty; org[i * 3 + 2] = tz;
        // Vertices are stored in the rest pose, so take the joint's own rest position off first.
        const rx = rest[i * 3]!, ry = rest[i * 3 + 1]!, rz = rest[i * 3 + 2]!;
        if (bind) {
          // `out` holds the joint as it is; what is drawn was modelled in the stance of `bind`.
          own.set(out.subarray(o, o + 12), o); own[o + 12] = tx - (own[o]! * rx + own[o + 4]! * ry + own[o + 8]! * rz); own[o + 13] = ty - (own[o + 1]! * rx + own[o + 5]! * ry + own[o + 9]! * rz); own[o + 14] = tz - (own[o + 2]! * rx + own[o + 6]! * ry + own[o + 10]! * rz);
        }
        out[o + 12] = tx - (out[o]! * rx + out[o + 4]! * ry + out[o + 8]! * rz);
        out[o + 13] = ty - (out[o + 1]! * rx + out[o + 5]! * ry + out[o + 9]! * rz);
        out[o + 14] = tz - (out[o + 2]! * rx + out[o + 6]! * ry + out[o + 10]! * rz);
      }
      if (bind) for (let i = 1; i < n; i++) {
        const o = i * 16, j = i * 9, f = bind.turn, x = bind.at[i * 3]!, y = bind.at[i * 3 + 1]!, z = bind.at[i * 3 + 2]!;
        for (let r = 0; r < 3; r++) {
          const a = own[o + r]!, b = own[o + 4 + r]!, c = own[o + 8 + r]!, u = a * f[j]! + b * f[j + 1]! + c * f[j + 2]!, v = a * f[j + 3]! + b * f[j + 4]! + c * f[j + 5]!, w = a * f[j + 6]! + b * f[j + 7]! + c * f[j + 8]!;
          out[o + r] = u; out[o + 4 + r] = v; out[o + 8 + r] = w; out[o + 12 + r] = org[i * 3 + r]! - (u * x + v * y + w * z);
        }
      }
      skeleton.dirty = true;
    },
    carry(i, x, y, z, v) {
      const o = i * 16, out = own;
      return v.set(out[o]! * x + out[o + 4]! * y + out[o + 8]! * z + out[o + 12]!, out[o + 1]! * x + out[o + 5]! * y + out[o + 9]! * z + out[o + 13]!, out[o + 2]! * x + out[o + 6]! * y + out[o + 10]! * z + out[o + 14]!);
    },
  };
}
