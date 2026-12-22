import type { EnemyId } from '../data/enemies.ts';
import { NODES, TOWN_RADIUS, hopDistance, neighbors, type NodeId, type NodeTier } from '../data/nodes.ts';
import type { SiegeStage, SiegeState } from '../data/siege.ts';
import { worldScatter } from './layout.ts';
import type { NodeSpawn } from './spawns.ts';
import { FRONTIER_BOUNDS, ROADS, roadDistance } from './terrain.ts';

/**
 * Where a besieging army stands. A pure function of the town, where the army came from and how far
 * the siege has gone, so a restart finds everyone in the same place.
 */
export interface Spot { x: number; z: number }
export interface Post extends Spot { yaw: number }
export interface CampSite extends Post {
  /** Stable while the siege grows: more camps are added, the old ones stay. */
  no: number;
  /** The engine this camp guards, between camp and wall. Looks at the wall. */
  engine: Post;
}

/** Beyond the reach of the town guards, and inside the node's influence so that every kill counts. */
const INNER_M = 46;
const OUTER_M = 55;
const FIELD_M = 49;
/** Beside the road, not on it: whoever is quick and lucky gets a crate past them. */
const ASIDE_M = 8;
const ENGINE_M = 39;
const ENGINE_ASIDE_M = 10.5;
const BOSS_M = 50;
/** Morghul gets room for his fight. */
const BOSS_ROOM_M = 17;
/** Reinforcements stop this far outside the safe ground. */
const GATE_GAP_M = 2.6;

/** A road seen from one of its ends: points leading away from `id`. */
function roadFrom(id: NodeId, to: NodeId): readonly Spot[] {
  const r = ROADS.find((o) => (o.a === id && o.b === to) || (o.b === id && o.a === to))!;
  return r.a === id ? r.points : [...r.points].reverse();
}

/** The first place on the road that far from the node, and which way the road leads there. */
function along(id: NodeId, road: readonly Spot[], d: number): Post {
  const n = NODES[id];
  for (let i = 1; i < road.length; i++) {
    const p = road[i - 1]!, q = road[i]!, dp = Math.hypot(p.x - n.x, p.z - n.z), dq = Math.hypot(q.x - n.x, q.z - n.z);
    if (dq < d) continue;
    const t = dq > dp ? Math.max(0, (d - dp) / (dq - dp)) : 0;
    return { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, yaw: Math.atan2(q.x - p.x, q.z - p.z) };
  }
  const end = road.at(-1)!;
  return { ...end, yaw: 0 };
}

/** The neighbour through which an army from `from` arrives. */
export const approachVia = (id: NodeId, from: NodeId): NodeId => [...neighbors(id)].sort((a, b) => hopDistance(a, from) - hopDistance(b, from))[0]!;

/** Nearest spot that is clear of trees and rocks, so nobody pitches a tent inside a boulder. */
function clear(x: number, z: number, r: number): Spot {
  const near = worldScatter().filter((p) => Math.hypot(p.x - x, p.z - z) < p.r + r + 7), b = FRONTIER_BOUNDS;
  for (let d = 0; d < 6; d += 0.75) {
    for (let k = 0; k < (d === 0 ? 1 : 12); k++) {
      const a = (k / 12) * Math.PI * 2, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
      if (px < b.minX + 5 || px > b.maxX - 5 || pz < b.minZ + 5 || pz > b.maxZ - 5) continue;
      if (near.every((p) => Math.hypot(p.x - px, p.z - pz) > p.r + r)) return { x: px, z: pz };
    }
  }
  return { x, z };
}

const sites = new Map<string, readonly CampSite[]>();

/** Every place a war camp could stand, most important first: the road the army came on, then the others. */
export function campSites(id: NodeId, from: NodeId): readonly CampSite[] {
  const key = `${id}<${from}`;
  let list = sites.get(key);
  if (list) return list;
  const n = NODES[id], via = approachVia(id, from);
  const roads = [via, ...neighbors(id).filter((o) => o !== via)];
  const facing = (p: Spot): Post => ({ ...p, yaw: Math.atan2(n.x - p.x, n.z - p.z) });
  const beside = (road: readonly Spot[], d: number, aside: number, r: number): Post => {
    const at = along(id, road, d);
    return facing(clear(at.x + Math.cos(at.yaw) * aside, at.z - Math.sin(at.yaw) * aside, r));
  };
  const all = roads.flatMap((to, i) => {
    const road = roadFrom(id, to);
    return [INNER_M, OUTER_M].flatMap((d, row) => [1, -1].map((side) => ({
      ...beside(road, d, side * ASIDE_M, 2.6),
      engine: beside(road, d === INNER_M ? ENGINE_M : ENGINE_M + 3, side * (d === INNER_M ? ENGINE_ASIDE_M : ENGINE_ASIDE_M + 4.5), 1.4),
      rank: i * 1.5 + row * 2 + (side > 0 ? 0 : 0.7),
    })));
  });
  // The fields between the roads come last. They fill up when the army has grown, or when Morghul claims the road.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, at = (d: number): Post => facing(clear(n.x + Math.sin(a) * d, n.z + Math.cos(a) * d, d > 44 ? 2.6 : 1.4));
    const camp = at(FIELD_M);
    if (roadDistance(camp.x, camp.z) > ASIDE_M - 1) all.push({ ...camp, engine: at(ENGINE_M + 1), rank: 20 + Math.hypot(camp.x - all[0]!.x, camp.z - all[0]!.z) / 100 });
  }
  all.sort((a, b) => a.rank - b.rank);
  // Roads that leave close together would put two camps on one spot.
  const kept: typeof all = [];
  for (const c of all) if (kept.every((o) => Math.hypot(o.x - c.x, o.z - c.z) > (c.rank < 20 ? 8 : 12) && Math.hypot(o.engine.x - c.engine.x, o.engine.z - c.engine.z) > 4)) kept.push(c);
  list = kept.map(({ rank: _, ...c }, no) => ({ ...c, no }));
  sites.set(key, list);
  return list;
}

/** Where Morghul appears: on the road, in sight of the gate. */
export const bossPost = (id: NodeId, from: NodeId): Post => {
  const p = along(id, roadFrom(id, approachVia(id, from)), BOSS_M);
  return { ...p, yaw: Math.atan2(NODES[id].x - p.x, NODES[id].z - p.z) };
};

/** The way reinforcements take: from the attackers' side of the last road to just outside the safe ground, which is the gate unless the town is damaged. */
export function marchRoute(id: NodeId, from: NodeId, tier: NodeTier, safeM = TOWN_RADIUS[tier]!): readonly Spot[] {
  const via = approachVia(id, from), road = roadFrom(id, via);
  // Out of their own gate, or past a place in between that may well be held by players.
  const start = along(via, [...road].reverse(), via === from ? 33 : NODES[via].radius + 10);
  const gate = along(id, road, safeM + GATE_GAP_M);
  const n = NODES[id], d = (p: Spot): number => Math.hypot(p.x - n.x, p.z - n.z);
  const between = road.filter((p) => d(p) > d(gate) + 3 && d(p) < d(start) - 3).reverse();
  return [start, ...between, gate].map(({ x, z }) => ({ x, z }));
}

type Part = Pick<SiegeState, 'nodeId' | 'fromNodeId' | 'stage' | 'intensity' | 'bossKilled'>;

const CAMPS: Readonly<Record<SiegeStage, number>> = { buildup: 1, skirmish: 2, assault: 3, climax: 4, aftermath: 0 };
const TROOPS: readonly (readonly EnemyId[])[] = [
  ['skirmisher', 'skirmisher', 'cultist'],
  ['brute', 'cultist', 'skirmisher'],
  ['skirmisher', 'skirmisher', 'skirmisher', 'cultist'],
  ['brute', 'cultist', 'cultist'],
];
const CAMP_RESPAWN_MS = 40_000;
/** A captain comes back rarely: he is worth ten soldiers. */
const CAPTAIN_RESPAWN_MS = 240_000;
/** The captain of the army holds this camp from the assault on. */
const CAPTAIN_CAMP = 1;
/** Spawn groups of a siege are numbered from here, clear of raider camps and garrisons. */
export const SIEGE_CAMP = 200;
export const BOSS_CAMP = 299;

/** The camps that stand right now. */
export function siegeCamps(s: Part): readonly CampSite[] {
  if (s.stage === 'aftermath') return [];
  const all = campSites(s.nodeId, s.fromNodeId), count = CAMPS[s.stage] + s.intensity + 1;
  if (s.stage !== 'climax' || s.bossKilled) return all.slice(0, count);
  const boss = bossPost(s.nodeId, s.fromNodeId);
  return all.filter((c) => Math.hypot(c.x - boss.x, c.z - boss.z) > BOSS_ROOM_M).slice(0, count);
}

/** At least two everywhere: that is what a sabotage quest asks for. */
export const siegeEngines = (s: Part): readonly CampSite[] => siegeCamps(s).slice(0, Math.max(2, CAMPS[s.stage] + s.intensity - 1));

export function siegeSpawns(s: Part): NodeSpawn[] {
  const { nodeId: node, stage } = s, [lo, hi] = NODES[node].mobLevel, heavy = stage === 'assault' || stage === 'climax';
  const out: NodeSpawn[] = siegeCamps(s).flatMap((c) => {
    const captain = heavy && c.no % 7 === CAPTAIN_CAMP;
    const troops: readonly EnemyId[] = captain ? ['champion', 'skirmisher', 'skirmisher'] : TROOPS[(c.no + s.intensity) % TROOPS.length]!;
    return troops.map((enemy, i): NodeSpawn => {
      const a = c.yaw + (i / troops.length) * Math.PI * 2, d = 2.1;
      return {
        enemy, x: c.x + Math.sin(a) * d, z: c.z + Math.cos(a) * d, roam: 2, node, role: 'siege', camp: SIEGE_CAMP + c.no,
        level: Math.round(lo + (hi - lo) * (heavy ? 0.8 : 0.5)) + (enemy === 'champion' ? 1 : 0), respawnMs: enemy === 'champion' ? CAPTAIN_RESPAWN_MS : CAMP_RESPAWN_MS,
      };
    });
  });
  if (stage === 'climax' && !s.bossKilled) {
    const p = bossPost(node, s.fromNodeId);
    out.push({ enemy: 'worldboss', x: p.x, z: p.z, roam: 1.5, node, role: 'siege', camp: BOSS_CAMP, level: hi + 2, respawnMs: 0 });
  }
  return out;
}

// ── Guests of the dungeon master ────────────────────────────────────────────────

export const GUEST_BOSS_CAMP = 399;
const PATROL_CAMP = 400;
const GUEST_M = 48;

/** Open ground near a node, away from roads and trees: room for a crowd and a boss. */
export function openGround(id: NodeId): Post {
  const n = NODES[id], b = FRONTIER_BOUNDS;
  let best: Post & { room: number } = { x: n.x, z: n.z + GUEST_M, yaw: Math.PI, room: -1 };
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2, x = n.x + Math.sin(a) * GUEST_M, z = n.z + Math.cos(a) * GUEST_M;
    if (x < b.minX + 14 || x > b.maxX - 14 || z < b.minZ + 14 || z > b.maxZ - 14) continue;
    const trees = worldScatter().reduce((d, p) => Math.min(d, Math.hypot(p.x - x, p.z - z) - p.r), 20), room = Math.min(trees, roadDistance(x, z));
    if (room > best.room) best = { x, z, yaw: a + Math.PI, room };
  }
  return { x: best.x, z: best.z, yaw: best.yaw };
}

export const guestBossSpawn = (node: NodeId): NodeSpawn => {
  const { x, z } = openGround(node);
  return { enemy: 'worldboss', x, z, roam: 2.5, node, role: 'guest', camp: GUEST_BOSS_CAMP, level: NODES[node].mobLevel[1] + 2, respawnMs: 0 };
};

const PATROLS: readonly (readonly EnemyId[])[] = [['skirmisher', 'skirmisher', 'cultist'], ['brute', 'skirmisher'], ['skirmisher', 'skirmisher', 'skirmisher']];
const PATROL_RESPAWN_MS = 180_000;

/** The road between two neighbours, from outside the walls of one to outside the walls of the other. */
export function patrolRoute(from: NodeId, to: NodeId): readonly Spot[] {
  const road = roadFrom(from, to), a = along(from, road, NODES[from].radius + 8), b = along(to, [...road].reverse(), NODES[to].radius + 8);
  const d = (p: Spot, id: NodeId): number => Math.hypot(p.x - NODES[id].x, p.z - NODES[id].z);
  return [a, ...road.filter((p) => d(p, from) > NODES[from].radius + 11 && d(p, to) > NODES[to].radius + 11), b].map(({ x, z }) => ({ x, z }));
}

/** `strength` groups, spread along the road between two neighbours. */
export function patrolSpawns(from: NodeId, to: NodeId, strength: number): NodeSpawn[] {
  const route = patrolRoute(from, to), [lo, hi] = NODES[to].mobLevel, base = PATROL_CAMP + Object.keys(NODES).indexOf(from) * 10;
  return Array.from({ length: strength }, (_, k) => {
    const at = route[Math.round(((k + 0.5) / strength) * (route.length - 1))]!;
    return PATROLS[k % PATROLS.length]!.map((enemy, i): NodeSpawn => ({
      enemy, x: at.x + (i % 2 ? 1.2 : -1.2), z: at.z + i * 1.4, roam: 0, node: to, role: 'patrol', camp: base + k, level: Math.round((lo + hi) / 2), respawnMs: PATROL_RESPAWN_MS,
    }));
  }).flat();
}
