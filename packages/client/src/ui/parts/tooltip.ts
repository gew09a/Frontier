import { div, h, styleOf } from '../dom.ts';

export interface Tips {
  /** `build` fills the panel each time it opens; return false to show nothing. */
  attach(anchor: HTMLElement, build: (into: HTMLElement) => boolean | void, side?: 'top' | 'left' | 'right'): void;
  hide(): void;
  update(now: number): void;
}

const MARGIN = 8;

/** One shared panel. Content is rebuilt while open, so numbers follow stats and timers. */
export function createTips(layer: HTMLElement, size: () => { w: number; h: number; scale: number }): Tips {
  const el = div('tip', layer);
  el.hidden = true;
  el.setAttribute('role', 'tooltip');
  const tf = styleOf(el, 'transform');
  let anchor: HTMLElement | null = null;
  let build: ((into: HTMLElement) => boolean | void) | null = null;
  let side: 'top' | 'left' | 'right' = 'top';
  let next = 0;

  const hide = () => { anchor = null; build = null; el.hidden = true; };

  const refresh = () => {
    if (!anchor || !build) return;
    el.replaceChildren();
    if (!anchor.isConnected || build(el) === false) { hide(); return; }
    el.hidden = false;
    const { w, h: height, scale } = size();
    const r = anchor.getBoundingClientRect();
    if (r.width === 0) { hide(); return; }
    const left = r.left / scale, top = r.top / scale, right = r.right / scale;
    const tw = el.offsetWidth, th = el.offsetHeight;
    let x: number, y: number;
    if (side === 'top') { x = (left + right) / 2 - tw / 2; y = top - th - MARGIN; }
    else { x = side === 'left' ? left - tw - MARGIN : right + MARGIN; y = top - 4; }
    if (side === 'left' && x < MARGIN) x = right + MARGIN;
    if (side === 'right' && x + tw > w - MARGIN) x = left - tw - MARGIN;
    x = Math.max(MARGIN, Math.min(w - tw - MARGIN, x));
    y = Math.max(MARGIN, Math.min(height - th - MARGIN, y));
    tf(`translate(${Math.round(x)}px,${Math.round(y)}px)`);
  };

  return {
    attach(a, b, s = 'top') {
      a.addEventListener('pointerenter', () => { anchor = a; build = b; side = s; next = 0; refresh(); });
      a.addEventListener('pointerleave', () => { if (anchor === a) hide(); });
      a.addEventListener('focus', () => { if (a.matches(':focus-visible')) { anchor = a; build = b; side = s; next = 0; refresh(); } });
      a.addEventListener('blur', () => { if (anchor === a) hide(); });
    },
    hide,
    update(now) { if (anchor && now >= next) { next = now + 250; refresh(); } },
  };
}

export function tipTitle(into: HTMLElement, text: string, color?: string): HTMLElement {
  const n = div('tip__title', into, text);
  if (color) n.style.color = color;
  return n;
}
export function tipFacts(into: HTMLElement, facts: readonly string[]): void {
  const row = div('tip__facts', into);
  for (const f of facts) h('span', '', row, { text: f });
}
export const tipText = (into: HTMLElement, text: string, cls = ''): HTMLElement => div(`tip__text ${cls}`, into, text);
