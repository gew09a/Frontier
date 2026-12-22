import { NODES, NODE_IDS, TOWN_RADIUS, hashString, isRefuge, mulberry32, nodePoints, resolveCollisions, roadExits, type InteractableId, type NodeId } from '@frontier/shared';
import { isClear } from '../sim/ai/steering.ts';
import { emitFire, launch } from '../sim/combat/effects.ts';
import type { Payload } from '../sim/combat/model.ts';
import { distance, snapshotAttacker } from '../sim/combat/rules.ts';
import { createNpc, type Entity, type NpcEntity } from '../sim/entities.ts';
import { addEntity, removeEntity, type Zone } from '../sim/zone.ts';
import type { LivingWorld } from './living.ts';

const ELDERS: Readonly<Record<NodeId, string>> = {
  dawnhold: 'Elder Maren', millbrook: 'Miller Tobin', amberfield: 'Reeve Isolde', stonewake: 'Warden Hask', highmoor: 'Captain Brea',
  ashen_ford: 'Ferrywoman Oda', broken_spire: 'Scout Ferrin', grimwatch: 'Old Corvane', cinder_throne: '',
};

/** Replace everyone who lives or stands in a node with those who fit its current state. */
export function populateNode(w: LivingWorld, id: NodeId): void {
  const { zone } = w, node = NODES[id], s = w.states[id];
  for (const old of w.people[id] ?? []) removeEntity(zone, old);
  const people: number[] = w.people[id] = [];
  if (s.owner === 'ai') return;

  const put = (role: InteractableId, name: string, x: number, z: number, yaw: number): void => {
    const at = resolveCollisions(zone.collision, x, z, 0.5);
    const e = createNpc(zone.nextId(), role, name, id, at.x, at.z, yaw, zone.collision);
    addEntity(zone, e);
    people.push(e.id);
  };
  const { giver, storehouse } = nodePoints(id);
  put('elder', ELDERS[id], giver.x, giver.z, giver.yaw);
  // Goods are there at every size, even among ruins: a supply run can always be finished.
  put('storehouse_chest', 'Storehouse', storehouse.x, storehouse.z, 0.9);
  put('supply_crate', 'Supply Crate', storehouse.x + 1.9, storehouse.z + 0.6, 0.4);
  if (w.travel && id === 'dawnhold') putWaystone(w, people);
  if (!isRefuge(s)) return;

  const rng = mulberry32(hashString(`${id}:folk:${s.tier}`));
  const somewhere = (d0: number, d1: number): { x: number; z: number } | null => {
    for (let i = 0; i < 30; i++) {
      const a = rng() * Math.PI * 2, d = d0 + rng() * (d1 - d0);
      const x = node.x + Math.sin(a) * d, z = node.z + Math.cos(a) * d;
      if (isClear(zone.collision, x, z, 0.9)) return { x, z };
    }
    return null;
  };
  const merchant = somewhere(6, 9);
  if (merchant) put('merchant', 'Trader', merchant.x, merchant.z, Math.atan2(node.x - merchant.x, node.z - merchant.z));
  for (let i = 0; i < 2 + s.tier; i++) {
    const spot = somewhere(7, 17);
    if (spot) put('villager', 'Villager', spot.x, spot.z, rng() * Math.PI * 2);
  }
  // A pair of eyes at every road, just inside the safe ground and beside the way, not on it.
  for (const exit of roadExits[id]) {
    const d = TOWN_RADIUS[s.tier]! - 3.5, a = exit + 3.6 / d;
    put('guard', 'Town Guard', node.x + Math.sin(a) * d, node.z + Math.cos(a) * d, exit);
  }
}

function putWaystone(w: LivingWorld, people: number[]): void {
  const { zone } = w, { x, z } = NODES.dawnhold;
  // Stands exactly on the waystone building, so it must not be pushed out of its collider.
  const e = createNpc(zone.nextId(), 'waystone', 'Waystone to the Proving Field', 'dawnhold', x, z, 0, zone.collision);
  e.radius = 0.9;
  addEntity(zone, e);
  people.push(e.id);
}

/** The way back, beside the sandbox spawn. */
export function addSandboxWaystone(zone: Zone): void {
  const { x, z } = zone.def.spawn;
  const e = createNpc(zone.nextId(), 'waystone', 'Waystone to Dawnhold', null, x + 3.4, z + 0.8, 0, zone.collision);
  e.radius = 0.9;
  addEntity(zone, e);
}

// ── Guards ──────────────────────────────────────────────────────────────────────

const GUARD_REACH = 18;
const GUARD_INTERVAL_MS = 700;
/** Two bolts end anything that chases a player to the gate, whatever its level. */
const GUARD_SHARE = 0.55;
/** Against an army they only buy time: one of them needs a quarter of a minute per soldier. */
const GUARD_SHARE_SIEGE = 0.05;
const BOLT_SPEED = 42;

const near: Entity[] = [];

/** Guards shoot whatever is fighting within reach of their gate. They never leave their post. */
export function runGuards(zone: Zone): void {
  const w = zone.living;
  if (!w || zone.players.size === 0) return;
  for (const id of NODE_IDS) {
    if (!isRefuge(w.states[id])) continue;
    for (const npcId of w.people[id] ?? []) {
      const g = zone.npcs.get(npcId);
      if (g?.role === 'guard' && zone.now >= g.nextSwingAt) watch(zone, g);
    }
  }
}

function watch(zone: Zone, g: NpcEntity): void {
  let foe: Entity | null = null;
  for (const e of zone.grid.query(g.move.x, g.move.z, GUARD_REACH, near)) {
    // Nobody at the gate expects two crossbows to stop Morghul.
    if (e.kind === 'enemy' && (e.state === 'combat' || e.march?.yard) && e.state !== 'dead' && e.def.rank !== 'boss' && (!foe || distance(g, e) < distance(g, foe))) foe = e;
  }
  if (!foe) { g.nextSwingAt = zone.now + 250; return; }
  g.nextSwingAt = zone.now + GUARD_INTERVAL_MS;
  g.move.yaw = Math.atan2(foe.move.x - g.move.x, foe.move.z - g.move.z);
  const hitAt = zone.now + (distance(g, foe) / BOLT_SPEED) * 1000;
  emitFire(zone, g, null, foe.id, hitAt);
  // Scaled to the victim: a guard is a rule of the place, not a combatant with a level.
  const payload: Payload = { abil: null, school: 'holy', effects: [{ t: 'damage', base: foe.stats.maxHp * (foe.kind === 'enemy' && foe.march && !foe.march.patrol ? GUARD_SHARE_SIEGE : GUARD_SHARE), coeff: 0 }], kind: 'auto' };
  launch(zone, { at: hitAt, by: { ...snapshotAttacker(g), level: foe.level, crit: 0, threat: 0 }, payload, targets: [foe.id], zone: null });
}
