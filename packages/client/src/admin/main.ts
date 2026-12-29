import { installIcons } from '../ui/icons/index.ts';
import { ApiFailure, createApi, failure } from './api.ts';
import './css/admin.css';
import './css/inbox.css';
import './css/editor.css';
import './css/world.css';
import './css/front.css';
import { createDesk, type Desk } from './desk.ts';
import { createFrontTab } from './front.ts';
import { createInbox } from './inbox.ts';
import { button, div, h, icon, labelled, p } from './kit.ts';
import { createAuditTab, createFeedbackTab, createHistoryTab, createTelemetryTab, createTradesTab } from './records.ts';
import { dropToken, keepToken, takeToken } from './token.ts';
import { createWorldTab } from './world.ts';

/** /admin.html: the game master's desk. Stands on its own, without the game and without Three.js. */
installIcons();
const root = document.querySelector<HTMLElement>('#desk')!;

/** Asks for the token. `why` says what was wrong with the last one. */
function gate(why = ''): void {
  root.replaceChildren();
  document.title = 'Frontier, game master';
  const el = h('form', 'gate', root);
  icon('mk', 'seal', el, 'gate__i');
  h('h1', '', el, { text: 'Game master' });
  p('', el, 'This desk changes the world for everyone. It opens with the admin token of the server.');
  const input = h('input', 'in', null, { type: 'password', autocomplete: 'off', spellcheck: 'false' });
  const l = labelled(el, 'Admin token', input, 'The server prints a link that contains it when it starts in development.');
  l.error(why);
  const go = h('button', 'b b--go', el, { type: 'submit', text: 'Open the desk' });
  el.addEventListener('submit', (e) => {
    e.preventDefault();
    const t = input.value.trim();
    if (!t) { l.error('Enter the token first.'); input.focus(); return; }
    go.disabled = true; go.textContent = 'Checking…';
    void enter(t);
  });
  input.focus();
}

async function enter(token: string): Promise<void> {
  let out = false;
  const refused = () => { if (out) return; out = true; dropToken(); desk?.stop(); gate('The server does not accept this token. It may have been restarted with a new one.'); };
  let desk: Desk | null = null;
  const api = createApi(token, refused);
  try { await api.overview(); } catch (err) {
    const f = failure(err);
    if (out) return;
    // Only a refused token is worthless. With any other trouble it is kept and tried again.
    if (f.status === 404) { dropToken(); gate('This server has no admin API. It needs an ADMIN_TOKEN of at least 24 characters and a database.'); return; }
    keepToken(token);
    waiting(f, () => void enter(token));
    return;
  }
  keepToken(token);
  desk = createDesk(api);
  shell(desk);
  desk.start();
}

function waiting(f: ApiFailure, again: () => void): void {
  root.replaceChildren();
  const el = div('gate', root);
  h('h1', '', el, { text: 'The desk cannot open yet' });
  p('', el, f.message);
  button('Try again', 'b--go', el, again).focus();
}

const TABS = [['inbox', 'Inbox'], ['world', 'World'], ['front', 'The Crossing'], ['history', 'History'], ['telemetry', 'Telemetry'], ['feedback', 'Feedback'], ['trades', 'Trades'], ['audit', 'Audit log']] as const;
type TabId = (typeof TABS)[number][0];

function shell(desk: Desk): void {
  root.replaceChildren();
  const head = h('header', 'top', root);
  const brand = div('top__b', head);
  h('h1', '', brand, { text: 'Frontier' });
  h('span', '', brand, { text: 'Game master' });
  const nav = h('nav', 'top__n', head, { 'aria-label': 'Sections' });
  const facts = div('top__f', head);
  button('Lock', 'b--bar', head, () => { desk.stop(); dropToken(); gate(); }).title = 'Forget the token in this tab';
  const trouble = h('div', 'trouble', root, { role: 'alert' });
  trouble.hidden = true;
  const main = h('main', '', root);
  const panes = Object.fromEntries(TABS.map(([id]) => { const el = div(`pane pane--${id}`, main); el.hidden = true; return [id, el]; })) as unknown as Record<TabId, HTMLElement>;

  const inbox = createInbox(desk, panes.inbox), world = createWorldTab(desk, panes.world);
  const records = { history: createHistoryTab(desk, panes.history), telemetry: createTelemetryTab(desk, panes.telemetry), feedback: createFeedbackTab(desk, panes.feedback), trades: createTradesTab(desk, panes.trades), audit: createAuditTab(desk, panes.audit), front: createFrontTab(desk, panes.front) };
  let at: TabId = 'inbox';
  const show = (id: TabId) => {
    at = id;
    for (const [t] of TABS) { panes[t].hidden = t !== id; links[t].setAttribute('aria-current', t === id ? 'page' : 'false'); }
    if (id in records) records[id as keyof typeof records].open(); else update();
    window.scrollTo({ top: 0 });
  };
  const links = Object.fromEntries(TABS.map(([id, label]) => [id, button(label, 'b--tab', nav, () => show(id))])) as Record<TabId, HTMLButtonElement>;
  const count = h('span', 'badge', links.inbox);

  const update = () => {
    const o = desk.overview, n = desk.pending?.length ?? 0;
    count.hidden = n === 0;
    count.textContent = String(n);
    document.title = `${n ? `(${n}) ` : ''}Frontier, game master`;
    facts.textContent = o ? `Day ${Math.floor(o.day) + 1}, ${o.online.length} online` : '';
    trouble.hidden = !desk.trouble;
    if (desk.trouble) trouble.textContent = `${desk.trouble.message} What you see is from ${new Date(desk.trouble.since).toLocaleTimeString('en-GB')}. Trying again.`;
    if (at === 'inbox') inbox.update(); else if (at === 'world') world.update();
  };
  desk.on(update);
  show('inbox');

  window.onbeforeunload = (e) => { if (inbox.unsaved) e.preventDefault(); };
  window.onkeydown = (e) => {
    const t = e.target as HTMLElement;
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || document.querySelector('dialog[open]') || t.closest('input:not([type=radio]), textarea, select')) return;
    if (at === 'inbox' && inbox.key(e.key.toLowerCase())) e.preventDefault();
  };
}

const known = takeToken(window.location, window.history, window.sessionStorage);
// A second link pasted into a tab that is already open only changes the fragment.
window.addEventListener('hashchange', () => { const t = takeToken(window.location, window.history, window.sessionStorage); if (t) window.location.reload(); });
if (known) void enter(known); else gate();
