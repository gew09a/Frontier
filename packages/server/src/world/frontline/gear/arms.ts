import type { AbilityDef } from '@frontier/shared';
import { ARMS, armsIn, armsOf, type ArmsDef, type ArmsId } from '@frontier/shared/frontline';
import { applyAura, refreshAuras, removeAuras } from '../../../sim/combat/auras.ts';
import { recalcStats } from '../../../sim/combat/progression.ts';
import { snapshotAttacker } from '../../../sim/combat/rules.ts';
import { createNpc, type EnemyEntity, type NpcEntity, type PlayerEntity } from '../../../sim/entities.ts';
import { addEntity, removeEntity, type Zone } from '../../../sim/zone.ts';
import { getOff } from '../../riding.ts';

/**
 * Weapons off the battlefield (shared/src/frontline/gear/arms.ts). What somebody has in his hands is an aura on him: it
 * says which it is and how many blows are left in it, everybody sees it, and it goes when he falls. So nothing has to be
 * remembered here but what lies on the ground and which blows are still on their way down.
 */
interface Field { lying: Map<number, { id: ArmsId; until: number }>; falling: { p: PlayerEntity; aura: string; at: number }[]; holding: WeakMap<PlayerEntity, string | null> }
const fields = new WeakMap<Zone, Field>();
const fieldOf = (zone: Zone): Field => { let f = fields.get(zone); if (!f) fields.set(zone, f = { lying: new Map(), falling: [], holding: new WeakMap() }); return f; };
export const armsHeld = (p: PlayerEntity): ArmsDef | null => (p.activeAuras.length === 0 ? null : armsIn(p.activeAuras.map((a) => a.def)));

/** Somebody big has fallen, and it lies beside him. */
export function leaveArms(zone: Zone, e: EnemyEntity): void {
  const id = armsOf(e.def);
  if (id) layArms(zone, id, e.move.x + Math.cos(e.move.yaw) * (e.radius + 0.7), e.move.z - Math.sin(e.move.yaw) * (e.radius + 0.7), e.move.yaw + 0.6);
}
export function layArms(zone: Zone, id: ArmsId, x: number, z: number, yaw = 0): NpcEntity {
  const def = ARMS[id], e = createNpc(zone.nextId(), 'thing', def.name, null, x, z, yaw, zone.collision, { thing: def.thing });
  addEntity(zone, e);
  fieldOf(zone).lying.set(e.id, { id, until: zone.now + def.liesMs });
  return e;
}
export const isArms = (zone: Zone, e: NpcEntity): boolean => e.role === 'thing' && fields.get(zone)?.lying.has(e.id) === true;

/** F: it is his. Whatever he had taken up before drops beside him with nothing left in it. */
export function takeUp(zone: Zone, p: PlayerEntity, e: NpcEntity): void {
  const f = fieldOf(zone), there = f.lying.get(e.id);
  if (!there || p.casting || p.mods.stunned) return;
  if (p.mount !== null && !getOff(zone, p)) return;
  f.lying.delete(e.id);
  removeEntity(zone, e.id);
  removeAuras(zone, p, (a) => a.def.id.startsWith('arms_'));
  applyAura(zone, p, ARMS[there.id].aura, snapshotAttacker(p), zone.now);
}

/** He has just struck with it, or let go of it. */
export function strikeWithArms(zone: Zone, p: PlayerEntity, def: Pick<AbilityDef, 'id' | 'impactDelayMs'>): void {
  const held = armsHeld(p);
  if (!held) return;
  if (def.id === held.letGo) removeAuras(zone, p, (a) => a.def.id === held.aura);
  else fieldOf(zone).falling.push({ p, aura: held.aura, at: zone.now + def.impactDelayMs });
}

/** Every tick, after everybody has acted: blows that have landed, hands that hold something else than a moment ago, and what has lain there long enough. */
export function runArms(zone: Zone): void {
  const f = fields.get(zone);
  if (!f) return;
  if (f.falling.length > 0) f.falling = f.falling.filter((b) => {
    if (b.at > zone.now) return true;
    const a = b.p.activeAuras.find((x) => x.def.id === b.aura);
    // It comes apart with the last blow, not before it.
    if (a && a.stacks > 1) { a.stacks--; refreshAuras(b.p); } else if (a) removeAuras(zone, b.p, (x) => x === a);
    return false;
  });
  for (const p of zone.players.values()) {
    const now = armsHeld(p)?.id ?? null;
    if ((f.holding.get(p) ?? null) === now) continue;
    f.holding.set(p, now);
    recalcStats(p);
  }
  for (const [id, l] of f.lying) if (l.until <= zone.now || !zone.npcs.has(id)) { f.lying.delete(id); removeEntity(zone, id); }
}
