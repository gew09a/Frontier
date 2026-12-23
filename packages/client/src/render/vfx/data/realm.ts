import type { School, TelegraphShape } from '@frontier/shared';
import { SCHOOL_RAMP, type RampName } from '../core/ramps.ts';
import type { Seq } from '../core/stage.ts';
import type { AbilityFx } from './types.ts';
import { ENEMY_FX } from './enemy.ts';
import { VALE_FX } from './vale.ts';

/**
 * How the abilities look that the enemies of all regions share (shared/src/realm/abilities.ts). Where one of the
 * old ones has the same shape and is made of the same stuff, it lends its effect; the rest come down in the
 * colours of what they are made of, and never in fire that nobody lit.
 */
const DEG = Math.PI / 180;

/** A circle of `r` metres, struck or blown up: a ring on the ground, stuff thrown out of it, dust. */
const round = (ramp: RampName, bits: RampName, r: number, shake = 0.3): Seq => [
  { k: 'decal', style: 'shock', ramp, stage: [0.2, 2.2], ms: 420, r: [r * 0.3, r * 1.04], width: 0.9, ease: 'outQ', hold: 0.25 },
  { k: 'burst', shape: 'chunk', n: 12, ramp: bits, stage: [0.4, 2], life: [520, 950], size: [0.1, 0.28], from: { k: 'disc', r: r * 0.6, y: 0.1 }, out: [1.5, 4.5], up: [3, 7], gravity: 20, bounce: 0.25, align: 'tumble', spin: [5, 13] },
  { k: 'burst', at: 30, shape: 'puff', n: 16, ramp: 'haze', stage: [0.4, 3], life: [460, 820], size: [0.4, 0.85], curve: 'puff', from: { k: 'rim', r: r * 0.8, jitter: 0.3, y: 0.1 }, out: [1, 2.8], up: [0.3, 1.4], drag: 3, align: 'tumble', spin: [0.6, 2] },
  { k: 'shake', amount: shake },
];
/** A cone of `r` metres and half an angle of `half`: breath, a roar, a great blow. */
const cone = (ramp: RampName, r: number, half: number, body: 'flame' | 'puff' | 'shard', n = 40): Seq => [
  { k: 'arc', style: 'crescent', ramp, stage: [0, 2.2], ms: 460, r: [r * 0.2, r * 0.96], width: [r * 0.24, r * 0.1], span: [half, -half], y: 0.4, lift: 0.7, hold: 0.5, ease: 'outQ' },
  { k: 'burst', shape: body, n, ramp, stage: [0, 3], glow: body === 'puff' ? 0 : 1, life: [360, 760], size: body === 'shard' ? [0.06, 0.13] : [0.32, 0.8], ...(body === 'puff' ? { curve: 'puff' as const, align: 'tumble' as const, spin: [1, 4] as const } : { long: 2.2, stretch: 0.14 }), along: [r * 0.7, r * 2.5], cone: half * 0.9, up: [0.4, 2.6], drag: 2.4, over: 160 },
  { k: 'decal', style: 'blade', ramp, stage: [1.2, 3], ms: 1500, r: [r, r], width: half, sweep: 0.2, hold: 0.5, alpha: 0.7 },
];
/** Whatever an author thinks up: its warning says how far it reaches, its school what it is made of. */
export function landOf(def: { school: School; telegraph?: { shape: TelegraphShape } }): Seq | undefined {
  const shape = def.telegraph?.shape, ramp = def.school === 'physical' ? 'dust' : SCHOOL_RAMP[def.school];
  if (!shape) return undefined;
  return shape.k === 'cone' ? cone(ramp, shape.r, shape.angle / 2, def.school === 'fire' ? 'flame' : 'puff', 36) : round(ramp, def.school === 'physical' ? 'mud' : ramp, 'r' in shape ? shape.r : shape.len / 2, 0.25);
}
const only = (from: AbilityFx, ...keys: readonly (keyof AbilityFx)[]): AbilityFx => Object.fromEntries(keys.filter((k) => from[k] !== undefined).map((k) => [k, from[k]])) as AbilityFx;
const V = VALE_FX as Readonly<Record<string, AbilityFx>>, E = ENEMY_FX as Readonly<Record<string, AbilityFx>>;

export const REALM_FX: Readonly<Record<string, AbilityFx>> = {
  e_rend: V.e_hamstring!, e_hook: V.e_hamstring!, e_leap_at: V.e_pounce!,
  e_trample: { ...V.e_boar_charge!, land: cone('dust', 12, 0.21, 'puff', 34) },
  e_sweep_round: { ...only(V.e_maul_swipe!, 'swing'), land: round('dust', 'mud', 4.6) },
  e_dive: { ...only(V.e_pounce!, 'swing', 'ground'), land: round('dust', 'silk', 2.6, 0.2) },
  e_screech: { land: cone('wind', 8, 0.75, 'puff', 26) },
  e_heavy_blow: { ...only(V.e_maul_swipe!, 'swing'), land: [...round('dust', 'mud', 2.6, 0.45), { k: 'decal', style: 'blade', ramp: 'soot', stage: [1.6, 3], ms: 1600, r: [4.6, 4.6], width: 43 * DEG, sweep: 0.2, hold: 0.6 }] },
  e_net: { ...only(V.e_web_shot!, 'cast', 'release'), land: round('silk', 'silk', 2.6, 0) },
  e_rally: V.e_call_sashes!,
  e_volley_fire: { ...only(V.e_loose!, 'cast', 'release'), land: round('dust', 'leaf', 2.8, 0.1) },
  e_fire_breath: { ...only(E.e_ash_bolt!, 'release'), land: cone('fire', 9, 0.55, 'flame', 54) },
  e_eruption: { land: E.e_cinderfall!.land! },
  e_frost_ring: { land: round('frost', 'frost', 9, 0.25) },
  e_thunderclap: { land: round('arcane', 'arcane', 5.4, 0.4) },
  e_rockfall: { ...E.e_hurl_rock!, land: round('dust', 'mud', 3, 0.4) },
  e_drag_down: { ...only(V.e_geyser!, 'cast', 'brew', 'land'), ...(V.e_geyser?.land ? {} : { land: round('brine', 'brine', 3, 0.1) }) },
  e_rot_breath: { land: cone('venom', 6.5, 0.6, 'puff', 40) },
  e_dread: { ...only(V.e_grave_grasp!, 'cast', 'brew'), land: round('shadow', 'shadow', 3.2, 0.1) },
  e_wail: { land: round('grave', 'grave', 10, 0.2) },
};
