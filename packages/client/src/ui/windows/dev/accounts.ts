import type { AccountQuestion, AccountSort, DevAccount, DevAccounts } from '@frontier/shared';
import { div, h, keepFocusOut, textOf } from '../../dom.ts';
import { iconClass } from '../../icons/index.ts';
import { FILTERS, SORTS, day, lastOf, pagesOf, played, rangeOf, since, stateOf } from '../../logic/accounts.ts';
import type { Ui } from '../../ui.ts';
import type { Win } from '../manager.ts';
import { button, choice, note } from './kit.ts';

/** While the page is open it is asked for anew this often, and never more often by itself. */
const AGAIN_MS = 30_000;
/** Whoever types a name is not asked after every letter. */
const TYPED_MS = 300;
/** The server gives up after less. No answer after this: the line was gone in between. */
const LOST_MS = 9000;
const clock = (t: number): string => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

/** Every account there is. `show`: to the page of the players, and this one on it. */
export function accountsPage(ui: Ui, page: HTMLElement, win: Win, show: (id: number) => void): { draw(): void } {
  const { intents } = ui.g;
  page.classList.add('accts');
  const q: AccountQuestion = { q: '', sort: 'last', filter: 'all', page: 0 };
  let askedAt = -Infinity, list: DevAccounts | null = null, waits = 0, typed = 0, later: (() => void) | null = null;

  const filters = div('accts__filters', page), counts = FILTERS.map(([id, name]) => {
    const b = h('button', 'accts__filter', filters, { type: 'button', 'data-filter': id });
    keepFocusOut(b);
    const n = textOf(div('accts__n', b)); n('–'); div('', b, name);
    b.addEventListener('click', () => { q.filter = id; fresh(); });
    return { id, b, n };
  });
  const top = div('accts__top', page), l = h('label', 'dev__field', top, { text: 'Name of an account or a character' }), search = h('input', 'field', l, { type: 'search', maxlength: 40, autocomplete: 'off', spellcheck: 'false' });
  search.addEventListener('input', () => { clearTimeout(typed); typed = window.setTimeout(() => { q.q = search.value.trim(); fresh(); }, TYPED_MS); });
  search.addEventListener('keydown', (e) => { if (e.code === 'Enter') search.blur(); });
  const sort = choice(top, 'Sorted by', SORTS);
  sort.el.addEventListener('change', () => { q.sort = sort.value as AccountSort; sort.el.blur(); fresh(); });
  button(top, 'Refresh', () => ask(), true);
  const said = div('accts__said', page), say = textOf(said);
  said.setAttribute('role', 'status');
  const table = div('accts__table', page), head = div('arow arow--head', table); for (const t of ['Account', 'Created', 'Last online', 'Played', '']) div('', head, t);
  const rows = div('accts__list', table), foot = div('accts__foot', page), range = textOf(div('', foot)), back = button(foot, 'Back', () => turn(-1), true), on = button(foot, 'Further', () => turn(1), true), small = note(foot, '');

  const ask = (again = false): void => {
    askedAt = performance.now();
    if (!again) say('Looking it up…');
    clearTimeout(waits);
    waits = window.setTimeout(() => { say('No answer. Try again in a moment.'); page.classList.add('is-old'); }, LOST_MS);
    intents.dev({ k: 'accounts', ...q, ...(again ? { again: true } : {}) });
  };
  /** Another question: from its first page. */
  const fresh = (): void => { q.page = 0; ask(); };
  const turn = (by: number): void => { q.page = Math.max(0, q.page + by); ask(); };

  const row = (a: DevAccount, now: number): void => {
    const el = div(`arow${a.here !== null ? ' is-on' : ''}`, rows), last = lastOf(a, now);
    el.dataset.account = a.name;
    const name = div('arow__name', el); div('arow__dot', name); div('arow__who', name, a.name).title = a.name; if (a.me) div('arow__me', name, 'you');
    const cell = (main: string, under = '', title = ''): void => { const c = div('arow__cell', el); div('', c, main); if (under) div('arow__under', c, under); if (title) c.title = title; };
    cell(day(a.created), since((now - a.created) / 1000)); cell(last.main, '', last.title); cell(played(a.played));
    const act = div('arow__act', el), id = a.here;
    if (id !== null && !a.me) button(act, 'To the player', () => show(id), true);
    const all = div('arow__chars', el);
    for (const c of a.characters) {
      const one = div(`achar${c.gone || c.fresh ? ' is-off' : ''}${c.on ? ' is-on' : ''}`, all);
      div(`achar__art ${iconClass('cl', c.classId)}`, one); div('achar__name', one, c.name); div('achar__state', one, stateOf(c));
    }
    if (a.more > 0) div('achar is-off', all, `and ${a.more} more`);
    if (a.characters.length === 0) div('achar is-off', all, 'No characters');
  };
  const drawList = (answer: DevAccounts, to: AccountQuestion): void => {
    const now = Date.now(), same = list !== null && JSON.stringify(to) === page.dataset.shown, at = rows.scrollTop;
    list = answer; page.dataset.shown = JSON.stringify(to);
    for (const c of counts) { c.n(String(answer.counts[c.id])); c.b.classList.toggle('is-chosen', c.id === to.filter); }
    rows.replaceChildren();
    for (const a of answer.rows) row(a, now);
    if (answer.rows.length === 0) note(rows, 'Nobody like that.');
    rows.scrollTop = same ? at : 0;
    say(`${answer.counts.made} new in the last 7 days. As of ${clock(now)}.`);
    range(rangeOf(to.page, answer));
    back.hidden = to.page === 0; on.hidden = to.page + 1 >= pagesOf(answer.hits);
    small.textContent = answer.since === null ? '' : `Time played is counted since ${day(answer.since)}, up to the last save.`;
  };
  ui.on('local:devAccounts', ({ to, list: answer }) => {
    // To an older question than the one that stands there now.
    if (to.q !== q.q || to.sort !== q.sort || to.filter !== q.filter || to.page !== q.page) return;
    clearTimeout(waits);
    page.classList.toggle('is-old', answer === null);
    if (!answer) { say('The database is slow or away just now. The game goes on without it; try again in a moment.'); return; }
    // Not under somebody's finger: a button that is exchanged while it is pressed is never clicked.
    if (rows.querySelector(':active')) { const draw = later = () => { if (later === draw) { later = null; drawList(answer, to); } }; window.addEventListener('pointerup', () => setTimeout(draw), { once: true }); } else { later = null; drawList(answer, to); }
  });
  const timer = window.setInterval(() => {
    if (!page.isConnected) { clearInterval(timer); return; }
    if (win.open && !page.hidden && !document.hidden && performance.now() - askedAt >= AGAIN_MS) ask(true);
  }, 1000);
  return { draw() { if (performance.now() - askedAt >= AGAIN_MS) ask(); } };
}
