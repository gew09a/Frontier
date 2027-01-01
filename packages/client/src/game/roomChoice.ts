import { ROOMS_MOST, ROOM_HOLDS, ROOM_NAME, ROOM_RULE, freeRoomName, modeOf, properRoomName, sameRoom, type RoomLine } from '@frontier/shared/proving';
import { div, h } from '../ui/dom.ts';
import { apiPath } from './worlds.ts';
import './roomChoice.css';

/** In one line, for whoever is not in it. */
export const roomWords = (r: RoomLine): string => `${modeOf(r.mode).name}, ${r.people === 1 ? '1 person' : `${r.people} people`}${r.people >= ROOM_HOLDS ? ', full' : r.phase === 'waiting' || r.phase === 'over' ? '' : ', fighting now'}`;
/** The address that leads straight into it. Nothing else of ours goes along. */
export function roomLink(here: string, room: string): string { const old = new URL(here), url = new URL(old.pathname, old), world = old.searchParams.get('world'); if (world) url.searchParams.set('world', world); url.searchParams.set('room', room); return url.href; }

export interface RoomChoice { /** The name of the room he wants, or why that cannot be. */ read(): { room: string } | { why: string }; dispose(): void }
const AGAIN_MS = 3000;
const NEW = '';

/** At the door of the Proving Ground: one of the rooms there are, or a new one. Asked again all the time, for while somebody types his name his friends open theirs. */
export function createRoomChoice(parent: Element, before: Element, wanted: string | null): RoomChoice {
  const el = h('fieldset', 'rooms'), list = (h('legend', '', el, { text: 'Choose a room' }), div('rooms__list', el));
  parent.insertBefore(el, before);
  const own = h('label', 'rooms__one', el), pickNew = h('input', '', own, { type: 'radio', name: 'room' }), box = (h('span', 'rooms__name', own, { text: 'Open a new one' }), h('input', 'rooms__new', own, { type: 'text', maxlength: ROOM_NAME.most, placeholder: 'Its name, if you like', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Name of the new room' }));
  let rooms: readonly RoomLine[] = [], on = wanted === null ? null : properRoomName(wanted), chosen = on !== null, drawn = '';
  if (on !== null) box.value = on;

  const draw = (): void => {
    // Nobody has chosen yet: to where somebody is already.
    if (!chosen) on = rooms.find((r) => r.people < ROOM_HOLDS)?.name ?? NEW;
    const at = rooms.find((r) => on !== null && on !== NEW && sameRoom(r.name, on)), key = JSON.stringify([rooms, at?.name]);
    own.hidden = rooms.length >= ROOMS_MOST; pickNew.checked = !at;
    if (key === drawn) return;
    drawn = key;
    list.replaceChildren(...rooms.map((r) => {
      const row = h('label', 'rooms__one'), b = h('input', '', row, { type: 'radio', name: 'room' }); h('span', 'rooms__name', row, { text: r.name }); h('span', 'rooms__line', row, { text: roomWords(r) });
      b.checked = r === at; b.addEventListener('change', () => { on = r.name; chosen = true; draw(); });
      return row;
    }));
  };
  const asNew = (): void => { on = NEW; chosen = true; draw(); };
  pickNew.addEventListener('change', asNew); box.addEventListener('focus', asNew);

  let timer: ReturnType<typeof setTimeout> | undefined, gone = false;
  const ask = async (): Promise<void> => {
    try { const r = await fetch(apiPath('/api/rooms'), { cache: 'no-store', signal: AbortSignal.timeout(8000) }); if (r.ok && !gone) { rooms = ((await r.json()) as { rooms: RoomLine[] }).rooms; draw(); } } catch { /* asked again in a moment */ }
    if (!gone) timer = setTimeout(() => void ask(), AGAIN_MS);
  };
  draw(); void ask();
  return {
    read() {
      const at = rooms.find((r) => on !== null && on !== NEW && sameRoom(r.name, on));
      if (at) return { room: at.name };
      if (box.value.trim() === '') return { room: freeRoomName(rooms.map((r) => r.name)) };
      const room = properRoomName(box.value);
      return room === null ? { why: ROOM_RULE } : { room };
    },
    dispose() { gone = true; clearTimeout(timer); },
  };
}
