import { CLASSES, PARTY_MAX, type FriendCommand, type WireFriend, type WireKnown, type WirePerson } from '@frontier/shared';
import { div, flagOf, h, keepFocusOut, textOf } from '../dom.ts';
import { iconClass } from '../icons/index.ts';
import { shownLevel } from '../logic/levels.ts';
import { ago, inOrder, newAsks, onOf, whatOf } from '../logic/friends.ts';
import type { Chat } from '../parts/chat.ts';
import type { Part, Ui } from '../ui.ts';

export const FRIENDS_KEY = 'Y';
/** An answer that takes longer than this belongs to something else. */
const ANSWER_MS = 6000;
/** "3 minutes ago" is looked at again. */
const AGAIN_MS = 20_000;

type Tab = 'friends' | 'world';

/** Who my friends are and which of them are here, who would like to be one, and everybody else who is playing. */
export function createFriendsWindow(ui: Ui, chat: Chat): Part {
  const { state, intents } = ui.g;
  let tab: Tab = 'friends', stale = true, drawnAt = 0, askedAt = -Infinity, more: string | null = null, blockedOpen = false, lost = true;
  const seen = new Set<string>();
  const win = ui.windows.create({ id: 'friends', title: 'Friends', onOpen: () => { say(''); more = null; stale = true; intents.friend({ k: 'look', at: tab }); }, onClose: () => intents.friend({ k: 'look', at: null }) });
  const body = div('friends', win.body), tabs = div('town__tabs', body);
  const page = (id: Tab): { b: HTMLButtonElement; name: (v: string) => void; on: (v: boolean) => void } => {
    const b = h('button', 'town__tab', tabs, { type: 'button', tabindex: '-1' });
    keepFocusOut(b);
    b.addEventListener('click', () => { if (tab === id) return; tab = id; more = null; stale = true; list.scrollTop = 0; say(''); intents.friend({ k: 'look', at: id }); });
    return { b, name: textOf(b), on: flagOf(b, 'is-chosen') };
  };
  const mine = page('friends'), world = page('world');
  world.name('In the world now');

  const act = (cmd: FriendCommand): void => { askedAt = performance.now(); more = null; stale = true; intents.friend(cmd); };
  const form = h('form', 'friends__ask', body), box = h('input', 'field', form, { type: 'text', maxlength: 32, autocomplete: 'off', spellcheck: 'false', placeholder: 'Name of a character', 'aria-label': 'Name of a character' });
  h('button', 'btn', form, { type: 'submit', text: 'Ask' });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = box.value.trim();
    if (!name) return;
    act({ k: 'ask', name });
    box.value = '';
    // Asked: the keys are the game's again.
    box.blur();
  });
  // Typing belongs to the field: nobody walks off while writing a name.
  box.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.code === 'Escape') { e.preventDefault(); box.blur(); } });
  const said = div('friends__said', body), sayIt = textOf(said), bad = flagOf(said, 'is-bad');
  said.setAttribute('role', 'status');
  const say = (text: string, ok = true): void => { sayIt(text); bad(!ok); };
  const list = div('friends__list', body);
  const foot = h('label', 'set__check friends__foot', body), listed = h('input', '', foot, { type: 'checkbox' });
  div('set__box', foot);
  const what = div('', foot);
  div('', what, 'Strangers may see me here');
  div('set__note', what, 'Your friends always do');
  listed.addEventListener('change', () => intents.friend({ k: 'listed', on: listed.checked }));

  const button = (into: Element, text: string, run: () => void, cls = 'btn--plain'): void => {
    const b = h('button', `btn friends__b ${cls}`, into, { type: 'button', tabindex: '-1', text });
    keepFocusOut(b);
    b.addEventListener('click', run);
  };
  const whisper = (name: string): void => chat.begin(`/w ${name} `);
  const mayInvite = (): boolean => !state.party || (state.party.leading && state.party.members.length < PARTY_MAX);
  const inParty = (name: string): boolean => state.party?.members.some((m) => m.name === name) ?? false;
  const talk = (into: Element, name: string): void => {
    button(into, 'Whisper', () => whisper(name));
    if (mayInvite() && !inParty(name)) button(into, 'Invite', () => intents.party({ k: 'invite', name }));
  };
  /** The rest of what one can do, behind a button that says so. */
  const rest = (acts: Element, row: Element, key: string, fill: (into: Element) => void): void => {
    button(acts, '…', () => { more = more === key ? null : key; stale = true; }, 'btn--plain friends__more');
    if (more === key) fill(div('friends__rest', row));
  };
  const row = (p: Pick<WireKnown, 'name' | 'classId' | 'level'>, where: string, cls = ''): { el: HTMLElement; acts: HTMLElement } => {
    const el = div(`friend ${cls}`, list);
    el.dataset.name = p.name;
    // As on every portrait: the class, and the level below it.
    const art = div('friend__art', el);
    art.title = whatOf(p);
    div(`friend__class ${iconClass('cl', p.classId)}`, art);
    div('friend__level', art, String(shownLevel(p.level)));
    const text = div('friend__text', el), top = div('friend__top', text);
    div('friend__name', top, p.name);
    div('friend__what', top, CLASSES[p.classId].name.toLowerCase());
    div('friend__at', text, where);
    return { el, acts: div('friend__acts', el) };
  };
  const head = (text: string): HTMLElement => div('friends__h', list, text);
  const none = (text: string): void => { div('friends__none', list, text); };

  const friendRow = (f: WireFriend, since: number): void => {
    const { el, acts } = row(f, f.at ?? ago(f.gone === null ? null : f.gone + since), f.at ? 'is-on' : 'is-off');
    if (f.at) talk(acts, f.name);
    rest(acts, el, f.who, (into) => { button(into, 'Take off the list', () => act({ k: 'remove', who: f.who })); button(into, 'Block', () => act({ k: 'block', who: f.who }), 'btn--bad'); });
  };
  const drawFriends = (): void => {
    const f = state.friends;
    if (!f) return none('One moment…');
    if (!f.kept) return none('Nothing is kept in this world, and friends are not either. You can still see who is here, and whisper to them.');
    if (f.asks.length > 0) {
      head(f.asks.length === 1 ? 'Would like to be your friend' : 'Would like to be your friends');
      for (const a of f.asks) {
        const { el, acts } = row(a, 'Has asked you', 'is-asking');
        button(acts, 'Accept', () => act({ k: 'accept', who: a.who }), ''); button(acts, 'Refuse', () => act({ k: 'refuse', who: a.who }));
        rest(acts, el, a.who, (into) => button(into, 'Block', () => act({ k: 'block', who: a.who }), 'btn--bad'));
      }
      if (f.friends.length > 0) head('Your friends');
    }
    for (const x of inOrder(f.friends)) friendRow(x, (performance.now() - f.at) / 1000);
    if (f.friends.length === 0 && f.asks.length === 0) none('Nobody yet. Ask somebody by the name of a character, or look who is in the world now.');
    if (f.asked.length > 0) {
      head('You have asked');
      for (const a of f.asked) button(row(a, 'No answer yet', 'is-off').acts, 'Take back', () => act({ k: 'withdraw', who: a.who }));
    }
    if (f.blocked.length > 0) {
      button(head(''), `${blockedOpen ? 'Hide' : 'Show'} whom you have blocked (${f.blocked.length})`, () => { blockedOpen = !blockedOpen; stale = true; }, 'btn--plain friends__fold');
      if (blockedOpen) for (const b of f.blocked) button(row(b, 'Cannot reach you, and does not know', 'is-off').acts, 'Unblock', () => act({ k: 'unblock', who: b.who }));
    }
  };
  const personRow = (p: WirePerson): void => {
    const { el, acts } = row(p, p.at, p.is === 'blocked' ? 'is-off' : 'is-on');
    if (p.is === 'blocked') { div('friend__is', acts, 'Blocked'); return; }
    if (p.is === 'friend' || p.is === 'asked') div('friend__is', acts, p.is === 'friend' ? 'Friend' : 'Asked');
    else if (state.friends?.kept) button(acts, p.is === 'asks' ? 'Accept' : 'Befriend', () => act({ k: 'ask', name: p.name }), '');
    talk(acts, p.name);
    if (state.friends?.kept) rest(acts, el, p.name, (into) => button(into, 'Block', () => act({ k: 'block', name: p.name }), 'btn--bad'));
  };
  const drawWorld = (): void => {
    const all = state.around;
    if (!all) return none('One moment…');
    if (all.length === 0) return none('Nobody else is here at the moment, or nobody who wants to be seen.');
    head(all.length === 1 ? 'One other is playing' : `${all.length} others are playing`);
    for (const p of all) personRow(p);
  };
  const draw = (now: number): void => {
    stale = false; drawnAt = now;
    const f = state.friends, top = list.scrollTop;
    mine.name(onOf(f?.friends ?? [])); mine.on(tab === 'friends'); world.on(tab === 'world');
    form.hidden = tab !== 'friends' || f?.kept === false;
    foot.hidden = tab !== 'world';
    listed.checked = f?.listed ?? true;
    list.replaceChildren();
    if (tab === 'friends') drawFriends(); else drawWorld();
    list.scrollTop = top;
  };

  ui.on('local:friends', () => {
    const f = state.friends!, news = newAsks(seen, f.asks, ui.key('friends'));
    seen.clear();
    for (const a of f.asks) seen.add(a.who);
    if (news) chat.line(news, 'system');
    // A new connection knows nothing of my open window.
    if (lost && win.open) intents.friend({ k: 'look', at: tab });
    lost = false; stale = true;
  });
  ui.on('local:around', () => { stale = true; });
  ui.on('local:party', () => { stale = true; });
  ui.on('local:friendWord', ({ ok, text }) => {
    // Where it was asked, there it is answered.
    if (win.open && performance.now() - askedAt < ANSWER_MS) { say(text, ok); askedAt = -Infinity; } else chat.line(text, 'system');
  });
  return {
    update(_dt, now) {
      if (state.friends === null) lost = true;
      if (!win.open || (!stale && now - drawnAt < AGAIN_MS)) return;
      // Not under somebody's finger: a button that is exchanged while it is pressed is never clicked.
      if (list.querySelector(':active')) return;
      draw(now);
    },
  };
}
