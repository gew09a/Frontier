import type { ItemInstance } from '@frontier/shared';
import { div } from '../dom.ts';
import { itemIcon } from '../icons/index.ts';
import { isDrag } from '../logic/bank.ts';
import type { Ui } from '../ui.ts';
import type { ItemCell } from './items.ts';

/** Where a thing was picked up. */
export type From = 'bag' | 'worn' | 'bank';
export interface Target {
  /** What lights up while something that may go there is held over it. */
  el: HTMLElement;
  takes(item: ItemInstance, from: From, cell: ItemCell): boolean;
  drop(item: ItemInstance, from: From, cell: ItemCell, under: Element | null): void;
}
export interface Drag {
  /** Makes a cell something that can be picked up. The cell's own click handlers stay as they are: a drop is not a click. */
  source(cell: ItemCell, from: From): void;
  /** The first target that contains the pointer and takes the thing gets it, so the smaller ones come first. */
  target(t: Target, first?: boolean): void;
  cancel(): void;
}

/** One hand for all windows: squares of the bag, the storehouse and the body can be carried to each other. */
export function createDrag(ui: Ui): Drag {
  const targets: Target[] = [];
  const ghost = div('cell has-item dragged', ui.layers.over), art = div('cell__art', ghost);
  ghost.hidden = true;
  let held: { cell: ItemCell; from: From; x: number; y: number; on: boolean; over: Target | null } | null = null, swallow = false;

  const shown = (t: Target): boolean => t.el.isConnected && t.el.offsetParent !== null;
  const find = (x: number, y: number): { t: Target | null; under: Element | null } => {
    const under = document.elementFromPoint(x, y), item = held?.cell.item;
    return { under, t: held && item ? targets.find((t) => shown(t) && !!under && t.el.contains(under) && t.takes(item, held!.from, held!.cell)) ?? null : null };
  };
  const hover = (t: Target | null): void => { if (held && held.over !== t) { held.over?.el.classList.remove('is-target'); held.over = t; t?.el.classList.add('is-target'); } };
  const letGo = (): void => { if (held) { hover(null); held.cell.el.classList.remove('is-away'); } held = null; ghost.hidden = true; ui.layers.windows.classList.remove('is-dragging'); };

  return {
    source(cell, from) {
      const { el } = cell;
      el.addEventListener('pointerdown', (e) => {
        swallow = false;
        if (e.button !== 0 || !cell.item) return;
        held = { cell, from, x: e.clientX, y: e.clientY, on: false, over: null };
        el.setPointerCapture(e.pointerId);
      });
      el.addEventListener('pointermove', (e) => {
        if (held?.cell !== cell) return;
        // Sold, stored or looted away while it was in the hand.
        if (!cell.item) { letGo(); return; }
        if (!held.on) {
          if (!isDrag(e.clientX - held.x, e.clientY - held.y)) return;
          held.on = true;
          el.classList.add('is-away');
          ui.layers.windows.classList.add('is-dragging');
          ui.tips.hide();
          art.className = `cell__art ${itemIcon(cell.item)}`;
          ghost.dataset.rarity = cell.item.rarity;
          ghost.hidden = false;
        }
        ghost.style.transform = `translate(${Math.round(e.clientX / ui.scale) - 22}px,${Math.round(e.clientY / ui.scale) - 22}px)`;
        hover(find(e.clientX, e.clientY).t);
      });
      const end = (e: PointerEvent, done: boolean): void => {
        if (held?.cell !== cell) return;
        const { on } = held, { item } = cell, { t, under } = done && on ? find(e.clientX, e.clientY) : { t: null, under: null };
        // The browser sends a click after the drop as well. That one has had its say.
        swallow = on;
        letGo();
        if (t && item) t.drop(item, from, cell, under);
      };
      el.addEventListener('pointerup', (e) => end(e, true));
      el.addEventListener('pointercancel', (e) => end(e, false));
      el.addEventListener('click', (e) => { if (swallow) { swallow = false; e.stopImmediatePropagation(); } }, true);
    },
    target(t, first = false) { if (first) targets.unshift(t); else targets.push(t); },
    cancel: letGo,
  };
}
