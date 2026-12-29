import { KITS, KIT_OF_ABILITY, KNACKS, MARK_TALENTS, plainOf } from '@frontier/shared/frontline';
import { whence } from '../frontline/whence.ts';
import { schooling } from '../logic/schooling.ts';
import { AT_HOME, ABILITIES, RANK_NAMES, TALENTS, ranksOf, type Ability, type PlayerAbilityDef } from '@frontier/shared';
import { selfKeyOfEntry } from '../logic/barKeys.ts';
import { describe, facts, inHands, myView, overTime, type PowerView } from '../logic/abilityText.ts';
import { nextRank, slotLesson } from '../logic/lessons.ts';
import { tipFacts, tipText, tipTitle } from '../parts/tooltip.ts';
import type { Ui } from '../ui.ts';

/** "Cleave IV". Only what can get better has a rank worth naming. */
export const rankedName = (def: PlayerAbilityDef, rank: number): string => (AT_HOME && rank > 0 && ranksOf(def) > 1 ? `${def.name} ${RANK_NAMES[rank]}` : def.name);

/** What the bar, the book and the talents all say about an ability: in my own numbers, with my talents in them. */
export function abilityTip(into: HTMLElement, ui: Ui, id: string, hint = '', view: PowerView = myView(ui.g.state)): boolean {
  const base = ABILITIES[id], { state } = ui.g;
  if (!base) return false;
  delete into.dataset.rarity;
  const known = view.build?.known ?? {}, rank = known[id] ?? 0, level = schooling(state);
  // Known: as I would use it this moment. Not yet: as it would be.
  const def = rank > 0 ? state.ability(id) ?? base : inHands(base, view);
  tipTitle(into, rankedName(base, rank));
  tipFacts(into, facts(def));
  tipText(into, describe(def, view));
  const more = overTime(def, view);
  if (more) tipText(into, more);
  if (rank > 0 && base.target === 'ally') {
    const key = selfKeyOfEntry(state.bar, id, (a) => ui.key(a, true));
    tipText(into, `Goes to the friend you have targeted, otherwise to you.${key ? ` ${key}: always to you.` : ''}`, 'is-dim');
  }
  const by = (def as Partial<Ability>).by ?? [];
  if (by.length > 0) tipText(into, `Shaped by ${by.map((t) => TALENTS[t]?.name ?? KNACKS[t]?.name ?? MARK_TALENTS[t]?.name ?? t).join(', ')}`, 'is-gold');
  const kit = AT_HOME ? undefined : KIT_OF_ABILITY[id];
  if (kit) tipText(into, `${KITS[kit].name}: belongs to what you hold`, 'is-gold');
  if (rank === 0 && !base.talent && !AT_HOME) { const w = whence(plainOf(base.classId, id), state); if (w) { tipText(into, w.where, 'is-gold'); if (w.wants) tipText(into, w.wants, 'is-dim'); } }
  else if (rank === 0 && !base.talent) {
    const lesson = slotLesson(base.classId, known, id, level);
    tipText(into, lesson?.t === 'now' ? 'Your trainer can teach you this now' : `Learn from your trainer at level ${lesson?.level ?? base.levelReq}`, lesson?.t === 'now' ? 'is-gold' : 'is-warn');
  } else if (rank > 0 && base.talent) tipText(into, AT_HOME ? 'From your talents. It grows as you do' : 'From your talents', 'is-dim');
  else if (rank > 0) {
    const next = nextRank(base.classId, known, id);
    if (next) tipText(into, next.level <= level ? `Your trainer can teach you rank ${RANK_NAMES[next.rank]} now` : `Rank ${RANK_NAMES[next.rank]} from level ${next.level}`, next.level <= level ? 'is-gold' : 'is-dim');
  }
  if (hint) tipText(into, hint, 'is-dim');
  return true;
}
