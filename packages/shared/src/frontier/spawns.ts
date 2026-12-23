import type { EnemyId } from '../data/enemies.ts';
import { NODES, NODE_IDS, neighbors, type NodeId, type NodeStates } from '../data/nodes.ts';
import { hashString, mulberry32 } from '../rng.ts';
import type { EnemySpawn } from '../zones.ts';
import { nodeLayout, worldScatter, structureColliders } from './layout.ts';
import { FRONTIER_BOUNDS, roadDistance } from './terrain.ts';

/** Spawn group for one node. Rebuilt whenever the node's owner, tier or stronghold changes. */
export interface NodeSpawn extends EnemySpawn { node: NodeId; /** `siege`: war camps, and Morghul; `guest`: a boss of the dungeon master; `patrol`: walks a road (see siegeGround.ts). */ role: 'raider' | 'garrison' | 'commander' | 'siege' | 'guest' | 'patrol'; camp: number }

const RAIDER_CAMPS: EnemyId[][] = [
  ['skirmisher', 'skirmisher', 'cultist'],
  ['skirmisher', 'cultist'],
  ['skirmisher', 'skirmisher', 'skirmisher'],
  ['brute'],
  ['brute', 'cultist'],
];

/** Where new characters learn the game (as in the dungeon master's guardrails). */
const isStarter = (id: NodeId): boolean => NODES[id].kind === 'player' && NODES[id].mobLevel[1] <= 3;
/** `out`: 0 for the camp closest to the village, 1 for the one farthest away. One raider is a lesson, two are a test, and three are for people who have friends by now. */
function starterCamp(out: number, no: number, [lo, hi]: readonly [number, number]): { list: EnemyId[]; level: number } {
  if (out < 0.5) return { list: [no % 3 === 2 ? 'cultist' : 'skirmisher'], level: lo };
  if (out < 0.8) return { list: ['skirmisher', 'cultist'], level: lo };
  return { list: RAIDER_CAMPS[no % 3]!, level: hi - 1 };
}

function freeSpot(rng: () => number, cx: number, cz: number, d0: number, d1: number, taken: { x: number; z: number }[], solid: { x: number; z: number; r: number }[], roadGap: number): { x: number; z: number } | null {
  for (let i = 0; i < 80; i++) {
    const a = rng() * Math.PI * 2, d = d0 + rng() * (d1 - d0);
    const x = cx + Math.sin(a) * d, z = cz + Math.cos(a) * d;
    const b = FRONTIER_BOUNDS;
    if (x < b.minX + 8 || x > b.maxX - 8 || z < b.minZ + 8 || z > b.maxZ - 8) continue;
    if (roadDistance(x, z) < roadGap) continue;
    if (taken.some((t) => Math.hypot(t.x - x, t.z - z) < 15)) continue;
    if (solid.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + 1.2)) continue;
    return { x, z };
  }
  return null;
}

export function nodeSpawns(id: NodeId, states: NodeStates): NodeSpawn[] {
  const def = NODES[id], s = states[id];
  const rng = mulberry32(hashString(`${id}:spawns:${s.owner}:${s.stronghold}`));
  const [lo, hi] = def.mobLevel;
  const level = (t: number) => Math.round(lo + (hi - lo) * t);
  const out: NodeSpawn[] = [];
  const near = worldScatter().filter((p) => Math.hypot(p.x - def.x, p.z - def.z) < def.influence + 6).map((p) => ({ x: p.x, z: p.z, r: p.r }));
  const taken: { x: number; z: number }[] = [];
  const group = (x: number, z: number, list: EnemyId[], camp: number, role: NodeSpawn['role'], lvl: number) => list.forEach((enemy, i) => {
    const a = (i / list.length) * Math.PI * 2 + rng(), d = list.length === 1 ? 0 : 1.9;
    out.push({ enemy, x: x + Math.sin(a) * d, z: z + Math.cos(a) * d, roam: 2, level: lvl, node: id, role, camp, respawnMs: role === 'raider' ? 150_000 : 180_000 });
  });

  if (s.owner === 'ai') {
    const inner = nodeLayout(id, s);
    const solid = structureColliders(inner).map((c) => ({ x: c.x, z: c.z, r: c.k === 'circle' ? c.r : Math.hypot(c.hx, c.hz) }));
    const heart = def.kind === 'heartland';
    const camps = heart ? 8 : 2 + s.stronghold * 2;
    const reach = heart ? 33 : [0, 14, 20, 25][s.stronghold]!;
    for (let c = 0; c < camps; c++) {
      const spot = freeSpot(rng, def.x, def.z, 7, reach, [], [...solid, ...out.map((o) => ({ x: o.x, z: o.z, r: 5 }))], 0);
      if (spot) group(spot.x, spot.z, RAIDER_CAMPS[Math.floor(rng() * RAIDER_CAMPS.length)]!, c, 'garrison', level(0.4 + 0.2 * s.stronghold));
    }
    const seat = freeSpot(rng, def.x, def.z, 3, reach * 0.55, [], [...solid, ...out.map((o) => ({ x: o.x, z: o.z, r: 4 }))], 0) ?? { x: def.x, z: def.z + 6 };
    out.push({ enemy: 'commander', x: seat.x, z: seat.z, roam: 1, level: level(0.5 + 0.17 * s.stronghold), node: id, role: 'commander', camp: 99, respawnMs: heart ? 600_000 : 300_000 });
  }

  // Raider camps in the wilds around the node. Pressure from AI neighbours adds more.
  const pressure = neighbors(id).reduce((n, nb) => n + (states[nb].owner === 'ai' ? 1 : 0), 0);
  const starter = isStarter(id), camps = (starter ? 11 : def.kind === 'player' ? 8 : 5) + Math.min(2, pressure) + (s.ruined ? 2 : 0);
  for (let c = 0; c < camps; c++) {
    const spot = freeSpot(rng, def.x, def.z, def.radius + 9, def.influence - 4, taken, near, 7);
    if (!spot) continue;
    taken.push(spot);
    if (!starter) group(spot.x, spot.z, RAIDER_CAMPS[Math.floor(rng() * RAIDER_CAMPS.length)]!, c, 'raider', level(rng()));
  }
  if (starter) {
    const away = (p: { x: number; z: number }): number => Math.hypot(p.x - def.x, p.z - def.z);
    [...taken].sort((a, b) => away(a) - away(b)).forEach((spot, c, all) => { const { list, level: lvl } = starterCamp(c / Math.max(1, all.length - 1), c, def.mobLevel); group(spot.x, spot.z, list, c, 'raider', lvl); });
  }
  if (s.ruined) for (let c = 0; c < 4; c++) {
    const spot = freeSpot(rng, def.x, def.z, 9, 24, [], out.map((o) => ({ x: o.x, z: o.z, r: 6 })), 4);
    if (spot) group(spot.x, spot.z, ['skirmisher', 'skirmisher'], 20 + c, 'raider', lo);
  }
  return out;
}

export const frontierSpawns = (states: NodeStates): NodeSpawn[] => NODE_IDS.flatMap((id) => nodeSpawns(id, states));
