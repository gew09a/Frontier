import { nodeAt, type NodeId } from '@frontier/shared';
import type { Attacker } from '../sim/combat/model.ts';
import type { Entity } from '../sim/entities.ts';
import type { Zone } from '../sim/zone.ts';
import type { LivingWorld } from './living.ts';
import type { ModifierRecord } from './types.ts';

/** Temporary effects on one node or on the whole frontier. They end by the game clock. */

export function addModifier(w: LivingWorld, m: ModifierRecord): void {
  w.war.modifiers = [...w.war.modifiers.filter((o) => o.id !== m.id), m];
  changed(w);
}

export function expireModifiers(w: LivingWorld): void {
  if (!w.war.modifiers.some((m) => m.untilDay <= w.day)) return;
  w.war.modifiers = w.war.modifiers.filter((m) => m.untilDay > w.day);
  changed(w);
}

function changed(w: LivingWorld): void {
  w.war.unsaved.modifiers = true;
  w.war.tell = 'now';
  w.saveSoon = true;
}

export function nodeXpMult(w: LivingWorld, id: NodeId): number {
  let mult = 1;
  for (const m of w.war.modifiers) if (m.node === null || m.node === id) mult *= m.payload.nodeXpMult ?? 1;
  return mult;
}

/** What players' blows are worth against someone standing on enemy ground. Asked for every hit. */
export function strikeMult(zone: Zone, by: Attacker, dst: Entity): number {
  const w = zone.living;
  if (!w || w.war.modifiers.length === 0 || by.kind !== 'player' || dst.kind !== 'enemy') return 1;
  const ground = nodeAt(dst.move.x, dst.move.z);
  if (ground === null || w.states[ground].owner !== 'ai') return 1;
  let mult = 1;
  for (const m of w.war.modifiers) if (m.node === null || m.node === ground) mult *= m.payload.damageMult ?? 1;
  return mult;
}
