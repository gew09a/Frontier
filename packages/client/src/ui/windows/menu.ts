import { div, h, keepFocusOut, shownOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import type { Part, Ui } from '../ui.ts';
import { tipText, tipTitle } from '../parts/tooltip.ts';

/** Buttons in the corner, for people who have not learnt the keys yet. */
export function createMenu(ui: Ui): Part {
  const el = div('menu', ui.layers.dock);
  const add = (id: string, glyph: string, name: string, key: string, what: string, family: 'gl' | 'mk' = 'gl') => {
    const b = h('button', 'menu__b', el, { type: 'button', tabindex: '-1', 'aria-label': name });
    keepFocusOut(b);
    div(`menu__art ${iconClass(family, glyph)}`, b);
    div('keycap menu__key', b, key);
    b.addEventListener('click', () => ui.windows.toggle(id));
    ui.tips.attach(b, (into) => { tipTitle(into, name); tipText(into, what); return true; }, 'left');
    return b;
  };
  const map = shownOf(add('map', 'map', 'Map', 'M', 'Who holds what, and where your quests are', 'mk'));
  map(false);
  add('character', 'person', 'Character', 'C', 'Your gear and stats');
  add('bag', 'bag', 'Bag', 'B', 'Items you carry');
  add('settings', 'cog', 'Settings', 'Esc', 'Sound, view, mouse and keys');
  return { update() { map(ui.g.state.world !== null); } };
}
