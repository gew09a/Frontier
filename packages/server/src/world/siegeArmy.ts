import { SIEGE_CAMP, bossPost, guestBossSpawn, siegeCamps, siegeEngines, siegeSpawns, type NodeId, type NodeSpawn } from '@frontier/shared';
import { createNpc } from '../sim/entities.ts';
import { addEntity, emitAt, removeEntity, type Zone } from '../sim/zone.ts';
import type { LivingWorld } from './living.ts';
import { refreshSpawns } from './reshape.ts';
import { guestBoss, settleGuests } from './guests.ts';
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
  const s = siegeAt(w, id), taken = [
    ...(s ? siegeCamps(s.record).flatMap((c) => [c, c.engine]) : []), ...(s?.record.stage === 'climax' ? [bossPost(id, s.record.fromNodeId)] : []),
    ...(guestBoss(w)?.node === id ? [guestBossSpawn(id)] : []),
  ];
  if (taken.length === 0) return [...spawns];
  const inTheWay = new Set(spawns.filter((r) => r.role === 'raider' && taken.some((t) => Math.hypot(t.x - r.x, t.z - r.z) < ELBOW_ROOM_M)).map((r) => r.camp));
  return spawns.filter((r) => r.role !== 'raider' || !inTheWay.has(r.camp));
}

/** Make the armies match their sieges. Cheap when nothing has changed. */
export function settleArmies(w: LivingWorld, boot = false): void {
  const { zone, war } = w;
  // A rehearsal has no army to move.
  if (w.rehearsal) return;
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
  settleGuests(w, boot);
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
