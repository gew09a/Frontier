import type { EnemyDef } from '../../data/enemies.ts';
import type { AuraDef, EnemyAbilityDef, TelegraphShape } from '../../data/types.ts';

/**
 * The staff. They mean it well, and that is the trouble. Numbers are for one player of the same level in uncommon gear
 * (scaling.ts does the rest), `life` is what a mistake costs (docs/danger.md). Meant for three: the calls in the fights
 * are a cast to break, somebody small to put down at once, and ground to give up, all together.
 * Taught by somebody ordinary first: cones by the stitchers, casts by the dressers, leaps by the bobbins, circles by the swaddlers, rings by the porters.
 */
export type SilkEnemyId =
  | 'silk_bobbin' | 'silk_stitcher' | 'silk_swaddler' | 'silk_dresser' | 'silk_porter' | 'silk_probationer'
  | 'night_sister' | 'lamp_moth' | 'litter' | 'surgeon' | 'long_patient' | 'matron';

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

export const SILK_ABILITIES: readonly EnemyAbilityDef[] = [
  // ── Those on the ward ──
  under(2.2, { id: 'e_silk_tuck', name: 'Tuck In', like: 'e_lurker_leap', school: 'physical', range: 13, castMs: 1350, cooldownMs: 5500, effects: [{ t: 'dash', dir: 'forward', distance: 8, seconds: 0.36, hop: 2.4 }, { t: 'damage', base: 3, coeff: 0.4, life: 0.44 }], fx: { cast: 'dash', tier: 'small' }, ai: { minRange: 0, maxRange: 13, weight: 4 } }),
  cone(4.8, TAU * 0.28, { id: 'e_silk_hem', name: 'Double Hem', like: 'e_sodden_swing', school: 'physical', range: 4.4, castMs: 1400, cooldownMs: 4800, effects: [{ t: 'damage', base: 10, coeff: 1.3, life: 0.58 }], fx: { cast: 'swing', tier: 'medium' }, ai: { minRange: 0, maxRange: 4, weight: 4 } }),
  under(2.7, { id: 'e_silk_swaddle', name: 'Hold Still', like: 'e_ink_blot', school: 'nature', range: 22, castMs: 1600, cooldownMs: 5200, effects: [{ t: 'damage', base: 8, coeff: 1, life: 0.56 }, { t: 'aura', aura: 'silk_wrap', on: 'target' }], fx: { cast: 'throw', tier: 'medium' }, ai: { minRange: 0, maxRange: 22, weight: 4 } }),
  { ...base, id: 'e_silk_dose', name: 'Something to Help You Sleep', like: 'e_low_chant', school: 'nature', target: 'enemy', area: single, range: 22, castMs: 2300, cooldownMs: 5400, projectileSpeed: 16, interruptible: true,
    effects: [{ t: 'damage', base: 9, coeff: 1.1, life: 0.36 }], fx: { cast: 'channel', tier: 'medium' }, ai: { minRange: 0, maxRange: 22, weight: 4 } },
  about({ k: 'circle', r: 5 }, { id: 'e_silk_lift', name: 'And Lift', like: 'e_warden_slam', school: 'physical', range: 5, castMs: 1500, cooldownMs: 7000, effects: [{ t: 'damage', base: 16, coeff: 1.7, life: 0.58 }], fx: { cast: 'slam', tier: 'large' }, ai: { minRange: 0, maxRange: 5, weight: 4 } }),
  about({ k: 'ring', inner: 4, r: 9.5 }, { id: 'e_silk_curtain', name: 'Draw the Curtain', like: 'e_warden_ring', school: 'nature', range: 9, castMs: 1800, cooldownMs: 8000, effects: [{ t: 'damage', base: 16, coeff: 1.7, life: 0.58 }], fx: { cast: 'slam', tier: 'large' }, ai: { minRange: 0, maxRange: 9, weight: 4 } }),
  // ── The Night Sister ──
  { ...base, id: 'e_hush_now', name: 'Hush, Now', like: 'e_last_rites', school: 'shadow', target: 'enemy', area: single, range: 40, castMs: 2900, cooldownMs: 21_000, projectileSpeed: 24, interruptible: true,
    effects: [{ t: 'damage', base: 22, coeff: 2, life: 0.35 }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 40, weight: 6 } },
  under(2.8, { id: 'e_cold_flannel', name: 'Cold Flannel', like: 'e_ink_rain', school: 'nature', range: 30, castMs: 1700, cooldownMs: 11_000, effects: [{ t: 'damage', base: 12, coeff: 1.2, life: 0.35 }], fx: { cast: 'throw', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 5 } }, { count: 3, staggerMs: 300 }),
  cone(8, TAU * 0.28, { id: 'e_eight_eyes', name: 'Let Me See You', like: 'e_tail_sweep', school: 'nature', range: 7, castMs: 1500, cooldownMs: 9500, effects: [{ t: 'damage', base: 16, coeff: 1.5, life: 0.43 }], fx: { cast: 'swing', tier: 'large' }, ai: { minRange: 0, maxRange: 6.5, weight: 4 } }),
  // ── The Litter ──
  about({ k: 'circle', r: 6 }, { id: 'e_unwind', name: 'Unwinding', like: 'e_stave_in', school: 'physical', range: 6, castMs: 1700, cooldownMs: 9000, effects: [{ t: 'damage', base: 18, coeff: 1.7, life: 0.6 }], fx: { cast: 'slam', tier: 'large' }, ai: { minRange: 0, maxRange: 5.5, weight: 4 } }),
  line(14, 2.8, 0.26, { id: 'e_loose_thread', name: 'A Loose Thread', like: 'e_quill_cut', school: 'nature', range: 14, castMs: 1400, cooldownMs: 8500, effects: [{ t: 'damage', base: 14, coeff: 1.4, life: 0.38 }, { t: 'aura', aura: 'silk_wrap', on: 'target' }], fx: { cast: 'throw', tier: 'medium' }, ai: { minRange: 0, maxRange: 13, weight: 4 } }),
  // ── The Surgeon ──
  line(16, 2.6, 0.24, { id: 'e_two_inches', name: 'Two Inches to the Left', like: 'e_quill_cut', school: 'physical', range: 15, castMs: 1500, cooldownMs: 8000, effects: [{ t: 'damage', base: 16, coeff: 1.5, life: 0.56 }], fx: { cast: 'swing', tier: 'large' }, ai: { minRange: 0, maxRange: 14, weight: 5 } }),
  cone(7.5, TAU * 0.32, { id: 'e_both_blades', name: 'Both Blades', like: 'e_crozier', school: 'physical', range: 6.5, castMs: 1600, cooldownMs: 10_000, effects: [{ t: 'damage', base: 18, coeff: 1.6, life: 0.54 }], fx: { cast: 'swing', tier: 'large' }, ai: { minRange: 0, maxRange: 6, weight: 4 } }),
  /** A chalk line right across the floor, and then the cut. */
  { ...line(30, 4.6, 0.2, { id: 'e_first_incision', name: 'First Incision', like: 'e_answer_bell', school: 'physical', range: 0, castMs: 2400, cooldownMs: 0, effects: [{ t: 'damage', base: 22, coeff: 2, life: 0.54 }], fx: { cast: 'swing', tier: 'large' }, ai: NEVER }) },
  // ── The Long Patient ──
  about({ k: 'ring', inner: 3.4, r: 13 }, { id: 'e_loose_end', name: 'The Loose End', like: 'e_warden_ring', school: 'physical', range: 13, castMs: 2000, cooldownMs: 12_000, effects: [{ t: 'damage', base: 20, coeff: 1.8, life: 0.36 }], fx: { cast: 'swing', tier: 'large' }, ai: { minRange: 0, maxRange: 13, weight: 4 } }),
  about({ k: 'circle', r: 5.4 }, { id: 'e_turn_over', name: 'Turning Over', like: 'e_belly_flop', school: 'physical', range: 6, castMs: 1700, cooldownMs: 9000, effects: [{ t: 'damage', base: 20, coeff: 1.8, life: 0.58 }], fx: { cast: 'slam', tier: 'large' }, ai: { minRange: 0, maxRange: 5, weight: 5 } }),
  { ...base, id: 'e_bed_rest', name: 'Bed Rest', like: 'e_good_year', school: 'nature', target: 'none', area: single, range: 40, castMs: 2800, cooldownMs: 26_000, interruptible: true,
    effects: [{ t: 'aura', aura: 'bed_rest', on: 'self' }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 40, weight: 6, belowHp: 0.8 } },
  // ── The Matron ──
  cone(8.5, TAU * 0.28, { id: 'e_firm_hand', name: 'A Firm Hand', like: 'e_crozier', school: 'physical', range: 7.5, castMs: 1700, cooldownMs: 10_000, effects: [{ t: 'damage', base: 18, coeff: 1.6, life: 0.37 }], fx: { cast: 'swing', tier: 'large' }, ai: { minRange: 0, maxRange: 7, weight: 4 } }),
  under(3, { id: 'e_fresh_linen', name: 'Fresh Linen', like: 'e_absolution', school: 'nature', range: 30, castMs: 1800, cooldownMs: 13_000, effects: [{ t: 'damage', base: 14, coeff: 1.3, life: 0.31 }], fx: { cast: 'throw', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 4 } }, { count: 4, staggerMs: 300 }),
  { ...base, id: 'e_triage', name: 'Triage', like: 'e_last_rites', school: 'nature', target: 'enemy', area: single, range: 40, castMs: 3200, cooldownMs: 23_000, projectileSpeed: 26, interruptible: true,
    effects: [{ t: 'damage', base: 24, coeff: 2.2, life: 0.41 }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 40, weight: 6, belowHp: 0.9 } },
  /** The fall comes through the roof, here and there and there. */
  under(3.1, { id: 'e_visiting_over', name: 'Visiting Hours Are Over', like: 'e_corked', school: 'frost', range: 0, castMs: 2200, cooldownMs: 0, effects: [{ t: 'damage', base: 14, coeff: 1.3, life: 0.4 }], fx: { cast: 'slam', tier: 'large' }, ai: NEVER }),
];

export const SILK_AURAS: readonly AuraDef[] = [
  { id: 'silk_wrap', name: 'Bandaged', desc: 'Movement slowed by 35%.', school: 'nature', harmful: true, durationMs: 3500, maxStacks: 1, speedMult: 0.65 },
  { id: 'lights_out', name: 'Lights Out', desc: 'Hard to see. Damage taken reduced by 65% until the moth that took the light is down.', school: 'shadow', harmful: false, durationMs: 0, maxStacks: 1, damageTakenMult: 0.35 },
  { id: 'bed_rest', name: 'Bed Rest', desc: 'Very comfortable.', school: 'nature', harmful: false, durationMs: 8000, maxStacks: 1, tick: { everyMs: 1000, kind: 'heal', base: 26, coeff: 1.1 } },
  { id: 'nobody_leaves', name: 'Nobody Leaves', desc: 'Wrapped in her own silk. Damage taken reduced by 60%.', school: 'nature', harmful: false, durationMs: 0, maxStacks: 1, damageTakenMult: 0.4 },
];

const stay = { leashRadius: 46, respawnMs: 0, chaseSpeed: 7.2 } as const;
const LINEN = '#e2ddcf', DUSK = '#4d4a66', PALE = '#b9a7a0';

export const SILK_ENEMIES: Readonly<Record<SilkEnemyId, EnemyDef>> = {
  silk_bobbin: { ...stay, id: 'silk_bobbin', name: 'Ward Bobbin', body: 'spiderling', tint: [LINEN, 0.55], rank: 'normal', level: 17, hp: 380, hpPerLevel: 24, power: 24, powerPerLevel: 1.8, armor: 50, speed: 4.4, radius: 0.45, scale: 1.1,
    aggroRadius: 8, assistRadius: 6, preferredRange: 1.8, auto: { range: 2.4, intervalMs: 1700, base: 2, coeff: 0.42, school: 'physical', impactDelayMs: 220 }, abilities: ['e_silk_tuck'], abilityGapMs: [1400, 2600], xp: 40, loot: 'scant', spoils: 'spider' },
  silk_stitcher: { ...stay, id: 'silk_stitcher', name: 'Stitcher', body: 'spinner', tint: [PALE, 0.5], rank: 'normal', level: 17, hp: 880, hpPerLevel: 52, power: 41, powerPerLevel: 2.4, armor: 80, speed: 4, radius: 0.7, scale: 1.1,
    aggroRadius: 8, assistRadius: 5, preferredRange: 2.3, auto: { range: 3, intervalMs: 1900, base: 3, coeff: 0.44, school: 'physical', impactDelayMs: 260 }, abilities: ['e_silk_hem'], abilityGapMs: [600, 1200], xp: 108, loot: 'dungeon_trash', spoils: 'spider' },
  silk_swaddler: { ...stay, id: 'silk_swaddler', name: 'Swaddler', body: 'spinner', tint: [LINEN, 0.5], rank: 'normal', level: 17, hp: 720, hpPerLevel: 44, power: 40, powerPerLevel: 2.4, armor: 52, speed: 3.8, radius: 0.65, scale: 1,
    aggroRadius: 10, assistRadius: 6, preferredRange: 12, auto: { range: 2.8, intervalMs: 2200, base: 1, coeff: 0.3, school: 'nature', impactDelayMs: 260 }, abilities: ['e_silk_swaddle'], abilityGapMs: [500, 1100], xp: 108, loot: 'dungeon_trash', spoils: 'spider' },
  silk_dresser: { ...stay, id: 'silk_dresser', name: 'Moth in Attendance', body: 'moth_giant', tint: [LINEN, 0.4], rank: 'normal', level: 17, hp: 690, hpPerLevel: 42, power: 38, powerPerLevel: 2.4, armor: 44, speed: 4, radius: 0.6, scale: 0.9,
    aggroRadius: 10, assistRadius: 6, preferredRange: 13, auto: { range: 2.8, intervalMs: 2300, base: 1, coeff: 0.3, school: 'nature', impactDelayMs: 260 }, abilities: ['e_silk_dose'], abilityGapMs: [500, 1100], xp: 110, loot: 'dungeon_trash', spoils: 'spider' },
  silk_porter: { ...stay, id: 'silk_porter', name: 'Night Porter', body: 'silkmother', tint: [DUSK, 0.45], rank: 'elite', level: 18, hp: 2250, hpPerLevel: 120, power: 48, powerPerLevel: 2.8, armor: 104, speed: 3.6, radius: 1, scale: 0.7,
    aggroRadius: 8, assistRadius: 5, preferredRange: 3, auto: { range: 3.9, intervalMs: 2500, base: 5, coeff: 0.6, school: 'physical', impactDelayMs: 380 }, abilities: ['e_silk_lift', 'e_silk_curtain'], abilityGapMs: [1000, 1800], xp: 330, loot: 'dungeon_trash', spoils: 'spider' },
  silk_probationer: { ...stay, id: 'silk_probationer', name: 'Probationer', body: 'spinner', tint: [DUSK, 0.4], rank: 'normal', level: 18, hp: 760, hpPerLevel: 44, power: 42, powerPerLevel: 2.4, armor: 60, speed: 4.4, radius: 0.6, scale: 0.92,
    aggroRadius: 9, assistRadius: 7, preferredRange: 2.2, auto: { range: 2.8, intervalMs: 1800, base: 2, coeff: 0.44, school: 'physical', impactDelayMs: 240 }, abilities: ['e_silk_tuck', 'e_silk_hem'], abilityGapMs: [1000, 1900], xp: 112, loot: 'dungeon_trash', spoils: 'spider' },

  night_sister: { ...stay, id: 'night_sister', name: 'The Night Sister', title: 'On Her Rounds', body: 'spinner', tint: [DUSK, 0.6], rank: 'champion', level: 17, hp: 3000, hpPerLevel: 270, power: 27, powerPerLevel: 2.6, armor: 78, speed: 4.2, radius: 1, scale: 1.8,
    aggroRadius: 8, assistRadius: 0, preferredRange: 3.2, auto: { range: 4.2, intervalMs: 2200, base: 5, coeff: 0.5, school: 'physical', impactDelayMs: 300 }, abilities: ['e_hush_now', 'e_cold_flannel', 'e_eight_eyes'], abilityGapMs: [1700, 2800], stunImmune: true, xp: 1060, loot: 'none', spoils: 'chief' },
  lamp_moth: { ...stay, id: 'lamp_moth', name: 'Moth With the Lamp', body: 'moth_giant', tint: ['#c9a860', 0.4], rank: 'elite', level: 17, hp: 520, hpPerLevel: 70, power: 22, powerPerLevel: 2, armor: 40, speed: 3.6, radius: 0.7, scale: 1.05,
    aggroRadius: 24, assistRadius: 0, preferredRange: 9, auto: { range: 3, intervalMs: 2300, base: 2, coeff: 0.3, school: 'fire', impactDelayMs: 280 }, abilities: ['e_silk_swaddle'], abilityGapMs: [4200, 6000], xp: 60, loot: 'none', spoils: 'none' },
  litter: { ...stay, id: 'litter', name: 'The Litter', title: 'Tidying Up', body: 'silkmother', tint: [LINEN, 0.7], rank: 'champion', level: 18, hp: 3600, hpPerLevel: 265, power: 27, powerPerLevel: 2.6, armor: 90, speed: 3.9, radius: 1.1, scale: 1,
    aggroRadius: 8, assistRadius: 0, preferredRange: 3.2, auto: { range: 4.2, intervalMs: 2400, base: 5, coeff: 0.52, school: 'physical', impactDelayMs: 360 }, abilities: ['e_unwind', 'e_loose_thread'], abilityGapMs: [1500, 2600], stunImmune: true, xp: 1120, loot: 'none', spoils: 'chief' },
  surgeon: { ...stay, id: 'surgeon', name: 'The Surgeon', title: 'Two Inches to the Left', body: 'silkmother', tint: ['#e8e4dc', 0.6], rank: 'champion', level: 18, hp: 4400, hpPerLevel: 300, power: 28, powerPerLevel: 2.8, armor: 82, speed: 4.4, radius: 1.1, scale: 1.1,
    aggroRadius: 8, assistRadius: 0, preferredRange: 3.2, auto: { range: 4.2, intervalMs: 2200, base: 5, coeff: 0.5, school: 'physical', impactDelayMs: 320 }, abilities: ['e_two_inches', 'e_both_blades'], abilityGapMs: [1500, 2600], stunImmune: true, xp: 1180, loot: 'none', spoils: 'chief' },
  long_patient: { ...stay, id: 'long_patient', name: 'The Long Patient', title: 'Three Years, and Very Comfortable', body: 'hill_giant', tint: [LINEN, 0.6], rank: 'champion', level: 18, hp: 4400, hpPerLevel: 285, power: 30, powerPerLevel: 2.8, armor: 90, speed: 3.6, radius: 1.3, scale: 1.15,
    aggroRadius: 5, assistRadius: 0, preferredRange: 3.4, auto: { range: 4.4, intervalMs: 2700, base: 6, coeff: 0.6, school: 'physical', impactDelayMs: 440 }, abilities: ['e_loose_end', 'e_turn_over', 'e_bed_rest'], abilityGapMs: [1300, 2300], stunImmune: true, xp: 1240, loot: 'none', spoils: 'chief' },
  matron: { ...stay, id: 'matron', name: 'The Matron', title: 'Nobody Leaves Before They\'re Well', body: 'silkmother', tint: [LINEN, 0.6], rank: 'boss', level: 19, hp: 3700, hpPerLevel: 265, power: 24, powerPerLevel: 2.8, armor: 92, speed: 3.9, radius: 1.5, scale: 1.5,
    aggroRadius: 9, assistRadius: 0, preferredRange: 3.8, auto: { range: 5, intervalMs: 2400, base: 5, coeff: 0.48, school: 'physical', impactDelayMs: 380 }, abilities: ['e_firm_hand', 'e_fresh_linen', 'e_triage'], abilityGapMs: [2300, 3700], stunImmune: true, xp: 2000, loot: 'none', spoils: 'chief' },
};
