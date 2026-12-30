import { CELL_M, ENEMIES, TALES, contHeight, contRoadDistance, contSlope, waterAt, type EnemyId } from '@frontier/shared';
import { FRONT_PLAN, betweenOn, isTaken, levelOf, linkBetween, pointOn, tierAt, type NodeId } from '@frontier/shared/frontline';
import { stir, type CellSpawn, type LifeSource } from '../../../sim/regions.ts';
import type { Zone } from '../../../sim/zone.ts';
import { warIn } from '../war/state.ts';

/**
 * Thieves on the roads between two places of ours. One is there as long as somebody has taken the notice about him off a board, a little way
 * off the road, on ground one can stand on; whoever comes too late to be in on it finds him again two minutes later.
 */
const wanted = new WeakMap<Zone, Map<string, CellSpawn>>();
const BACK_MS = 2 * 60_000;

/** Off the middle of the road, where it is dry and level: the best of some spots on both sides. */
const spots = new Map<string, { x: number; z: number }>();
export function hideout(on: NodeId, to: NodeId): { x: number; z: number } {
  const key = `${on} ${to}`, known = spots.get(key);
  if (known) return known;
  const l = linkBetween(FRONT_PLAN, on, to)!, middle = betweenOn(on, to); let best = pointOn(FRONT_PLAN, l.way, on, middle), least = Infinity;
  for (let i = -4; i <= 4; i++) for (const side of [-1, 1]) for (const off of [14, 20, 27]) {
    const p = pointOn(FRONT_PLAN, l.way, on, middle + i * 8), x = p.x + Math.cos(p.yaw) * off * side, z = p.z - Math.sin(p.yaw) * off * side;
    if (waterAt(x, z) || contRoadDistance(x, z) < 9 || isTaken(FRONT_PLAN, x, z, 20)) continue;
    // No cliff between him and the road either.
    const cost = contSlope(x, z, 3) * 3 + Math.abs(contHeight(x, z) - contHeight(p.x, p.z)) / off + Math.abs(i) * 0.02;
    if (cost < least) { least = cost; best = { x, z, yaw: 0 }; }
  }
  const at = { x: best.x, z: best.z };
  spots.set(key, at);
  return at;
}

/** Once a second: whom anybody is after. */
export function seekThieves(zone: Zone): void {
  const f = warIn(zone), had = wanted.get(zone);
  if (!f || !had) return;
  const now = new Map<string, CellSpawn>();
  for (const p of zone.players.values()) for (const { id } of p.tales.active) {
    const t = TALES[id], b = t?.front?.board;
    if (!t || b?.work !== 'thief' || now.has(id)) continue;
    const g = t.goals[0]!, at = hideout(b.on, b.to!);
    if (g.t === 'kill') now.set(id, had.get(id) ?? { key: id, enemy: g.enemies[0] as EnemyId, x: at.x, z: at.z, level: levelOf(FRONT_PLAN, b.on, tierAt(FRONT_PLAN, f.war, b.on)), roam: 4, respawnMs: BACK_MS });
  }
  if (now.size === had.size && [...now.keys()].every((k) => had.has(k))) return;
  wanted.set(zone, now);
  for (const s of [...had.values(), ...now.values()]) if (had.has(s.key) !== now.has(s.key)) stir(zone, s.x, s.z, 3);
}
export function hideouts(zone: Zone): LifeSource {
  wanted.set(zone, new Map());
  return { id: 'thieves', cell: (cx, cz) => { const spawns = [...(wanted.get(zone)?.values() ?? [])].filter((s) => Math.floor(s.x / CELL_M) === cx && Math.floor(s.z / CELL_M) === cz && ENEMIES[s.enemy]); return spawns.length ? { spawns } : null; } };
}
