import { hashString, visibleGear, type ItemInstance } from '@frontier/shared';
import { createPortrait, type Portrait } from '../../render/portrait.ts';
import { div, h } from '../dom.ts';
import { itemIcon } from '../icons/index.ts';
import type { Ui } from '../ui.ts';

export interface Figure {
  readonly el: HTMLElement;
  /** Me as I am, with this on. */
  wear(item: ItemInstance | null): void;
  /** Nobody is looking any more: the graphics are given back. */
  leave(): void;
}

/** Myself, trying something on. Drawn only while something to wear is offered; a machine that cannot do it shows nothing, and nothing is missing. */
export function createFigure(ui: Ui): Figure {
  const { state } = ui.g, el = div('figure'), wait = div('figure__wait ic', el), said = div('figure__say', el, 'On you');
  let canvas: HTMLCanvasElement | null = null, portrait: Portrait | null = null, item: ItemInstance | null = null, broken = false;
  el.hidden = true;
  const dress = (): void => {
    const cls = state.classId, gear = state.inv?.gear, me = state.me;
    if (!portrait || !cls || !gear || !me) return;
    const worn = { ...gear };
    if (item) {
      const slot = item.slot === 'twohand' ? 'mainhand' : item.slot === 'finger' ? 'finger1' : item.slot;
      (worn as Record<string, ItemInstance | null>)[slot] = item;
      if (item.slot === 'twohand') worn.offhand = null;
    }
    try { portrait.dress(cls, hashString(me.name), visibleGear(worn)); } catch (err) { console.warn('nobody to try it on', err); broken = true; leave(); }
  };
  const leave = (): void => { portrait?.dispose(); portrait = null; canvas?.remove(); canvas = null; el.hidden = true; el.classList.remove('is-there'); };
  /** Until I can be seen in it, the thing itself: nobody looks at an empty frame. */
  const meanwhile = (): void => { if (item) wait.className = `figure__wait ${itemIcon(item)}`; };
  return {
    el,
    wear(next) {
      item = next;
      if (broken) return;
      if (!portrait) meanwhile();
      el.hidden = false;
      if (portrait) { dress(); return; }
      el.classList.remove('is-there');
      canvas = h('canvas', 'figure__me', null, {}); el.insertBefore(canvas, said);
      portrait = createPortrait(canvas, () => el.classList.add('is-there'));
      dress();
    },
    leave,
  };
}
