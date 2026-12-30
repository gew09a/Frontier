import type { CharacterDesc } from '../../contracts.ts';
import type { CharacterDefinition, ModelBody } from '../characters/body.ts';
import { folkAnims } from '../characters/clips/folk.ts';
import type { AnimSet } from '../characters/animator.ts';
import { modelPaints } from '../materials/modelled.ts';
import { createModelAnimator, movesOf } from './animator.ts';
import { dress, dressed, paletteOf, type Picked } from './dress.ts';
import { art, loadArt, pages } from './store.ts';

/** Who is played by a model that was made by hand, if it is there. Whoever is not in here, or whose model has not come, looks as ever. */
export interface Role {
  worn: readonly string[]; colours?: Picked;
  /** As tall as he is in the world, metres at scale 1: a model may have been made a little smaller. */
  height: number;
  /** Where a bite, a spell or a blade begins. */
  muzzle: CharacterDefinition['muzzle'];
  rim: string; rimStrength: number;
  /** Over all of it, unless he has a tint of his own. */
  tint?: CharacterDesc['tint'];
}
export const MAN = ['human_m_torso', 'human_m_neck', 'human_m_upper_arms', 'human_m_forearms', 'human_m_hands', 'human_m_hips', 'human_m_thighs', 'human_m_shins', 'human_m_feet', 'human_m_face', 'human_m_hair_waves', 'human_m_beard_full'] as const;
export const GUARD_OUTFIT = ['town_guard_chest', 'town_guard_shoulders', 'town_guard_wrists', 'town_guard_waist', 'town_guard_legs', 'town_guard_feet', 'town_guard_hands', 'town_guard_head'] as const;
/** Colours of our side (materials/palette.ts, frontline/wear/hues.ts): red is what the others wear. */
const TOWN = { cloth: '#336f6c' } as const, CROSSING = { cloth: '#5d7894' } as const;
const wolf: Role = { worn: ['grey_wolf'], height: 1.32, muzzle: { bone: 'head', at: [0, -0.04, 0.3] }, rim: '#ffe2c0', rimStrength: 0.4 };
/** Wolves of the snow: the same, bleached. */
const snow: Role = { ...wolf, tint: ['#dfe6ee', 0.62], rim: '#dfe6ee' };
const guard: Role = { worn: [...MAN, ...GUARD_OUTFIT, 'worn_sword'], height: 1.96, muzzle: { bone: 'handR', at: [0, 0, 0.95] }, rim: '#ffe6bd', rimStrength: 0.35 };
/** `k`: how much our soldiers have been given to wear (shared frontline/worn.ts). What is not handed out yet is not on him. */
const soldier = (k: number): Role => ({ ...guard, colours: CROSSING, worn: guard.worn.filter((id) => !(k < 2 && id === 'town_guard_shoulders') && !(k < 1 && id === 'town_guard_wrists')), rim: '#dbe8ff' });
export const ROLES: Readonly<Record<string, Role>> = { wolf, snow_wolf: snow, guard, town_guard: { ...guard, colours: TOWN }, soldier_0: soldier(0), soldier_1: soldier(1), soldier_2: soldier(2) };

/** Who is drawn by one of these. Whoever has colours of a house on, or another outfit, waits for one that was made for him. */
export function castFor(body: string, desc: Pick<CharacterDesc, 'kind' | 'gear'>, tint?: CharacterDesc['tint']): CharacterDefinition | null {
  if (!art()) return null;
  if (body === 'wolf' || body === 'snow_wolf') return modelled(body, ROLES[body]!, tint ?? ROLES[body]!.tint);
  if (body === 'guard' && desc.kind === 'npc' && !tint) return modelled('town_guard', ROLES.town_guard!);
  if (body === 'ours.sword') { const r = `soldier_${Math.max(0, Math.min(2, Number(desc.gear?.kit?.split('/')[1]) || 0))}`; return modelled(r, ROLES[r]!); }
  return null;
}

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
/**
 * Everybody who has a role, before the first of them is seen. True if there are any; never fails. Where a line is so slow that it takes longer
 * than `ms`, the game does not wait: whoever is met before that has the old body, whoever comes later the new one.
 */
let all: Promise<boolean> | null = null;
export function castReady(ms = Infinity): Promise<boolean> {
  all ??= loadArt().then(async (index) => { if (!index) return false; return (await Promise.all(Object.values(ROLES).map((r) => dress(r.worn)))).some((d) => d !== null); });
  return ms === Infinity ? all : Promise.race([all, new Promise<boolean>((done) => { setTimeout(() => done(false), ms); })]);
}
/** What ranks have to know of them beforehand (characters/ranks.ts). */
export const castPaints = (): Pick<ModelBody, 'paints' | 'deliver'> => { const book = pages(); return { paints: modelPaints(book), deliver: (gl) => book.deliver(gl) }; };
