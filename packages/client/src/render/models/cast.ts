import type { CharacterDesc } from '../../contracts.ts';
import type { CharacterDefinition, ModelBody } from '../characters/body.ts';
import { folkAnims } from '../characters/clips/folk.ts';
import type { AnimSet } from '../characters/animator.ts';
import { modelPaints } from '../materials/modelled.ts';
import { createModelAnimator, movesOf } from './animator.ts';
import { dress, dressed, paletteOf, type Picked } from './dress.ts';
import { loadArt, pages } from './store.ts';

/** Who is played by a model that was made by hand, if it is there. Whoever is not in here, or whose model has not come, looks as ever. */
export interface Role {
  worn: readonly string[]; colours?: Picked;
  /** As tall as he is in the world, metres at scale 1: a model may have been made a little smaller. */
  height: number;
  /** Where a bite, a spell or a blade begins. */
  muzzle: CharacterDefinition['muzzle'];
  rim: string; rimStrength: number;
}
export const MAN = ['human_m_torso', 'human_m_neck', 'human_m_upper_arms', 'human_m_forearms', 'human_m_hands', 'human_m_hips', 'human_m_thighs', 'human_m_shins', 'human_m_feet', 'human_m_face', 'human_m_hair_waves', 'human_m_beard_full'] as const;
export const GUARD_OUTFIT = ['town_guard_chest', 'town_guard_shoulders', 'town_guard_wrists', 'town_guard_waist', 'town_guard_legs', 'town_guard_feet', 'town_guard_hands', 'town_guard_head'] as const;
const wolf: Role = { worn: ['grey_wolf'], height: 1.32, muzzle: { bone: 'head', at: [0, -0.04, 0.3] }, rim: '#ffe2c0', rimStrength: 0.4 };
const guard: Role = { worn: [...MAN, ...GUARD_OUTFIT, 'worn_sword'], height: 1.96, muzzle: { bone: 'handR', at: [0, 0, 0.95] }, rim: '#ffe6bd', rimStrength: 0.35 };
export const ROLES: Readonly<Record<string, Role>> = { wolf, guard };

const bodies = new Map<string, CharacterDefinition>();
/** One body with these things on, or null as long as they are not here. */
export function modelled(name: string, role: Role, tint?: CharacterDesc['tint']): CharacterDefinition | null {
  const d = dressed(role.worn); if (!d) return null;
  const key = `${name}|${d.key}|${JSON.stringify(role.colours ?? {})}|${tint?.join() ?? ''}`; let def = bodies.get(key);
  if (!def) {
    const m = movesOf(d); if (!m) return null;
    const ours: AnimSet | null = d.rig.people ? folkAnims(d.rig.rig.spec, {}) : null, book = pages(), size = role.height / d.tall;
    const model: ModelBody = { rig: d.rig.rig, levels: d.levels, palette: paletteOf(d, role.colours, tint), triangles: d.triangles, paints: modelPaints(book), deliver: (gl) => book.deliver(gl), animate: (inst, scale, seed) => createModelAnimator(d, m, inst, ours, scale, seed) };
    def = { rig: d.rig.rig.spec, build: () => {}, anim: ours ?? ({} as AnimSet), model, size, height: d.tall, reach: d.levels[0]!.boundingSphere!.radius * 1.4, rim: role.rim, rimStrength: role.rimStrength, muzzle: role.muzzle, glows: [] };
    bodies.set(key, def);
  }
  return def;
}
/** Everybody who has a role, before the first of them is seen. Resolves when they are ready or there are none; never fails. */
export async function castReady(names: readonly string[] = Object.keys(ROLES)): Promise<void> { if (await loadArt()) await Promise.all(names.map((n) => dress(ROLES[n]!.worn))); }
