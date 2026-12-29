import { LAID_DOORS } from '../laid.ts';
import type { HallDef, HallZone } from './types.ts';

/** Every hall there is. A further one is an entry here, what it is inside (pieces.ts), and a level piece of ground for its door (DOORS in scripts/worldgen/farshore.py). */
export const HALLS: readonly HallDef[] = [
  {
    id: 'tally', name: 'The Tally House', blurb: ['Every sack they eat goes over a scale in there first. Whoever empties it need not fight so many fat men.', 'We broke their scales. Now somebody is working in there again, at night, and he is not paid by anybody.'],
    near: 'shore.2', gift: 'feeds', serves: ['shore.3', 'shore.4', 'shore.5'], at: LAID_DOORS.tally, front: 'sunken_mill', lives: ['hall_tally', 'hall_tally_after'], face: ['front:ondreg', 'front:shift_master'],
  },
  {
    id: 'hammer', name: 'The Hammer House', blurb: ['Whatever one of them hits you with, it was made in there. It has never been quiet, not for an hour, and nor have we slept.', 'We put the fire out. Something in there has lit another one, and it gives no heat.'],
    near: 'shore.3', gift: 'arms', serves: ['shore.3', 'shore.6', 'shore.8'], at: LAID_DOORS.hammer, front: 'deserters_keep', lives: ['hall_hammer', 'hall_hammer_after'], face: ['front:hobrek', 'front:burnt_heap'],
  },
  {
    id: 'lamp', name: 'The Lamp House', blurb: ['There is a light up there, and as long as it burns one has to hit them twice.', 'It was a mistake to think that the light was the bad part of it.'],
    near: 'shore.7', gift: 'mends', serves: ['shore.7', 'shore.6', 'shore.8'], at: LAID_DOORS.lamp, front: 'stormglass_light', lives: ['hall_lamp', 'hall_lamp_after'], face: ['front:orrun', 'front:night_patient'],
  },
];
const byZone = new Map<string, HallDef>(HALLS.flatMap((h) => h.lives.map((z) => [z, h] as const))), byId = new Map(HALLS.map((h) => [h.id, h]));
/** Whose inside this zone is. */
export const hallOf = (zone: string): HallDef | undefined => byZone.get(zone);
export const hallById = (id: string): HallDef | undefined => byId.get(id);
