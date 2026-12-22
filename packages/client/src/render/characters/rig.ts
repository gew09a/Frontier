import * as THREE from 'three';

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
  | { k: 'cloth'; stiff: number; lift: number; back: number; min?: number; max?: number; side?: number; flutter?: number }
  /** Skirt panel pushed by the thighs: which way it faces. */
  | { k: 'skirt'; face: 'F' | 'B' | 'L' | 'R'; amount: number }
  /** Free-floating object: bob height/speed. */
  | { k: 'float'; bob: number; rate: number; spin?: number; orbit?: number }
  /** Pendulum: hangs toward the ground whatever its parent hand is doing. */
  | { k: 'hang'; stiff: number; swing: number }
  /** Falls over once its owner is dead: angles, how far it drops, seconds before it starts and seconds it takes. */
  | { k: 'topple'; rx?: number; rz?: number; drop?: number; after: number; secs: number }
  /** Flames: always burning, or only `after` seconds dead. */
  | { k: 'fire'; after?: number }
  /** Puff of smoke climbing `h` in a loop, once dead. */
  | { k: 'smoke'; h: number; phase: number }
  | { k: 'jaw' } | { k: 'string'; axis: 'y'; pull: number } | { k: 'prop' }
  /** Scaled by the view with cast intensity. */
  | { k: 'glow' } | { k: 'none' };

export interface ExtraBone { name: string; parent: BoneName | string; /** Rest position in model space. */ pos: readonly [number, number, number]; drive: Drive }

export interface RigSpec {
  hipY: number; hipW: number;
  thigh: number; shin: number; ankle: number; toe: number; heel: number;
  spineY: number; chestY: number; neckY: number; neckZ?: number;
  shoulderX: number; shoulderY: number; shoulderZ?: number;
  upperArm: number; foreArm: number;
  /** Knees bend this way: 1 forward (default), -1 digitigrade look handled by foot geometry. */
  extras?: readonly ExtraBone[];
}

export interface Rig {
  spec: RigSpec;
  names: string[];
  index: Readonly<Record<string, number>>;
  parent: Int16Array;
  /** Model-space rest positions, 3 per bone. */
  rest: Float32Array;
  extras: { bone: number; drive: Drive; slot: number }[];
}

export function createRig(spec: RigSpec): Rig {
  const names: string[] = [...BONE_NAMES], parents: number[] = [], rest: number[] = [];
  const at = (p: number, x: number, y: number, z: number) => { parents.push(p); rest.push(x, y, z); };
  const s = spec, sz = s.shoulderZ ?? 0;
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

  const index: Record<string, number> = { ...B };
  const extras: Rig['extras'] = [];
  for (const e of spec.extras ?? []) {
    const p = index[e.parent];
    if (p === undefined) throw new Error(`extra bone ${e.name}: unknown parent ${e.parent}`);
    index[e.name] = names.length;
    extras.push({ bone: names.length, drive: e.drive, slot: extras.length });
    names.push(e.name);
    at(p, ...e.pos);
  }
  return { spec, names, index, parent: Int16Array.from(parents), rest: Float32Array.from(rest), extras };
}

export interface SkeletonInstance {
  skeleton: THREE.Skeleton;
  bones: THREE.Bone[];
  root: THREE.Bone;
  /** 16 floats read by the shaders: see toon.ts for the layout. */
  fx: Float32Array | number[];
}

/** One live skeleton. Bone 0 is detached: its "matrix" carries shader state, not a transform. */
export function instantiateRig(rig: Rig): SkeletonInstance {
  const bones: THREE.Bone[] = [], inverses: THREE.Matrix4[] = [];
  for (let i = 0; i < rig.names.length; i++) {
    const b = new THREE.Bone();
    b.name = rig.names[i]!;
    const p = rig.parent[i]!;
    const x = rig.rest[i * 3]!, y = rig.rest[i * 3 + 1]!, z = rig.rest[i * 3 + 2]!;
    if (p >= 0) { b.position.set(x - rig.rest[p * 3]!, y - rig.rest[p * 3 + 1]!, z - rig.rest[p * 3 + 2]!); bones[p]!.add(b); }
    bones.push(b);
    inverses.push(i === B.fx ? new THREE.Matrix4() : new THREE.Matrix4().makeTranslation(-x, -y, -z));
  }
  const fxBone = bones[B.fx]!;
  fxBone.matrixAutoUpdate = false;
  return { skeleton: new THREE.Skeleton(bones, inverses), bones, root: bones[B.root]!, fx: fxBone.matrixWorld.elements };
}
