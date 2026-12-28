import { trueDx } from './caves/under.ts';
import { apart, type Placed } from './diving.ts';
import { DIVING } from './movement.ts';
import { MAX_LEVEL } from './constants.ts';
import { CLASSES } from './data/classes.ts';
import type { EnemyDef } from './data/enemies.ts';
import type { AuraDef, ClassId, Effect, School } from './data/types.ts';
import { BASE_LEVEL, strengthIn } from './frontline/gear/strength.ts';
import { AT_HOME } from './which.ts';
import { capShare, gearStats, ratingsAt } from './items/stats.ts';
import type { ItemInstance } from './items/types.ts';
import { killScale, xpToNext } from './ladder.ts';
import type { Rng } from './rng.ts';
import { NO_TALENTS, talentMods } from './talents/mods.ts';
import type { Talents } from './talents/types.ts';

/**
 * `crit`, `haste`, `guard` and `spirit` are shares: 0.05 is five percent. `haste`: auto-attacks and casts take less time.
 * `guard`: less damage taken, of every kind. `spirit`: more healing done, and mana and focus come back faster.
 */
export interface CombatStats { maxHp: number; power: number; armor: number; crit: number; haste: number; guard: number; spirit: number }

/** What makes somebody stronger than their class and level. Each part comes from a pure function of its own; nobody else adds to it. */
export interface StatSources {
  /** Everything worn, in any order. */
  gear?: Iterable<ItemInstance | null | undefined>;
  talents?: Talents;
}

export function playerStats(classId: ClassId, level: number, { gear, talents = NO_TALENTS }: StatSources = {}): CombatStats {
  const c = CLASSES[classId];
  // In the second world everybody has the same body, and only gear makes somebody more than that (frontline/gear/scale.ts).
  const all = [...gear ?? []], l = (AT_HOME ? level : BASE_LEVEL) - 1;
  // Talents are shares of what class and gear give, so they are worth as much in rags as in plate.
  const worn = gearStats(all), share = ratingsAt(worn, AT_HOME ? level : strengthIn(all)), t = talentMods(talents).stats;
  return {
    maxHp: Math.round((c.hp.base + c.hp.perLevel * l + (worn.hp ?? 0)) * (1 + t.hp)),
    power: (c.power.base + c.power.perLevel * l + (worn.power ?? 0)) * (1 + t.power),
    armor: (c.armor.base + c.armor.perLevel * l + (worn.armor ?? 0)) * (1 + t.armor),
    crit: capShare('crit', c.critChance + share.crit + t.crit), haste: capShare('haste', share.haste), guard: capShare('guard', share.guard), spirit: capShare('spirit', share.spirit),
  };
}

/** Clothes for one's level make this much of the life one was born with, in all three classes alike. */
const DRESSED = 1.35;
/** The life of somebody dressed for his level. What a dungeon punishes is a share of this: better clothes than that are worth having, and cloth pays no more for a mistake than mail. */
export const dressedLife = (classId: ClassId, level: number): number => Math.round(CLASSES[classId].hp.base + CLASSES[classId].hp.perLevel * (level - 1)) * DRESSED;

/**
 * From level 10 on, players grow faster than their class and gear: ability ranks (7% each, one per
 * five levels) and talents (35 to 45% of a finished build). Enemies answer with the same, so that a
 * fight of equals takes as long at 45 as at 5. Measured with tests/bots/talentLab.ts.
 */
const ANSWER_FROM = 10;
/** Per level above that: of health, and of power. Players hit harder, but get hurt for the same share of their health. */
const ANSWER_HP = 0.03, ANSWER_POWER = 0.008;
/**
 * Ordinary enemies: fights grow a little from 10 to 15, because a bar with ten things on it wants time to be used, and then
 * stay as long as they are there. The owner played the teens on 2026-12-23 and called them great, so 15 is the measure for
 * everything above. (They once went on growing, to twice that at 50.) Measured with tests/bots/realmBalance.ts, held by fightLength.test.ts.
 */
const TEENS = 5, LINGER = 0.036, KEEP_HP = 0.024, KEEP_POWER = 0.0011;
export function enemyAnswer(level: number, rank: EnemyDef['rank'] = 'normal'): { hp: number; power: number } {
  const l = Math.max(0, level - ANSWER_FROM), plain = (n: number): { hp: number; power: number } => ({ hp: 1 + ANSWER_HP * n, power: 1 + ANSWER_POWER * n });
  if (rank !== 'normal') return plain(l);
  const young = Math.min(TEENS, l), at = plain(young), linger = LINGER * young, over = l - young;
  // What takes longer to fall must not hurt longer as well: half of it is taken back from its blows.
  return { hp: at.hp * (1 + linger) * ((1 + KEEP_HP * l) / (1 + KEEP_HP * young)), power: (at.power / (1 + linger / 2)) * (1 - KEEP_POWER * over) };
}

export function enemyStats(def: EnemyDef, level: number): CombatStats {
  const l = Math.max(0, level - def.level), more = enemyAnswer(level, def.rank);
  return { maxHp: Math.round((def.hp + def.hpPerLevel * l) * more.hp), power: (def.power + def.powerPerLevel * l) * more.power, armor: def.armor + 6 * l, crit: 0.04, haste: 0, guard: 0, spirit: 0 };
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
  attacker: { power: number; crit: number; level: number; doneMult: number; /** Of critical hits. */ critMult?: number };
  defender: { armor: number; level: number; takenMult: number };
}

/** Level gap nudge: ±4% per level, capped, so over-levelled content hurts without one-shotting. Not in the second world: there are no levels there, and what somebody wears is all there is between them. */
export function levelGapMult(attackerLevel: number, defenderLevel: number): number {
  return AT_HOME ? Math.max(0.6, Math.min(1.4, 1 + 0.04 * (attackerLevel - defenderLevel))) : 1;
}

export function rollDamage(i: DamageInput, rng: Rng, canCrit = true): { amount: number; crit: boolean } {
  const crit = canCrit && rng() < i.attacker.crit;
  let v = (i.base + i.coeff * i.attacker.power) * (0.94 + rng() * 0.12);
  if (crit) v *= i.attacker.critMult ?? CRIT_MULT;
  if (i.school === 'physical') v *= 1 - armorMitigation(i.defender.armor, i.attacker.level);
  v *= i.attacker.doneMult * i.defender.takenMult * levelGapMult(i.attacker.level, i.defender.level);
  return { amount: i.defender.takenMult <= 0 ? 0 : Math.max(1, Math.round(v)), crit };
}

export function rollHeal(base: number, coeff: number, power: number, critChance: number, rng: Rng, canCrit = true): { amount: number; crit: boolean } {
  const crit = canCrit && rng() < critChance;
  return { amount: Math.max(1, Math.round((base + coeff * power) * (0.95 + rng() * 0.1) * (crit ? 1.5 : 1))), crit };
}

export interface AuraMods { speed: number; taken: number; /** Of physical damage, on top of `taken`. */ takenPhysical: number; done: number; threat: number; /** Auto-attack speed. */ haste: number; stunned: boolean; /** Added to the chance of a critical hit. */ crit: number; /** Resource per second. */ regen: number; petHaste: number }

/** Slows do not stack: strongest wins. Everything else multiplies, once per stack of the aura. */
export function auraMods(auras: Iterable<{ def: AuraDef; stacks: number }>): AuraMods {
  const m: AuraMods = { speed: 1, taken: 1, takenPhysical: 1, done: 1, threat: 1, haste: 1, stunned: false, crit: 0, regen: 0, petHaste: 1 };
  let slow = 1, haste = 1;
  for (const { def, stacks } of auras) {
    const k = (mult: number): number => 1 + (mult - 1) * stacks;
    if (def.speedMult !== undefined) { if (def.speedMult < 1) slow = Math.min(slow, def.speedMult); else haste = Math.max(haste, def.speedMult); }
    if (def.damageTakenMult !== undefined) m.taken *= k(def.damageTakenMult);
    if (def.physicalTakenMult !== undefined) m.takenPhysical *= k(def.physicalTakenMult);
    if (def.attackSpeedMult !== undefined) m.haste *= k(def.attackSpeedMult);
    if (def.damageDoneMult !== undefined) m.done *= k(def.damageDoneMult);
    if (def.threatMult !== undefined) m.threat *= k(def.threatMult);
    if (def.petHaste !== undefined) m.petHaste *= def.petHaste;
    if (def.crit !== undefined) m.crit += def.crit;
    if (def.regen !== undefined) m.regen += def.regen;
    if (def.stun) m.stunned = true;
  }
  m.speed = m.stunned ? 0 : slow * haste;
  return m;
}

/** Closest anybody runs up to somebody: bodies do not touch. */
const CHARGE_GAP_M = 0.6;
/**
 * A dash at somebody (`dir: 'target'`): straight there, up to their skin, at the speed of the whole
 * distance. THE rule: the server and the client's prediction both ask here, or one would pull the other back.
 */
export function chargeAt(from: Placed, to: Placed, bodies: number, f: { distance: number; seconds: number }): { dx: number; dz: number; distance: number; seconds: number; /** Metres up, for whoever charges through water. */ rise: number } {
  const x = trueDx(from.x, to.x), z = to.z - from.z, flat = Math.hypot(x, z) || 1, far = apart(from, to) || 1, distance = Math.max(0.2, Math.min(f.distance, far - bodies - CHARGE_GAP_M)), deep = from.mode === DIVING || to.mode === DIVING, k = distance / far;
  return { dx: x / flat, dz: z / flat, distance: deep ? Math.hypot(x, z) * k : distance, seconds: Math.max(0.1, (f.seconds * distance) / f.distance), rise: deep ? (to.y - from.y) * k : 0 };
}

/**
 * How long the run takes that a blow comes at the end of, in ms: it lands as they arrive, not before and not after.
 * Null for everything that is no such run. Asked by the server and by the client's prediction.
 */
export function arrivalMs(effects: readonly Effect[], from: Placed, to: Placed, bodies: number): number | null {
  for (const e of effects) if (e.t === 'dash' && e.dir === 'target') return chargeAt(from, to, bodies, e).seconds * 1000;
  return null;
}

// ── Progression ─────────────────────────────────────────────────────────────────

export function xpForKill(baseXp: number, enemyLevel: number, playerLevel: number, groupSize: number): number {
  const gap = enemyLevel - playerLevel;
  if (gap <= -7) return 0;
  const scale = killScale(enemyLevel);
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
