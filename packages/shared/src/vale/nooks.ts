import { hypot } from '../exact.ts';
import type { StructureKind } from '../frontier/layout.ts';
import type { Goods } from '../data/goods.ts';
import { valeDecks } from './decks.ts';
import { VALE_STRUCTURES } from './layout.ts';
import { onFloor, roomOf } from './rooms.ts';
import { GALLERY } from './terrain.ts';

/**
 * Ways in and ways up: rooms, towers, a hollow in a tree. Whoever finds one of them for the first time gets a line,
 * and a little for having looked. Every sort counts once, not every cottage.
 */
export interface Nook {
  /** Never changes: saves hang on it (with the finds, server world/vale/nooks.ts). */
  readonly id: string;
  readonly title: string; readonly line: string; readonly xp: number;
  readonly coins?: number; readonly goods?: Goods;
  /** Inside one of these. */
  readonly kinds?: readonly StructureKind[];
  /** At least so many metres up, on the stairs or the roof of one of these. */
  readonly up?: number;
  readonly at?: { readonly x: number; readonly z: number; readonly r: number };
}
const HOUSES: readonly StructureKind[] = ['cottage', 'townhouse', 'fine_house', 'longhouse'];
export const NOOKS: readonly Nook[] = [
  { id: 'find:nook_house', title: 'Somebody\'s Kitchen', line: 'Nobody home. The kettle is still warm', xp: 25, goods: { bread: 1 }, kinds: HOUSES },
  { id: 'find:nook_inn', title: 'The Taproom', line: 'Boots off, it says on the beam. Nobody has', xp: 25, goods: { stew: 1 }, kinds: ['inn'] },
  { id: 'find:nook_guild', title: 'The Guildhall', line: 'Eleven chairs. Four have been sat in lately', xp: 25, coins: 6, kinds: ['guildhall'] },
  { id: 'find:nook_tower', title: 'The Third Shelf', line: 'One of the jars waves', xp: 45, goods: { potion: 1 }, kinds: ['mage_tower'], up: 8 },
  { id: 'find:nook_stable', title: 'Behind the Horses', line: 'They look at you as if you had promised them an apple', xp: 25, kinds: ['stables'] },
  { id: 'find:nook_barn', title: 'The Hayloft Side', line: 'Something small moves over to make room', xp: 30, kinds: ['barn'] },
  { id: 'find:nook_mill', title: 'Inside the Mill', line: 'Everything in here is white, and now so are you', xp: 30, goods: { bread: 2 }, kinds: ['windmill'] },
  { id: 'find:nook_lodge', title: 'A Lodge in the Wood', line: 'Somebody has carved a wolf here, and beside it a better one', xp: 35, coins: 10, kinds: ['lodge'] },
  { id: 'find:nook_oak', title: 'The Hollow in the Oak', line: 'People leave things here. You take one and leave one', xp: 60, coins: 25, goods: { might: 1 }, kinds: ['oak_stair'], up: 6.5 },
  { id: 'find:nook_chapel', title: 'A Chapel', line: 'The candle is new. Nobody will say whose it is', xp: 30, kinds: ['chapel'] },
  { id: 'find:nook_boathouse', title: 'The Boat House', line: 'Nine pegs, seven oilskins', xp: 30, goods: { trout: 1 }, kinds: ['harbour_house'] },
  { id: 'find:nook_frame', title: 'A Door Without a House', line: 'It still closes', xp: 35, coins: 8, kinds: ['burnt_frame'] },
  { id: 'find:nook_watch', title: 'Top of the Watch Stair', line: 'One can see Larkwell from here. That is what it was built for', xp: 60, goods: { stew: 1 }, kinds: ['stair_tower'], up: 7.4 },
  { id: 'find:nook_red', title: 'The Captain\'s View', line: 'He had a chair carried up. It faces his own gate', xp: 80, coins: 40, kinds: ['broken_tower'], up: 6.5 },
  { id: 'find:nook_mine', title: 'Where They Counted', line: 'Strokes on the wall, nine to a row. The last row stops at four', xp: 60, coins: 20, at: { x: GALLERY.chamber.x, z: GALLERY.chamber.z, r: 5 } },
  { id: 'find:nook_crypt', title: 'An Open Door', line: 'The lid lies on the floor. It was lifted from inside', xp: 70, coins: 30, kinds: ['crypt'] },
  { id: 'find:nook_hall', title: 'The Hall of Thornkeep', line: 'Laid for two hundred. Nobody has cleared away', xp: 90, coins: 40, goods: { potion: 1 }, kinds: ['keep'] },
];

type Way = { x: number; z: number; r: number; nook: Nook; inside(x: number, z: number): boolean };
let ways: Way[] | null = null;
const all = (): readonly Way[] => (ways ??= NOOKS.flatMap((nook): Way[] => {
  if (nook.at) { const { x, z, r } = nook.at; return [{ x, z, r, nook, inside: (a, b) => hypot(a - x, b - z) < r }]; }
  return VALE_STRUCTURES.filter((s) => nook.kinds!.includes(s.kind)).flatMap((s): Way[] => {
    if (nook.up !== undefined) { const d = valeDecks().find((o) => o.x === s.x && o.z === s.z); return d ? [{ x: s.x, z: s.z, r: d.reach + 1, nook, inside: (x, z) => (d.over(x, z) ?? 0) >= nook.up! }] : []; }
    const room = roomOf(s);
    // Well inside: on the threshold one has seen nothing yet.
    return room ? [{ x: s.x, z: s.z, r: 16, nook, inside: (x, z) => onFloor(s, room, x, z, -0.45) }] : [];
  });
}));
/** The way in or up that somebody has found who stands here. Where there are boards one stands on them (valeHeight), so a point says how high it is. */
export function nookAt(x: number, z: number): Nook | null {
  for (const w of all()) if (Math.abs(x - w.x) < w.r && Math.abs(z - w.z) < w.r && w.inside(x, z)) return w.nook;
  return null;
}
/** For tests and for whoever wants to look at them: where each sort can be found, and how far round to look. */
export const nookSpots = (): readonly { id: string; x: number; z: number; r: number }[] => all().map((w) => ({ id: w.nook.id, x: w.x, z: w.z, r: w.r }));
