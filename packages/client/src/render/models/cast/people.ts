import type { CharacterDesc } from '../../../contracts.ts';
import type { Part, Role } from './role.ts';

/** Everybody who is built like a person: a body, what he has on, what he holds. */
export const MAN = ['human_m_torso', 'human_m_neck', 'human_m_upper_arms', 'human_m_forearms', 'human_m_hands', 'human_m_hips', 'human_m_thighs', 'human_m_shins', 'human_m_feet', 'human_m_face', 'human_m_hair_waves', 'human_m_beard_full'] as const;
export const GUARD_OUTFIT = ['town_guard_chest', 'town_guard_shoulders', 'town_guard_wrists', 'town_guard_waist', 'town_guard_legs', 'town_guard_feet', 'town_guard_hands', 'town_guard_head'] as const;
/** Colours of our side (materials/palette.ts, frontline/wear/hues.ts): red is what the others wear. */
const TOWN = { cloth: '#336f6c' } as const, CROSSING = { cloth: '#5d7894' } as const;
const guard: Role = { worn: [...MAN, ...GUARD_OUTFIT, 'worn_sword'], height: 1.96, muzzle: { bone: 'handR', at: [0, 0, 0.95] }, rim: '#ffe6bd', rimStrength: 0.35 };
/** `k`: how much our soldiers have been given to wear (shared frontline/worn.ts). What is not handed out yet is not on him. */
const soldier = (k: number): Role => ({ ...guard, colours: CROSSING, worn: guard.worn.filter((id) => !(k < 2 && id === 'town_guard_shoulders') && !(k < 1 && id === 'town_guard_wrists')), rim: '#dbe8ff' });
export const PEOPLE: Readonly<Record<string, Role>> = { guard, town_guard: { ...guard, colours: TOWN }, soldier_0: soldier(0), soldier_1: soldier(1), soldier_2: soldier(2) };

/** Whoever has colours of a house on, or another outfit, waits for one that was made for him. */
export function personFor(body: string, desc: Pick<CharacterDesc, 'kind' | 'gear'>, tint?: CharacterDesc['tint']): Part | null {
  const part = (name: string): Part => ({ name, role: PEOPLE[name]! });
  if (body === 'guard' && desc.kind === 'npc' && !tint) return part('town_guard');
  if (body === 'ours.sword') return part(`soldier_${Math.max(0, Math.min(2, Number(desc.gear?.kit?.split('/')[1]) || 0))}`);
  return null;
}
