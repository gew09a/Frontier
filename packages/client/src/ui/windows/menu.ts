import { div, h, keepFocusOut } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import type { Ui } from '../ui.ts';
import { tipText, tipTitle } from '../parts/tooltip.ts';

/** Three buttons in the corner, for people who have not learnt the keys yet. */
export function createMenu(ui: Ui): void {
  const el = div('menu', ui.layers.dock);
  const add = (id: string, glyph: string, name: string, key: string, what: string) => {
    const b = h('button', 'menu__b', el, { type: 'button', tabindex: '-1', 'aria-label': name });
    keepFocusOut(b);
    div(`menu__art ${iconClass('gl', glyph)}`, b);
    div('keycap menu__key', b, key);
    b.addEventListener('click', () => ui.windows.toggle(id));
    ui.tips.attach(b, (into) => { tipTitle(into, name); tipText(into, what); return true; }, 'left');
  };
  add('character', 'person', 'Character', 'C', 'Your gear and stats');
  add('bag', 'bag', 'Bag', 'B', 'Items you carry');
  add('settings', 'cog', 'Settings', 'Esc', 'Sound, view, mouse and keys');
}
