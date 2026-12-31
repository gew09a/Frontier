import { AT_HOME } from '@frontier/shared';
import { div, h, keepFocusOut } from '../../dom.ts';
import { shownLevel } from '../../logic/levels.ts';

/** The pieces of which every page of the panel is made. */
export const group = (page: HTMLElement, title: string): HTMLElement => { const g = div('dev', page); if (title) h('h3', 'set__h', g, { text: title }); return div('dev__row', g); };
export const button = (into: Element, text: string, fn: () => void, plain = false): HTMLButtonElement => {
  const b = h('button', plain ? 'btn btn--plain' : 'btn', into, { type: 'button', text });
  keepFocusOut(b);
  // The keys belong to the game again: a list that has just been chosen from would swallow them.
  b.addEventListener('click', () => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); fn(); });
  return b;
};
/** What stands for how far somebody is: his level, or in the second world the power of what he wears. */
export const levelText = (level: number): string => `${AT_HOME ? 'level' : 'power'} ${shownLevel(level)}`;
export const note = (into: Element, text: string): HTMLElement => div('set__note', into, text);
export type Choice = readonly (readonly [value: string, text: string])[];
export interface Pick { el: HTMLSelectElement; readonly value: string; fill(all: Choice, first?: string): void }
export function choice(into: Element, label: string, all: Choice, first?: string): Pick {
  const l = h('label', 'dev__field', into, { text: label }), s = h('select', 'dev__pick', l);
  const fill = (list: Choice, chosen = list[0]?.[0]): void => { s.replaceChildren(...list.map(([v, t]) => new Option(t, v, v === chosen, v === chosen))); };
  fill(all, first);
  return { el: s, get value() { return s.value; }, fill };
}
export function number(into: Element, label: string, min: number, max: number, first: number): { el: HTMLInputElement; readonly value: number } {
  const l = h('label', 'dev__field', into, { text: label }), i = h('input', 'dev__num', l, { type: 'number', min: String(min), max: String(max), step: '1' });
  i.value = String(first);
  return { el: i, get value() { const n = Math.round(Number(i.value)), v = Math.max(min, Math.min(max, Number.isFinite(n) ? n : min)); i.value = String(v); return v; } };
}
export function tick(into: Element, text: string, on = false, changed?: (on: boolean) => void): { el: HTMLInputElement } {
  const l = h('label', 'set__check', into), i = h('input', '', l, { type: 'checkbox' });
  i.checked = on;
  div('set__box', l); div('', l, text);
  i.addEventListener('change', () => { i.blur(); changed?.(i.checked); });
  return { el: i };
}
/** One of a few numbers, side by side; the server says which one counts. */
export function steps(into: Element, label: string, all: readonly number[], set: (n: number) => void): { show(n: number): void } {
  const l = div('dev__field', into, label), row = div('dev__steps', l), bs = all.map((n) => { const b = button(row, `×${n}`, () => set(n), true); return { n, b }; });
  return { show(n) { for (const x of bs) x.b.classList.toggle('is-on', x.n === n); } };
}
/** What cannot be taken back is asked twice: the first click only changes the words. */
export function sure(into: Element, text: string, ask: string, fn: () => void): HTMLButtonElement {
  let armed = 0;
  const calm = (): void => { clearTimeout(armed); armed = 0; b.textContent = text; b.classList.remove('btn--bad'); };
  const b = button(into, text, () => { if (armed) { calm(); fn(); return; } b.textContent = ask; b.classList.add('btn--bad'); armed = window.setTimeout(calm, 4000); });
  return b;
}
