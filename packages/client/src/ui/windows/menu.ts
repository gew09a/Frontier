import { AT_HOME } from '@frontier/shared';
import { schooling } from '../logic/schooling.ts';
import { div, h, keepFocusOut, shownOf, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { bookPages } from '../logic/book.ts';
import { pointsLeft } from '../logic/talentView.ts';
import type { Part, Ui } from '../ui.ts';
import { tipText, tipTitle } from '../parts/tooltip.ts';
import type { HudId } from '../../input/bindings.ts';

/** Buttons in the corner, for people who have not learnt the keys yet. */
export function createMenu(ui: Ui, openMap: () => void, openTown: () => void, openCraft: () => void): Part {
  const el = div('menu', ui.layers.dock);
  const add = (id: string, glyph: string, name: string, key: HudId | null, what: string | (() => string), family: 'gl' | 'mk' | 'fd' | 'sv' = 'gl') => {
    const b = h('button', 'menu__b', el, { type: 'button', tabindex: '-1', 'aria-label': name });
    keepFocusOut(b);
    div(`menu__art ${iconClass(family, glyph)}`, b);
    const cap = textOf(div('keycap menu__key', b));
    // Esc is the one that stays what it is.
    ui.onKeys(() => cap(key ? ui.key(key) : 'Esc'));
    b.addEventListener('click', () => { if (id === 'map') openMap(); else if (id === 'town') openTown(); else if (id === 'craft') openCraft(); else ui.windows.toggle(id); });
    ui.tips.attach(b, (into) => { tipTitle(into, name); tipText(into, typeof what === 'string' ? what : what()); return true; }, 'left');
    return b;
  };
  const map = shownOf(add('map', 'map', 'Map', 'map', () => (ui.g.state.zone !== 'frontier' ? 'Where you have been, and where you are needed' : 'Who holds what, and where your quests are'), 'mk'));
  map(false);
  const town = shownOf(add('town', 'town', 'Settlement', 'town', 'The place you are in, or whose country it is. On free ground: how to begin one', 'mk'));
  town(false);
  const finds = shownOf(add('finds', 'view', 'Finds', 'finds', 'What you have come across between the places, and what is still lying about', 'fd'));
  finds(false);
  add('log', 'log', 'Quests', 'log', 'Everything you have promised, and what it was about');
  add('character', 'person', 'Character', 'character', 'Your gear and stats');
  add('bag', 'bag', 'Bag', 'bag', 'What you carry, and what is in your purse');
  add('craft', 'weapons', 'Crafting', 'stores', 'What you can make, what it takes, and how much of that you have. It opens anywhere; making it takes a bench', 'sv');
  const book = add('spellbook', 'book', 'Abilities', 'spellbook', () => (lessons > 0 ? `All you can do. Your trainer has something new for you` : 'All you can do, and what is still to come'));
  const tree = add('talents', 'talents', 'Talents', 'talents', () => (points > 0 ? `${points} ${points === 1 ? 'point' : 'points'} to spend` : 'What you have made of yourself'));
  const friends = add('friends', 'friends', 'Friends', 'friends', () => (asks > 0 ? `${asks === 1 ? 'Somebody' : `${asks} people`} would like to be your friend` : 'Who of them is here, and who else is playing'));
  add('feedback', 'letter', 'Feedback', 'feedback', 'Tell the developer what is broken, what feels wrong, or what you like');
  add('settings', 'cog', 'Settings', null, 'Sound, view, mouse and keys');
  // Only the one who runs the game has it, and only then is it made.
  let own = false;
  ui.on('local:desk', () => { if (own) return; own = true; add('dev', 'elite', 'Developer', 'dev', 'Who is playing, and what only you can do'); });
  // Something is waiting: a point, a lesson. Counted when it can have changed, not every frame.
  const badge = (b: HTMLElement) => { const el = div('menu__badge', b); return { text: textOf(el), shown: shownOf(el) }; };
  const forLessons = badge(book), forPoints = badge(tree), forAsks = badge(friends);
  forAsks.shown(false);
  let asks = 0, points = 0, lessons = 0, seen: unknown = null, level = -1;
  return {
    update() {
      const { state } = ui.g;
      town(AT_HOME && state.zone === 'continent'); finds(AT_HOME && state.zone === 'continent');
      map(state.world !== null || state.zone === 'briarvale' || state.zone === 'continent');
      const waiting = state.friends?.asks.length ?? 0;
      if (waiting !== asks) { asks = waiting; forAsks.text(String(asks)); forAsks.shown(asks > 0); }
      const b = state.build, lvl = schooling(state);
      if (!b || (b === seen && lvl === level)) return;
      seen = b; level = lvl;
      points = Math.max(0, pointsLeft(lvl, state.self?.talents ?? b.talents));
      lessons = state.zone === 'briarvale' || state.zone === 'continent' ? bookPages(b.classId, b.known, lvl)[0]!.lines.filter((l) => l.ready).length : 0;
      forPoints.text(String(points)); forPoints.shown(points > 0);
      forLessons.text(String(lessons)); forLessons.shown(lessons > 0);
    },
  };
}
