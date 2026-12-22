import { div, h, keepFocusOut } from '../dom.ts';
import { iconClass } from '../icons/index.ts';

export interface Win {
  readonly id: string;
  readonly el: HTMLElement;
  readonly body: HTMLElement;
  readonly open: boolean;
  setTitle(t: string): void;
}
export interface WinOptions { id: string; title: string; cls?: string; /** Rebuild content when it opens. */ onOpen?(): void; onClose?(): void; /** Blocks the game's keys while focused. */ modal?: boolean; /** Same place on the screen: opening one closes the others. 'all' gives way to, and clears, everything. */ group?: 'left' | 'all' }

export interface Windows {
  create(o: WinOptions): Win;
  toggle(id: string, on?: boolean): void;
  isOpen(id: string): boolean;
  /** The one opened last, which Esc is about. */
  readonly top: string | null;
  /** Esc: closes the most recently opened window. False when none was open. */
  closeTop(): boolean;
}

interface Entry extends WinOptions { win: Win; shown: boolean }

const CONTROL_KEYS: ReadonlySet<string> = new Set(['Tab', 'Space', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown']);

export function createWindows(layer: HTMLElement, onChange: () => void): Windows {
  const all = new Map<string, Entry>();
  const stack: Entry[] = [];

  const set = (e: Entry, on: boolean) => {
    if (e.shown === on) return;
    e.shown = on;
    e.win.el.hidden = !on;
    const i = stack.indexOf(e);
    if (i >= 0) stack.splice(i, 1);
    if (on) {
      for (const o of [...stack]) if (e.group && (e.group === 'all' || o.group === e.group) || o.group === 'all') set(o, false);
      stack.push(e);
      e.onOpen?.();
    } else {
      if (e.win.el.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
      e.onClose?.();
    }
    layer.dataset.open = stack.map((s) => s.id).join(' ');
    onChange();
  };

  return {
    create(o) {
      const el = h('section', `win win--${o.id} ${o.cls ?? ''}`, layer, { 'aria-label': o.title });
      el.hidden = true;
      const head = div('win__head', el);
      const title = h('h2', 'win__title', head, { text: o.title });
      const x = h('button', 'win__x', head, { type: 'button', 'aria-label': `Close ${o.title}` });
      div(iconClass('gl', 'close'), x);
      keepFocusOut(x);
      const body = div('win__body', el);
      const entry: Entry = { ...o, shown: false, win: { id: o.id, el, body, get open() { return entry.shown; }, setTitle(t) { title.textContent = t; } } };
      x.addEventListener('click', () => set(entry, false));
      if (o.modal) {
        // Tab, arrows and Space work the controls in here instead of the character. Everything else
        // stays with the game: an open window must not leave you standing still in a fight.
        el.addEventListener('keydown', (e) => { if (CONTROL_KEYS.has(e.code)) e.stopPropagation(); });
      }
      all.set(o.id, entry);
      return entry.win;
    },
    toggle(id, on) { const e = all.get(id); if (e) set(e, on ?? !e.shown); },
    isOpen: (id) => all.get(id)?.shown ?? false,
    get top() { return stack[stack.length - 1]?.id ?? null; },
    closeTop() {
      const e = stack[stack.length - 1];
      if (!e) return false;
      set(e, false);
      return true;
    },
  };
}
