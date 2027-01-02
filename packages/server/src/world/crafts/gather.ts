import { AT_HOME, regionAt, WORLD_ABILITIES, type AbilityDef } from '@frontier/shared';
import { PACE, isOldOne, stepFor } from '@frontier/shared/frontline';
import { NODE_REACH, givesAt, REACH_SLACK, hideOf, isGrown, takeNode, type CraftNode } from '@frontier/shared/crafts';
import type { EnemyEntity, NpcEntity, PlayerEntity } from '../../sim/entities.ts';
import { startWork } from '../../sim/combat/playerCasts.ts';
import { sendInventory } from '../../sim/combat/loot.ts';
import { canSee, edgeDistance } from '../../sim/combat/rules.ts';
import { emitAt, type Zone } from '../../sim/zone.ts';
import { noteGathered } from '../frontline/deep/trip.ts';
import { changePurse } from '../purse.ts';
import { INTERACT_RANGE } from '../questGiver.ts';
import { advance, openGoals } from '../vale/tales.ts';
import { abilOf, setCrafts, wantsHides } from './state.ts';

/** Taking materials: out of the ground, off a trunk, off a beast. What one has taken is gone for oneself and for nobody else. */

const refuse = (p: PlayerEntity, text: string): void => { p.outbox.push({ t: 'notice', text, kind: 'error' }); };
/** Three beats of work, unless the hands or the feet are busy already. */
export function begin(zone: Zone, p: PlayerEntity, def: AbilityDef, on: number, at: number): boolean {
  if (p.casting || p.mods.stunned) return false;
  // The client has drawn its bar already and needs a clear no.
  if (p.control.moving) { emitAt(zone, { e: 'castStop', src: p.id, abil: def.id, reason: 'moved' }, p.move.x, p.move.z, p.id); return false; }
  startWork(zone, p, def, on, at);
  return p.casting !== null;
}

/** Into the stores, seen to fall, and counted for whoever has been sent for it. */
export function gain(zone: Zone, p: PlayerEntity, id: string, n: number, from: 'node' | 'hide', at: { x: number; z: number }): void {
  const had = p.inv.goods[id] ?? 0; p.inv = changePurse(p.inv, 0, { [id]: n }); if (zone.front) noteGathered(zone, p, id, n, had);
  emitAt(zone, { e: 'loot', items: [], goods: { [id]: n }, from }, at.x, at.z, p.id);
  sendInventory(p);
  for (const { tale, i, goal } of openGoals(p, 'gather')) if (goal.of.includes(id)) for (let k = 0; k < n; k++) advance(p, tale.id, i);
}

// ── Nodes ───────────────────────────────────────────────────────────────────────
export const grownFor = (p: PlayerEntity, n: CraftNode): boolean => isGrown(p.crafts, n.id, Date.now());
/** A tree stands in its own way: one looks at the bark, and not at the middle of the trunk. */
function beforeIt(p: PlayerEntity, e: NpcEntity, r: number): NpcEntity {
  const dx = e.move.x - p.move.x, dz = e.move.z - p.move.z, d = Math.hypot(dx, dz) || 1, k = Math.max(0, d - r - 0.2) / d;
  return { ...e, move: { ...e.move, x: p.move.x + dx * k, z: p.move.z + dz * k } };
}
export function gatherAt(zone: Zone, p: PlayerEntity, e: NpcEntity, at: number): void {
  const n = e.craft!.node!;
  if (!grownFor(p, n)) return refuse(p, 'You have already gathered this. Come back later.');
  if (Math.hypot(p.move.x - n.x, p.move.z - n.z) > NODE_REACH + REACH_SLACK) return refuse(p, 'Too far away.');
  // Nettles grow along the outside of a wall, too.
  if (!canSee(zone, p, n.tree ? beforeIt(p, e, n.tree.r) : e)) return refuse(p, 'There is something in the way.');
  if (p.engaged) return refuse(p, 'You can\'t do that in combat.');
  begin(zone, p, WORLD_ABILITIES[abilOf(n.material.family)], e.id, at);
}
export function finishGather(zone: Zone, p: PlayerEntity, e: NpcEntity): boolean {
  const n = e.craft!.node!;
  if (!grownFor(p, n)) return false;
  setCrafts(p, takeNode(p.crafts, n, Date.now()));
  gain(zone, p, n.material.id, givesAt(n.material) * (n.tree?.gives ?? 1), 'node', n);
  return true;
}

// ── Hides ───────────────────────────────────────────────────────────────────────
/** How long a body with a hide on it waits after it has been emptied, and once there is nothing left on it. */
const HIDE_WAITS_MS = 25_000, BARE_MS = 2500;
/** It has fallen: whoever had a share in it, and has shown an interest in such things, may have a hide. */
export function leaveHides(zone: Zone, e: EnemyEntity, earners: readonly PlayerEntity[]): void {
  const h = zone.dungeon ? null : hideOf(e.def, e.level); if (!h) return;
  const all = earners.filter(wantsHides), rare = AT_HOME || isOldOne(e.def.id) || e.def.rank === 'champion' || e.def.rank === 'boss';
  // Beyond the portal two hundred of them fall in an hour, and most have been torn to rags doing it: now and then one is worth taking, for one of those who had a part in it (frontline/gear/pace.ts).
  const who = (rare ? all : all.filter(() => zone.rng() < PACE.hide[stepFor(e.level)] / all.length)).map((p) => p.id);
  if (who.length) e.hides = new Set(who);
}
/** After the loot, or both would want the same key. */
export const canSkin = (e: EnemyEntity, playerId: number): boolean => e.hides !== null && e.hides.has(playerId) && !(e.loot?.has(playerId) ?? false);
/** Emptied: how long it stays. */
export const lingers = (zone: Zone, e: EnemyEntity, else_: number): number => zone.now + (e.hides ? HIDE_WAITS_MS : else_);

const near = (p: PlayerEntity, e: EnemyEntity): boolean => edgeDistance(p, e) <= INTERACT_RANGE;
export function skin(zone: Zone, p: PlayerEntity, id: number, at: number): void {
  const e = zone.enemies.get(id);
  // A stale click, not worth a message.
  if (p.state === 'dead' || !e || !canSkin(e, p.id)) return;
  if (!near(p, e)) return refuse(p, 'Too far away.');
  if (p.engaged) return refuse(p, 'You can\'t do that in combat.');
  if (begin(zone, p, WORLD_ABILITIES.use_gather_hide, e.id, at)) e.corpseUntil = Math.max(e.corpseUntil, zone.now + BARE_MS * 2);
}
export function finishSkin(zone: Zone, p: PlayerEntity, e: EnemyEntity): boolean {
  const hide = hideOf(e.def, e.level, zone.front ? regionAt(e.move.x, e.move.z) : null);
  if (!hide || !canSkin(e, p.id) || !near(p, e)) return false;
  e.hides!.delete(p.id);
  if (e.hides!.size === 0) { e.hides = null; if (!e.loot) e.corpseUntil = Math.min(e.corpseUntil, zone.now + BARE_MS); }
  gain(zone, p, hide.id, hide.n, 'hide', e.move);
  // From now on it is asked again: one has begun.
  if (!wantsHides(p)) setCrafts(p, { ...p.crafts, taken: { ...p.crafts.taken, 'any:hide': Date.now() + 14 * 60_000 } });
  return true;
}
