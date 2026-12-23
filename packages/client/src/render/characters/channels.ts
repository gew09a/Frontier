/**
 * A pose is a flat Float32Array of named channels. Everything animated (locomotion, clips, casts,
 * flinches) reads and writes these; only solve.ts knows about bones.
 *
 * Conventions: +z forward, +y up, the character's RIGHT is -x. Positive rx pitches forward
 * (nose down), positive ry turns to the character's left, positive rz leans to its right.
 *
 * Two kinds of channel:
 *  - additive  (root, hips, torso, feet, extras): clips add to whatever the body is doing;
 *  - absolute  (hands): clips blend toward a target grip in the "grip frame" (chest pivot, chest
 *    yaw, a quarter of its pitch), because the weapon has to be exactly where the animator put it.
 *    Arms are solved from the grip by IK.
 */
export const CHANNELS = [
  'rootX', 'rootY', 'rootZ', 'rootRx', 'rootRy', 'rootRz', 'squash',
  'hipX', 'hipY', 'hipZ', 'hipRx', 'hipRy', 'hipRz',
  'spRx', 'spRy', 'spRz', 'chRx', 'chRy', 'chRz', 'hdRx', 'hdRy', 'hdRz',
  // Feet: contact point offset from rest, toe pitch (+ = toes down), yaw.
  'fRx', 'fRy', 'fRz', 'fRp', 'fRh', 'fLx', 'fLy', 'fLz', 'fLp', 'fLh',
  // Extras.
  'jaw', 'draw', 'prop', 'limp',
  // Wings (see wings/motor.ts): folded 0..1, raised, swept forward, leading edge up, tips curled up, left above right, left more folded than right.
  'wFold', 'wUp', 'wSweep', 'wTwist', 'wCup', 'wUpD', 'wFoldD',
  // Long necks: how deep the S; tails: tip up, tip to the left; and how much of it is flying.
  'neckS', 'tailX', 'tailY', 'fly',
  // Hands: grip position, weapon heading/pitch/roll, elbow lift 0..1. Weapon runs along +z of the grip.
  'rx', 'ry', 'rz', 'rh', 'rp', 'rr', 're',
  'lx', 'ly', 'lz', 'lh', 'lp', 'lr', 'le',
  // Off hand slides onto the main weapon's shaft: weight and distance along the shaft.
  'two', 'twoAt',
  // Quadrupeds: 1 = knuckles planted on the ground by the gait, 0 = hands free for an action.
  'plant',
] as const;
export type Channel = (typeof CHANNELS)[number];

export const CH: Readonly<Record<Channel, number>> = Object.fromEntries(CHANNELS.map((c, i) => [c, i])) as Record<Channel, number>;
export const CHANNEL_COUNT = CHANNELS.length;
/** Channels from here on are absolute. */
export const FIRST_ABSOLUTE = CH.rx;

export type PoseSpec = Partial<Record<Channel, number>>;
export type Pose = Float32Array;

export const newPose = (): Pose => new Float32Array(CHANNEL_COUNT);

export function poseOf(spec: PoseSpec): Pose {
  const p = newPose();
  for (const k in spec) p[CH[k as Channel]] = spec[k as Channel]!;
  return p;
}

/** Angular channels, for shortest-path wrapping when blending across a discontinuity. */
export const IS_ANGLE = new Uint8Array(CHANNEL_COUNT);
for (const c of ['rootRx', 'rootRy', 'rootRz', 'hipRx', 'hipRy', 'hipRz', 'rh', 'rp', 'rr', 'lh', 'lp', 'lr'] as Channel[]) IS_ANGLE[CH[c]] = 1;
