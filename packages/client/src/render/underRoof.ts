import { onFloor, type Room, type Structure } from '@frontier/shared';

/** From the floor to where the wall has ended on the other side; and as high as a door is. */
const WALL_M = 0.55, DOOR_M = 2.35;

/**
 * How high the camera may go round a room one is in: under its ceiling over the floor, under the lintel in the doorway, and as high as
 * it likes beyond, out in the street. The walls themselves it knows from what one bumps into.
 */
export const roofOfHome = (s: Structure, room: Room, y: number, scale = 1) => (x: number, z: number): number =>
  onFloor(s, room, x, z, 0.1) ? y + room.top * scale : onFloor(s, room, x, z, WALL_M * scale) ? y + Math.min(room.top, DOOR_M) * scale : Infinity;
