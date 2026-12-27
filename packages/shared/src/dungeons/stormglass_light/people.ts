import type { EnemyDef } from '../../data/enemies.ts';
import type { AuraDef, EnemyAbilityDef, TelegraphShape } from '../../data/types.ts';

/**
 * Weather, by the bottle. Meant for one who goes up alone: never two casts to break at once, never two people who have to be held, and
 * nothing that wants a second pair of hands. Numbers are for one player of the same level in uncommon gear (scaling.ts does the rest), `life` is
 * what a mistake costs (docs/danger.md). Taught by somebody ordinary first: leaps by the breezes, lines by the squalls, circles by the
 * fogs, cones by the hail, casts to break by the harpies, rings by the thunder.
 */
export type GaleEnemyId =
  | 'gale_breeze' | 'gale_squall' | 'gale_fog' | 'gale_hail' | 'gale_harpy' | 'gale_thunder'
  | 'little_nan' | 'nan_bit' | 'long_wednesday' | 'gale_cut' | 'gale_run' | 'hollis' | 'rowan_night';

const base = { desc: '', gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false } as const;
const single = { k: 'single' } as const;
const TAU = Math.PI * 2;
type Rest = Omit<EnemyAbilityDef, 'desc' | 'gcd' | 'cost' | 'projectileSpeed' | 'impactDelayMs' | 'interruptible' | 'area' | 'telegraph' | 'target'> & Partial<Pick<EnemyAbilityDef, 'interruptible' | 'projectileSpeed'>>;
/** A blow in front, as far as it is drawn. */
const cone = (r: number, angle: number, a: Rest): EnemyAbilityDef => ({ ...base, ...a, target: 'none', area: { k: 'frontCone', r, angle, maxTargets: 20 }, telegraph: { shape: { k: 'cone', r, angle }, at: 'self' } });
/** Under whoever is meant, or under several. */
const under = (r: number, a: Rest, scatter?: { count: number; staggerMs: number }): EnemyAbilityDef => ({ ...base, ...a, target: scatter ? 'none' : 'enemy', area: { k: 'aroundTarget', r, maxTargets: 20 }, telegraph: { shape: { k: 'circle', r }, at: scatter ? 'scatter' : 'target', ...scatter } });
/** Round about oneself: all of it, or all but the middle. */
const about = (shape: Extract<TelegraphShape, { k: 'circle' | 'ring' }>, a: Rest): EnemyAbilityDef => ({ ...base, ...a, target: 'none', area: { k: 'aroundSelf', r: shape.r, maxTargets: 20 }, telegraph: { shape, at: 'self' } });
const line = (len: number, width: number, angle: number, a: Rest): EnemyAbilityDef => ({ ...base, ...a, target: 'none', area: { k: 'frontCone', r: len + 1, angle, maxTargets: 20 }, telegraph: { shape: { k: 'line', len, width }, at: 'self' } });
const NEVER = { minRange: 0, maxRange: 0, weight: 0 } as const;

export const GALE_ABILITIES: readonly EnemyAbilityDef[] = [
  // ── Out of the small bottles ──
  under(2.2, { id: 'e_gale_hat', name: 'After Your Hat', like: 'e_lurker_leap', school: 'arcane', range: 13, castMs: 1250, cooldownMs: 5500, effects: [{ t: 'dash', dir: 'forward', distance: 8, seconds: 0.36, hop: 2.4 }, { t: 'damage', base: 3, coeff: 0.4, life: 0.38 }], fx: { cast: 'dash', tier: 'small' }, ai: { minRange: 0, maxRange: 13, weight: 4 } }),
  line(12, 2.4, 0.26, { id: 'e_gale_spark', name: 'Sheet Lightning', like: 'e_quill_cut', school: 'arcane', range: 12, castMs: 1400, cooldownMs: 5200, effects: [{ t: 'damage', base: 10, coeff: 1.2, life: 0.54 }], fx: { cast: 'throw', tier: 'medium' }, ai: { minRange: 0, maxRange: 11.5, weight: 4 } }),
  under(2.7, { id: 'e_gale_pea', name: 'Pea Soup', like: 'e_ink_blot', school: 'frost', range: 22, castMs: 1600, cooldownMs: 5200, effects: [{ t: 'damage', base: 8, coeff: 1, life: 0.5 }, { t: 'aura', aura: 'gale_damp', on: 'target' }], fx: { cast: 'throw', tier: 'medium' }, ai: { minRange: 0, maxRange: 22, weight: 4 } }),
  cone(5, TAU * 0.28, { id: 'e_gale_stones', name: 'As Big as Eggs', like: 'e_sodden_swing', school: 'frost', range: 4.6, castMs: 1400, cooldownMs: 4800, effects: [{ t: 'damage', base: 10, coeff: 1.3, life: 0.58 }], fx: { cast: 'swing', tier: 'medium' }, ai: { minRange: 0, maxRange: 4.2, weight: 4 } }),
  { ...base, id: 'e_gale_husband', name: 'His Voice, Nearly', like: 'e_low_chant', school: 'shadow', target: 'enemy', area: single, range: 22, castMs: 2300, cooldownMs: 6400, projectileSpeed: 16, interruptible: true,
    effects: [{ t: 'damage', base: 9, coeff: 1.1, life: 0.34 }], fx: { cast: 'channel', tier: 'medium' }, ai: { minRange: 0, maxRange: 22, weight: 4 } },
  about({ k: 'circle', r: 5 }, { id: 'e_gale_clap', name: 'Right Overhead', like: 'e_warden_slam', school: 'arcane', range: 5, castMs: 1500, cooldownMs: 7000, effects: [{ t: 'damage', base: 16, coeff: 1.7, life: 0.56 }], fx: { cast: 'slam', tier: 'large' }, ai: { minRange: 0, maxRange: 5, weight: 4 } }),
  about({ k: 'ring', inner: 4, r: 9.5 }, { id: 'e_gale_miles', name: 'Three Miles Off', like: 'e_warden_ring', school: 'arcane', range: 9, castMs: 1800, cooldownMs: 8000, effects: [{ t: 'damage', base: 16, coeff: 1.7, life: 0.56 }], fx: { cast: 'slam', tier: 'large' }, ai: { minRange: 0, maxRange: 9, weight: 4 } }),
  // ── Little Nan ──
  under(3, { id: 'e_nan_pounce', name: 'Give It Back', like: 'e_lurker_leap', school: 'arcane', range: 16, castMs: 1550, cooldownMs: 7500, effects: [{ t: 'dash', dir: 'forward', distance: 11, seconds: 0.42, hop: 3 }, { t: 'damage', base: 12, coeff: 1.2, life: 0.44 }], fx: { cast: 'dash', tier: 'medium' }, ai: { minRange: 0, maxRange: 15, weight: 5 } }),
  about({ k: 'circle', r: 5.4 }, { id: 'e_nan_skirts', name: 'Round and Round', like: 'e_stave_in', school: 'arcane', range: 5.4, castMs: 1500, cooldownMs: 9500, effects: [{ t: 'damage', base: 16, coeff: 1.6, life: 0.48 }], fx: { cast: 'slam', tier: 'large' }, ai: { minRange: 0, maxRange: 5, weight: 4 } }),
  // ── The Long Wednesday ──
  under(2.8, { id: 'e_drizzle', name: 'On and Off', like: 'e_ink_rain', school: 'frost', range: 30, castMs: 1700, cooldownMs: 10_500, effects: [{ t: 'damage', base: 10, coeff: 1.1, life: 0.42 }, { t: 'aura', aura: 'gale_damp', on: 'target' }], fx: { cast: 'throw', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 5 } }, { count: 4, staggerMs: 320 }),
  cone(7.5, TAU * 0.3, { id: 'e_wet_sleeve', name: 'Into Your Sleeves', like: 'e_tail_sweep', school: 'frost', range: 6.6, castMs: 1600, cooldownMs: 9000, effects: [{ t: 'damage', base: 14, coeff: 1.4, life: 0.46 }], fx: { cast: 'swing', tier: 'large' }, ai: { minRange: 0, maxRange: 6, weight: 4 } }),
  { ...base, id: 'e_nine_days', name: 'Setting In', like: 'e_good_year', school: 'frost', target: 'none', area: single, range: 40, castMs: 2800, cooldownMs: 24_000, interruptible: true,
    effects: [{ t: 'aura', aura: 'setting_in', on: 'self' }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 40, weight: 6, belowHp: 0.85 } },
  // ── Cut and Run ──
  line(15, 2.8, 0.24, { id: 'e_cut_across', name: 'Cut', like: 'e_quill_cut', school: 'arcane', range: 15, castMs: 1400, cooldownMs: 7600, effects: [{ t: 'damage', base: 14, coeff: 1.4, life: 0.42 }], fx: { cast: 'throw', tier: 'large' }, ai: { minRange: 0, maxRange: 14, weight: 5 } }),
  under(2.8, { id: 'e_run_along', name: 'And Run', like: 'e_lurker_leap', school: 'arcane', range: 18, castMs: 1300, cooldownMs: 8000, effects: [{ t: 'dash', dir: 'forward', distance: 12, seconds: 0.42, hop: 1.4 }, { t: 'damage', base: 10, coeff: 1, life: 0.38 }], fx: { cast: 'dash', tier: 'medium' }, ai: { minRange: 0, maxRange: 17, weight: 5 } }),
  // ── Hollis Vane ──
  cone(7, TAU * 0.3, { id: 'e_boat_hook', name: 'Mind Yourself', like: 'e_crozier', school: 'physical', range: 6, castMs: 1500, cooldownMs: 8500, effects: [{ t: 'damage', base: 16, coeff: 1.5, life: 0.42 }], fx: { cast: 'swing', tier: 'large' }, ai: { minRange: 0, maxRange: 5.6, weight: 4 } }),
  under(2.9, { id: 'e_uncorked', name: 'I Did Say', like: 'e_corked', school: 'arcane', range: 24, castMs: 1500, cooldownMs: 9500, effects: [{ t: 'damage', base: 12, coeff: 1.2, life: 0.4 }], fx: { cast: 'throw', tier: 'large' }, ai: { minRange: 0, maxRange: 24, weight: 4 } }),
  { ...base, id: 'e_go_down', name: 'Please Go Down', like: 'e_last_rites', school: 'holy', target: 'enemy', area: single, range: 40, castMs: 3000, cooldownMs: 22_000, projectileSpeed: 24, interruptible: true,
    effects: [{ t: 'damage', base: 20, coeff: 1.9, life: 0.36 }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 40, weight: 6, belowHp: 0.95 } },
  // ── The Rowan Night ──
  about({ k: 'circle', r: 6.4 }, { id: 'e_south_west', name: 'South-West, Eleven', like: 'e_stave_in', school: 'arcane', range: 6.4, castMs: 1700, cooldownMs: 10_500, effects: [{ t: 'damage', base: 18, coeff: 1.7, life: 0.52 }], fx: { cast: 'slam', tier: 'large' }, ai: { minRange: 0, maxRange: 6, weight: 4 } }),
  line(18, 3, 0.22, { id: 'e_over_the_bar', name: 'Over the Bar', like: 'e_quill_cut', school: 'frost', range: 18, castMs: 1500, cooldownMs: 9000, effects: [{ t: 'damage', base: 16, coeff: 1.5, life: 0.5 }], fx: { cast: 'throw', tier: 'large' }, ai: { minRange: 0, maxRange: 17, weight: 4 } }),
  /** It looks for somebody tall. */
  under(3.1, { id: 'e_rowan_bolt', name: 'Looking for Somebody', like: 'e_corked', school: 'arcane', range: 0, castMs: 2000, cooldownMs: 0, effects: [{ t: 'damage', base: 14, coeff: 1.3, life: 0.48 }], fx: { cast: 'slam', tier: 'large' }, ai: NEVER }),
];

export const GALE_AURAS: readonly AuraDef[] = [
  { id: 'gale_damp', name: 'Damp Through', desc: 'Movement slowed by 30%.', school: 'frost', harmful: true, durationMs: 3500, maxStacks: 1, speedMult: 0.7 },
  { id: 'gale_scattered', name: 'All Over the Place', desc: 'There is hardly anything of her here. Damage taken reduced by 70% until the bits of her are caught.', school: 'arcane', harmful: false, durationMs: 0, maxStacks: 1, damageTakenMult: 0.3 },
  { id: 'setting_in', name: 'Set In for the Day', desc: 'It could go on like this for ever.', school: 'frost', harmful: false, durationMs: 8000, maxStacks: 1, tick: { everyMs: 1000, kind: 'heal', base: 28, coeff: 1.1 } },
  { id: 'gale_lull', name: 'Dead Calm', desc: 'Somewhere below a man is counting strokes, quite cheerfully. It does one good.', school: 'holy', harmful: false, durationMs: 6000, maxStacks: 1, tick: { everyMs: 1000, kind: 'heal', base: 22, coeff: 0.6 } },
];

const stay = { leashRadius: 46, respawnMs: 0, chaseSpeed: 7.2 } as const;
const WHITE = '#dfe8ec', GREY = '#7d8a94', NIGHT = '#5a6a8a', BRASS = '#c9a45c';

export const GALE_ENEMIES: Readonly<Record<GaleEnemyId, EnemyDef>> = {
  gale_breeze: { ...stay, id: 'gale_breeze', name: 'Breeze', body: 'storm_elemental', tint: [WHITE, 0.5], rank: 'normal', level: 20, hp: 500, hpPerLevel: 26, power: 33, powerPerLevel: 1.8, armor: 40, speed: 4.6, radius: 0.45, scale: 0.42,
    aggroRadius: 8, assistRadius: 6, preferredRange: 1.8, auto: { range: 2.4, intervalMs: 1700, base: 2, coeff: 0.42, school: 'arcane', impactDelayMs: 220 }, abilities: ['e_gale_hat'], abilityGapMs: [1300, 2400], xp: 46, loot: 'scant', spoils: 'none' },
  gale_squall: { ...stay, id: 'gale_squall', name: 'Squall, Small', body: 'storm_elemental', tint: [GREY, 0.4], rank: 'normal', level: 20, hp: 1150, hpPerLevel: 56, power: 50, powerPerLevel: 2.4, armor: 60, speed: 4, radius: 0.6, scale: 0.68,
    aggroRadius: 9, assistRadius: 5, preferredRange: 6, auto: { range: 3, intervalMs: 2000, base: 2, coeff: 0.4, school: 'arcane', impactDelayMs: 260 }, abilities: ['e_gale_spark'], abilityGapMs: [500, 1000], xp: 122, loot: 'dungeon_trash', spoils: 'none' },
  gale_fog: { ...stay, id: 'gale_fog', name: 'Fog, Thin', body: 'water_elemental', tint: [GREY, 0.6], rank: 'normal', level: 20, hp: 1050, hpPerLevel: 48, power: 49, powerPerLevel: 2.4, armor: 50, speed: 3.6, radius: 0.65, scale: 0.82,
    aggroRadius: 10, assistRadius: 6, preferredRange: 11, auto: { range: 2.8, intervalMs: 2200, base: 1, coeff: 0.3, school: 'frost', impactDelayMs: 260 }, abilities: ['e_gale_pea'], abilityGapMs: [500, 1100], xp: 122, loot: 'dungeon_trash', spoils: 'none' },
  gale_hail: { ...stay, id: 'gale_hail', name: 'Hail, As Ordered', body: 'frost_elemental', tint: [WHITE, 0.4], rank: 'normal', level: 21, hp: 1250, hpPerLevel: 58, power: 52, powerPerLevel: 2.4, armor: 100, speed: 3.8, radius: 0.7, scale: 0.8,
    aggroRadius: 8, assistRadius: 5, preferredRange: 2.3, auto: { range: 3, intervalMs: 1900, base: 3, coeff: 0.44, school: 'frost', impactDelayMs: 260 }, abilities: ['e_gale_stones'], abilityGapMs: [400, 900], xp: 126, loot: 'dungeon_trash', spoils: 'none' },
  gale_harpy: { ...stay, id: 'gale_harpy', name: 'Harpy at the Window', body: 'harpy', rank: 'normal', level: 20, hp: 980, hpPerLevel: 46, power: 48, powerPerLevel: 2.4, armor: 52, speed: 4.2, radius: 0.6, scale: 1,
    aggroRadius: 10, assistRadius: 6, preferredRange: 11, auto: { range: 2.8, intervalMs: 2200, base: 1, coeff: 0.32, school: 'physical', impactDelayMs: 260 }, abilities: ['e_gale_husband'], abilityGapMs: [500, 1000], xp: 124, loot: 'dungeon_trash', spoils: 'none' },
  gale_thunder: { ...stay, id: 'gale_thunder', name: 'Thunder, Distant', body: 'storm_elemental', tint: [NIGHT, 0.5], rank: 'elite', level: 21, hp: 2500, hpPerLevel: 130, power: 56, powerPerLevel: 2.8, armor: 90, speed: 3.6, radius: 1, scale: 1.15,
    aggroRadius: 8, assistRadius: 5, preferredRange: 3, auto: { range: 3.9, intervalMs: 2500, base: 5, coeff: 0.6, school: 'arcane', impactDelayMs: 380 }, abilities: ['e_gale_clap', 'e_gale_miles'], abilityGapMs: [1000, 1800], xp: 360, loot: 'dungeon_trash', spoils: 'none' },

  little_nan: { ...stay, id: 'little_nan', name: 'Little Nan', title: 'Only Ever Took a Hat', body: 'storm_elemental', tint: [WHITE, 0.4], rank: 'champion', level: 20, hp: 5100, hpPerLevel: 320, power: 28, powerPerLevel: 2.6, armor: 60, speed: 5, radius: 0.8, scale: 0.9,
    aggroRadius: 8, assistRadius: 0, preferredRange: 3, auto: { range: 4, intervalMs: 1900, base: 4, coeff: 0.44, school: 'arcane', impactDelayMs: 260 }, abilities: ['e_nan_pounce', 'e_nan_skirts'], abilityGapMs: [1100, 2000], stunImmune: true, xp: 1200, loot: 'none', spoils: 'chief' },
  nan_bit: { ...stay, id: 'nan_bit', name: 'A Bit of Nan', body: 'storm_elemental', tint: [WHITE, 0.4], rank: 'normal', level: 20, hp: 300, hpPerLevel: 22, power: 24, powerPerLevel: 1.8, armor: 30, speed: 4.8, radius: 0.45, scale: 0.4,
    aggroRadius: 24, assistRadius: 0, preferredRange: 1.8, auto: { range: 2.4, intervalMs: 1900, base: 1, coeff: 0.34, school: 'arcane', impactDelayMs: 220 }, abilities: ['e_gale_hat'], abilityGapMs: [1800, 3200], xp: 20, loot: 'none', spoils: 'none' },
  long_wednesday: { ...stay, id: 'long_wednesday', name: 'The Long Wednesday', title: 'Went On for Nine Days', body: 'water_elemental', tint: [GREY, 0.5], rank: 'champion', level: 21, hp: 5900, hpPerLevel: 340, power: 28, powerPerLevel: 2.4, armor: 80, speed: 3.4, radius: 1.1, scale: 1.5,
    aggroRadius: 8, assistRadius: 0, preferredRange: 3.2, auto: { range: 4.2, intervalMs: 2300, base: 4, coeff: 0.44, school: 'frost', impactDelayMs: 340 }, abilities: ['e_drizzle', 'e_wet_sleeve', 'e_nine_days'], abilityGapMs: [1300, 2300], stunImmune: true, xp: 1300, loot: 'none', spoils: 'chief' },
  gale_cut: { ...stay, id: 'gale_cut', name: 'Cut', title: 'And the Other One Is Run', body: 'storm_elemental', tint: [BRASS, 0.4], rank: 'champion', level: 21, hp: 4500, hpPerLevel: 280, power: 26, powerPerLevel: 2.4, armor: 70, speed: 4.2, radius: 0.9, scale: 1,
    aggroRadius: 6, assistRadius: 0, preferredRange: 3.2, auto: { range: 4.2, intervalMs: 2200, base: 4, coeff: 0.44, school: 'arcane', impactDelayMs: 300 }, abilities: ['e_cut_across'], abilityGapMs: [1400, 2400], stunImmune: true, xp: 1340, loot: 'none', spoils: 'chief' },
  gale_run: { ...stay, id: 'gale_run', name: 'Run', title: 'And the Other One Is Cut', body: 'storm_elemental', tint: [NIGHT, 0.4], rank: 'elite', level: 21, hp: 1500, hpPerLevel: 90, power: 24, powerPerLevel: 2, armor: 60, speed: 4.6, radius: 0.8, scale: 0.9,
    aggroRadius: 24, assistRadius: 0, preferredRange: 3, auto: { range: 3.6, intervalMs: 2300, base: 2, coeff: 0.34, school: 'arcane', impactDelayMs: 280 }, abilities: ['e_run_along'], abilityGapMs: [2200, 3600], xp: 80, loot: 'none', spoils: 'none' },
  hollis: { ...stay, id: 'hollis', name: 'Hollis Vane', title: 'Keeper of the Stormglass', body: 'folk_warden', rank: 'champion', level: 22, hp: 5200, hpPerLevel: 340, power: 27, powerPerLevel: 2.6, armor: 90, speed: 3.8, radius: 0.7, scale: 1.1,
    aggroRadius: 8, assistRadius: 0, preferredRange: 3, auto: { range: 3.8, intervalMs: 2300, base: 5, coeff: 0.48, school: 'physical', impactDelayMs: 320 }, abilities: ['e_boat_hook', 'e_uncorked', 'e_go_down'], abilityGapMs: [1500, 2600], stunImmune: true, xp: 1400, loot: 'none', spoils: 'chief' },
  rowan_night: { ...stay, id: 'rowan_night', name: 'The Rowan Night', title: 'Eight Years in Glass', body: 'storm_elemental', tint: [NIGHT, 0.5], rank: 'boss', level: 22, hp: 7100, hpPerLevel: 340, power: 31, powerPerLevel: 2.6, armor: 80, speed: 3.9, radius: 1.5, scale: 2.2,
    aggroRadius: 9, assistRadius: 0, preferredRange: 3.8, auto: { range: 5, intervalMs: 2400, base: 5, coeff: 0.46, school: 'arcane', impactDelayMs: 380 }, abilities: ['e_south_west', 'e_over_the_bar'], abilityGapMs: [1300, 2300], stunImmune: true, xp: 2200, loot: 'none', spoils: 'chief' },
};
