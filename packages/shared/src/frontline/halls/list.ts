import type { HallDef, HallZone } from './types.ts';

/** Every hall there is. A further one is an entry here, what it is inside (pieces.ts), and a level piece of ground for its door. */
export const HALLS: readonly HallDef[] = [
  {
    id: 'tally', name: 'The Tally House', blurb: ['Every sack they eat goes over a scale in there first. Whoever empties it need not fight so many fat men.', 'We broke their scales. Now somebody is working in there again, at night, and he is not paid by anybody.'],
    near: 'shore.2', gift: 'feeds', serves: ['shore.3', 'shore.4', 'shore.5'], at: { x: -568, z: 303, yaw: -0.23 }, front: 'sunken_mill', lives: ['hall_tally', 'hall_tally_after'], face: ['front:ondreg', 'front:shift_master'],
  },
];
const byZone = new Map<string, HallDef>(HALLS.flatMap((h) => h.lives.map((z) => [z, h] as const))), byId = new Map(HALLS.map((h) => [h.id, h]));
/** Whose inside this zone is. */
export const hallOf = (zone: string): HallDef | undefined => byZone.get(zone);
export const hallById = (id: string): HallDef | undefined => byId.get(id);
export const isHallZone = (zone: string): zone is HallZone => byZone.has(zone);
