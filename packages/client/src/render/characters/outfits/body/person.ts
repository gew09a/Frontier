import type { ClassId } from '@frontier/shared';

/** Who is under the clothes. Worked out from the name, so everybody looks the same to everybody, always. */
export const CUTS = ['crop', 'swept', 'tail', 'long', 'braid', 'knot', 'bald', 'bob', 'curls'] as const;
export type Cut = (typeof CUTS)[number];
export const BEARDS = ['none', 'stubble', 'full', 'long', 'moustache', 'goatee'] as const;
export type Beard = (typeof BEARDS)[number];
export interface Person { skin: string; hair: string; cut: Cut; beard: Beard; /** Width of the jaw: below 1 a narrow face. */ jaw: number; shirt: string; eyes: string; /** The same for the same looks. */ key: string }

const SKINS = ['#f0bf9a', '#e3a97f', '#d99e74', '#c08a60', '#a06a46', '#7a4e35'], HAIRS = ['#6d3d22', '#3b2a22', '#262026', '#a67440', '#cfa257', '#94442a', '#8d8780', '#d6cfc0'], SHIRTS = ['#cdbf9e', '#b9a784', '#a89a86', '#c7b7a0'], EYES = ['#1d3f49', '#2b2027', '#3a2c1c', '#274027'];
/** What each class tends to be like. The seed decides within it. */
const LEAN: Readonly<Record<ClassId, { cuts: readonly Cut[]; beards: readonly Beard[] }>> = {
  warrior: { cuts: ['crop', 'swept', 'knot', 'bald', 'braid', 'tail', 'crop'], beards: ['full', 'stubble', 'none', 'long', 'moustache', 'none'] },
  mage: { cuts: ['bob', 'long', 'swept', 'curls', 'tail', 'crop', 'bob'], beards: ['none', 'none', 'long', 'goatee', 'none', 'full'] },
  ranger: { cuts: ['tail', 'swept', 'braid', 'long', 'crop', 'knot', 'curls'], beards: ['none', 'stubble', 'none', 'goatee', 'full', 'none'] },
};
const SOFT: ReadonlySet<Cut> = new Set(['long', 'bob', 'braid', 'curls', 'tail']);

export function personOf(seed: number, classId: ClassId): Person {
  let s = (seed ^ 0x5bd1e995) >>> 0;
  const pick = <T>(list: readonly T[]): T => { s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) >>> 0; s = (s ^ (s >>> 12)) >>> 0; return list[s % list.length]!; };
  const lean = LEAN[classId], skin = pick(SKINS), hair = skin === '#7a4e35' || skin === '#a06a46' ? pick(HAIRS.slice(1, 4).concat('#8d8780')) : pick(HAIRS), cut = pick(lean.cuts);
  // A narrow jaw and a beard do not go together.
  const soft = SOFT.has(cut) && pick([true, true, false]), beard = soft ? 'none' : cut === 'bald' ? pick(['full', 'long', 'stubble'] as const) : pick(lean.beards);
  const jaw = soft ? 0.88 : pick([1, 1.05, 0.96]), shirt = pick(SHIRTS), eyes = pick(EYES);
  return { skin, hair, cut, beard, jaw, shirt, eyes, key: [skin, hair, cut, beard, jaw, shirt, eyes].join(',') };
}
