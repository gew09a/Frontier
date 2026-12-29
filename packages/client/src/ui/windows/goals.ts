import { AT_HOME, type ClassId, type TaleDef } from '@frontier/shared';
import { forHowMany } from '@frontier/shared/frontline';
import { div } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { countText, goalLines, goalWhere, labelFor } from '../logic/tales.ts';

/** What a tale asks for, one line each, with where to do it. `parts`: how far I am, or null while I have not said yes. */
export function drawGoals(into: HTMLElement, d: TaleDef, parts: readonly number[] | null, c: ClassId, level: number): void {
  const box = div('talk__goals', into), lines = goalLines(d, parts ?? []);
  lines.forEach((l, i) => {
    if (l.later || l.closed) return;
    const label = labelFor(d, l.label, c), or = l.or !== undefined && lines.some((o, k) => k < i && o.or === l.or);
    const at = goalWhere(d.goals[i]!, d, c), row = div(`offers__goal ${parts && l.done ? 'is-done' : ''}`, box);
    div(`offers__icon ${iconClass('mk', 'goal')}`, row);
    const t = div('talk__goal', row);
    div('', t, or ? `Or ${label[0]!.toLowerCase()}${label.slice(1)}` : label);
    div('talk__where', t, at.band ? `${at.name}, ${at.band.toLowerCase()}` : at.name);
    if (l.of > 1) div('talk__count', row, parts ? countText(l) : String(l.of));
    // Those are mostly about one enemy, so the place where others have their number is free.
    if (!d.hard && !d.group || i > 0) return;
    const w = div('talk__warn', row), words = div('', w), many = d.front ? forHowMany(d.group) : null;
    w.prepend(div(`offers__icon ${iconClass('gl', many ? 'combat' : 'skull')}`));
    div('', words, many ?? (d.group ? `Meant for ${d.group} together` : 'Better with a friend'));
    // Nobody has a level in the second world, and there it is friends that help.
    if (AT_HOME && level < d.level) div('talk__or', words, `or at level ${d.level + (d.group ? 3 : 0)}`);
  });
  if (lines.some((l) => l.later)) div('talk__later', into, 'What comes after that, one will see then.');
}
