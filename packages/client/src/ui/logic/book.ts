import { KITS, KIT_OF_ABILITY, kitKnown } from '@frontier/shared/frontline';
import { STEP_WORD } from './schooling.ts';
import { AT_HOME, ALL_TREES, TREES, abilitiesForClass, type ClassId, type Known, type PlayerAbilityDef, type TreeDef } from '@frontier/shared';
import { slotLesson } from './lessons.ts';

/** The spellbook, page by page: what trainers teach, then what comes from each tree. */
export interface BookLine { readonly def: PlayerAbilityDef; readonly rank: number; /** Why it is not there yet, in a few words; '' when it is. */ readonly missing: string; /** It could be learned right now. */ readonly ready: boolean }
export interface BookPage { readonly id: string; readonly title: string; readonly note: string; readonly tree: TreeDef | null; readonly lines: readonly BookLine[] }

/** Which talent teaches this, and in which tree. */
export function taughtByTalent(abil: string): { tree: TreeDef; talent: string } | null {
  for (const tree of ALL_TREES) for (const d of tree.talents) for (const m of d.mods(1)) if (m.t === 'grant' && m.abil === abil) return { tree, talent: d.id };
  return null;
}
const homes = new Map<string, ReturnType<typeof taughtByTalent>>();
const homeOf = (abil: string): ReturnType<typeof taughtByTalent> => { let h = homes.get(abil); if (h === undefined) homes.set(abil, h = taughtByTalent(abil)); return h; };

export function bookPages(c: ClassId, known: Known, level: number): BookPage[] {
  const line = (def: PlayerAbilityDef): BookLine => {
    const rank = known[def.id] ?? 0;
    if (rank > 0) return { def, rank, missing: '', ready: false };
    if (def.talent) return { def, rank, missing: 'A talent', ready: false };
    // The second world: what my other weapon does, and what a rank will bring. Nobody has to be asked for it.
    if (!AT_HOME) return { def, rank, missing: KIT_OF_ABILITY[def.id] ? `With ${KITS[KIT_OF_ABILITY[def.id]!].name}` : `Rank ${def.levelReq}`, ready: false };
    const l = slotLesson(c, known, def.id, level);
    return l?.t === 'now' ? { def, rank, missing: 'Your trainer has it', ready: true } : { def, rank, missing: `${STEP_WORD} ${l?.level ?? def.levelReq}`, ready: false };
  };
  const all = abilitiesForClass(c), own = all.filter((a) => !a.talent).map(line);
  // What I have in its usual order, then what is still to come by level.
  own.sort((a, b) => Number(b.rank > 0) - Number(a.rank > 0) || (a.rank > 0 ? a.def.slot - b.def.slot : a.def.levelReq - b.def.levelReq || a.def.slot - b.def.slot));
  return [
    { id: 'taught', title: 'What you were taught', note: AT_HOME ? 'Trainers sell better ranks of these as you grow' : `Ranks bring more of them. Two belong to what you hold: ${KITS[kitKnown(c, known)].name}`, tree: null, lines: own },
    ...TREES[c].map((tree) => ({ id: tree.id, title: tree.name, note: 'From talents. They grow with you', tree, lines: all.filter((a) => a.talent && homeOf(a.id)?.tree.id === tree.id).map(line) })),
  ];
}
