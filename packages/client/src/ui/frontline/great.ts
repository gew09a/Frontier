import { ENEMIES } from '@frontier/shared';
import { greatId } from '@frontier/shared/frontline';
import { div, h, keepFocusOut } from '../dom.ts';
import { foeIcon, goodIcon } from '../icons/index.ts';
import type { Ui } from '../ui.ts';
import type { TroubleLayer } from './trouble.ts';

/** The great ones that are about, on the map and beside it: where people say they have seen them, not where they are to the metre. */
const SIZE = 34, BED = 24;
const defOf = (id: string): (typeof ENEMIES)[keyof typeof ENEMIES] | undefined => ENEMIES[greatId({ id }) as keyof typeof ENEMIES];
export function createGreatLayer(ui: Ui, pins: HTMLElement): TroubleLayer {
  const marks = new Map<string, HTMLElement>(); let bed: HTMLElement | null = null;
  return {
    place(toX, toY, inside) {
      const list = ui.g.state.great, mine = ui.g.state.ownCamp;
      if (!mine) { bed?.remove(); bed = null; } else {
        if (!bed) { bed = div('land__mark land__node land__trouble', pins); const art = div(`land__art ${goodIcon('camp_kit')}`, bed), sub = div('land__now', bed); art.style.cssText = `width:${BED}px;height:${BED}px;margin:${-BED / 2}px`; sub.style.left = `${BED / 2 + 2}px`; sub.textContent = 'Your camp'; }
        const x = toX(mine.x), y = toY(mine.z); bed.hidden = !inside(x, y); bed.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      }
      for (const [id, el] of marks) if (!list.some((g) => g.id === id)) { el.remove(); marks.delete(id); }
      for (const g of list) {
        let el = marks.get(g.id);
        if (!el) {
          const d = defOf(g.id); if (!d) continue;
          el = div('land__mark land__node land__trouble is-hot', pins); const art = div(`land__art ${foeIcon(d.id)}`, el), sub = div('land__now', el);
          art.style.cssText = `width:${SIZE}px;height:${SIZE}px;margin:${-SIZE / 2}px`; sub.style.left = `${SIZE / 2 + 2}px`; sub.textContent = d.name; marks.set(g.id, el);
        }
        const x = toX(g.x), y = toY(g.z);
        el.hidden = !inside(x, y); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      }
    },
  };
}
export function drawGreat(ui: Ui, into: HTMLElement, look: (x: number, z: number) => void): void {
  const list = ui.g.state.great; if (!list.length) return;
  h('h3', 'mp__h', into, { text: 'Somebody has seen' });
  for (const g of list) {
    const d = defOf(g.id); if (!d) continue;
    const b = h('button', 'mp__row land__row war__row', into, { type: 'button' }); keepFocusOut(b); div(`mp__icon ${foeIcon(d.id)}`, b);
    const text = div('', b); div('mp__name', text, d.name); div('mp__sub', text, `${d.title ?? ''}. For five to ten people.${g.hp < 1 ? ` ${Math.round(g.hp * 100)}% of it is left.` : ''}`);
    b.addEventListener('click', () => look(g.x, g.z));
  }
}
