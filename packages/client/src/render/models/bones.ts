import { BONE_NAMES, type Rig, type RigSpec } from '../characters/rig.ts';
import type { ArtSkeleton } from './format.ts';

/** What the game calls a joint (characters/rig.ts) → its role in a delivery's bones.json; for a beast → the names its family uses. */
const PEOPLE: Readonly<Record<string, string>> = {
  root: 'root', hips: 'hips', spine: 'spine', chest: 'chest', head: 'head',
  padR: 'shoulder_r', armR: 'upper_arm_r', foreR: 'forearm_r', handR: 'hand_r', padL: 'shoulder_l', armL: 'upper_arm_l', foreL: 'forearm_l', handL: 'hand_l',
  legR: 'thigh_r', shinR: 'shin_r', footR: 'foot_r', legL: 'thigh_l', shinL: 'shin_l', footL: 'foot_l',
};
/** Of everything else, what it may be called: the first that is there and is not something else already. A beast's forelegs are its arms, as in characters/plans.ts, a bird's wings are, too, and slime is all hips. */
const OTHERS: Readonly<Record<string, readonly string[]>> = {
  root: ['root'], hips: ['hips', 'body', 'arm', 'stem1'], spine: ['spine', 'body', 'stem2'], chest: ['chest', 'body', 'abdomen', 'stem3'], head: ['head', 'hood', 'lid', 'hand', 'eyeL'], padR: ['padR', 'shoR'], padL: ['padL', 'shoL'],
  armR: ['frontLegR', 'armR', 'wingR'], foreR: ['frontShinR', 'foreR', 'wristR', 'wtipR', 'clawR'], handR: ['frontPawR', 'frontHoofR', 'handR', 'tipR', 'wendR', 'pinR'], armL: ['frontLegL', 'armL', 'wingL'], foreL: ['frontShinL', 'foreL', 'wristL', 'wtipL', 'clawL'], handL: ['frontPawL', 'frontHoofL', 'handL', 'tipL', 'wendL', 'pinL'],
  legR: ['backLegR', 'legR'], shinR: ['backShinR', 'shinR'], footR: ['backPawR', 'backHoofR', 'footR'], legL: ['backLegL', 'legL'], shinL: ['backShinL', 'shinL'], footL: ['backPawL', 'backHoofL', 'footL'],
};
/** What is not there hangs from what is next above it. */
const ABOVE: Readonly<Record<string, string>> = {
  root: 'fx', hips: 'root', spine: 'hips', chest: 'spine', head: 'chest', padR: 'chest', armR: 'padR', foreR: 'armR', handR: 'foreR', padL: 'chest', armL: 'padL', foreL: 'armL', handL: 'foreL',
  legR: 'hips', shinR: 'legR', footR: 'shinR', legL: 'hips', shinL: 'legL', footL: 'shinL', glowR: 'handR', glowL: 'handL',
};

export interface ModelRig { rig: Rig; /** Bone of the delivery → joint of the rig. */ to: Uint8Array; people: boolean; /** ArtSkeleton.items. */ items: number }

/**
 * A skeleton of a delivery as one of ours: the joints the game asks for by number stand where it looks for them, all others behind. What a
 * delivery does not have is there, too, and nothing hangs from it.
 */
export function modelRig(s: ArtSkeleton): ModelRig {
  const people = s.roles.hand_r !== undefined, taken = new Set<number>(), base: (number | null)[] = BONE_NAMES.map((n) => { for (const o of people ? [PEOPLE[n] ?? ''] : OTHERS[n] ?? []) { const i = s.roles[o]; if (i !== undefined && !taken.has(i)) { taken.add(i); return i; } } return null; });
  const to = new Uint8Array(s.bones.length).fill(255), names: string[] = [...BONE_NAMES], from: (number | null)[] = [...base], index: Record<string, number> = {}, parents: number[] = [], rest: number[] = [];
  base.forEach((b, i) => { if (b !== null) to[b] = i; });
  s.bones.forEach((b, i) => { if (to[i] === 255) { to[i] = names.length; names.push(b.name); from.push(i); } });
  names.forEach((n, i) => { index[n] = i; });
  // Every bone goes by the name it has over there, too: a muzzle may be a jaw or a fang.
  s.bones.forEach((b, i) => { index[b.name] ??= to[i]!; });
  // So that whoever asks for the hand that holds something finds it whatever it is called over there.
  for (const [role, name] of [['grip_r', 'gripR'], ['grip_l', 'gripL'], ['back_weapon', 'back']] as const) { const i = s.roles[role]; if (i !== undefined) index[name] = to[i]!; }
  // The string of a bow in his left hand: a joint of its own, that only the game knows.
  if (people && index.gripL !== undefined) { index.string = names.length; names.push('string'); from.push(null); }
  from.forEach((b, i) => {
    if (i === index.string) { const at = s.bones[s.roles.grip_l!]!.at; parents.push(index.gripL!); rest.push(...at); return; }
    if (b !== null) { const p = s.bones[b]!; parents.push(p.parent < 0 ? -1 : to[p.parent]!); rest.push(...p.at); return; }
    if (i === 0) { parents.push(-1); rest.push(0, 0, 0); return; }
    let up = ABOVE[names[i]!]!; while (base[index[up]!] === null && up !== 'root') up = ABOVE[up]!;
    const at = base[index[up]!]; parents.push(index[up]!); rest.push(...(at === null || at === undefined ? ([0, 0, 0] as const) : s.bones[at]!.at));
  });
  const joint = (n: string): readonly [number, number, number] => { const i = index[n]!; return [rest[i * 3]!, rest[i * 3 + 1]!, rest[i * 3 + 2]!]; }, apart = (a: string, b: string): number => Math.hypot(...joint(a).map((v, k) => v - joint(b)[k]!));
  const [hx] = joint('legL'), [sx, sy, sz] = joint('armL');
  const spec: RigSpec = {
    hipY: joint('hips')[1], hipW: Math.abs(hx), thigh: apart('legL', 'shinL') || 0.4, shin: apart('shinL', 'footL') || 0.4, ankle: joint('footL')[1], toe: 0.2, heel: 0.085,
    spineY: joint('spine')[1], chestY: joint('chest')[1], neckY: joint('head')[1], neckZ: joint('head')[2], shoulderX: Math.abs(sx), shoulderY: sy, shoulderZ: sz, upperArm: apart('armL', 'foreL') || 0.3, foreArm: apart('foreL', 'handL') || 0.3,
  };
  // The game moves these itself: a cloak, a sash, long hair.
  const extras: Rig['extras'] = [], order: number[] = [], done = new Uint8Array(names.length);
  names.forEach((n, i) => { const m = /^sim_\w+?_(\d+)$/.exec(n); if (m) extras.push({ bone: i, slot: extras.length, drive: { k: 'cloth', stiff: Math.max(26, 54 - Number(m[1]) * 12), lift: 0.05, back: 0.04, min: -0.12, max: 1.1 } }); });
  const visit = (i: number): void => { if (done[i]) return; done[i] = 1; if (parents[i]! >= 0) visit(parents[i]!); order.push(i); }; names.forEach((_, i) => visit(i));
  return { people, to, items: s.items ?? 1, rig: { spec, names, index, parent: Int16Array.from(parents), rest: Float32Array.from(rest), extras, order: Int16Array.from(order) } };
}
