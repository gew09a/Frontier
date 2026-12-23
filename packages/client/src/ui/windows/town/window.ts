import type { CivicAct } from '@frontier/shared';
import { div, h, keepFocusOut } from '../../dom.ts';
import { iconClass } from '../../icons/index.ts';
import { countryAt, stageIcon } from '../../logic/towns.ts';
import { createTownPlan } from '../../map/townPlan.ts';
import type { Part, Ui } from '../../ui.ts';
import { ANSWER_MS } from '../dialog.ts';
import { charterPage } from './charter.ts';
import { noticesPage } from './notices.ts';
import type { Desk, Page } from './page.ts';
import { placePage } from './place.ts';
import { pursePage } from './purse.ts';
import { renownPage } from './renown.ts';
import { worksPage } from './works.ts';

type PageId = 'town' | 'works' | 'renown' | 'purse' | 'work';
const TABS: readonly (readonly [PageId, string])[] = [['town', 'The place'], ['works', 'Buildings'], ['renown', 'Known for'], ['purse', 'Keys and purse'], ['work', 'Notices']];
const PLAN_PX = 520, SLOW_MS = 1000;

export interface TownWindow extends Part { /** U, and the button: the place I am in, or whose country I am in, or free ground. */ open(): void }

/** The book of a settlement: its plan at the left, and beside it whatever one wants to know or do. */
export function createTownWindow(ui: Ui): TownWindow {
  const { state, intents } = ui.g;
  const win = ui.windows.create({ id: 'town', title: 'Settlement', modal: true, group: 'all', onClose: () => { if (asked) intents.civic({ k: 'shut' }); asked = null; } });
  const body = div('town', win.body), left = div('town__left', body), plan = createTownPlan(left, PLAN_PX), right = div('town__right', body), tabs = div('town__tabs', right), page = div('town__page', right);
  const pages: Readonly<Record<PageId, Page>> = { town: placePage, works: worksPage(), renown: renownPage, purse: pursePage(), work: noticesPage }, charter = charterPage();
  /** The place whose book I have asked for; null on free ground. */
  let asked: string | null = null, at: PageId = 'town', stale = true, busy = 0, next = 0;
  const buttons = TABS.map(([id, name]) => {
    const b = h('button', 'town__tab', tabs, { type: 'button', tabindex: '-1', text: name });
    keepFocusOut(b);
    b.addEventListener('click', () => { at = id; page.scrollTop = 0; stale = true; });
    return { id, b };
  });

  const act = (a: CivicAct): void => { busy = performance.now() + ANSWER_MS; intents.civic(a); stale = true; };
  /** Not under somebody's fingers: a half-typed name is worth more than a fresh number. */
  const held = (): boolean => { const f = document.activeElement; return f instanceof HTMLInputElement && page.contains(f); };

  const draw = (now: number): void => {
    const { book, all } = state.towns, t = asked === null ? undefined : all.get(asked), was = page.scrollTop, resting = now < busy;
    page.replaceChildren();
    body.classList.toggle('is-free', asked === null);
    left.hidden = asked === null;
    tabs.hidden = asked === null;
    if (asked === null) { win.setTitle('Free ground'); charter(ui, page, resting, (name) => act({ k: 'found', name })); page.scrollTop = was; return; }
    if (!t || !book || book.id !== asked) { win.setTitle(t?.name ?? 'Settlement'); div('town__none', page, 'Somebody is fetching the book.'); return; }
    win.setTitle(t.name);
    if (at === 'purse' && book.say === null) at = 'town';
    for (const { id, b } of buttons) { b.hidden = id === 'purse' && book.say === null; b.classList.toggle('is-chosen', id === at); }
    plan.draw(t);
    if (at !== 'works') plan.offer([], null, () => {});
    const desk: Desk = { ui, town: t, book, plan, busy: resting, act, redraw: () => { stale = true; } };
    pages[at](desk, page);
    page.scrollTop = was;
  };

  const show = (id: string | null, to: PageId = 'town'): void => {
    if (asked !== id) busy = 0;
    asked = id; at = to; stale = true;
    ui.windows.toggle('town', true);
  };
  const open = (): void => {
    if (win.open) { ui.windows.toggle('town', false); return; }
    if (state.zone !== 'continent' || !state.me) { ui.g.bus.emit({ e: 'local:notice', text: 'Nobody founds anything around here. Out in the Aldermark, though', kind: 'error' }); return; }
    const t = (state.town !== null ? state.towns.all.get(state.town) : null) ?? countryAt(state.towns.all, state.me.x, state.me.z);
    show(t?.id ?? null);
    if (t) intents.civic({ k: 'look', id: t.id });
  };

  ui.on('local:townbook', (ev) => {
    busy = 0; stale = true;
    const { book } = state.towns;
    if (!book) { if (win.open && asked !== null) ui.windows.toggle('town', false); return; }
    // Asked for at the board or the crier's: then it opens by itself. An answer that comes after I have closed it does not.
    if (ev.page && (ev.page === 'work' || !win.open)) show(book.id, ev.page);
  });
  ui.on('local:towns', (ev) => {
    stale = true;
    // I have just founded something: turn to its book.
    const mine = asked === null && win.open ? ev.changes.find((c) => c.from === null && state.towns.all.get(c.id)?.founder === state.me?.name) : undefined;
    if (mine) { show(mine.id); intents.civic({ k: 'look', id: mine.id }); }
  });
  ui.on('local:townwork', () => { stale = true; busy = 0; });
  ui.on('local:inventory', () => { stale = true; });
  ui.on('local:notice', (ev) => { if (ev.kind === 'error') { busy = 0; stale = true; } });
  ui.on('local:zone', () => ui.windows.toggle('town', false));

  return {
    open,
    update(_dt, now) {
      if (!win.open) return;
      const me = state.me;
      if (asked === null && now > next) { next = now + SLOW_MS; stale = true; }
      if (me && asked !== null) plan.me(me.x, me.z, me.yaw, state.town === asked);
      if (busy && now > busy) { busy = 0; stale = true; }
      if (!stale || held()) return;
      stale = false;
      draw(now);
    },
  };
}
export const townIcon = (s: number): string => iconClass('nd', stageIcon(s));
