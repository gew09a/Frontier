import { NODES, nodeAt, PLACES, placeAt, REGIONS, regionAt, trueX, type ClassId, type FeedbackPlace } from '@frontier/shared';
import type { World } from '../sim/world.ts';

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
