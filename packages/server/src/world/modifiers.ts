import { NODES, nodeAt, type MobAffix, type NodeId } from '@frontier/shared';
import type { Attacker } from '../sim/combat/model.ts';
import type { Entity } from '../sim/entities.ts';
import type { Zone } from '../sim/zone.ts';
import { cry, type LivingWorld } from './living.ts';
import { boonsAt } from './settlements/counter.ts';
import type { ModifierRecord } from './types.ts';

/** Temporary effects on one node or on the whole frontier. They end by the game clock. */

export function addModifier(w: LivingWorld, m: ModifierRecord): void {
  w.war.modifiers = [...w.war.modifiers.filter((o) => o.id !== m.id), m];
  changed(w);
}

export function expireModifiers(w: LivingWorld): void {
  const over = w.war.modifiers.filter((m) => m.untilDay <= w.day);
  if (over.length === 0) return;
  for (const m of over) if (m.kind === 'boss' && m.node) cry(w, `${m.payload.label} has grown tired of waiting and left the land around ${NODES[m.node].name}.`);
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
  if (zone.towns && by.kind === 'player' && dst.kind === 'enemy') return boonsAt(zone, dst.move.x, dst.move.z).damage;
  const w = zone.living;
  if (!w || w.war.modifiers.length === 0 || by.kind !== 'player' || dst.kind !== 'enemy') return 1;
  const ground = nodeAt(dst.move.x, dst.move.z);
  if (ground === null || w.states[ground].owner !== 'ai') return 1;
  let mult = 1;
  for (const m of w.war.modifiers) if (m.node === null || m.node === ground) mult *= m.payload.damageMult ?? 1;
  return mult;
}

export const removeModifier = (w: LivingWorld, id: string): void => {
  if (!w.war.modifiers.some((m) => m.id === id)) return;
  w.war.modifiers = w.war.modifiers.filter((m) => m.id !== id);
  changed(w);
};

/** What the enemies of this node are right now. */
export function affixAt(w: LivingWorld, node: NodeId | null): MobAffix | null {
  if (node === null) return null;
  for (const m of w.war.modifiers) if (m.kind === 'affix' && m.node === node) return m.payload.affix ?? null;
  return null;
}

/** Added luck for whoever loots someone who fell here. */
export function spoilsBonus(zone: Zone, e: Entity): number {
  const w = zone.living;
  if (!w || w.war.modifiers.length === 0) return 0;
  const ground = nodeAt(e.move.x, e.move.z);
  let bonus = 0;
  for (const m of w.war.modifiers) if (m.node === null || m.node === ground) bonus += m.payload.rarityBonus ?? 0;
  return bonus;
}
