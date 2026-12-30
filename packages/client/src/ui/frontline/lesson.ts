import { ABILITIES, type TaleDef } from '@frontier/shared';
import { div } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import type { Ui } from '../ui.ts';
import { abilityTip } from '../windows/abilityTip.ts';

/** What somebody teaches for it, among the rewards: its picture and its name, and all there is to say of it under the mouse. */
export function drawLesson(ui: Ui, into: HTMLElement, d: TaleDef): void {
  const def = d.rewards.learns === undefined ? undefined : ABILITIES[d.rewards.learns];
  if (!def) return;
  const el = div('lesson', into);
  div(`lesson__art ${iconClass('ab', def.id)}`, el);
  div('lesson__name', el, `You have learned ${def.name}`);
  ui.tips.attach(el, (tip) => abilityTip(tip, ui, def.id), 'top');
}
