import { CIVIC_AURAS } from '../settlements/auras.ts';
import type { AuraDef } from './types.ts';

const list: AuraDef[] = [
  { id: 'defensive_stance', name: 'Defensive Stance', desc: 'Damage taken reduced by 15%, threat doubled, damage dealt reduced by 15%.', school: 'physical', harmful: false, durationMs: 0, maxStacks: 1, damageTakenMult: 0.85, damageDoneMult: 0.85, threatMult: 2 },
  { id: 'shield_bash_stun', name: 'Bashed', desc: 'Stunned.', school: 'physical', harmful: true, durationMs: 2000, maxStacks: 1, stun: true },
  { id: 'taunted', name: 'Taunted', desc: 'Forced to attack the taunter.', school: 'physical', harmful: true, durationMs: 3500, maxStacks: 1 },
  { id: 'frost_nova', name: 'Frost Nova', desc: 'Movement slowed by 65%.', school: 'frost', harmful: true, durationMs: 5000, maxStacks: 1, speedMult: 0.35 },
  { id: 'volley', name: 'Pinned', desc: 'Movement slowed by 35%.', school: 'physical', harmful: true, durationMs: 2500, maxStacks: 1, speedMult: 0.65 },
  { id: 'deep_wound', name: 'Deep Wound', desc: 'Bleeding.', school: 'physical', harmful: true, durationMs: 6000, maxStacks: 1, tick: { everyMs: 1500, kind: 'damage', base: 1, coeff: 0.16 } },
  { id: 'ablaze', name: 'Ablaze', desc: 'Fire damage over time.', school: 'fire', harmful: true, durationMs: 6000, maxStacks: 1, tick: { everyMs: 1500, kind: 'damage', base: 1, coeff: 0.15 } },
  { id: 'poison_arrow', name: 'Poison', desc: 'Nature damage over time.', school: 'nature', harmful: true, durationMs: 9000, maxStacks: 1, tick: { everyMs: 1500, kind: 'damage', base: 2, coeff: 0.3 } },
  { id: 'crippling_ash', name: 'Crippling Ash', desc: 'Movement slowed by 35%.', school: 'shadow', harmful: true, durationMs: 3000, maxStacks: 1, speedMult: 0.65 },
  { id: 'brute_daze', name: 'Dazed', desc: 'Movement slowed by 50%.', school: 'physical', harmful: true, durationMs: 1800, maxStacks: 1, speedMult: 0.5 },
  { id: 'champion_enrage', name: 'Ashen Fury', desc: 'Damage increased by 35%.', school: 'fire', harmful: false, durationMs: 0, maxStacks: 1, damageDoneMult: 1.35 },
  { id: 'spawn_shield', name: 'Safeguard', desc: 'Freshly risen. Immune until you act.', school: 'holy', harmful: false, durationMs: 3000, maxStacks: 1, damageTakenMult: 0, dropsOnAttack: true },
  { id: 'affix_swift', name: 'Swift', desc: 'Moves 20% faster.', school: 'physical', harmful: false, durationMs: 0, maxStacks: 1, speedMult: 1.2, innate: true },
  { id: 'affix_burning', name: 'Burning', desc: 'Its blows set you on fire. Bursts into flames when it dies: step back.', school: 'fire', harmful: false, durationMs: 0, maxStacks: 1, innate: true, onHit: 'searing', onDeath: 'e_burning_death' },
  { id: 'affix_armored', name: 'Armored', desc: 'Physical damage taken reduced by 35%.', school: 'physical', harmful: false, durationMs: 0, maxStacks: 1, physicalTakenMult: 0.65, innate: true },
  { id: 'affix_frenzied', name: 'Frenzied', desc: 'Attacks 50% faster below half health.', school: 'physical', harmful: false, durationMs: 0, maxStacks: 1, innate: true, whenHurt: { below: 0.5, aura: 'frenzy' } },
  { id: 'frenzy', name: 'Frenzy', desc: 'Attack speed increased by 50%.', school: 'physical', harmful: false, durationMs: 0, maxStacks: 1, attackSpeedMult: 1.5 },
  { id: 'searing', name: 'Searing', desc: 'Fire damage over time.', school: 'fire', harmful: true, durationMs: 4000, maxStacks: 1, tick: { everyMs: 1000, kind: 'damage', base: 1, coeff: 0.12 } },
  { id: 'hamstrung', name: 'Hamstrung', desc: 'Movement slowed by 35%.', school: 'physical', harmful: true, durationMs: 3000, maxStacks: 1, speedMult: 0.65 },
  { id: 'soaked', name: 'Soaked', desc: 'Movement slowed by 30%.', school: 'frost', harmful: true, durationMs: 3000, maxStacks: 1, speedMult: 0.7 },
  { id: 'hot_wax', name: 'Hot Wax', desc: 'Fire damage over time.', school: 'fire', harmful: true, durationMs: 6000, maxStacks: 1, tick: { everyMs: 1500, kind: 'damage', base: 1, coeff: 0.14 } },
  { id: 'spider_venom', name: 'Spider Venom', desc: 'Nature damage over time.', school: 'nature', harmful: true, durationMs: 8000, maxStacks: 1, tick: { everyMs: 2000, kind: 'damage', base: 1, coeff: 0.18 } },
  { id: 'webbed', name: 'Webbed', desc: 'Movement slowed by 60%.', school: 'nature', harmful: true, durationMs: 3000, maxStacks: 1, speedMult: 0.4 },
  { id: 'bleeding', name: 'Bleeding', desc: 'Physical damage over time.', school: 'physical', harmful: true, durationMs: 6000, maxStacks: 1, tick: { everyMs: 1500, kind: 'damage', base: 1, coeff: 0.14 } },
  { id: 'grasped', name: 'Grasped', desc: 'Movement slowed by 55%.', school: 'shadow', harmful: true, durationMs: 2500, maxStacks: 1, speedMult: 0.45 },
  // For enemies of the regions (realm/abilities.ts).
  { id: 'netted', name: 'Netted', desc: 'Movement slowed by 60%.', school: 'physical', harmful: true, durationMs: 3000, maxStacks: 1, speedMult: 0.4 },
  { id: 'chilled', name: 'Chilled', desc: 'Movement slowed by 30%.', school: 'frost', harmful: true, durationMs: 3500, maxStacks: 1, speedMult: 0.7 },
  { id: 'shaken', name: 'Shaken', desc: 'Damage dealt reduced by 15%.', school: 'shadow', harmful: true, durationMs: 6000, maxStacks: 1, damageDoneMult: 0.85 },
  { id: 'festering', name: 'Festering', desc: 'Nature damage over time.', school: 'nature', harmful: true, durationMs: 9000, maxStacks: 1, tick: { everyMs: 1500, kind: 'damage', base: 1, coeff: 0.13 } },
  { id: 'knitting', name: 'Knitting', desc: 'Wounds are closing.', school: 'nature', harmful: false, durationMs: 6000, maxStacks: 1, tick: { everyMs: 1500, kind: 'heal', base: 2, coeff: 0.7 } },
  // Bought, not suffered: food, draughts, and a night at the inn (see goods.ts).
  { id: 'eating', name: 'Eating', desc: 'Restores health. Ends when you fight or are hurt.', school: 'nature', harmful: false, durationMs: 10_000, maxStacks: 1, endsInCombat: true },
  { id: 'swiftness', name: 'Swiftness', desc: 'Movement speed increased by 25%.', school: 'arcane', harmful: false, durationMs: 15_000, maxStacks: 1, speedMult: 1.25 },
  { id: 'barkskin', name: 'Barkskin', desc: 'Damage taken reduced by 10%.', school: 'nature', harmful: false, durationMs: 600_000, maxStacks: 1, damageTakenMult: 0.9 },
  { id: 'might', name: 'Might', desc: 'Damage dealt increased by 8%.', school: 'physical', harmful: false, durationMs: 600_000, maxStacks: 1, damageDoneMult: 1.08 },
  { id: 'rested', name: 'Well Rested', desc: 'Experience from kills increased by 25%.', school: 'holy', harmful: false, durationMs: 1_200_000, maxStacks: 1, xpMult: 1.25 },
  ...CIVIC_AURAS,
];

export const AURAS: Readonly<Record<string, AuraDef>> = Object.fromEntries(list.map((a) => [a.id, a]));

/** Given to players when they respawn. */
export const RESPAWN_AURA = 'spawn_shield';
