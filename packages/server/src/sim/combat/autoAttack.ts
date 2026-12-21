import { CLASSES, TICK_MS, type School } from '@frontier/shared';
import type { EnemyEntity, Entity, PlayerEntity } from '../entities.ts';
import type { Zone } from '../zone.ts';
import { dropPeacefulAuras } from './auras.ts';
import { emitFire, impactDelay, launch } from './effects.ts';
import type { Payload } from './model.ts';
import { gainResource } from './resources.ts';
import { canSee, edgeDistance, inPlayerRange, snapshotAttacker } from './rules.ts';

interface AutoDef { base: number; coeff: number; school: School; intervalMs: number; impactDelayMs: number; projectileSpeed?: number }

const payloads = new WeakMap<AutoDef, Payload>();
function payloadFor(auto: AutoDef): Payload {
  let p = payloads.get(auto);
  if (!p) payloads.set(auto, p = { abil: null, school: auto.school, effects: [{ t: 'damage', base: auto.base, coeff: auto.coeff }], kind: 'auto' });
  return p;
}

function swing(zone: Zone, src: Entity, target: Entity, auto: AutoDef): void {
  const hitAt = zone.now + impactDelay(src, target, { projectileSpeed: auto.projectileSpeed ?? 0, impactDelayMs: auto.impactDelayMs });
  emitFire(zone, src, null, target.id, hitAt);
  // A swing that was due within this tick keeps its rhythm; a late one starts a new rhythm now.
  const due = src.nextSwingAt > zone.now - TICK_MS ? src.nextSwingAt : zone.now;
  src.nextSwingAt = due + auto.intervalMs;
  launch(zone, { at: hitAt, by: snapshotAttacker(src), payload: payloadFor(auto), targets: [target.id], zone: null });
}

export function runPlayerSwings(zone: Zone): void {
  for (const p of zone.players.values()) if (p.self.auto) playerSwing(zone, p);
}

function playerSwing(zone: Zone, p: PlayerEntity): void {
  const target = p.target === null ? undefined : zone.enemies.get(p.target);
  if (p.state === 'dead' || !target || target.state === 'dead') { p.self.auto = false; return; }
  if (p.casting || p.mods.stunned || target.state === 'evade' || zone.now < p.nextSwingAt) return;
  const { auto } = CLASSES[p.classId];
  if (!inPlayerRange(p, target, auto.range) || !canSee(zone, p, target)) return;
  dropPeacefulAuras(zone, p);
  gainResource(p, auto.resourceGain);
  swing(zone, p, target, auto);
}

/** Returns true when it attacked. */
export function enemySwing(zone: Zone, e: EnemyEntity, target: PlayerEntity): boolean {
  if (zone.now < e.nextSwingAt || edgeDistance(e, target) > e.def.auto.range || !canSee(zone, e, target)) return false;
  swing(zone, e, target, e.def.auto);
  return true;
}
