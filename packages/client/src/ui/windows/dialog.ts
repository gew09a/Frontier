import { div, h, keepFocusOut, textOf, type Writer } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import type { Ui } from '../ui.ts';

/** What a conversation needs, whoever it is with: elders of the frontier, people of Briarvale, a merchant, a trainer. */
export interface Dialog {
  readonly open: boolean;
  /** Number key: choose the nth. False when there is none. */
  pick(n: number): boolean;
  /** Enter: do what is chosen. `more`: with Shift. */
  act(more?: boolean): void;
  /** Esc: one step back. False when there is nowhere to go back to; then the window closes. */
  back?(): boolean;
}

/** Walking this far away ends the conversation. */
const LEAVE_M = 8;
/** Without an answer from the server the buttons come back after this. */
export const ANSWER_MS = 2500;
/** An answer that arrives this late after the window has closed must not open it again. */
export const ECHO_MS = 1500;

/** I have walked away, fallen, or somebody has started a fight. */
export function isOver(ui: Ui, npc: number): boolean {
  const { state } = ui.g, e = state.entities.get(npc), me = state.me;
  return !e || !me || me.state === 'dead' || !!state.self?.combat || Math.hypot(e.x - me.x, e.z - me.z) > LEAVE_M;
}

/** Icon in the "mk" family for the state of a quest. '' for none. */
export const STATUS_MARK: Readonly<Record<string, string>> = { available: 'offer', ready: 'ready', active: 'active', cooldown: '', past: '', resting: '', level: '', full: 'offer' };

export interface ListRow { el: HTMLButtonElement; mark: HTMLElement; name: Writer<string>; note: Writer<string> }
/**
 * One line to choose, with its number. Rows stay the same elements for as long as they mean the same
 * thing: a click is lost if its button is swapped between press and release.
 */
export function listRow(list: HTMLElement, i: number, choose: (i: number) => void): ListRow {
  const el = h('button', 'offer', list, { type: 'button', tabindex: '-1' });
  keepFocusOut(el);
  div('keycap', el, String(i + 1));
  const mark = div('offer__mark', el), name = textOf(div('offer__name', el)), note = textOf(div('offer__state', el));
  el.addEventListener('click', () => choose(i));
  return { el, mark, name, note };
}
export function dressRow(r: ListRow, look: string, mark: string, chosen: boolean): void {
  const cls = `offer ${chosen ? 'is-chosen' : ''} ${look}`, m = `offer__mark ${mark}`;
  if (r.el.className !== cls) { r.el.className = cls; r.el.setAttribute('aria-pressed', String(chosen)); }
  if (r.mark.className !== m) r.mark.className = m;
}

/** The buttons under a page. */
export function pageFoot(page: HTMLElement, busy: boolean) {
  const foot = div('offers__foot', page);
  return {
    button(text: string, cls: string, key: string, fn: () => void): HTMLButtonElement {
      const b = h('button', `btn ${cls}`, foot, { type: 'button', tabindex: '-1', text });
      if (key) div('keycap', b, key);
      keepFocusOut(b);
      b.disabled = busy;
      b.addEventListener('click', fn);
      return b;
    },
    say: (text: string) => div('offers__say', foot, text),
  };
}
export const markIcon = (id: string): string => (id ? iconClass('mk', id) : '');
