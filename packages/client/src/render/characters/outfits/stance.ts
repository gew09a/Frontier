import type { ClassId } from '@frontier/shared';
import type { AnimSet, Stowed } from '../animator.ts';
import { bowAnims } from '../clips/bow.ts';
import { fistAnims, oneHandAnims, pairAnims, shieldAnims, twoHandAnims, wandAnims } from '../clips/hero.ts';
import { ridingPose } from '../clips/ride.ts';
import { staffAnims } from '../clips/staff.ts';
import type { RigSpec } from '../rig.ts';
import type { WeaponType } from './contract.ts';
import { FRAMES } from './frames.ts';
import type { Grip } from './types.ts';

/** What is in the hands decides how somebody stands and strikes. */
export function gripOf(classId: ClassId, main: WeaponType | undefined, off: WeaponType | undefined): Grip {
  if (main === 'bow') return 'bow';
  if (main === 'staff') return 'staff';
  if (main === 'greatsword' || main === 'greataxe' || main === 'maul') return 'two';
  if (off === 'shield') return 'shield';
  // Someone who casts does so with whatever he holds.
  if (main === 'wand' || off === 'orb' || off === 'tome' || (classId === 'mage' && main)) return 'wand';
  if (off === 'offblade') return 'pair';
  return main ? 'one' : 'fists';
}

export const MAKE: Readonly<Record<Grip, (s: RigSpec) => AnimSet>> = { fists: fistAnims, one: oneHandAnims, shield: shieldAnims, pair: pairAnims, two: twoHandAnims, staff: staffAnims, wand: wandAnims, bow: bowAnims };
/** Where things hang while somebody swims, `d` metres behind the middle of the chest: blades over the right shoulder and down across the back, staff and bow with the head up beside the neck, a shield low on the back, where it hides neither head nor arms, small things at the hips. */
const HALF = Math.PI / 2;
const STOWED: Readonly<Record<Grip, (d: number) => NonNullable<AnimSet['stowed']>>> = (() => {
  const blade = (d: number, long: number): Stowed => ({ p: [-0.17 - long * 0.08, 0.3 + long * 0.1, -d], r: [1.08, HALF, HALF] }), other = (d: number): Stowed => ({ p: [0.17, 0.3, -d - 0.03], r: [1.08, -HALF, HALF] });
  const shaft = (d: number): Stowed => ({ p: [0.03, 0, -d], r: [-1.12, -HALF, HALF] }), hip = (side: number): Stowed => ({ p: [side * 0.2, -0.36, 0.02], r: [1.25, 0, 0] });
  return {
    fists: () => ({}), one: (d) => ({ R: blade(d, 0), L: hip(1) }), shield: (d) => ({ R: blade(d - 0.02, 0), L: { p: [0, -0.2, -d - 0.02], r: [0.12, Math.PI, 0] } }), pair: (d) => ({ R: blade(d, 0), L: other(d) }), two: (d) => ({ R: blade(d + 0.02, 1) }),
    staff: (d) => ({ R: shaft(d), L: hip(1) }), wand: () => ({ R: hip(-1), L: hip(1) }), bow: (d) => ({ L: { p: [0.02, 0.02, -d - 0.05], r: [-1.12, -HALF, HALF] } }),
  };
})();
const cache = new Map<string, AnimSet>();
/** Clips are fitted to a body once and shared by everybody who has it. */
export function animsFor(classId: ClassId, grip: Grip): AnimSet {
  const key = `${classId}/${grip}`;
  let a = cache.get(key);
  if (!a) { const { rig, chest } = FRAMES[classId]; a = { ...MAKE[grip](rig), saddle: ridingPose(grip, rig), stowed: STOWED[grip](chest[1] + 0.09) }; cache.set(key, a); }
  return a;
}
