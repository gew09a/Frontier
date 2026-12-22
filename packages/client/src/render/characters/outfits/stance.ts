import type { ClassId } from '@frontier/shared';
import type { AnimSet } from '../animator.ts';
import { bowAnims } from '../clips/bow.ts';
import { staffAnims } from '../clips/staff.ts';
import { swordShieldAnims } from '../clips/swordshield.ts';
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

const MAKE: Readonly<Record<Grip, (c: ClassId) => AnimSet>> = {
  shield: (c) => swordShieldAnims(FRAMES[c].rig), one: (c) => swordShieldAnims(FRAMES[c].rig), fists: (c) => swordShieldAnims(FRAMES[c].rig), pair: (c) => swordShieldAnims(FRAMES[c].rig), two: (c) => swordShieldAnims(FRAMES[c].rig),
  staff: (c) => staffAnims(FRAMES[c].rig), wand: (c) => staffAnims(FRAMES[c].rig), bow: (c) => bowAnims(FRAMES[c].rig),
};
const cache = new Map<string, AnimSet>();
/** Clips are fitted to a body once and shared by everybody who has it. */
export function animsFor(classId: ClassId, grip: Grip): AnimSet {
  const key = `${classId}/${grip}`;
  let a = cache.get(key);
  if (!a) { a = MAKE[grip](classId); cache.set(key, a); }
  return a;
}
