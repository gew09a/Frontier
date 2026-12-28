import { div, h, keepFocusOut, shownOf, textOf } from '../../dom.ts';
import type { Win } from '../manager.ts';
import type { Ui } from '../../ui.ts';
import { accountsPage } from './accounts.ts';
import { button } from './kit.ts';
import { myselfPage } from './myself.ts';
import { peoplePage } from './people.ts';
import { placesPage } from './places.ts';
import { questsPage } from './quests.ts';
import { serverPage } from './server.ts';
import { worldPage } from './world.ts';

export interface DeskPanel { draw(): void }
interface Page { draw(): void }

/**
 * The desk of the one who runs the game. This piece of the client is fetched only once the server has said that there is one
 * (`devSelf`), which it says to nobody else. What a button may do is decided there as well, every time.
 */
export function createDeskPanel(ui: Ui, win: Win, gear: (into: HTMLElement) => () => void): DeskPanel {
  const { state, intents } = ui.g;
  win.el.classList.add('is-desk');
  win.body.replaceChildren();
  const tabs = div('town__tabs', win.body);
  const pages: { id: string; el: HTMLElement; tab: HTMLButtonElement; page: Page }[] = [];
  let open = 'people';
  const add = (id: string, name: string, make: (into: HTMLElement) => Page): void => {
    const el = div('dev__page', win.body), tab = h('button', 'town__tab', tabs, { type: 'button', text: name, 'data-tab': id });
    keepFocusOut(tab);
    tab.addEventListener('click', () => { open = id; draw(); });
    pages.push({ id, el, tab, page: make(el) });
  };
  let people: ReturnType<typeof peoplePage> | null = null;
  add('people', 'Players', (into) => (people = peoplePage(ui, into)));
  add('myself', 'Myself', (into) => myselfPage(ui, into));
  add('gear', 'Level and gear', (into) => ({ draw: gear(into) }));
  add('places', 'Places', (into) => placesPage(ui, into));
  add('quests', 'Quests', (into) => questsPage(ui, into));
  add('world', 'World', (into) => worldPage(ui, into));
  add('server', 'Server', (into) => serverPage(ui, into));
  add('accounts', 'Accounts', (into) => accountsPage(ui, into, win, (id) => { open = 'people'; draw(); people?.find(id); }));
  const draw = (): void => {
    for (const p of pages) { p.el.hidden = p.id !== open; p.tab.classList.toggle('is-chosen', p.id === open); if (p.id === open) p.page.draw(); }
  };

  // Whom I am watching, and the way back: always in sight while I do.
  const bar = div('watching', ui.layers.dock), who = textOf(div('watching__who', bar)), shown = shownOf(bar);
  button(bar, 'Back to myself', () => intents.dev({ k: 'unwatch' }));
  const watch = (): void => { const w = state.desk?.self.watching ?? null; shown(w !== null); if (w) who(`Watching ${w.name}`); };
  watch();
  ui.on('local:desk', () => { watch(); if (win.open) draw(); });
  ui.on('local:deskPeople', () => { if (win.open && open === 'people') draw(); });
  draw();
  return { draw };
}
