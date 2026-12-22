import { animate, div } from '../dom.ts';
import type { Part, Ui } from '../ui.ts';

const TOAST_MS = 5200, MAX = 4;

export interface Toaster extends Part {
  /** A card at the lower right. The same `key` again replaces the card in place. */
  show(fill: (el: HTMLElement) => void, key?: string): void;
}

export function createToaster(ui: Ui): Toaster {
  const stack = div('toasts', ui.layers.dock);
  const live: { el: HTMLElement; until: number; key: string }[] = [];
  return {
    show(fill, key = '') {
      const now = performance.now();
      const old = key ? live.find((t) => t.key === key) : undefined;
      if (old) {
        old.el.replaceChildren();
        old.el.className = 'toast';
        fill(old.el);
        old.until = now + TOAST_MS;
        if (!ui.calm) animate(old.el, [{ scale: 1.05 }, { scale: 1 }], 160);
        return;
      }
      const el = div('toast', stack);
      fill(el);
      animate(el, ui.calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, translate: '40px 0' }, { opacity: 1, translate: '0 0' }], 180);
      live.push({ el, until: now + TOAST_MS, key });
      if (live.length > MAX) live.shift()!.el.remove();
    },
    update(_dt, now) {
      for (let i = live.length - 1; i >= 0; i--) {
        const t = live[i]!;
        if (now < t.until) continue;
        live.splice(i, 1);
        t.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220 }).onfinish = () => t.el.remove();
      }
    },
  };
}
