import { NODES, NODE_IDS, VALE_RESPAWNS, nodePoints, planOf, regionAt, trueX } from '@frontier/shared';
import { beforeStone, nearestKnown } from '../world/aldermark/ways.ts';
import { wakeUpAt } from '../world/settlements/counter.ts';
import { sureGround } from './footing.ts';
import { openAir } from './openAir.ts';
import type { Zone } from './zone.ts';

const GOLDEN_ANGLE = 2.399963;

function fanOut(zone: Zone, x: number, z: number, yaw: number, n: number): { x: number; z: number; yaw: number } {
  const a = n * GOLDEN_ANGLE, r = n === 0 ? 0 : 0.7 + 0.25 * (n % 4);
  const p = openAir(zone, x + Math.sin(a) * r, z + Math.cos(a) * r, 0.5);
  return { x: p.x, z: p.z, yaw };
}

/** A free-ish spot around the zone spawn: successive arrivals fan out instead of stacking. */
export function spawnPoint(zone: Zone, n: number): { x: number; z: number; yaw: number } {
  const { x, z, yaw } = zone.def.spawn;
  return fanOut(zone, x, z, yaw, n);
}

/** Where the dead come back. The land may have been worked over since somebody chose the place for his town or his fire: then beside it, where one gets away. */
export function respawnPoint(zone: Zone, x: number, z: number, n: number, ways: readonly string[] = [], home: string | null = null, level = Infinity): { x: number; z: number; yaw: number } {
  const at = wakingPlace(zone, x, z, n, ways, home, level), sure = sureGround(zone, at.x, at.z);
  return sure ? { ...at, ...sure } : spawnPoint(zone, n);
}

/** The nearest waystone that is neither in enemy hands nor in ruins. `ways`: those of the continent this character knows. `level`: nobody wakes up among what they cannot fight. */
function wakingPlace(zone: Zone, at0: number, z: number, n: number, ways: readonly string[], home: string | null, level: number): { x: number; z: number; yaw: number } {
  // Whoever dies in a cave wakes up where he would have over it.
  const x = trueX(at0);
  const { living } = zone;
  if (zone.dungeon) { const c = zone.dungeon.checkpoint; return fanOut(zone, c.x, c.z, c.yaw, n); }
  if (zone.vale) {
    const near = VALE_RESPAWNS.filter((r) => r.from <= level).reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a));
    return fanOut(zone, near.x, near.z, near.yaw, n);
  }
  const stone = zone.life ? nearestKnown(ways, x, z) : undefined;
  // A fire somebody keeps burning may be closer than the last stone one has touched.
  const region = zone.realm ? regionAt(x, z) : null, fires = region ? planOf(region)?.wakes ?? [] : [], fire = fires.reduce<(typeof fires)[number] | null>((a, b) => (!a || Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a), null);
  // A bed of one's own, or a settlement nearer than either.
  const away = Math.min(stone ? Math.hypot(stone.x - x, stone.z - z) : Infinity, fire ? Math.hypot(fire.x - x, fire.z - z) : Infinity), bed = zone.towns ? wakeUpAt(zone.towns, home, x, z, away) : null;
  if (bed) return fanOut(zone, bed.x, bed.z, bed.yaw, n);
  if (fire && (!stone || Math.hypot(fire.x - x, fire.z - z) < Math.hypot(stone.x - x, stone.z - z))) return fanOut(zone, fire.x, fire.z, fire.yaw, n);
  if (stone) { const at = beforeStone(stone); return fanOut(zone, at.x, at.z, at.yaw, n); }
  if (!living) return spawnPoint(zone, n);
  let best = NODES.dawnhold, bestD = Infinity;
  for (const id of NODE_IDS) {
    const s = living.states[id], d = Math.hypot(NODES[id].x - x, NODES[id].z - z);
    if (s.owner !== 'ai' && !s.ruined && d < bestD) { best = NODES[id]; bestD = d; }
  }
  const at = nodePoints(best.id).respawn;
  return fanOut(zone, at.x, at.z, Math.PI, n);
}
