import { MODES, type ModeId } from './modes.ts';
import type { Phase } from './match.ts';

/** Several groups play at the same time, each in a room with a pit and a field of its own. */
export const ROOMS_MOST = 8;
/** The largest group there is, and some who watch. */
export const ROOM_HOLDS = Math.max(...MODES.map((m) => m.people)) + 5;
export const ROOM_NAME = { least: 2, most: 20 } as const;
export const ROOM_RULE = `A room's name has ${ROOM_NAME.least} to ${ROOM_NAME.most} letters, digits or spaces.`;

/** What everybody is told of a room he is not in. */
export interface RoomLine { readonly name: string; readonly mode: ModeId; readonly phase: Phase; /** People, not bots. */ readonly people: number }

/** As it will be shown, or null where nobody could read or type it. It comes out of an address as well, so it may be anything. */
export function properRoomName(text: string): string | null {
  const name = text.normalize('NFKC').replace(/\s+/g, ' ').trim();
  return name.length >= ROOM_NAME.least && name.length <= ROOM_NAME.most && /^[\p{L}\p{N}][\p{L}\p{N}' -]*$/u.test(name) ? name : null;
}
/** Friends tell each other a name, and nobody says how it is written. */
export const sameRoom = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();
/** The first of "Room 1", "Room 2" and so on that nobody has. */
export function freeRoomName(taken: readonly string[]): string {
  for (let n = 1; ; n++) { const name = `Room ${n}`; if (!taken.some((t) => sameRoom(t, name))) return name; }
}
