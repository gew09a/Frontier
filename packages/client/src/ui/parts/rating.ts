import { AT_HOME } from '@frontier/shared';
import { standsTo } from '@frontier/shared/frontline';
import { div, numberOf, oneOf, type Writer } from '../dom.ts';
import { consider, shownLevel } from '../logic/levels.ts';

/**
 * The number beside somebody: a level, or in the second world his power. There it has a colour by how he stands to me, and beside it a sign that says
 * the same to whoever does not see the colour: one to three arrows up or down, or a skull (css/power.css).
 */
export interface Rating { readonly el: HTMLElement; /** Theirs. */ level(v: number): void; /** Against mine; null for whoever is no enemy. */ against(theirs: number, mine: number | null): void }
export function createRating(cls: string, parent: HTMLElement): Rating {
  const el = div(cls, parent), con = oneOf(el, 'con-'), level: Writer<number> = numberOf(AT_HOME ? el : div('', el), (v) => String(shownLevel(v)));
  if (!AT_HOME) { el.classList.add('pw'); div('pw__sign', el); }
  return { el, level, against(theirs, mine) { con(mine === null ? '' : consider(theirs, mine)); } };
}
/** The same in a line of a list or on a map: "Power 130" and its sign. `most`: up to so much. */
export function powerTag(parent: HTMLElement, least: number, mine: number, most = least): HTMLElement {
  const el = div(`pwp con-${standsTo((least + most) / 2, mine).id}`, parent);
  el.append(`Power ${least}${most > least ? ` to ${most}` : ''}`); div('pw__sign', el); return el;
}
