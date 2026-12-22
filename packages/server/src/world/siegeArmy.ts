import { BOSS_CAMP, NODES, SIEGE_CAMP, bossHpScale, bossPost, bossPowerScale, enemyStats, siegeCamps, siegeEngines, siegeSpawns, startDash, type NodeId, type NodeSpawn } from '@frontier/shared';
import { isActive } from '../sim/activity.ts';
import { createNpc, type EnemyEntity } from '../sim/entities.ts';
import { addEntity, emitAt, removeEntity, type Zone } from '../sim/zone.ts';
import type { LivingWorld } from './living.ts';
import { refreshSpawns } from './reshape.ts';
import { siegeAt, type Prop, type Siege } from './siegeState.ts';
import { runWaves, sendHome } from './siegeWaves.ts';

/**
 * The army around a besieged town: camps, engines, standards, the boss. What stands where is a pure
 * function of the siege (shared/frontier/siegeGround.ts); this file keeps the zone in step with it.
 */
const THINK_EVERY_MS = 500;
/** A burning engine is worth looking at. */
const WRECK_MS = 6000;
const ENGINE_BACK_MS = 45_000;

/** Enemies the siege adds to a node's own. */
export function armyOf(w: LivingWorld, id: NodeId): NodeSpawn[] {
  const s = siegeAt(w, id);
  return s ? siegeSpawns(s.record) : [];
}

/** Raiders do not camp in the middle of an army: those in the way have joined it. */
const ELBOW_ROOM_M = 13;
export function makeWay(w: LivingWorld, id: NodeId, spawns: readonly NodeSpawn[]): NodeSpawn[] {
  const s = siegeAt(w, id);
  if (!s) return [...spawns];
  const taken = [...siegeCamps(s.record).flatMap((c) => [c, c.engine]), ...(s.record.stage === 'climax' ? [bossPost(id, s.record.fromNodeId)] : [])];
  const inTheWay = new Set(spawns.filter((r) => r.role === 'raider' && taken.some((t) => Math.hypot(t.x - r.x, t.z - r.z) < ELBOW_ROOM_M)).map((r) => r.camp));
  return spawns.filter((r) => r.role !== 'raider' || !inTheWay.has(r.camp));
}

/** Make the armies match their sieges. Cheap when nothing has changed. */
export function settleArmies(w: LivingWorld, boot = false): void {
  const { zone, war } = w;
  for (const [id, old] of war.camped) {
    if (war.sieges.includes(old)) continue;
    war.camped.delete(id);
    for (const p of old.props) if (p.entityId !== null) removeEntity(zone, p.entityId);
    refreshSpawns(w, old.record.nodeId, false);
    sendHome(zone, id);
  }
  for (const s of war.sieges) {
    const r = s.record, key = `${r.stage}:${r.intensity}:${r.bossKilled}:${w.states[r.nodeId].tier}`;
    if (key === s.armyKey) continue;
    s.armyKey = key;
    war.camped.set(r.id, s);
    if (r.stage === 'aftermath') sendHome(zone, r.id);
    refreshSpawns(w, r.nodeId, boot);
    placeProps(w, s);
  }
}

function placeProps(w: LivingWorld, s: Siege): void {
  const wanted = new Map<string, Omit<Prop, 'entityId' | 'gone' | 'manned'>>();
  const put = (role: Prop['role'], camp: number, x: number, z: number, yaw: number): void => { const key = `${role}:${camp}`; wanted.set(key, { key, role, camp, x, z, yaw }); };
  for (const c of siegeCamps(s.record)) {
    const camp = SIEGE_CAMP + c.no, sin = Math.sin(c.yaw), cos = Math.cos(c.yaw);
    put('war_standard', camp, c.x, c.z, c.yaw);
    // Away from the wall and to one side: out of the way of whoever fights here.
    put('war_tent', camp, c.x - sin * 4 + cos * 2.6, c.z - cos * 4 - sin * 2.6, c.yaw);
    put('ember_brazier', camp, c.x + cos * 3.2, c.z - sin * 3.2, 0);
  }
  for (const c of siegeEngines(s.record)) put('siege_engine', SIEGE_CAMP + c.no, c.engine.x, c.engine.z, c.engine.yaw);
  s.props = s.props.filter((p) => {
    if (wanted.delete(p.key)) return true;
    if (p.entityId !== null) removeEntity(w.zone, p.entityId);
    return false;
  });
  for (const p of wanted.values()) s.props.push({ ...p, entityId: null, gone: null, manned: false });
  for (const p of s.props) if (p.entityId === null && !p.gone) raise(w.zone, s, p);
}

const PROP_NAMES: Readonly<Record<Prop['role'], string>> = { siege_engine: 'Siege Engine', war_standard: 'Ashen Standard', war_tent: 'War Tent', ember_brazier: 'Ember Brazier' };

function raise(zone: Zone, s: Siege, p: Prop): void {
  const e = createNpc(zone.nextId(), p.role, PROP_NAMES[p.role], s.record.nodeId, p.x, p.z, p.yaw, zone.collision);
  if (p.role === 'siege_engine') e.radius = 1.4;
  addEntity(zone, e);
  p.entityId = e.id;
  p.gone = null;
}

/** Somebody has set this engine on fire. False: it is not one, or it is burning already. */
export function burnEngine(w: LivingWorld, entityId: number, by: number): boolean {
  const p = w.war.sieges.flatMap((s) => s.props).find((o) => o.entityId === entityId), e = w.zone.npcs.get(entityId);
  if (!p || p.role !== 'siege_engine' || p.gone || !e) return false;
  p.gone = { wreckUntil: w.zone.now + WRECK_MS, backAt: w.zone.now + ENGINE_BACK_MS };
  fell(w.zone, p, by);
  return true;
}

function fell(zone: Zone, p: Prop, by: number | null): void {
  const e = zone.npcs.get(p.entityId ?? -1);
  if (!e || e.state === 'dead') return;
  e.state = 'dead';
  emitAt(zone, { e: 'death', id: e.id, by }, e.move.x, e.move.z);
}

/** Zone system part, every tick; each siege has a look around twice a second. */
export function runArmies(w: LivingWorld): void {
  const { zone } = w;
  for (const s of w.war.sieges) {
    if (zone.now < s.thinkAt) continue;
    s.thinkAt = zone.now + THINK_EVERY_MS;
    if (s.record.stage === 'aftermath') continue;
    tendProps(zone, s);
    measureBoss(zone, s);
    runWaves(w, s);
  }
}

function tendProps(zone: Zone, s: Siege): void {
  for (const p of s.props) {
    if (p.role === 'war_standard') {
      // It falls with the last of its camp and is raised again by the next ones.
      const e = zone.npcs.get(p.entityId ?? -1), manned = zone.slots.some((o) => o.entityId !== null && o.spawn.camp === p.camp && o.spawn.node === s.record.nodeId);
      if (manned) { p.manned = true; if (e?.state === 'dead') e.state = 'idle'; } else if (p.manned) fell(zone, p, null);
      continue;
    }
    if (!p.gone) continue;
    if (p.entityId !== null && zone.now >= p.gone.wreckUntil) { removeEntity(zone, p.entityId); p.entityId = null; }
    if (zone.now >= p.gone.backAt) raise(zone, s, p);
  }
}

/** Everyone this close to Morghul is his business. */
const BOSS_CROWD_M = 75;

/**
 * Morghul is as tough as the crowd that has come for him, and never below the level of the place.
 * While nobody fights him he is measured anew; during the fight more people make him tougher at the
 * same share of health, and people who leave or fall do not make him weaker.
 */
function measureBoss(zone: Zone, s: Siege): void {
  const { nodeId: node } = s.record;
  const slot = zone.slots.find((o) => o.spawn.camp === BOSS_CAMP && o.spawn.node === node && o.entityId !== null);
  const e = slot ? zone.enemies.get(slot.entityId!) : undefined;
  if (!e || e.state === 'dead') { s.boss = null; return; }
  const crowd = [...zone.players.values()].filter((p) => isActive(zone, p) && Math.hypot(p.move.x - e.move.x, p.move.z - e.move.z) < BOSS_CROWD_M);
  const players = Math.max(1, crowd.length, e.state === 'combat' ? [...e.credit].filter((id) => { const p = zone.players.get(id); return p && isActive(zone, p); }).length : 0), fresh = s.boss?.id !== e.id;
  // Somebody may have been waiting for him: he can be in a fight before he has been measured.
  if (e.state === 'idle' || fresh) {
    const lowest = NODES[node].mobLevel[1] + 1, average = crowd.reduce((sum, p) => sum + p.level, 0) / (crowd.length || 1);
    const level = Math.max(lowest, Math.min(20, Math.round(average)));
    if (!fresh && s.boss!.players === players && e.level === level) return;
    const share = e.hp / e.stats.maxHp;
    e.level = level;
    resize(e, players);
    e.hp = e.state === 'idle' ? e.stats.maxHp : share * e.stats.maxHp;
  } else if (e.state === 'combat' && players > s.boss!.players) {
    const share = e.hp / e.stats.maxHp;
    resize(e, players);
    e.hp = share * e.stats.maxHp;
  } else return;
  s.boss = { id: e.id, players };
}

/** Time to get up and understand. He can be hit, but he does not hit yet. */
const ARRIVAL_MS = 3000;
/** Nobody ends up inside him: whoever stands closer than this to his skin is thrown this far from it. */
const SHOVE_WITHIN_M = 1.1;
const SHOVE_TO_M = 3;
const SHOVE_S = 0.35;
const SHOVE_HOP = 3.5;

/** He comes when he is due, whoever stands in his place. */
export function arriveMorghul(zone: Zone, e: EnemyEntity): void {
  e.arrivedAt = zone.now + ARRIVAL_MS;
  const s = e.slot?.spawn.node && zone.living ? siegeAt(zone.living, e.slot.spawn.node) : undefined;
  if (s) measureBoss(zone, s);
  for (const p of zone.players.values()) {
    const dx = p.move.x - e.move.x, dz = p.move.z - e.move.z, gap = Math.hypot(dx, dz) - e.radius - p.radius;
    if (p.state === 'dead' || gap > SHOVE_WITHIN_M) continue;
    // Exactly in his place there is no "away": then it is everyone's own direction.
    const [x, z] = Math.hypot(dx, dz) > 0.05 ? [dx, dz] : [Math.sin(p.id * 2.4), Math.cos(p.id * 2.4)];
    startDash(p.move, x, z, SHOVE_TO_M - gap, SHOVE_S, SHOVE_HOP);
    emitAt(zone, { e: 'dash', id: p.id }, p.move.x, p.move.z);
  }
}

function resize(e: EnemyEntity, players: number): void {
  const stats = enemyStats(e.def, e.level);
  e.stats = { ...stats, maxHp: Math.round(stats.maxHp * bossHpScale(players)), power: stats.power * bossPowerScale(players) };
}
