import { mulberry32, type ZoneDef } from '@frontier/shared';
import { FIELD, PIT, ROOMS_MOST, ROOM_HOLDS, ROOM_RULE, freeRoomName, properRoomName, sameRoom, type RoomLine } from '@frontier/shared/proving';
import type { World } from '../../sim/world.ts';
import { createZone, type Zone } from '../../sim/zone.ts';
import { openProving, type Proving } from './mode.ts';

/**
 * Several groups at the same time, each in a room of its own: a copy of the pit and one of the field, with a match at each of them. A room is there
 * as long as somebody is in it. All that is known of it is here and at its two grounds, so with the last of them it is gone as a whole.
 */
export interface Room {
  readonly name: string;
  readonly pit: Zone; readonly field: Zone;
  /** Everybody in it, in the order in which they came. The first decides what is played. */
  readonly came: number[];
}
export type Opened = { readonly ok: true; /** Where the others are. */ readonly ground: Zone } | { readonly ok: false; readonly why: string };
export interface Rooms {
  /** Into the room of this name, or a new one if there is none. Null: wherever there is a place. Whoever asks has to be put into it at once. */
  open(name: string | null): Opened;
  /** After every tick: rooms without anybody go, and everybody hears what has changed. */
  tend(): void;
  readonly list: readonly RoomLine[];
}

/** Who is where is told that often, in ticks: nobody waits for it. */
const TELL_EVERY = 10;
const groundOf = (r: Room): Zone & { proving: Proving } => (r.field.proving!.lively ? r.field : r.pit) as Zone & { proving: Proving };

export function openRooms(world: World): Rooms {
  const rooms: Room[] = [];
  let made = 0, list: RoomLine[] = [], told = '[]', tellAll = false;

  const make = (name: string): Room => {
    const n = ++made, came: number[] = [];
    const ground = (def: ZoneDef, k: number): Zone => { const key = `${def.id}#${n}`, z = createZone(def, mulberry32((world.seed + n * 104729 + k) >>> 0), world.startZone.nextId, world.now, key); world.zones.set(key, z); openProving(world, z, { name, came }); return z; };
    const room: Room = { name, came, pit: ground(PIT, 0), field: ground(FIELD, 1) };
    rooms.push(room);
    return room;
  };
  const close = (r: Room): void => { rooms.splice(rooms.indexOf(r), 1); for (const z of [r.pit, r.field]) world.zones.delete(z.key); };
  const lines = (): RoomLine[] => rooms.filter((r) => r.came.length > 0).map((r) => { const { mode, phase } = groundOf(r).proving.state; return { name: r.name, mode, phase, people: r.came.length }; });

  return {
    open(wanted) {
      // Somebody new has to hear what there is, and he is in there only after this.
      tellAll = true;
      if (wanted === null) {
        const room = rooms.find((r) => r.came.length < ROOM_HOLDS) ?? (rooms.length < ROOMS_MOST ? make(freeRoomName(rooms.map((r) => r.name))) : null);
        return room ? { ok: true, ground: groundOf(room) } : { ok: false, why: 'Every room is full. Try again in a few minutes.' };
      }
      const name = properRoomName(wanted);
      if (name === null) return { ok: false, why: ROOM_RULE };
      const there = rooms.find((r) => sameRoom(r.name, name));
      if (there) return there.came.length < ROOM_HOLDS ? { ok: true, ground: groundOf(there) } : { ok: false, why: `"${there.name}" is full. Choose another room.` };
      if (rooms.length >= ROOMS_MOST) return { ok: false, why: `There are ${ROOMS_MOST} rooms already, and no more can be opened. Choose one of them.` };
      return { ok: true, ground: groundOf(make(name)) };
    },
    tend() {
      for (const r of [...rooms]) if (r.came.length === 0) close(r);
      if (!tellAll && world.tick % TELL_EVERY !== 0) return;
      list = lines(); const now = JSON.stringify(list);
      if (!tellAll && now === told) return;
      told = now; tellAll = false;
      for (const r of rooms) for (const p of groundOf(r).proving.humans) p.outbox.push({ t: 'provingRooms', rooms: list });
    },
    get list() { return lines(); },
  };
}
