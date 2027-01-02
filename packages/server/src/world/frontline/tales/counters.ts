import type { EnemyId } from '@frontier/shared';
import { COUNTER, COUNTERS, FRONT_HOME, counterId, frontNow, isGone, strengthFor } from '@frontier/shared/frontline';
import type { LifeSource } from '../../../sim/regions.ts';
import type { Zone } from '../../../sim/zone.ts';
import { inCell, type PlaceSpawn } from './haunts.ts';

/** Three of theirs on three rocks round the portal, each by himself, looking down at us (shared/src/frontline/tales). They are there for everybody, whether somebody has asked for them or not; and they count: whoever goes by out there on his first evening, looking for wood, is written down and left alone. */
/** How strong they are: whoever has made nothing (100) has it close, and whoever has made his weapon and two pieces (103) has it fair. With 115 somebody in crude gear, played by real keys at eight pictures a second, lost nine fights out of eleven. */
const POWER = 104, BACK_MS = 4 * 60_000, EAR_M = 6;
const SPAWNS: readonly PlaceSpawn[] = COUNTERS.map((c, i) => ({ of: counterId(i), key: `counter.${i}`, enemy: COUNTER as EnemyId, x: c.x, z: c.z, roam: 1, level: strengthFor(POWER), respawnMs: BACK_MS, ear: EAR_M, habit: { doing: 'watch', x: FRONT_HOME.banner.x, z: FRONT_HOME.banner.z } }));
export const counters: LifeSource = { id: 'counters', cell: (cx, cz) => inCell(SPAWNS, cx, cz) };
/** The nearest of them who is still there: who is known to lie there dead comes last. */
export function counterFor(zone: Zone, x: number, z: number): { x: number; z: number; r: number } {
  const dead = [...zone.enemies.values()].filter((e) => e.def.id === COUNTER && e.state === 'dead'), gone = new Set([...zone.slots].filter((s) => s.spawn.enemy === COUNTER && s.entityId === null).map((s) => `${s.spawn.x},${s.spawn.z}`));
  const far = (c: { x: number; z: number }): number => Math.hypot(c.x - x, c.z - z) + (gone.has(`${c.x},${c.z}`) || dead.some((e) => Math.hypot(e.home.x - c.x, e.home.z - c.z) < 6) ? 2000 : 0), left = COUNTERS.filter((_, i) => !isGone(frontNow(), counterId(i))), c = (left.length ? left : COUNTERS).reduce((a, b) => (far(b) < far(a) ? b : a));
  return { x: c.x, z: c.z, r: 12 };
}
