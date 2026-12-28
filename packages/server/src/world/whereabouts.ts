import { NODES, nodeAt, PLACES, placeAt, REGIONS, regionAt, trueX, ZONES, type ClassId, type FeedbackPlace, type ZoneId } from '@frontier/shared';
import type { PlayerEntity } from '../sim/entities.ts';
import type { World } from '../sim/world.ts';

/** The country somebody is in, as people call it. */
export function landOf(world: World, p: PlayerEntity): string {
  const zone = world.zones.get(p.zoneKey)?.def, land = zone?.id === 'continent' ? regionAt(trueX(p.move.x), p.move.z) : null;
  return land ? REGIONS[land].name : zone?.name ?? 'on the way';
}
/** "The Aldermark, Hollowdown": the place, where it has a name, and the country. */
export const spotOf = (world: World, p: PlayerEntity): string => spotIn(p.zoneId, p.move.x, p.move.z, landOf(world, p));
function spotIn(zone: ZoneId, wireX: number, z: number, land: string): string {
  const x = trueX(wireX), spot = placeAt(zone, x, z), node = zone === 'frontier' ? nodeAt(x, z) : null;
  const name = spot ? PLACES[spot].name : node ? NODES[node].name : null;
  return name && name !== land ? `${name}, ${land}` : land;
}
/** The same for somebody who is not here, by what is stored of him. Null: a land there is no more. */
export function spotStored(zone: string, at: { x: number; z: number } | null): string | null {
  if (!Object.hasOwn(ZONES, zone)) return null;
  const id = zone as ZoneId, { name } = ZONES[id];
  if (!at) return name;
  const land = id === 'continent' ? regionAt(trueX(at.x), at.z) : null;
  return spotIn(id, at.x, at.z, land ? REGIONS[land].name : name);
}

export interface Whereabouts { level: number; classId: ClassId; at: FeedbackPlace; /** For people: "The Aldermark, Hollowdown, at 120 / -45". */ where: string }

/** Where a character is right now, as the server knows it. Null when it is not in the world. */
export function whereabouts(world: World, characterId: string): Whereabouts | null {
  for (const zone of world.zones.values()) for (const p of zone.players.values()) {
    if (p.characterId !== characterId) continue;
    const { id, name } = zone.def, x = trueX(p.move.x), z = p.move.z;
    const land = id === 'continent' ? regionAt(x, z) : null, node = id === 'frontier' ? nodeAt(x, z) : null, spot = placeAt(id, x, z);
    const region = land ? REGIONS[land].name : null, place = node ? NODES[node].name : spot ? PLACES[spot].name : null, at = { x: Math.round(x), z: Math.round(z) };
    return {
      level: p.level, classId: p.classId, at: { zone: id, region, place, ...at, ping: Math.round(p.oneWayMs * 2) },
      where: `${[name, region, place].filter((s, i, all) => s && all.indexOf(s) === i).join(', ')}, at ${at.x} / ${at.z}`,
    };
  }
  return null;
}
