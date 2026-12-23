import { MAX_LEVEL } from './constants.ts';
import { CLASSES } from './data/classes.ts';
import type { EnemyDef } from './data/enemies.ts';
import type { AuraDef, ClassId, School } from './data/types.ts';
import { capShare, gearStats, ratingsAt } from './items/stats.ts';
import type { ItemInstance } from './items/types.ts';
import type { Rng } from './rng.ts';

/**
 * `crit`, `haste`, `guard` and `spirit` are shares: 0.05 is five percent. `haste`: auto-attacks and casts take less time.
 * `guard`: less damage taken, of every kind. `spirit`: more healing done, and mana and focus come back faster.
 */
export interface CombatStats { maxHp: number; power: number; armor: number; crit: number; haste: number; guard: number; spirit: number }

/** What makes somebody stronger than their class and level. Each part comes from a pure function of its own; nobody else adds to it. */
export interface StatSources {
  /** Everything worn, in any order. */
  gear?: Iterable<ItemInstance | null | undefined>;
}

export function playerStats(classId: ClassId, level: number, { gear }: StatSources = {}): CombatStats {
  const c = CLASSES[classId];
  const l = level - 1;
  const worn = gearStats(gear ?? []), share = ratingsAt(worn, level);
  return {
    maxHp: c.hp.base + c.hp.perLevel * l + (worn.hp ?? 0),
    power: c.power.base + c.power.perLevel * l + (worn.power ?? 0),
    armor: c.armor.base + c.armor.perLevel * l + (worn.armor ?? 0),
    crit: capShare('crit', c.critChance + share.crit), haste: capShare('haste', share.haste), guard: capShare('guard', share.guard), spirit: capShare('spirit', share.spirit),
  };
}

export function enemyStats(def: EnemyDef, level: number): CombatStats {
  const l = Math.max(0, level - def.level);
  return { maxHp: Math.round(def.hp + def.hpPerLevel * l), power: def.power + def.powerPerLevel * l, armor: def.armor + 6 * l, crit: 0.04, haste: 0, guard: 0, spirit: 0 };
}

/** How long something takes for somebody this quick. Used by the server and by the client's prediction, which have to agree to the millisecond. */
export const hasted = (ms: number, haste: number): number => (haste > 0 ? Math.round(ms / (1 + haste)) : ms);

/** Physical mitigation with diminishing returns, scaled to the attacker so armor ages with level. */
export function armorMitigation(armor: number, attackerLevel: number): number {
  if (armor <= 0) return 0;
  return Math.min(0.7, armor / (armor + 95 + 42 * attackerLevel));
}

export const CRIT_MULT = 1.75;

export interface DamageInput {
  base: number; coeff: number; school: School;
  attacker: { power: number; crit: number; level: number; doneMult: number };
  defender: { armor: number; level: number; takenMult: number };
}

/** Level gap nudge: ±4% per level, capped, so over-levelled content hurts without one-shotting. */
export function levelGapMult(attackerLevel: number, defenderLevel: number): number {
  return Math.max(0.6, Math.min(1.4, 1 + 0.04 * (attackerLevel - defenderLevel)));
}

export function rollDamage(i: DamageInput, rng: Rng, canCrit = true): { amount: number; crit: boolean } {
  const crit = canCrit && rng() < i.attacker.crit;
  let v = (i.base + i.coeff * i.attacker.power) * (0.94 + rng() * 0.12);
  if (crit) v *= CRIT_MULT;
  if (i.school === 'physical') v *= 1 - armorMitigation(i.defender.armor, i.attacker.level);
  v *= i.attacker.doneMult * i.defender.takenMult * levelGapMult(i.attacker.level, i.defender.level);
  return { amount: i.defender.takenMult <= 0 ? 0 : Math.max(1, Math.round(v)), crit };
}

export function rollHeal(base: number, coeff: number, power: number, critChance: number, rng: Rng, canCrit = true): { amount: number; crit: boolean } {
  const crit = canCrit && rng() < critChance;
  return { amount: Math.max(1, Math.round((base + coeff * power) * (0.95 + rng() * 0.1) * (crit ? 1.5 : 1))), crit };
}

export interface AuraMods { speed: number; taken: number; /** Of physical damage, on top of `taken`. */ takenPhysical: number; done: number; threat: number; /** Auto-attack speed. */ haste: number; stunned: boolean }

/** Slows do not stack: strongest wins. Everything else multiplies. */
export function auraMods(auras: Iterable<{ def: AuraDef; stacks: number }>): AuraMods {
  const m: AuraMods = { speed: 1, taken: 1, takenPhysical: 1, done: 1, threat: 1, haste: 1, stunned: false };
  let slow = 1, haste = 1;
  for (const { def } of auras) {
    if (def.speedMult !== undefined) { if (def.speedMult < 1) slow = Math.min(slow, def.speedMult); else haste = Math.max(haste, def.speedMult); }
    if (def.damageTakenMult !== undefined) m.taken *= def.damageTakenMult;
    if (def.physicalTakenMult !== undefined) m.takenPhysical *= def.physicalTakenMult;
    if (def.attackSpeedMult !== undefined) m.haste *= def.attackSpeedMult;
    if (def.damageDoneMult !== undefined) m.done *= def.damageDoneMult;
    if (def.threatMult !== undefined) m.threat *= def.threatMult;
    if (def.stun) m.stunned = true;
  }
  m.speed = m.stunned ? 0 : slow * haste;
  return m;
}

// ── Progression ─────────────────────────────────────────────────────────────────

/**
 * XP needed to go from `level` to `level + 1`. Tuned by playing it out (tests/bots/leveling.ts):
 * a solo player who only kills reaches the cap in about 9 hours, the first level in one minute
 * and the last one in about an hour. Quests come on top and shorten that.
 */
export function xpToNext(level: number): number {
  if (level >= MAX_LEVEL) return 0;
  return 200 + 280 * (level - 1) + 104 * (level - 1) ** 2;
}

export function xpForKill(baseXp: number, enemyLevel: number, playerLevel: number, groupSize: number): number {
  const gap = enemyLevel - playerLevel;
  if (gap <= -7) return 0;
  const scale = 1 + 0.12 * (enemyLevel - 1);
  const gapMult = gap >= 0 ? Math.min(1.3, 1 + gap * 0.06) : Math.max(0, 1 + gap * 0.14);
  // Sharing costs a little, never punishes: 1, .75, .62, .55, .5 each.
  const share = groupSize <= 1 ? 1 : 0.4 + 0.7 / groupSize;
  return Math.round(baseXp * scale * gapMult * share);
}

export function applyXp(level: number, xp: number, gain: number): { level: number; xp: number; levelsGained: number } {
  let l = level, x = xp + Math.max(0, gain), gained = 0;
  while (l < MAX_LEVEL && x >= xpToNext(l)) { x -= xpToNext(l); l++; gained++; }
  return { level: l, xp: l >= MAX_LEVEL ? 0 : x, levelsGained: gained };
}
