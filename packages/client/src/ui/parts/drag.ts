import { div } from '../dom.ts';
import { goodIcon, iconClass } from '../icons/index.ts';

/**
 * Carrying something to the action bar with the mouse: out of the book, out of the bag, or from one
 * place of the bar to another. One hand, so one thing at a time.
 */
export interface Held { entry: string; /** Place on the bar it was picked up from. */ from: number | null }
export interface Drag {
  /** Make `el` something that can be picked up. `what` is asked when the mouse has moved far enough. */
  source(el: HTMLElement, what: () => Held | null): void;
  /** Where things can be put down. */
  target(el: HTMLElement, slot: number): void;
  readonly held: Held | null;
  /** While something is in the hand. */
  onChange(fn: (held: Held | null) => void): void;
}

const FAR_PX = 6;
export const entryIcon = (entry: string): string => (entry.startsWith('good:') ? goodIcon(entry.slice(5)) : entry === 'quick:potion' ? iconClass('gd', 'potion') : entry === 'quick:food' ? iconClass('gd', 'bread') : iconClass('ab', entry));

export function createDrag(layer: HTMLElement, scale: () => number, drop: (held: Held, to: number | null) => void, pickUp: () => void): Drag {
  const ghost = div('drag', layer), art = div('drag__art ic', ghost);
  ghost.hidden = true;
  const slots = new Map<Element, number>(), listeners: ((h: Held | null) => void)[] = [];
  let start: { el: HTMLElement; x: number; y: number; what: () => Held | null } | null = null, held: Held | null = null, over: Element | null = null, swallow: HTMLElement | null = null;

  const slotAt = (e: PointerEvent): Element | null => { for (let n = document.elementFromPoint(e.clientX, e.clientY); n; n = n.parentElement) if (slots.has(n)) return n; return null; };
  const hover = (n: Element | null): void => { if (n === over) return; over?.classList.remove('is-over'); over = n; over?.classList.add('is-over'); };
  const end = (): void => {
    start?.el.classList.remove('is-held');
    hover(null);
    start = null;
    ghost.hidden = true;
    if (!held) return;
    held = null;
    for (const fn of listeners) fn(null);
  };
  const move = (e: PointerEvent): void => {
    if (!start) return;
    if (!held) {
      if (Math.abs(e.clientX - start.x) + Math.abs(e.clientY - start.y) < FAR_PX) return;
      held = start.what();
      if (!held) { start = null; return; }
      pickUp();
      start.el.classList.add('is-held');
      art.className = `drag__art ${entryIcon(held.entry)}`;
      ghost.hidden = false;
      for (const fn of listeners) fn(held);
    }
    const k = scale();
    ghost.style.transform = `translate(${Math.round(e.clientX / k) - 23}px,${Math.round(e.clientY / k) - 23}px)`;
    hover(slotAt(e));
  };

  return {
    get held() { return held; },
    onChange(fn) { listeners.push(fn); },
    source(el, what) {
      el.addEventListener('pointerdown', (e) => { swallow = null; if (e.button !== 0) return; start = { el, x: e.clientX, y: e.clientY, what }; el.setPointerCapture(e.pointerId); });
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerup', (e) => {
        if (!held) { start = null; return; }
        const h = held, n = slotAt(e);
        // The browser sends a click after the drop as well. That one has had its say.
        swallow = el;
        end();
        drop(h, n ? slots.get(n)! : null);
      });
      el.addEventListener('pointercancel', end);
      el.addEventListener('click', (e) => { if (swallow === el) { swallow = null; e.stopImmediatePropagation(); } }, true);
    },
    target(el, slot) { slots.set(el, slot); },
  };
}
