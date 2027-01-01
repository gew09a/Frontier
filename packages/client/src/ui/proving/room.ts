import { ROOMS_MOST, ROOM_HOLDS, ROOM_NAME, sameRoom } from '@frontier/shared/proving';
import { roomLink, roomWords } from '../../game/roomChoice.ts';
import { div, h, keepFocusOut, textOf } from '../dom.ts';
import type { Ui } from '../ui.ts';

/** At the top of the window of the Proving Ground: where I am, who decides there, and the way into another room. */
export function createRoomPart(ui: Ui, into: Element): { write(): void } {
  const { state, intents } = ui.g, el = div('pv__room', into), row = div('pv__roomrow', el);
  const name = textOf(div('pv__roomname', row)), who = textOf(div('pv__sub', row));
  const copy = h('button', 'btn btn--plain', row, { type: 'button', text: 'Copy link' }), other = h('button', 'btn btn--plain', row, { type: 'button', text: 'Other rooms', 'aria-expanded': 'false' });
  const more = div('pv__rooms', el), list = div('pv__roomlist', more), form = h('form', 'pv__newroom', more);
  const box = h('input', 'pv__pick', form, { type: 'text', maxlength: ROOM_NAME.most, minlength: ROOM_NAME.least, required: '', placeholder: 'Name of a new room', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Name of a new room' }); h('button', 'btn btn--plain', form, { type: 'submit', text: 'Open it' });
  const link = h('input', 'pv__pick', el, { type: 'text', readonly: '', 'aria-label': 'Link to this room' });
  more.hidden = link.hidden = true;
  for (const b of [copy, other]) keepFocusOut(b);
  const go = (room: string): void => { intents.proving({ t: 'proving', do: 'room', room }); open(false); };
  const open = (on: boolean): void => { more.hidden = !on; other.setAttribute('aria-expanded', String(on)); };
  other.addEventListener('click', () => open(more.hidden === true));
  form.addEventListener('submit', (e) => { e.preventDefault(); go(box.value); box.value = ''; box.blur(); });
  copy.addEventListener('click', () => {
    const address = roomLink(location.href, state.proving?.s.room ?? '');
    const byHand = (): void => { link.value = address; link.hidden = false; link.focus(); link.select(); };
    // Over a plain address in the house a browser lets no page write there: then he copies it himself.
    if (!navigator.clipboard) { byHand(); return; }
    navigator.clipboard.writeText(address).then(() => ui.g.bus.emit({ e: 'local:notice', text: 'Copied. Whoever opens this link comes into this room.', kind: 'info' }), byHand);
  });

  let drawn = '';
  const write = (): void => {
    const s = state.proving?.s; if (!s) return;
    const host = s.people.find((p) => p.id === s.host), rooms = state.rooms.filter((r) => !sameRoom(r.name, s.room)), key = JSON.stringify([rooms, s.room]);
    name(s.room === '' ? 'Proving Ground' : `Room: ${s.room}`); who(s.host === state.me?.id ? 'You decide what is fought here' : `${host?.name ?? 'Somebody else'} decides what is fought here`);
    if (!link.hidden) link.value = roomLink(location.href, s.room);
    if (key === drawn) return;
    drawn = key; form.hidden = state.rooms.length >= ROOMS_MOST;
    list.replaceChildren(...rooms.map((r) => { const b = h('button', 'pv__opt', undefined, { type: 'button' }); div('pv__name', b, r.name); div('pv__sub', b, roomWords(r)); b.disabled = r.people >= ROOM_HOLDS; keepFocusOut(b); b.addEventListener('click', () => go(r.name)); return b; }));
    if (rooms.length === 0) div('pv__note', list, 'There is no other room yet.');
  };
  ui.on('local:proving', write);
  return { write };
}
