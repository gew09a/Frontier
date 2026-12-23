import type { CivicAct, TownBook, WireTown } from '@frontier/shared';
import { div, h, keepFocusOut } from '../../dom.ts';
import type { TownPlanSheet } from '../../map/townPlan.ts';
import type { Ui } from '../../ui.ts';

/** What a page of the town book gets. Pages draw themselves anew whenever something in the book has changed. */
export interface Desk {
  readonly ui: Ui;
  readonly town: WireTown;
  readonly book: TownBook;
  readonly plan: TownPlanSheet;
  /** Asked for, not answered yet: buttons rest. */
  readonly busy: boolean;
  act(a: CivicAct): void;
  /** Something about the page itself is different: another lot, another line. */
  redraw(): void;
}
export type Page = (d: Desk, into: HTMLElement) => void;

export function button(into: Element, text: string, cls: string, busy: boolean, fn: () => void): HTMLButtonElement {
  const b = h('button', `btn ${cls}`, into, { type: 'button', tabindex: '-1', text });
  keepFocusOut(b);
  b.disabled = busy;
  b.addEventListener('click', fn);
  return b;
}
export const head = (into: Element, text: string): HTMLElement => h('h3', 'mp__h town__h', into, { text });
/** A name at the left, a value at the right. */
export function fact(into: Element, name: string, value: string | ((el: HTMLElement) => void), cls = ''): HTMLElement {
  const r = div(`town__fact ${cls}`, into);
  div('town__k', r, name);
  const v = div('town__v', r);
  if (typeof value === 'string') v.textContent = value; else value(v);
  return r;
}
/** Asks once more, in the same place, before something that cannot be taken back. */
export function twice(into: Element, text: string, sure: string, busy: boolean, fn: () => void): void {
  const b = button(into, text, 'btn--plain', busy, () => {
    if (b.dataset.sure) { fn(); return; }
    b.dataset.sure = '1'; b.textContent = sure; b.classList.replace('btn--plain', 'btn--bad');
    setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = text; b.classList.replace('btn--bad', 'btn--plain'); } }, 3500);
  });
}
