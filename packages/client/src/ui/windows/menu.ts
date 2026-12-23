import { div, h, keepFocusOut, shownOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import type { Part, Ui } from '../ui.ts';
import { tipText, tipTitle } from '../parts/tooltip.ts';

/** Buttons in the corner, for people who have not learnt the keys yet. */
export function createMenu(ui: Ui, openMap: () => void, openTown: () => void): Part {
  const el = div('menu', ui.layers.dock);
  const add = (id: string, glyph: string, name: string, key: string, what: string | (() => string), family: 'gl' | 'mk' = 'gl') => {
    const b = h('button', 'menu__b', el, { type: 'button', tabindex: '-1', 'aria-label': name });
    keepFocusOut(b);
    div(`menu__art ${iconClass(family, glyph)}`, b);
    div('keycap menu__key', b, key);
    b.addEventListener('click', () => { if (id === 'map') openMap(); else if (id === 'town') openTown(); else ui.windows.toggle(id); });
    ui.tips.attach(b, (into) => { tipTitle(into, name); tipText(into, typeof what === 'string' ? what : what()); return true; }, 'left');
    return b;
  };
  const map = shownOf(add('map', 'map', 'Map', 'M', () => (ui.g.state.zone !== 'frontier' ? 'Where you have been, and where you are needed' : 'Who holds what, and where your quests are'), 'mk'));
  map(false);
  const town = shownOf(add('town', 'town', 'Settlement', 'U', 'The place you are in, or whose country it is. On free ground: how to begin one', 'mk'));
  town(false);
  add('log', 'log', 'Quests', 'L', 'Everything you have promised, and what it was about');
  add('character', 'person', 'Character', 'C', 'Your gear and stats');
  add('bag', 'bag', 'Bag', 'B', 'What you carry, and what is in your purse');
  add('settings', 'cog', 'Settings', 'Esc', 'Sound, view, mouse and keys');
  return { update() { town(ui.g.state.zone === 'continent'); map(ui.g.state.world !== null || ui.g.state.zone === 'briarvale' || ui.g.state.zone === 'continent'); } };
}
