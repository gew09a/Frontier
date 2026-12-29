import { AT_HOME, CLASSES, TICK_MS, talentMods, type School } from '@frontier/shared';
import { traitsOf, type EnemyEntity, type Entity, type PlayerEntity } from '../entities.ts';
import { forEach } from '../faults.ts';
import type { Zone } from '../zone.ts';
import { dropPeacefulAuras } from './auras.ts';
import { emitFire, impactDelay, launch } from './effects.ts';
import type { Payload } from './model.ts';
import { gainResource } from './resources.ts';
import { canSee, edgeDistance, inPlayerRange, snapshotAttacker, onLevel } from './rules.ts';

interface AutoDef { base: number; coeff: number; school: School; intervalMs: number; impactDelayMs: number; projectileSpeed?: number }

const payloads = new WeakMap<AutoDef, Map<string, Payload>>();
/** The blow, and what clings to the weapon of someone with an `onHit` aura. */
function payloadFor(auto: AutoDef, src: Entity): Payload {
  let onHit = '';
  for (const a of src.activeAuras) if (a.def.onHit) onHit = a.def.onHit;
  let known = payloads.get(auto);
  if (!known) payloads.set(auto, known = new Map());
  let p = known.get(onHit);
  if (!p) known.set(onHit, p = { abil: null, school: auto.school, effects: [{ t: 'damage', base: auto.base, coeff: auto.coeff }, ...(onHit ? [{ t: 'aura', aura: onHit, on: 'target' } as const] : [])], kind: 'auto' });
  return p;
}

function swing(zone: Zone, src: Entity, target: Entity, auto: AutoDef): void {
  const hitAt = zone.now + impactDelay(src, target, { projectileSpeed: auto.projectileSpeed ?? 0, impactDelayMs: auto.impactDelayMs });
  emitFire(zone, src, null, target.id, hitAt);
  // A swing that was due within this tick keeps its rhythm; a late one starts a new rhythm now.
  const due = src.nextSwingAt > zone.now - TICK_MS ? src.nextSwingAt : zone.now;
  const talents = src.kind === 'player' ? talentMods(traitsOf(src)).self : null, by = snapshotAttacker(src);
  if (talents) by.skill = 1 + talents.autoDamage;
  src.nextSwingAt = due + auto.intervalMs / (src.mods.haste * (1 + src.stats.haste + (talents?.autoHaste ?? 0)));
  launch(zone, { at: hitAt, by, payload: payloadFor(auto, src), targets: [target.id], zone: null });
}

/** Weapons that reach farther than this are shot, not swung. */
const MELEE_M = 6;

export const runPlayerSwings = (zone: Zone): void => forEach(zone, zone.players, 'swinging', playerSwing);

function playerSwing(zone: Zone, p: PlayerEntity): void {
  if (!p.self.auto) return;
  const target = p.target === null ? undefined : zone.enemies.get(p.target);
  if (p.state === 'dead' || !target || target.state === 'dead') { p.self.auto = false; return; }
  if (p.casting || p.mods.stunned || target.state === 'evade' || zone.now < p.nextSwingAt) return;
  // Whoever has just been sung to sleep is not woken by one's own wand: the weapon waits until he is up, or until another one is looked at. Second world only.
  if (!AT_HOME && target.activeAuras.some((a) => a.def.fragile)) return;
  const { auto } = CLASSES[p.classId];
  // Bow and wand need a steady hand. The swing is not lost, it goes off with the first moment of standing still.
  if (auto.range > MELEE_M && p.control.moving) return;
  if (!inPlayerRange(p, target, auto.range) || (auto.range <= MELEE_M && !onLevel(zone, p, target)) || !canSee(zone, p, target)) return;
  dropPeacefulAuras(zone, p);
  gainResource(p, auto.resourceGain + talentMods(traitsOf(p)).self.autoGain);
  swing(zone, p, target, auto);
}

/** Returns true when it attacked. */
export function enemySwing(zone: Zone, e: EnemyEntity, target: PlayerEntity): boolean {
  if (zone.now < e.nextSwingAt || edgeDistance(e, target) > e.def.auto.range || (e.def.auto.range <= MELEE_M && !onLevel(zone, e, target)) || !canSee(zone, e, target)) return false;
  swing(zone, e, target, zone.dungeon?.autoOf(e) ?? e.def.auto);
  return true;
}
