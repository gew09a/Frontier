import { LAID_DOORS } from '../laid.ts';
import type { HallDef, HallZone } from './types.ts';

/** Every hall there is. A further one is an entry here, what it is inside (pieces.ts), and a level piece of ground for its door (DOORS in scripts/worldgen/farshore.py). */
export const HALLS: readonly HallDef[] = [
  {
    id: 'tally', name: 'The Granary', blurb: ['The Vhar store the food for their army here. Clear it, and their camps will have fewer soldiers.', 'The Vhar are gone, but the undead have moved in.'],
    near: 'shore.2', gift: 'feeds', serves: ['shore.3', 'shore.4', 'shore.5'], at: LAID_DOORS.tally, front: 'sunken_mill', lives: ['hall_tally', 'hall_tally_after'], face: ['front:ondreg', 'front:shift_master'],
  },
  {
    id: 'hammer', name: 'The Foundry', blurb: ['The Vhar make their weapons and armor here. Clear it, and their soldiers will be weaker.', 'The fires are out, but the dead smiths have risen.'],
    near: 'shore.3', gift: 'arms', serves: ['shore.3', 'shore.6', 'shore.8'], at: LAID_DOORS.hammer, front: 'deserters_keep', lives: ['hall_hammer', 'hall_hammer_after'], face: ['front:hobrek', 'front:burnt_heap'],
  },
  {
    id: 'lamp', name: 'The Beacon Tower', blurb: ['The light in this tower heals wounded Vhar. Clear it, and their dead will stay dead.', 'The light is out, and dark spirits have moved in.'],
    near: 'shore.7', gift: 'mends', serves: ['shore.7', 'shore.6', 'shore.8'], at: LAID_DOORS.lamp, front: 'stormglass_light', lives: ['hall_lamp', 'hall_lamp_after'], face: ['front:orrun', 'front:night_patient'],
  },
];
const byZone = new Map<string, HallDef>(HALLS.flatMap((h) => h.lives.map((z) => [z, h] as const))), byId = new Map(HALLS.map((h) => [h.id, h]));
/** Whose inside this zone is. */
export const hallOf = (zone: string): HallDef | undefined => byZone.get(zone);
export const hallById = (id: string): HallDef | undefined => byId.get(id);
