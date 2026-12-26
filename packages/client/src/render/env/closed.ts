import { galleryDistance, onFloor, quarryDistance, type CollisionWorld, type Room, type Structure } from '@frontier/shared';
import type { Closed } from '../../contracts.ts';
import { SOLID_INSIDE, touches, type Gap } from '../closed.ts';
import type { Band } from './dungeon/walls.ts';

/** Squares in which half pillars are looked up. */
const BAND_M = 4;
/** What the camera has to know about rooms, mines and halls: where there is air, or where the ceiling hangs. */
const no = (out: Gap): void => { out.lo = 1; out.hi = 0; };
/** As high as anybody wants to look down into the pit from. */
const SKY_M = 60;

/** The highest floor under a lens: a gallery, a stair and a step have sides. */
const floorUnder = (world: CollisionWorld, x: number, z: number, thick: number): number => Math.max(world.height(x, z), world.height(x + thick, z), world.height(x - thick, z), world.height(x, z + thick), world.height(x, z - thick));

/**
 * A room in a house. With one's back to the wall of a cottage there is no place in it from which one would see more than one's own helmet, and
 * its walls can go: so the lens may stand outside and look in, as through the open side of a doll's house. In a larger room it stays inside by itself.
 */
export const closedHome = (s: Structure, room: Room, y: number, scale = 1): Closed => ({ ceiling: (x, z) => (onFloor(s, room, x, z, 0.1) ? y + room.top * scale : -Infinity) });

/** The first gallery of the Candlepit: a passage and a chamber in the rock, open towards the pit. */
const GALLERY_HIGH = 4.5, GALLERY_MOUTH = -259;
export const CANDLEPIT: Closed = {
  air(world, x, z, thick, out) {
    out.lo = floorUnder(world, x, z, thick) + thick;
    // The roof hangs over the floor of the passage, not over the foot of the wall that begins to climb there.
    const roof = Math.min(world.height(x, z), world.height(x + thick, z), world.height(x - thick, z), world.height(x, z + thick), world.height(x, z - thick)) + GALLERY_HIGH - thick;
    // Before the mouth the roof ends in the air: half under it is under it. Further in, half in the rock is in the rock.
    const beside = galleryDistance(x, z) + 0.1, before = x > GALLERY_MOUTH + thick;
    if (beside < (before ? thick : -thick)) out.hi = roof; else if (before) out.hi = out.lo + SKY_M; else no(out);
  },
};

/** Is somebody down in the mine, who was (or was not) a moment ago? Whoever keeps to its wall still is. */
export const inMine = (was: boolean, x: number, z: number): boolean => galleryDistance(x, z) < (was ? 0.1 : -0.8) && x < (was ? -258 : -260);
/** The pit before it: its walls go up right behind whoever stands there. */
const PIT: Closed = { firm: true }, PIT_M = 6;
export const roundPit = (x: number, z: number): Closed | null => (quarryDistance(x, z) < PIT_M || galleryDistance(x, z) < PIT_M ? PIT : null);

/** A building as docs/party.md makes them: roofs over its rooms, walls and shut doors as one bumps into them. `inside`: is there floor? Where there is none is no room, however thin the wall before it. `bands`: half pillars that stand out of its walls. */
export const closedHall = (inside: (x: number, z: number) => boolean, ceiling: (x: number, z: number) => number, bands: readonly Band[] = []): Closed => {
  const near = new Map<number, Band[]>();
  for (const b of bands) for (let i = Math.floor((b.x - b.half - 1) / BAND_M); i <= Math.floor((b.x + b.half + 1) / BAND_M); i++) for (let j = Math.floor((b.z - b.half - 1) / BAND_M); j <= Math.floor((b.z + b.half + 1) / BAND_M); j++) { const k = i * 4096 + j, l = near.get(k); if (l) l.push(b); else near.set(k, [b]); }
  return { air(world, x, z, thick, out) {
    // The lens itself keeps clear of them, not all the room it likes to have.
    const keep = thick * 0.75, list = near.get(Math.floor(x / BAND_M) * 4096 + Math.floor(z / BAND_M));
    if (list) for (const b of list) { const dx = x - b.x, dz = z - b.z, d = dx * b.nx + dz * b.nz; if (d > -0.5 && d < b.deep + keep && Math.abs(dx * b.nz - dz * b.nx) < b.half + keep) { no(out); return; } }
    let lo = -Infinity, hi = Infinity;
    for (let i = 0; i < (thick > 0.01 ? 9 : 1); i++) {
      const d = i === 0 ? 0 : i < 5 ? thick : thick * 0.7, px = x + (i === 1 || i === 5 || i === 6 ? d : i === 2 || i === 7 || i === 8 ? -d : 0), pz = z + (i === 3 || i === 5 || i === 7 ? d : i === 4 || i === 6 || i === 8 ? -d : 0);
      if (!inside(px, pz)) { no(out); return; }
      lo = Math.max(lo, world.height(px, pz)); hi = Math.min(hi, ceiling(px, pz));
    }
    if (hi > lo && inWall(world, x, z, thick)) no(out); else { out.lo = lo + thick; out.hi = hi - thick; }
  } };
};
function inWall(world: CollisionWorld, x: number, z: number, thick: number): boolean {
  for (const c of world.query(x, z, thick)) if (c.tag !== undefined && SOLID_INSIDE.test(c.tag) && touches(c, x, z, thick)) return true;
  return false;
}
