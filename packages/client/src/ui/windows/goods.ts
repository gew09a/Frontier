import type { GoodDef } from '@frontier/shared';
import { div, h, keepFocusOut, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { KIND_NAMES } from '../logic/goods.ts';
import { coinRow } from '../parts/coins.ts';
import { tipFacts, tipText, tipTitle } from '../parts/tooltip.ts';
import type { Ui } from '../ui.ts';

/** "Sells for 4c", at the foot of a tooltip. */
export function tipCoins(into: HTMLElement, words: string, coins: number): void {
  const row = div('tip__coins', into);
  h('span', '', row, { text: words });
  coinRow(row, coins);
}

/** Tooltip of anything carried by the handful. */
export function goodTip(into: HTMLElement, ui: Ui, def: GoodDef, n: number, hint: string, price?: number): void {
  delete into.dataset.rarity;
  tipTitle(into, def.name);
  tipFacts(into, [KIND_NAMES[def.kind], ...(n > 1 ? [`${n} of them`] : [])]);
  tipText(into, def.desc);
  if ((ui.g.state.me?.level ?? 1) < def.minLevel) tipText(into, `From level ${def.minLevel}`, 'is-warn');
  if (price !== undefined) tipCoins(into, 'Costs', price);
  else if (def.worth > 0) tipCoins(into, n > 1 ? 'Sells for, each' : 'Sells for', def.worth);
  if (hint) tipText(into, hint, 'is-dim');
}

export interface GoodCell { readonly el: HTMLButtonElement; readonly def: GoodDef | null; readonly n: number; set(def: GoodDef | null, n: number): void }
/** One square holding any number of one good. */
export function createGoodCell(ui: Ui, parent: Element | null, side: 'left' | 'right' | 'top', hint: (d: GoodDef, n: number) => string, price?: (d: GoodDef) => number): GoodCell {
  const el = h('button', 'cell cell--good', parent, { type: 'button', tabindex: '-1' });
  keepFocusOut(el);
  const art = div('cell__art ic', el), count = textOf(div('cell__n', el));
  let def: GoodDef | null = null, n = 0;
  ui.tips.attach(el, (into) => { if (!def) return false; goodTip(into, ui, def, n, hint(def, n), price?.(def)); return true; }, side);
  return {
    el,
    get def() { return def; },
    get n() { return n; },
    set(next, have) {
      n = have;
      count(have > 1 ? String(have) : '');
      if (next === def) return;
      def = next;
      el.classList.toggle('has-item', !!next);
      art.className = next ? `cell__art ${iconClass('gd', next.id)}` : 'cell__art ic';
      if (next) { el.dataset.kind = next.kind; el.dataset.good = next.id; el.setAttribute('aria-label', next.name); } else { delete el.dataset.kind; delete el.dataset.good; el.setAttribute('aria-label', 'Empty'); }
    },
  };
}
