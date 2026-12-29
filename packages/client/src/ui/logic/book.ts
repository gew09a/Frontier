import { KITS, START, kitKnown, lessonsFor, plainOf } from '@frontier/shared/frontline';
import { whence, type Whence } from '../frontline/whence.ts';
import { AT_HOME, ALL_TREES, TREES, abilitiesForClass, type ClassId, type Known, type PlayerAbilityDef, type TreeDef } from '@frontier/shared';
import { slotLesson } from './lessons.ts';

/** The spellbook, page by page: what trainers teach, then what comes from each tree. */
export interface BookLine { readonly def: PlayerAbilityDef; readonly rank: number; /** Why it is not there yet, in a few words; '' when it is. */ readonly missing: string; /** It could be learned right now. */ readonly ready: boolean; /** The second world: who has it, and how far I am. */ readonly from?: Whence | null }
export interface BookPage { readonly id: string; readonly title: string; readonly note: string; readonly tree: TreeDef | null; readonly lines: readonly BookLine[] }

/** Which talent teaches this, and in which tree. */
export function taughtByTalent(abil: string): { tree: TreeDef; talent: string } | null {
  for (const tree of ALL_TREES) for (const d of tree.talents) for (const m of d.mods(1)) if (m.t === 'grant' && m.abil === abil) return { tree, talent: d.id };
  return null;
}
const homes = new Map<string, ReturnType<typeof taughtByTalent>>();
const homeOf = (abil: string): ReturnType<typeof taughtByTalent> => { let h = homes.get(abil); if (h === undefined) homes.set(abil, h = taughtByTalent(abil)); return h; };

export function bookPages(c: ClassId, known: Known, level: number, me: Parameters<typeof whence>[1] | null = null): BookPage[] {
  if (!AT_HOME) return pagesThere(c, known, me);
  const line = (def: PlayerAbilityDef): BookLine => {
    const rank = known[def.id] ?? 0;
    if (rank > 0) return { def, rank, missing: '', ready: false };
    if (def.talent) return { def, rank, missing: 'A talent', ready: false };
    const l = slotLesson(c, known, def.id, level);
    return l?.t === 'now' ? { def, rank, missing: 'Your trainer has it', ready: true } : { def, rank, missing: `Level ${l?.level ?? def.levelReq}`, ready: false };
  };
  const all = abilitiesForClass(c), own = all.filter((a) => !a.talent).map(line);
  // What I have in its usual order, then what is still to come by level.
  own.sort((a, b) => Number(b.rank > 0) - Number(a.rank > 0) || (a.rank > 0 ? a.def.slot - b.def.slot : a.def.levelReq - b.def.levelReq || a.def.slot - b.def.slot));
  return [
    { id: 'taught', title: 'What you were taught', note: 'Trainers sell better ranks of these as you grow', tree: null, lines: own },
    ...TREES[c].map((tree) => ({ id: tree.id, title: tree.name, note: 'From talents. They grow with you', tree, lines: all.filter((a) => a.talent && homeOf(a.id)?.tree.id === tree.id).map(line) })),
  ];
}

/** The second world: what I can do, what somebody would show me or I would come upon, my other weapon, and what comes of talents. */
function pagesThere(c: ClassId, known: Known, me: Parameters<typeof whence>[1] | null): BookPage[] {
  const all = abilitiesForClass(c), kit = kitKnown(c, known), of = (id: string): PlayerAbilityDef | undefined => all.find((a) => a.id === id), mine = all.filter((a) => !a.talent && known[a.id]).sort((a, b) => a.slot - b.slot);
  const has = (id: string): boolean => Object.keys(known).some((k) => plainOf(c, k) === id), later = lessonsFor(c).filter((l) => !has(l.abil));
  /** As the weapon in my hands would have it. */
  const inHand = (id: string): string => { const i = Object.values(KITS).find((k) => k.classId === c && k.pair.includes(id)); return i ? KITS[kit].pair[i.pair.indexOf(id)]! : id; };
  const other = Object.values(KITS).find((k) => k.classId === c && k.id !== kit), have = (def: PlayerAbilityDef): BookLine => ({ def, rank: known[def.id] ?? 0, missing: '', ready: false });
  const lines = later.flatMap((l): BookLine[] => { const def = of(inHand(l.abil)), from = me && whence(l.abil, me); return def ? [{ def, rank: 0, missing: from?.where ?? '', ready: false, from }] : []; });
  return [
    { id: 'taught', title: 'What you can do', note: `${mine.length} of ${START[c].length + lessonsFor(c).length}. Two of them belong to what you hold: ${KITS[kit].name}`, tree: null, lines: mine.map(have) },
    ...(lines.length ? [{ id: 'later', title: 'What somebody could show you', note: 'Each has to be asked for, or found. One after the other will do', tree: null, lines }] : []),
    ...(other ? [{ id: 'other', title: other.name, note: other.blurb, tree: null, lines: other.pair.flatMap((id): BookLine[] => { const def = of(id); return def ? [{ def, rank: 0, missing: has(plainOf(c, id)) ? 'Yours, as soon as you hold one' : 'With one in your hands, once you have learned it', ready: false }] : []; }) }] : []),
    ...TREES[c].map((tree) => ({ id: tree.id, title: tree.name, note: 'From talents', tree, lines: all.filter((a) => a.talent && homeOf(a.id)?.tree.id === tree.id).map((def): BookLine => ({ ...have(def), missing: known[def.id] ? '' : 'A talent' })) })),
  ];
}
