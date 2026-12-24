import { BRIARVALE, collisionForZone, type CollisionWorld } from '@frontier/shared';

let vale: CollisionWorld | null = null;
/** What one bumps into in Briarvale, and what stands in the way of one's eyes. Nothing there ever changes, so one is enough for everybody who asks. */
export const valeCollision = (): CollisionWorld => (vale ??= collisionForZone(BRIARVALE));
