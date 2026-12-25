import { cos, sin } from '../exact.ts';
import type { StructureKind } from '../frontier/layout.ts';
import { roomColliders, roomOf, type Room } from '../vale/rooms.ts';
import type { Collider } from '../world.ts';
import type { CultureId } from './cultures.ts';
import { deckOf, type Deck } from './decks.ts';
import type { Placed } from './layer.ts';

/**
 * Houses of a settlement one can go into. The rooms are the ones of every other town (vale/rooms.ts). Left shut is what a
 * country builds after a plan of its own, with the door somewhere else: the clay houses of the desert, the round tents of
 * the steppe, and what a metropolis puts up in white and gold.
 */
const KINDS: ReadonlySet<StructureKind> = new Set<StructureKind>(['cottage', 'longhouse', 'inn', 'chapel', 'townhouse', 'fine_house', 'smithy', 'store', 'armory', 'guildhall', 'storehouse', 'warehouse', 'stables', 'watch_house', 'harbour_house']);
export const opensHere = (kind: StructureKind, culture: CultureId, stage: number): boolean => KINDS.has(kind) && culture !== 'desert' && !(culture === 'steppe' && kind === 'cottage') && !(stage >= 7 && culture === 'vale' && (kind === 'guildhall' || kind === 'chapel'));
/** What is behind its door, or null for one that stays shut. */
export const roomBehind = (s: Placed): Room | null => (s.open ? roomOf(s) : null);

/** The boards lie this much over the origin of the model; the steps before the door fall like those that are drawn (kit/city/bits.ts). */
export const BOARDS = 0.06;
const FALL = 0.19 / 0.3, STEPS_LONG = 3.3, STEP_HALF = 0.95, SILL = 0.15;
export const wallsOf = (s: Placed, r: Room): Collider[] => roomColliders(s, r);
/** Floor, threshold, and the way down to the street. */
export function floorsOf(s: Placed, r: Room, front: number): Deck[] {
  const c = cos(s.yaw), n = sin(s.yaw), y = s.y + BOARDS, slab = (u: number, v: number, hu: number, hv: number, h: number, tilt: number): Deck => deckOf(s.x + u * c + v * n, s.z - u * n + v * c, hu, hv, s.yaw, h, tilt), [door, w] = r.door;
  return [
    ...r.floor.map(([x0, x1, z0, z1]) => slab((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2 + 0.25, (z1 - z0) / 2 + 0.25, y, 0)),
    slab(door, (front + SILL) / 2, w / 2 + 0.1, (front + SILL) / 2, y, 0),
    slab(door, front + SILL + STEPS_LONG / 2, STEP_HALF, STEPS_LONG / 2, y - (FALL * STEPS_LONG) / 2, -FALL),
  ];
}
