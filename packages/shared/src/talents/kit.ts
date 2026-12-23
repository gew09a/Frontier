import type { AbilityFilter, AbilityMods, AuraShifts, PetMods, Proc, SelfMods, TalentDef, TalentMod } from './types.ts';

/** Shorthand for writing trees. */

/**
 * One talent. `v` holds one number per rank; text and effect are both made from that number, so
 * they cannot disagree. A talent that is simply there or not has the one number 1.
 */
export function talent(id: string, name: string, row: number, col: number, v: readonly number[], text: (v: number) => string, mods: (v: number, rank: number) => readonly TalentMod[], needs?: string): TalentDef {
  const at = (rank: number): number => v[Math.max(1, Math.min(v.length, rank)) - 1]!;
  return { id, name, row, col, max: v.length, text: (r) => text(at(r)), mods: (r) => (r < 1 ? [] : mods(at(r), Math.min(r, v.length))), ...(needs ? { needs } : {}) };
}
/** n steps of the same size. */
export const steps = (step: number, n: number): number[] => Array.from({ length: n }, (_, i) => Math.round(step * (i + 1) * 1000) / 1000);
/** Percent as a share. */
export const pc = (v: number): number => v / 100;

export const stats = (mod: { hp?: number; power?: number; armor?: number; crit?: number }): TalentMod => ({ t: 'stats', ...mod });
export const self = (mod: Partial<SelfMods>): TalentMod => ({ t: 'self', mod });
export const ability = (of: AbilityFilter, mod: Partial<AbilityMods>): TalentMod => ({ t: 'ability', of, mod });
export const aura = (of: readonly string[], mod: Partial<AuraShifts>): TalentMod => ({ t: 'aura', of, mod });
export const pet = (mod: Partial<PetMods>): TalentMod => ({ t: 'pet', mod });
export const proc = (p: Omit<Proc, 'id'>): TalentMod => ({ t: 'proc', proc: p });

/** One point, one new ability. */
export const teaches = (id: string, name: string, row: number, col: number, abil: string, text: string, needs?: string): TalentDef =>
  talent(id, name, row, col, [1], () => text, () => [{ t: 'grant', abil }], needs);
