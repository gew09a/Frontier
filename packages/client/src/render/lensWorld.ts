import { onSheet, sheetOf, trueX, type Collider, type CollisionWorld } from '@frontier/shared';

/**
 * The world as the camera has to know it where one floor lies over another (shared/dungeons/ground.ts). To the lens everything lies in its
 * true place: under it is the highest floor that carries somebody who stands as high as I do, my bridge as far as that goes and whatever
 * lies below beside it, and over it the floor above my head, through which it does not go. Whoever asks for a place on a floor's own sheet
 * (env/dungeon/world/lens.ts) gets what the game has there.
 */
export interface LensWorld extends CollisionWorld { /** Height of the lowest floor over me at this place, or Infinity. */ over?(x: number, z: number): number }

/** Whatever lies less than this over my feet is no roof but the next step of a stair. */
const HEAD_M = 1.9;
export function lensWorld(world: CollisionWorld | null, feet: () => { x: number; y: number }): LensWorld | null {
  const f = world?.floors; if (!world || !f) return world;
  const placed = new WeakMap<Collider, Collider>();
  /** The same thing in its true place. */
  const there = (c: Collider): Collider => { if (sheetOf(c.x) === 0) return c; let q = placed.get(c); if (!q) placed.set(c, q = { ...c, x: trueX(c.x) }); return q; };
  return {
    ...world, floors: undefined,
    height: (x, z) => world.height(sheetOf(x) === 0 ? x + f.shift(x, z, feet().y) : x, z),
    over(x, z) { const { y } = feet(), bits = f.near(x, z); let low = Infinity; for (let k = 0; k < f.sheets.length; k++) if (bits & (1 << k)) { const h = f.height(k, x, z); if (h > y + HEAD_M && h < low) low = h; } return low; },
    // What stands on my floor, and on the ground whatever is as high as I am.
    query(x, z, r) {
      if (sheetOf(x) !== 0) return world.query(x, z, r);
      const { x: mine, y } = feet(), sheet = sheetOf(mine), out: Collider[] = [];
      for (const c of world.query(x, z, r)) if (sheet === 0 || (c.y ?? -Infinity) + c.h > y) out.push(c);
      if (sheet !== 0) for (const c of world.query(onSheet(x, sheet), z, r)) out.push(there(c));
      return out;
    },
  };
}
