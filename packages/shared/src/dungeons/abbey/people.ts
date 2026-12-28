import type { EnemyDef } from '../../data/enemies.ts';
import type { AuraDef, EnemyAbilityDef } from '../../data/types.ts';

/**
 * Who went down with the abbey, and what came in with the water. Numbers are for one player of the same
 * level in uncommon gear; scaling.ts makes them right for more. `life` is what a mistake costs, and how much
 * danger there should be is written in docs/danger.md. Every mechanic a boss asks for is
 * taught first by somebody ordinary: cones by the brothers, casts to interrupt by the cantors, warnings
 * that leave something behind by the scribes, rings by the wardens, leaps by the lurkers.
 */
export type AbbeyEnemyId =
  | 'drowned_brother' | 'drowned_novice' | 'drowned_cantor' | 'cloister_lurker' | 'ink_scribe' | 'vigil_flame' | 'crypt_warden' | 'bell_thrall'
  | 'gudgeon' | 'gudgeon_fry' | 'scrivener' | 'blotted_copy' | 'precentor' | 'chorister' | 'cellarer' | 'abbot' | 'abbey_goat';

const base = { desc: '', gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false } as const;
const single = { k: 'single' } as const;
const TAU = Math.PI * 2;

export const ABBEY_ABILITIES: readonly EnemyAbilityDef[] = [
  // ── Ordinary dead ──
  { ...base, id: 'e_sodden_swing', name: 'Sodden Swing', school: 'physical', target: 'none', area: { k: 'frontCone', r: 5, angle: TAU * 0.3, maxTargets: 20 }, range: 4.6, castMs: 1400, cooldownMs: 4500,
    effects: [{ t: 'damage', base: 10, coeff: 1.35, life: 0.6 }], fx: { cast: 'swing', tier: 'medium' }, telegraph: { shape: { k: 'cone', r: 5, angle: TAU * 0.3 }, at: 'self' }, ai: { minRange: 0, maxRange: 4.2, weight: 3 } },
  { ...base, id: 'e_cold_hands', name: 'Cold Hands', school: 'frost', target: 'none', area: { k: 'frontCone', r: 3.8, angle: TAU * 0.24, maxTargets: 20 }, range: 3.4, castMs: 1100, cooldownMs: 6000,
    effects: [{ t: 'damage', base: 3, coeff: 0.4, life: 0.28 }, { t: 'aura', aura: 'cold_hands', on: 'target' }], fx: { cast: 'swing', tier: 'small' }, telegraph: { shape: { k: 'cone', r: 3.8, angle: TAU * 0.24 }, at: 'self' }, ai: { minRange: 0, maxRange: 3, weight: 2 } },
  { ...base, id: 'e_low_chant', name: 'Low Chant', school: 'shadow', target: 'enemy', area: single, range: 22, castMs: 2200, cooldownMs: 5000, projectileSpeed: 17, interruptible: true,
    effects: [{ t: 'damage', base: 9, coeff: 1.1, life: 0.32 }], fx: { cast: 'channel', tier: 'medium' }, ai: { minRange: 0, maxRange: 22, weight: 4 } },
  { ...base, id: 'e_drag_under', name: 'Drag Under', school: 'frost', target: 'enemy', area: { k: 'aroundTarget', r: 3, maxTargets: 20 }, range: 22, castMs: 1700, cooldownMs: 7000,
    effects: [{ t: 'damage', base: 10, coeff: 1.2, life: 0.46 }, { t: 'aura', aura: 'dragged', on: 'target' }], fx: { cast: 'shout', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 3 }, at: 'target' }, ai: { minRange: 0, maxRange: 22, weight: 3 } },
  { ...base, id: 'e_lurker_leap', name: 'Out of the Water', school: 'physical', target: 'enemy', area: { k: 'aroundTarget', r: 2.4, maxTargets: 20 }, range: 14, castMs: 1000, cooldownMs: 4500,
    effects: [{ t: 'dash', dir: 'forward', distance: 9, seconds: 0.4, hop: 4.2 }, { t: 'damage', base: 7, coeff: 1, life: 0.59 }], fx: { cast: 'dash', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.4 }, at: 'target' }, ai: { minRange: 0, maxRange: 14, weight: 5 } },
  { ...base, id: 'e_ink_blot', name: 'Blot', school: 'shadow', target: 'enemy', area: { k: 'aroundTarget', r: 2.6, maxTargets: 20 }, range: 24, castMs: 1600, cooldownMs: 5000,
    effects: [{ t: 'damage', base: 8, coeff: 1.05, life: 0.56 }, { t: 'aura', aura: 'inked', on: 'target' }], fx: { cast: 'throw', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.6 }, at: 'target' }, ai: { minRange: 0, maxRange: 24, weight: 4 } },
  { ...base, id: 'e_margin_note', name: 'Marginal Note', school: 'arcane', target: 'enemy', area: single, range: 22, castMs: 1500, cooldownMs: 3200, projectileSpeed: 24,
    effects: [{ t: 'damage', base: 5, coeff: 0.6 }], fx: { cast: 'throw', tier: 'small' }, ai: { minRange: 0, maxRange: 22, weight: 3 } },
  { ...base, id: 'e_vigil', name: 'Keep the Vigil', school: 'fire', target: 'none', area: single, range: 30, castMs: 2600, cooldownMs: 6000, interruptible: true,
    effects: [{ t: 'aura', aura: 'vigil', on: 'self' }], fx: { cast: 'bless', tier: 'medium' }, ai: { minRange: 0, maxRange: 30, weight: 3 } },
  { ...base, id: 'e_wick_spit', name: 'Hot Tallow', school: 'fire', target: 'enemy', area: { k: 'aroundTarget', r: 2.2, maxTargets: 20 }, range: 20, castMs: 1300, cooldownMs: 3200,
    effects: [{ t: 'damage', base: 5, coeff: 0.6, life: 0.3 }], fx: { cast: 'throw', tier: 'small' }, telegraph: { shape: { k: 'circle', r: 2.2 }, at: 'target' }, ai: { minRange: 0, maxRange: 20, weight: 4 } },
  { ...base, id: 'e_warden_slam', name: 'Set the Stone', school: 'physical', target: 'none', area: { k: 'aroundSelf', r: 5, maxTargets: 20 }, range: 5, castMs: 1500, cooldownMs: 7000,
    effects: [{ t: 'damage', base: 16, coeff: 1.7, life: 0.6 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 5 }, at: 'self' }, ai: { minRange: 0, maxRange: 5, weight: 4 } },
  { ...base, id: 'e_warden_ring', name: 'Far Side of the Stone', school: 'physical', target: 'none', area: { k: 'aroundSelf', r: 9.5, maxTargets: 20 }, range: 9, castMs: 1800, cooldownMs: 8000,
    effects: [{ t: 'damage', base: 16, coeff: 1.7, life: 0.6 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'ring', inner: 4, r: 9.5 }, at: 'self' }, ai: { minRange: 0, maxRange: 9, weight: 4 } },
  { ...base, id: 'e_answer_bell', name: 'Answer the Bell', school: 'shadow', target: 'none', area: { k: 'frontCone', r: 12, angle: 0.4, maxTargets: 20 }, range: 12, castMs: 1500, cooldownMs: 5000,
    effects: [{ t: 'dash', dir: 'forward', distance: 9, seconds: 0.36, hop: 0 }, { t: 'damage', base: 11, coeff: 1.25, life: 0.57 }], fx: { cast: 'slam', tier: 'medium' }, telegraph: { shape: { k: 'line', len: 11, width: 2.6 }, at: 'self' }, ai: { minRange: 0, maxRange: 11, weight: 4 } },
  // ── Mother Gudgeon, in the cloister ──
  { ...base, id: 'e_belly_flop', name: 'Belly Flop', school: 'physical', target: 'enemy', area: { k: 'aroundTarget', r: 4.4, maxTargets: 20 }, range: 26, castMs: 1700, cooldownMs: 13_000,
    effects: [{ t: 'dash', dir: 'forward', distance: 14, seconds: 0.55, hop: 7 }, { t: 'damage', base: 20, coeff: 1.7, life: 0.43 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 4.4 }, at: 'target' }, ai: { minRange: 0, maxRange: 26, weight: 5 } },
  { ...base, id: 'e_tail_sweep', name: 'Tail Sweep', school: 'physical', target: 'none', area: { k: 'frontCone', r: 7, angle: TAU * 0.4, maxTargets: 20 }, range: 6, castMs: 1500, cooldownMs: 9000,
    effects: [{ t: 'damage', base: 17, coeff: 1.6, life: 0.6 }], fx: { cast: 'swing', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 7, angle: TAU * 0.4 }, at: 'self' }, ai: { minRange: 0, maxRange: 5.5, weight: 4 } },
  { ...base, id: 'e_silt_spit', name: 'Mouthful of Silt', school: 'nature', target: 'none', area: { k: 'aroundTarget', r: 2.7, maxTargets: 20 }, range: 30, castMs: 1600, cooldownMs: 14_000,
    effects: [{ t: 'damage', base: 11, coeff: 1.1, life: 0.45 }, { t: 'aura', aura: 'soaked', on: 'target' }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 2.7 }, at: 'scatter', count: 4, staggerMs: 260 }, ai: { minRange: 0, maxRange: 30, weight: 4 } },
  /** The water goes out, and comes back. Dry stone is safe. */
  { ...base, id: 'e_undertow', name: 'Undertow', school: 'frost', target: 'none', area: single, range: 0, castMs: 3400, cooldownMs: 0,
    effects: [{ t: 'damage', base: 26, coeff: 2.6, life: 0.6 }, { t: 'aura', aura: 'dragged', on: 'target' }], fx: { cast: 'nova', tier: 'large' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
  // ── The Scrivener ──
  { ...base, id: 'e_ink_rain', name: 'Spilt Ink', school: 'shadow', target: 'none', area: { k: 'aroundTarget', r: 3, maxTargets: 20 }, range: 30, castMs: 1700, cooldownMs: 10_000,
    effects: [{ t: 'damage', base: 12, coeff: 1.2, life: 0.54 }, { t: 'aura', aura: 'inked', on: 'target' }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 3 }, at: 'scatter', count: 3, staggerMs: 350 }, ai: { minRange: 0, maxRange: 30, weight: 5 } },
  /** A name read out is a name struck off. Interrupt him, or let a bookcase listen instead. */
  { ...base, id: 'e_read_name', name: 'Strike the Name', school: 'arcane', target: 'enemy', area: single, range: 40, castMs: 3000, cooldownMs: 16_000, projectileSpeed: 30, interruptible: true,
    effects: [{ t: 'damage', base: 30, coeff: 2.7, life: 0.6 }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 40, weight: 6 } },
  { ...base, id: 'e_quill_cut', name: 'Quill Cut', school: 'physical', target: 'none', area: { k: 'frontCone', r: 15, angle: 0.24, maxTargets: 20 }, range: 15, castMs: 1300, cooldownMs: 8000,
    effects: [{ t: 'damage', base: 14, coeff: 1.4, life: 0.58 }], fx: { cast: 'throw', tier: 'medium' }, telegraph: { shape: { k: 'line', len: 15, width: 2.4 }, at: 'self' }, ai: { minRange: 0, maxRange: 14, weight: 4 } },
  // ── The Precentor ──
  { ...base, id: 'e_open_throat', name: 'Open Throat', school: 'shadow', target: 'none', area: { k: 'frontCone', r: 11, angle: TAU * 0.22, maxTargets: 20 }, range: 10, castMs: 1700, cooldownMs: 10_000,
    effects: [{ t: 'damage', base: 18, coeff: 1.6, life: 0.34 }], fx: { cast: 'shout', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 11, angle: TAU * 0.22 }, at: 'self' }, ai: { minRange: 0, maxRange: 10, weight: 4 } },
  { ...base, id: 'e_hymn', name: 'Hymn of the Deep', school: 'holy', target: 'none', area: single, range: 40, castMs: 3400, cooldownMs: 26_000, interruptible: true,
    effects: [{ t: 'aura', aura: 'hymn', on: 'self' }], fx: { cast: 'bless', tier: 'large' }, ai: { minRange: 0, maxRange: 40, weight: 5, belowHp: 0.9 } },
  { ...base, id: 'e_sour_note', name: 'Sour Note', school: 'shadow', target: 'enemy', area: single, range: 26, castMs: 1500, cooldownMs: 4200, projectileSpeed: 19,
    effects: [{ t: 'damage', base: 5, coeff: 0.4 }], fx: { cast: 'throw', tier: 'medium' }, ai: { minRange: 0, maxRange: 26, weight: 3 } },
  /** What the choristers do, for as long as they are let. */
  { ...base, id: 'e_choir_note', name: 'Second Voice', school: 'holy', target: 'none', area: single, range: 0, castMs: 60_000, cooldownMs: 0,
    effects: [], fx: { cast: 'channel', tier: 'small' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
  // ── The Cellarer ──
  { ...base, id: 'e_stave_in', name: 'Stave It In', school: 'physical', target: 'none', area: { k: 'aroundSelf', r: 5.6, maxTargets: 20 }, range: 6, castMs: 1700, cooldownMs: 10_000,
    effects: [{ t: 'damage', base: 20, coeff: 1.9, life: 0.6 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 5.6 }, at: 'self' }, ai: { minRange: 0, maxRange: 5, weight: 4 } },
  /** Runs right through. Into a rack, if one lets him. */
  { ...base, id: 'e_last_orders', name: 'Last Orders', school: 'physical', target: 'none', area: { k: 'frontCone', r: 17, angle: 0.36, maxTargets: 20 }, range: 17, castMs: 1700, cooldownMs: 15_000,
    effects: [{ t: 'dash', dir: 'forward', distance: 15, seconds: 0.6, hop: 0 }, { t: 'damage', base: 20, coeff: 1.8, life: 0.48 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'line', len: 17, width: 3.6 }, at: 'self' }, ai: { minRange: 4, maxRange: 17, weight: 6 } },
  /** Whatever he finds on the shelf behind him. */
  { ...base, id: 'e_corked', name: 'Corked', school: 'nature', target: 'none', area: { k: 'aroundTarget', r: 2.7, maxTargets: 20 }, range: 30, castMs: 1600, cooldownMs: 13_000,
    effects: [{ t: 'damage', base: 11, coeff: 1.1, life: 0.5 }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 2.7 }, at: 'scatter', count: 4, staggerMs: 260 }, ai: { minRange: 0, maxRange: 30, weight: 4 } },
  { ...base, id: 'e_good_year', name: 'A Good Year', school: 'nature', target: 'none', area: single, range: 40, castMs: 2800, cooldownMs: 30_000, interruptible: true,
    effects: [{ t: 'aura', aura: 'good_year', on: 'self' }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 40, weight: 5, belowHp: 0.8 } },
  // ── The Abbot ──
  { ...base, id: 'e_crozier', name: 'Crozier', school: 'physical', target: 'none', area: { k: 'frontCone', r: 7.5, angle: TAU * 0.36, maxTargets: 20 }, range: 6, castMs: 1700, cooldownMs: 9000,
    effects: [{ t: 'damage', base: 18, coeff: 1.6, life: 0.41 }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 7.5, angle: TAU * 0.36 }, at: 'self' }, ai: { minRange: 0, maxRange: 6, weight: 4 } },
  { ...base, id: 'e_absolution', name: 'Absolution', school: 'holy', target: 'none', area: { k: 'aroundTarget', r: 3, maxTargets: 20 }, range: 30, castMs: 1800, cooldownMs: 14_000,
    effects: [{ t: 'damage', base: 14, coeff: 1.3, life: 0.33 }], fx: { cast: 'bless', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 3 }, at: 'scatter', count: 4, staggerMs: 300 }, ai: { minRange: 0, maxRange: 30, weight: 3 } },
  { ...base, id: 'e_last_rites', name: 'Last Rites', school: 'shadow', target: 'enemy', area: single, range: 40, castMs: 3200, cooldownMs: 24_000, projectileSpeed: 26, interruptible: true,
    effects: [{ t: 'damage', base: 24, coeff: 2.2, life: 0.48 }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 40, weight: 6, belowHp: 0.65 } },
  /** The well fills. Only the four stones stand out. */
  { ...base, id: 'e_high_water', name: 'High Water', school: 'frost', target: 'none', area: single, range: 0, castMs: 4200, cooldownMs: 0,
    effects: [{ t: 'damage', base: 30, coeff: 2.7, life: 0.48 }, { t: 'aura', aura: 'dragged', on: 'target' }], fx: { cast: 'nova', tier: 'large' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
];

export const ABBEY_AURAS: readonly AuraDef[] = [
  { id: 'cold_hands', name: 'Cold Hands', desc: 'Movement slowed by 25%.', school: 'frost', harmful: true, durationMs: 3000, maxStacks: 1, speedMult: 0.75 },
  { id: 'dragged', name: 'Dragged Under', desc: 'Movement slowed by 50%.', school: 'frost', harmful: true, durationMs: 2500, maxStacks: 1, speedMult: 0.5 },
  { id: 'inked', name: 'Blotted', desc: 'Shadow damage over time.', school: 'shadow', harmful: true, durationMs: 6000, maxStacks: 1, tick: { everyMs: 1500, kind: 'damage', base: 1, coeff: 0.12 } },
  { id: 'vigil', name: 'Vigil', desc: 'Damage dealt increased by 25%.', school: 'fire', harmful: false, durationMs: 8000, maxStacks: 1, damageDoneMult: 1.25 },
  { id: 'harmony', name: 'In Harmony', desc: 'Damage taken reduced by 45% while a chorister sings.', school: 'holy', harmful: false, durationMs: 0, maxStacks: 1, damageTakenMult: 0.55 },
  { id: 'hymn', name: 'Hymn of the Deep', desc: 'Restores health.', school: 'holy', harmful: false, durationMs: 8000, maxStacks: 1, tick: { everyMs: 1000, kind: 'heal', base: 20, coeff: 1.1 } },
  { id: 'good_year', name: 'A Good Year', desc: 'Damage dealt increased by 30%.', school: 'nature', harmful: false, durationMs: 14_000, maxStacks: 1, damageDoneMult: 1.3 },
  { id: 'knocked_silly', name: 'Knocked Silly', desc: 'Ran into something. Takes 40% more damage.', school: 'physical', harmful: true, durationMs: 5000, maxStacks: 1, stun: true, damageTakenMult: 1.4 },
  { id: 'turning_pages', name: 'Turning Pages', desc: 'Damage taken reduced by 60%.', school: 'arcane', harmful: false, durationMs: 0, maxStacks: 1, damageTakenMult: 0.4 },
  { id: 'overdue', name: 'Out of Patience', desc: 'Damage dealt increased by 120%.', school: 'shadow', harmful: false, durationMs: 0, maxStacks: 1, damageDoneMult: 2.2 },
  { id: 'wading', name: 'Wading', desc: 'The water is up to your waist. Movement slowed by 18%.', school: 'frost', harmful: true, durationMs: 0, maxStacks: 1, speedMult: 0.82 },
  { id: 'dry_feet', name: 'Orla\'s Dry Feet', desc: 'Damage taken reduced by 8%. The saint has a soft spot for people who look behind things.', school: 'holy', harmful: false, durationMs: 1_800_000, maxStacks: 1, damageTakenMult: 0.92 },
  { id: 'in_his_place', name: 'In His Place', desc: 'They take you for one of their own: walk as they walk, and stand when it rings. Do not jump, do not fight, do not cast.', school: 'holy', harmful: false, durationMs: 0, maxStacks: 1, speedMult: 0.42, endsInCombat: true },
];

/** They stay where they are: nobody runs further than this, and nobody comes back from the dead twice. */
const stay = { leashRadius: 46, respawnMs: 0, chaseSpeed: 7.2 } as const;
const enemy = (d: EnemyDef): EnemyDef => d;
const SEA = '#5d8f86', INK = '#26233a', GOLD = '#c9a45a';

export const ABBEY_ENEMIES: Readonly<Record<AbbeyEnemyId, EnemyDef>> = {
  drowned_brother: enemy({ ...stay, id: 'drowned_brother', name: 'Drowned Brother', body: 'drowned', tint: ['#5f8f7a', 0.25], rank: 'normal', level: 10, hp: 610, hpPerLevel: 52, power: 26, powerPerLevel: 2.4, armor: 46, speed: 3.2, radius: 0.6, scale: 1,
    aggroRadius: 8, assistRadius: 5, preferredRange: 2.2, auto: { range: 2.9, intervalMs: 2000, base: 3, coeff: 0.45, school: 'physical', impactDelayMs: 280 }, abilities: ['e_sodden_swing', 'e_cold_hands'], abilityGapMs: [900, 1700], xp: 52, loot: 'dungeon_trash', spoils: 'undead' }),
  drowned_novice: enemy({ ...stay, id: 'drowned_novice', name: 'Drowned Novice', body: 'drowned', tint: ['#7a8f7a', 0.45], rank: 'normal', level: 10, hp: 230, hpPerLevel: 20, power: 17, powerPerLevel: 1.7, armor: 20, speed: 4, radius: 0.48, scale: 0.8,
    aggroRadius: 8, assistRadius: 6, preferredRange: 1.9, auto: { range: 2.6, intervalMs: 1700, base: 2, coeff: 0.45, school: 'physical', impactDelayMs: 240 }, abilities: ['e_cold_hands'], abilityGapMs: [1200, 2400], xp: 20, loot: 'scant', spoils: 'undead' }),
  drowned_cantor: enemy({ ...stay, id: 'drowned_cantor', name: 'Drowned Cantor', body: 'drowned_monk', tint: ['#5a6a8a', 0.25], rank: 'normal', level: 10, hp: 490, hpPerLevel: 42, power: 25, powerPerLevel: 2.4, armor: 14, speed: 3.4, radius: 0.55, scale: 0.97,
    aggroRadius: 10, assistRadius: 6, preferredRange: 13, auto: { range: 2.8, intervalMs: 2300, base: 1, coeff: 0.3, school: 'shadow', impactDelayMs: 260 }, abilities: ['e_low_chant', 'e_drag_under'], abilityGapMs: [700, 1500], xp: 56, loot: 'dungeon_trash', spoils: 'undead' }),
  cloister_lurker: enemy({ ...stay, id: 'cloister_lurker', name: 'Cloister Lurker', body: 'ghoul', tint: ['#4f7a5a', 0.5], rank: 'normal', level: 10, hp: 400, hpPerLevel: 36, power: 24, powerPerLevel: 2.2, armor: 26, speed: 4.4, radius: 0.52, scale: 0.98,
    aggroRadius: 9, assistRadius: 7, preferredRange: 2, auto: { range: 2.7, intervalMs: 1700, base: 2, coeff: 0.48, school: 'physical', impactDelayMs: 230 }, abilities: ['e_lurker_leap'], abilityGapMs: [700, 1400], xp: 40, loot: 'dungeon_trash', spoils: 'undead' }),
  ink_scribe: enemy({ ...stay, id: 'ink_scribe', name: 'Inkblind Scribe', body: 'bone_mage', tint: [INK, 0.5], rank: 'normal', level: 11, hp: 520, hpPerLevel: 42, power: 27, powerPerLevel: 2.4, armor: 12, speed: 3.6, radius: 0.5, scale: 0.95,
    aggroRadius: 10, assistRadius: 6, preferredRange: 12, auto: { range: 2.8, intervalMs: 2200, base: 1, coeff: 0.3, school: 'arcane', impactDelayMs: 260 }, abilities: ['e_margin_note', 'e_ink_blot'], abilityGapMs: [500, 1100], xp: 58, loot: 'dungeon_trash', spoils: 'undead' }),
  vigil_flame: enemy({ ...stay, id: 'vigil_flame', name: 'Vigil Flame', body: 'cultist', tint: [GOLD, 0.5], rank: 'normal', level: 11, hp: 260, hpPerLevel: 22, power: 23, powerPerLevel: 2, armor: 0, speed: 2.6, radius: 0.4, scale: 0.85,
    aggroRadius: 10, assistRadius: 8, preferredRange: 14, auto: { range: 2.2, intervalMs: 2000, base: 1, coeff: 0.3, school: 'fire', impactDelayMs: 180 }, abilities: ['e_wick_spit', 'e_vigil'], abilityGapMs: [600, 1300], xp: 30, loot: 'scant', spoils: 'undead' }),
  crypt_warden: enemy({ ...stay, id: 'crypt_warden', name: 'Crypt Warden', body: 'revenant', tint: ['#7d8798', 0.25], rank: 'elite', level: 12, hp: 2050, hpPerLevel: 150, power: 34, powerPerLevel: 2.8, armor: 78, speed: 3.2, radius: 0.92, scale: 1.3,
    aggroRadius: 8, assistRadius: 5, preferredRange: 2.9, auto: { range: 3.8, intervalMs: 2500, base: 5, coeff: 0.62, school: 'physical', impactDelayMs: 400 }, abilities: ['e_warden_slam', 'e_warden_ring'], abilityGapMs: [900, 1700], xp: 180, loot: 'dungeon_trash', spoils: 'undead' }),
  bell_thrall: enemy({ ...stay, id: 'bell_thrall', name: 'Bell Thrall', body: 'skeleton', tint: [SEA, 0.5], rank: 'normal', level: 12, hp: 640, hpPerLevel: 54, power: 28, powerPerLevel: 2.4, armor: 44, speed: 4.6, radius: 0.5, scale: 1.02,
    aggroRadius: 8, assistRadius: 6, preferredRange: 2.2, auto: { range: 2.8, intervalMs: 1700, base: 3, coeff: 0.42, school: 'physical', impactDelayMs: 260 }, abilities: ['e_answer_bell'], abilityGapMs: [800, 1500], xp: 60, loot: 'dungeon_trash', spoils: 'undead' }),

  gudgeon: enemy({ ...stay, id: 'gudgeon', name: 'Mother Gudgeon', title: 'Who Came In With The River', body: 'mudwallow', tint: ['#5c7a52', 0.35], rank: 'champion', level: 11, hp: 4000, hpPerLevel: 350, power: 20, powerPerLevel: 2.6, armor: 60, speed: 3.8, radius: 1.35, scale: 2.35,
    aggroRadius: 8, assistRadius: 0, preferredRange: 3.2, auto: { range: 4.4, intervalMs: 2300, base: 5, coeff: 0.62, school: 'physical', impactDelayMs: 360 }, abilities: ['e_belly_flop', 'e_tail_sweep', 'e_silt_spit'], abilityGapMs: [1200, 2100], stunImmune: true, xp: 520, loot: 'none', spoils: 'chief' }),
  gudgeon_fry: enemy({ ...stay, id: 'gudgeon_fry', name: 'Gudgeon Fry', body: 'bogling', tint: ['#7c9a68', 0.5], rank: 'normal', level: 10, hp: 170, hpPerLevel: 16, power: 15, powerPerLevel: 1.5, armor: 6, speed: 5, radius: 0.4, scale: 0.62,
    aggroRadius: 20, assistRadius: 0, preferredRange: 1.7, auto: { range: 2.4, intervalMs: 1500, base: 1, coeff: 0.4, school: 'physical', impactDelayMs: 200 }, abilities: [], abilityGapMs: [1000, 2000], xp: 6, loot: 'none', spoils: 'none' }),
  scrivener: enemy({ ...stay, id: 'scrivener', name: 'Brother Malachy', title: 'The Scrivener', body: 'bone_mage', tint: [INK, 0.38], rank: 'champion', level: 12, hp: 3500, hpPerLevel: 300, power: 18, powerPerLevel: 2.6, armor: 34, speed: 3.8, radius: 0.75, scale: 1.5,
    /* He does not look up from his page until somebody stands at the desk: whoever is still busy with his scribes has them to himself. */ aggroRadius: 5, assistRadius: 0, preferredRange: 9, auto: { range: 3.4, intervalMs: 2100, base: 4, coeff: 0.5, school: 'arcane', impactDelayMs: 300 }, abilities: ['e_ink_rain', 'e_read_name', 'e_quill_cut', 'e_margin_note'], abilityGapMs: [700, 1400], stunImmune: true, xp: 560, loot: 'none', spoils: 'chief' }),
  blotted_copy: enemy({ ...stay, id: 'blotted_copy', name: 'Blotted Copy', body: 'bone_mage', tint: [INK, 0.88], rank: 'normal', level: 11, hp: 340, hpPerLevel: 28, power: 20, powerPerLevel: 1.8, armor: 0, speed: 4, radius: 0.5, scale: 1.05,
    aggroRadius: 24, assistRadius: 0, preferredRange: 10, auto: { range: 2.6, intervalMs: 2000, base: 1, coeff: 0.35, school: 'arcane', impactDelayMs: 240 }, abilities: ['e_margin_note'], abilityGapMs: [900, 1700], xp: 10, loot: 'none', spoils: 'none' }),
  precentor: enemy({ ...stay, id: 'precentor', name: 'Sister Averil', title: 'The Precentor', body: 'hollow_choir', tint: ['#9fb8c4', 0.3], rank: 'champion', level: 12, hp: 4200, hpPerLevel: 350, power: 21, powerPerLevel: 2.6, armor: 30, speed: 3.8, radius: 1.05, scale: 1.25,
    aggroRadius: 8, assistRadius: 0, preferredRange: 8, auto: { range: 3.6, intervalMs: 2200, base: 4, coeff: 0.5, school: 'shadow', impactDelayMs: 300 }, abilities: ['e_open_throat', 'e_drag_under', 'e_sour_note', 'e_hymn'], abilityGapMs: [1000, 1900], stunImmune: true, xp: 600, loot: 'none', spoils: 'chief' }),
  chorister: enemy({ ...stay, id: 'chorister', name: 'Drowned Chorister', body: 'drowned_monk', tint: ['#b8ccd2', 0.5], rank: 'normal', level: 11, hp: 400, hpPerLevel: 34, power: 18, powerPerLevel: 1.6, armor: 0, speed: 0, radius: 0.5, scale: 0.9,
    aggroRadius: 0, assistRadius: 0, preferredRange: 2, auto: { range: 2.4, intervalMs: 2400, base: 1, coeff: 0.2, school: 'shadow', impactDelayMs: 260 }, abilities: [], abilityGapMs: [2000, 3000], xp: 12, loot: 'none', spoils: 'none' }),
  cellarer: enemy({ ...stay, id: 'cellarer', name: 'Brother Tunnock', title: 'The Cellarer', body: 'charnel_hulk', tint: ['#7a3f4a', 0.22], rank: 'champion', level: 13, hp: 4200, hpPerLevel: 350, power: 20, powerPerLevel: 2.8, armor: 70, speed: 3.9, radius: 1.3, scale: 1.25,
    aggroRadius: 8, assistRadius: 0, preferredRange: 3.2, auto: { range: 4.2, intervalMs: 2500, base: 6, coeff: 0.66, school: 'physical', impactDelayMs: 420 }, abilities: ['e_stave_in', 'e_last_orders', 'e_corked', 'e_good_year'], abilityGapMs: [1000, 1800], xp: 700, loot: 'none', spoils: 'chief' }),
  abbot: enemy({ ...stay, id: 'abbot', name: 'Abbot Corvane', title: 'Keeper of the Drowned Bell', body: 'drowned_monk', tint: ['#8a9a78', 0.15], rank: 'boss', level: 13, hp: 3800, hpPerLevel: 310, power: 17, powerPerLevel: 2.8, armor: 66, speed: 3.9, radius: 1.15, scale: 1.95,
    aggroRadius: 9, assistRadius: 0, preferredRange: 3.3, auto: { range: 4.6, intervalMs: 2400, base: 5, coeff: 0.5, school: 'physical', impactDelayMs: 380 }, abilities: ['e_crozier', 'e_absolution', 'e_last_rites'], abilityGapMs: [1900, 3200], stunImmune: true, xp: 1200, loot: 'none', spoils: 'chief' }),
  // Nobody's enemy. It has been here all the time.
  abbey_goat: enemy({ ...stay, id: 'abbey_goat', name: 'Goat', body: 'goat', rank: 'normal', level: 10, hp: 90, hpPerLevel: 14, power: 1, powerPerLevel: 0, armor: 0, speed: 3, radius: 0.5, scale: 0.92, aggroRadius: 0, assistRadius: 0, preferredRange: 1.6, auto: { range: 1.8, intervalMs: 2400, base: 1, coeff: 0, school: 'physical', impactDelayMs: 300 }, abilities: [], abilityGapMs: [4000, 6000], xp: 0, loot: 'scant', spoils: 'goat' }),
};
