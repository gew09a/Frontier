import { galleryDistance, within, type CollisionWorld, type Room, type Structure } from '@frontier/shared';
import type { Closed } from '../../contracts.ts';
import { SOLID_INSIDE, touches, type Gap } from '../closed.ts';

/**
 * What the camera has to know about rooms, mines and halls: where there is air. Each of these answers for one place how low and how
 * high a lens of a certain thickness may be there.
 */
const no = (out: Gap): void => { out.lo = 1; out.hi = 0; };
/** Behind the wall of a room and in front of the door: how thick walls are, how high a door is, and how much further apart a wall may stand than the floor says. */
const WALL_M = 0.6, DOOR_M = 2.4, SPARE_M = 0.05;
/** As high as anybody wants to look down into the street from. */
const SKY_M = 60;
/** No roof on it: the open sky, and its walls make way as they do from outside. */
const ROOFLESS_M = 20;

/** The highest floor under a lens: a gallery, a stair and a step have sides. */
const floorUnder = (world: CollisionWorld, x: number, z: number, thick: number): number => Math.max(world.height(x, z), world.height(x + thick, z), world.height(x - thick, z), world.height(x, z + thick), world.height(x, z - thick));

/** A room in a house: inside its four walls, through the door, and out in the street before it. Furniture makes way (seeThrough.ts). Null for ruins. */
export function closedHome(s: Structure, room: Room, y: number, scale = 1): Closed | null {
  if (room.top > ROOFLESS_M && s.kind !== 'keep') return null;
  const [door, wide] = room.door, sill = Math.max(...room.floor.filter(([x0, x1]) => door > x0 - 0.2 && door < x1 + 0.2).map((f) => f[3]), room.floor[0]![3]), lintel = wide > 2.6 ? room.top - 0.3 : Math.min(room.top, DOOR_M);
  const on = (u: number, v: number): boolean => { for (const f of room.floor) if (u > f[0] - SPARE_M && u < f[1] + SPARE_M && v > f[2] - SPARE_M && v < f[3] + SPARE_M) return true; return false; };
  return {
    home: { s, room, y, scale },
    air(world, x, z, thick, out) {
      const [u, v] = within(s, x, z), t = thick / scale, corner = t * 0.7;
      out.lo = floorUnder(world, x, z, thick) + thick;
      if (on(u - t, v) && on(u + t, v) && on(u, v - t) && on(u, v + t) && on(u - corner, v - corner) && on(u + corner, v - corner) && on(u - corner, v + corner) && on(u + corner, v + corner)) { out.hi = y + room.top * scale - thick; return; }
      const through = Math.abs(u - door) < wide / 2 - t;
      if (v > sill + WALL_M + t) out.hi = y + SKY_M; else if (through && v > sill - t - SPARE_M * 2) out.hi = y + lintel * scale - thick; else no(out);
    },
  };
}

/** The first gallery of the Candlepit: a passage and a chamber in the rock, open towards the pit. */
const GALLERY_HIGH = 4.5, GALLERY_MOUTH = -259;
export const CANDLEPIT: Closed = {
  air(world, x, z, thick, out) {
    out.lo = floorUnder(world, x, z, thick) + thick;
    if (galleryDistance(x, z) < -thick - 0.1) out.hi = out.lo + GALLERY_HIGH - 2 * thick; else if (x > GALLERY_MOUTH + thick) out.hi = out.lo + SKY_M; else no(out);
  },
};

/** A building as docs/party.md makes them: roofs over its rooms, walls and shut doors as one bumps into them. */
export const closedHall = (ceiling: (x: number, z: number) => number): Closed => ({
  air(world, x, z, thick, out) {
    let lo = -Infinity, hi = Infinity;
    for (let i = 0; i < (thick > 0.01 ? 9 : 1); i++) {
      const d = i === 0 ? 0 : i < 5 ? thick : thick * 0.7, px = x + (i === 1 || i === 5 || i === 6 ? d : i === 2 || i === 7 || i === 8 ? -d : 0), pz = z + (i === 3 || i === 5 || i === 7 ? d : i === 4 || i === 6 || i === 8 ? -d : 0);
      lo = Math.max(lo, world.height(px, pz)); hi = Math.min(hi, ceiling(px, pz));
    }
    if (hi > lo && inWall(world, x, z, thick)) no(out); else { out.lo = lo + thick; out.hi = hi - thick; }
  },
});
function inWall(world: CollisionWorld, x: number, z: number, thick: number): boolean {
  for (const c of world.query(x, z, thick)) if (c.tag !== undefined && SOLID_INSIDE.test(c.tag) && touches(c, x, z, thick)) return true;
  return false;
}
