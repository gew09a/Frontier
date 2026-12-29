import { TALES, type TaleDef, type WireSeeker } from '@frontier/shared';
import { forHowMany, manyWord } from '@frontier/shared/frontline';

/** Whether one can look for others for it at all: something of the war that is made for more than one. */
export const canSeek = (d: Pick<TaleDef, 'front' | 'group'>): boolean => d.front !== undefined && forHowMany(d.group) !== null;
/** Who else is after the same place, me and mine left out. */
export const sameAim = (d: Pick<TaleDef, 'front'>, all: readonly WireSeeker[], mine: (id: number) => boolean): readonly WireSeeker[] => all.filter((s) => !mine(s.id) && d.front !== undefined && TALES[s.tale]?.front?.node === d.front.node);
/** "For five, and 3 more are looking". */
export const manyWith = (many: string, others: readonly WireSeeker[]): string => { const n = others.reduce((a, s) => a + s.us, 0); return n ? `${many}, and ${n} more ${n === 1 ? 'is' : 'are'} looking (L)` : many; };
/** What somebody wants to do, and how far he has got with finding people for it. */
export const seekLine = (s: WireSeeker): string => { const d = TALES[s.tale]; return d ? `${d.name}. ${s.us} of ${manyWord(d.group ?? 1)}` : ''; };
