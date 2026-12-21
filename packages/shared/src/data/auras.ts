import type { AuraDef } from './types.ts';

const list: AuraDef[] = [
  { id: 'defensive_stance', name: 'Defensive Stance', desc: 'Damage taken reduced by 30%, threat increased by 60%, damage dealt reduced by 10%.', school: 'physical', harmful: false, durationMs: 0, maxStacks: 1, damageTakenMult: 0.7, damageDoneMult: 0.9, threatMult: 1.6 },
  { id: 'shield_bash_stun', name: 'Bashed', desc: 'Stunned.', school: 'physical', harmful: true, durationMs: 2000, maxStacks: 1, stun: true },
  { id: 'taunted', name: 'Taunted', desc: 'Forced to attack the taunter.', school: 'physical', harmful: true, durationMs: 3500, maxStacks: 1 },
  { id: 'frost_nova', name: 'Frost Nova', desc: 'Movement slowed by 65%.', school: 'frost', harmful: true, durationMs: 5000, maxStacks: 1, speedMult: 0.35 },
  { id: 'renewing_light', name: 'Renewing Light', desc: 'Healing over time.', school: 'holy', harmful: false, durationMs: 12_000, maxStacks: 1, tick: { everyMs: 2000, kind: 'heal', base: 3, coeff: 0.32 } },
  { id: 'poison_arrow', name: 'Poison', desc: 'Nature damage over time.', school: 'nature', harmful: true, durationMs: 9000, maxStacks: 1, tick: { everyMs: 1500, kind: 'damage', base: 2, coeff: 0.3 } },
  { id: 'crippling_ash', name: 'Crippling Ash', desc: 'Movement slowed by 35%.', school: 'shadow', harmful: true, durationMs: 3000, maxStacks: 1, speedMult: 0.65 },
  { id: 'brute_daze', name: 'Dazed', desc: 'Movement slowed by 50%.', school: 'physical', harmful: true, durationMs: 1800, maxStacks: 1, speedMult: 0.5 },
  { id: 'champion_enrage', name: 'Ashen Fury', desc: 'Damage increased by 35%.', school: 'fire', harmful: false, durationMs: 0, maxStacks: 1, damageDoneMult: 1.35 },
  { id: 'spawn_shield', name: 'Safeguard', desc: 'Freshly risen. Immune until you act.', school: 'holy', harmful: false, durationMs: 3000, maxStacks: 1, damageTakenMult: 0, dropsOnAttack: true },
];

export const AURAS: Readonly<Record<string, AuraDef>> = Object.fromEntries(list.map((a) => [a.id, a]));

/** Given to players when they respawn. */
export const RESPAWN_AURA = 'spawn_shield';
