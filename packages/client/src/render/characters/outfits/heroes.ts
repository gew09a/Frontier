import type { ClassId } from '@frontier/shared';
import type { CharacterDefinition } from '../body.ts';
import { FRAMES } from './frames.ts';
import { animsFor } from './stance.ts';
import type { Grip } from './types.ts';

/** The three player classes. What they look like is up to what they wear; this is what stays. */
const hero = (id: ClassId, grip: Grip, height: number, rim: string): CharacterDefinition => ({
  rig: FRAMES[id].rig, anim: animsFor(id, grip), wears: id, height, rim, muzzle: { bone: 'handR', at: [0, 0, 0.3] },
  build() { throw new Error(`${id} is dressed by the wardrobe`); },
});
export const HEROES: Readonly<Record<ClassId, CharacterDefinition>> = {
  warrior: hero('warrior', 'shield', 2.16, '#ffe6bd'), mage: hero('mage', 'staff', 2.14, '#d8ecff'), ranger: hero('ranger', 'bow', 2.02, '#e6ffd0'),
};
