import type { EnemyDef } from '../../data/enemies.ts';
import type { AuraDef, EnemyAbilityDef, TelegraphShape } from '../../data/types.ts';

/**
 * Whoever came down the river with nothing to do, and what the mill made of them. Numbers are for one player
 * of the same level in uncommon gear (scaling.ts does the rest), `life` is what a mistake costs (docs/danger.md).
 * Taught by somebody ordinary first: cones by the hands, casts to break by the clerks, lines by the carriers,
 * leaps by the riggers, sparks by the sifters, rings by the dressers. `like` is what an ability sounds like.
 */
export type MillEnemyId =
  | 'mill_hand' | 'mill_sweeper' | 'mill_clerk' | 'mill_carrier' | 'mill_rigger' | 'mill_sifter' | 'mill_dresser' | 'mill_drawn'
  | 'weigher' | 'hoistman' | 'sackman' | 'old_grist' | 'wheelbound' | 'miller';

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

export const MILL_ABILITIES: readonly EnemyAbilityDef[] = [
  // ── Those who work here ──
  cone(5, TAU * 0.3, { id: 'e_mill_shovel', name: 'Flat of the Shovel', like: 'e_sodden_swing', school: 'physical', range: 4.6, castMs: 1400, cooldownMs: 4500, effects: [{ t: 'damage', base: 10, coeff: 1.35, life: 0.5 }], fx: { cast: 'swing', tier: 'medium' }, ai: { minRange: 0, maxRange: 4.2, weight: 3 } }),
  cone(3.8, TAU * 0.24, { id: 'e_mill_sweep', name: 'Sweep Up', like: 'e_cold_hands', school: 'physical', range: 3.4, castMs: 1100, cooldownMs: 6000, effects: [{ t: 'damage', base: 3, coeff: 0.4, life: 0.28 }], fx: { cast: 'swing', tier: 'small' }, ai: { minRange: 0, maxRange: 3, weight: 2 } }),
  { ...base, id: 'e_mill_entry', name: 'Entered as Lost', like: 'e_low_chant', school: 'shadow', target: 'enemy', area: single, range: 22, castMs: 2200, cooldownMs: 5000, projectileSpeed: 17, interruptible: true,
    effects: [{ t: 'damage', base: 9, coeff: 1.1, life: 0.24 }], fx: { cast: 'channel', tier: 'medium' }, ai: { minRange: 0, maxRange: 22, weight: 4 } },
  under(2.6, { id: 'e_mill_counterweight', name: 'Counterweight', like: 'e_ink_blot', school: 'physical', range: 24, castMs: 1600, cooldownMs: 6000, effects: [{ t: 'damage', base: 8, coeff: 1.05, life: 0.5 }], fx: { cast: 'throw', tier: 'medium' }, ai: { minRange: 0, maxRange: 24, weight: 3 } }),
  line(11, 2.6, 0.4, { id: 'e_mill_carry', name: 'Mind Your Backs', like: 'e_answer_bell', school: 'physical', range: 12, castMs: 1500, cooldownMs: 5000, effects: [{ t: 'dash', dir: 'forward', distance: 9, seconds: 0.36, hop: 0 }, { t: 'damage', base: 11, coeff: 1.25, life: 0.48 }], fx: { cast: 'slam', tier: 'medium' }, ai: { minRange: 0, maxRange: 11, weight: 4 } }),
  under(2.4, { id: 'e_mill_let_go', name: 'Let Go of the Rope', like: 'e_lurker_leap', school: 'physical', range: 14, castMs: 1000, cooldownMs: 4500, effects: [{ t: 'dash', dir: 'forward', distance: 9, seconds: 0.4, hop: 4.2 }, { t: 'damage', base: 7, coeff: 1, life: 0.46 }], fx: { cast: 'dash', tier: 'medium' }, ai: { minRange: 0, maxRange: 14, weight: 5 } }),
  under(2.6, { id: 'e_mill_dust', name: 'Dust and a Spark', like: 'e_wick_spit', school: 'fire', range: 20, castMs: 1400, cooldownMs: 3600, effects: [{ t: 'damage', base: 5, coeff: 0.6, life: 0.28 }, { t: 'aura', aura: 'searing', on: 'target' }], fx: { cast: 'throw', tier: 'medium' }, ai: { minRange: 0, maxRange: 20, weight: 4 } }),
  about({ k: 'circle', r: 5 }, { id: 'e_mill_dress', name: 'Dress the Stone', like: 'e_warden_slam', school: 'physical', range: 5, castMs: 1500, cooldownMs: 7000, effects: [{ t: 'damage', base: 16, coeff: 1.7, life: 0.5 }], fx: { cast: 'slam', tier: 'large' }, ai: { minRange: 0, maxRange: 5, weight: 4 } }),
  about({ k: 'ring', inner: 4, r: 9.5 }, { id: 'e_mill_furrow', name: 'Outer Furrow', like: 'e_warden_ring', school: 'physical', range: 9, castMs: 1800, cooldownMs: 8000, effects: [{ t: 'damage', base: 16, coeff: 1.7, life: 0.5 }], fx: { cast: 'slam', tier: 'large' }, ai: { minRange: 0, maxRange: 9, weight: 4 } }),
  under(3, { id: 'e_mill_race', name: 'Into the Race', like: 'e_drag_under', school: 'frost', range: 22, castMs: 1700, cooldownMs: 7000, effects: [{ t: 'damage', base: 10, coeff: 1.2, life: 0.36 }, { t: 'aura', aura: 'dragged', on: 'target' }], fx: { cast: 'shout', tier: 'medium' }, ai: { minRange: 0, maxRange: 22, weight: 3 } }),
  // ── The Weigher ──
  under(2.8, { id: 'e_weights', name: 'By the Stone', like: 'e_ink_rain', school: 'physical', range: 30, castMs: 1700, cooldownMs: 9000, effects: [{ t: 'damage', base: 12, coeff: 1.2, life: 0.58 }], fx: { cast: 'throw', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 5 } }, { count: 6, staggerMs: 240 }),
  { ...base, id: 'e_short_measure', name: 'Short Measure', like: 'e_hymn', school: 'shadow', target: 'none', area: single, range: 40, castMs: 3000, cooldownMs: 24_000, interruptible: true,
    effects: [{ t: 'aura', aura: 'short_measure', on: 'self' }], fx: { cast: 'bless', tier: 'large' }, ai: { minRange: 0, maxRange: 40, weight: 6, belowHp: 0.85 } },
  line(20, 2.6, 0.26, { id: 'e_beam_swing', name: 'The Beam Comes Round', like: 'e_quill_cut', school: 'physical', range: 20, castMs: 1400, cooldownMs: 8000, effects: [{ t: 'damage', base: 14, coeff: 1.4, life: 0.4 }], fx: { cast: 'throw', tier: 'medium' }, ai: { minRange: 5, maxRange: 19, weight: 4 } }),
  /** The lighter pan flies up and what it was tied to comes down there. Half of the floor. */
  under(10.5, { id: 'e_found_light', name: 'Found Light', like: 'e_ink_rain', school: 'shadow', range: 0, castMs: 2900, cooldownMs: 0, effects: [{ t: 'damage', base: 20, coeff: 1.8, life: 0.58 }], fx: { cast: 'slam', tier: 'large' }, ai: { minRange: 0, maxRange: 0, weight: 0 } }),
  // ── Rope and Sack ──
  cone(7, TAU * 0.34, { id: 'e_bill_hook', name: 'Hook and Haul', like: 'e_tail_sweep', school: 'physical', range: 6, castMs: 1500, cooldownMs: 13_000, effects: [{ t: 'damage', base: 17, coeff: 1.6, life: 0.33 }], fx: { cast: 'swing', tier: 'large' }, ai: { minRange: 0, maxRange: 5.5, weight: 4 } }),
  under(3.6, { id: 'e_drop_in', name: 'Coming Down', like: 'e_belly_flop', school: 'physical', range: 26, castMs: 1600, cooldownMs: 12_000, effects: [{ t: 'dash', dir: 'forward', distance: 14, seconds: 0.5, hop: 6 }, { t: 'damage', base: 20, coeff: 1.7, life: 0.35 }], fx: { cast: 'slam', tier: 'large' }, ai: { minRange: 0, maxRange: 26, weight: 5 } }),
  under(2.6, { id: 'e_loose_bags', name: 'Loose Bags', like: 'e_silt_spit', school: 'physical', range: 30, castMs: 1600, cooldownMs: 17_000, effects: [{ t: 'damage', base: 11, coeff: 1.1, life: 0.32 }], fx: { cast: 'throw', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 4 } }, { count: 4, staggerMs: 260 }),
  /** From the one who is up, in rows. */
  under(2.3, { id: 'e_sack_row', name: 'A Row of Sacks', like: 'e_corked', school: 'physical', range: 0, castMs: 2000, cooldownMs: 0, effects: [{ t: 'damage', base: 14, coeff: 1.3, life: 0.4 }, { t: 'aura', aura: 'brute_daze', on: 'target' }], fx: { cast: 'throw', tier: 'large' }, ai: { minRange: 0, maxRange: 0, weight: 0 } }),
  // ── Old Grist ──
  about({ k: 'circle', r: 5.6 }, { id: 'e_grist_pound', name: 'Pound It Small', like: 'e_stave_in', school: 'physical', range: 6, castMs: 1700, cooldownMs: 10_000, effects: [{ t: 'damage', base: 20, coeff: 1.9, life: 0.48 }], fx: { cast: 'slam', tier: 'large' }, ai: { minRange: 0, maxRange: 5, weight: 4 } }),
  under(2.8, { id: 'e_grist_sparks', name: 'Flint and Steel', like: 'e_wick_spit', school: 'fire', range: 30, castMs: 1600, cooldownMs: 13_500, effects: [{ t: 'damage', base: 11, coeff: 1.1, life: 0.32 }, { t: 'aura', aura: 'searing', on: 'target' }], fx: { cast: 'throw', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 5 } }, { count: 4, staggerMs: 280 }),
  cone(10, TAU * 0.2, { id: 'e_grist_cough', name: 'Ninety Years of Dust', like: 'e_open_throat', school: 'nature', range: 9, castMs: 1700, cooldownMs: 11_000, effects: [{ t: 'damage', base: 18, coeff: 1.6, life: 0.34 }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 9, weight: 4 } }),
  /** Everything white goes up at once. The boards that stand out of it are wet. */
  { ...base, id: 'e_white_fire', name: 'White Fire', like: 'e_undertow', school: 'fire', target: 'none', area: single, range: 0, castMs: 3600, cooldownMs: 0,
    effects: [{ t: 'damage', base: 26, coeff: 2.6, life: 0.47 }, { t: 'aura', aura: 'searing', on: 'target' }], fx: { cast: 'nova', tier: 'large' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
  // ── What the Wheel caught ──
  cone(9, TAU * 0.24, { id: 'e_wheel_burst', name: 'Pent Up', like: 'e_tail_sweep', school: 'frost', range: 8, castMs: 1600, cooldownMs: 11_000, effects: [{ t: 'damage', base: 17, coeff: 1.6, life: 0.33 }], fx: { cast: 'nova', tier: 'large' }, ai: { minRange: 0, maxRange: 8, weight: 4 } }),
  under(3, { id: 'e_wheel_spout', name: 'It Wants Out', like: 'e_silt_spit', school: 'frost', range: 30, castMs: 1700, cooldownMs: 12_000, effects: [{ t: 'damage', base: 11, coeff: 1.1, life: 0.35 }, { t: 'aura', aura: 'soaked', on: 'target' }], fx: { cast: 'throw', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 5 } }, { count: 3, staggerMs: 300 }),
  { ...base, id: 'e_wheel_gather', name: 'Gather Weight', like: 'e_good_year', school: 'frost', target: 'none', area: single, range: 40, castMs: 2800, cooldownMs: 28_000, interruptible: true,
    effects: [{ t: 'aura', aura: 'good_year', on: 'self' }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 40, weight: 5, belowHp: 0.8 } },
  // ── Quern ──
  cone(6.5, TAU * 0.3, { id: 'e_coarse', name: 'Coarse', like: 'e_crozier', school: 'physical', range: 7, castMs: 1700, cooldownMs: 11_000, effects: [{ t: 'damage', base: 18, coeff: 1.6, life: 0.36 }], fx: { cast: 'nova', tier: 'large' }, ai: { minRange: 0, maxRange: 4.5, weight: 4 } }),
  under(3, { id: 'e_middlings', name: 'Middlings', like: 'e_absolution', school: 'physical', range: 30, castMs: 1800, cooldownMs: 14_000, effects: [{ t: 'damage', base: 14, coeff: 1.3, life: 0.26 }], fx: { cast: 'slam', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 3 } }, { count: 4, staggerMs: 300 }),
  { ...base, id: 'e_unclaimed', name: 'A Year and a Day', like: 'e_last_rites', school: 'shadow', target: 'enemy', area: single, range: 40, castMs: 3200, cooldownMs: 24_000, projectileSpeed: 26, interruptible: true,
    effects: [{ t: 'damage', base: 24, coeff: 2.2, life: 0.36 }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 40, weight: 6, belowHp: 0.7 } },
  /** The upper stone comes down round the edge. The eye of it is open. */
  { ...about({ k: 'ring', inner: 6, r: 17 }, { id: 'e_upper_stone', name: 'The Upper Stone', like: 'e_warden_ring', school: 'physical', range: 0, castMs: 3000, cooldownMs: 0, effects: [{ t: 'damage', base: 24, coeff: 2.2, life: 0.45 }], fx: { cast: 'slam', tier: 'large' }, ai: { minRange: 0, maxRange: 0, weight: 0 } }) },
];

export const MILL_AURAS: readonly AuraDef[] = [
  { id: 'short_measure', name: 'Short Measure', desc: 'Taking back what was lost.', school: 'shadow', harmful: false, durationMs: 8000, maxStacks: 1, tick: { everyMs: 1000, kind: 'heal', base: 24, coeff: 1.1 } },
  { id: 'on_the_rope', name: 'Up the Rope', desc: 'Out of reach. Damage taken reduced by 85% while the other one is down.', school: 'physical', harmful: false, durationMs: 0, maxStacks: 1, damageTakenMult: 0.15 },
  { id: 'at_the_stone', name: 'Hand on the Stone', desc: 'Damage taken reduced by 60%.', school: 'physical', harmful: false, durationMs: 0, maxStacks: 1, damageTakenMult: 0.4 },
];

const stay = { leashRadius: 46, respawnMs: 0, chaseSpeed: 7.2 } as const;
const FLOUR = '#d8d0bc', SACK = '#8a7a5c', RIVER = '#4f7a78';

export const MILL_ENEMIES: Readonly<Record<MillEnemyId, EnemyDef>> = {
  mill_hand: { ...stay, id: 'mill_hand', name: 'Mill Hand', body: 'drowned', tint: [SACK, 0.4], rank: 'normal', level: 15, hp: 740, hpPerLevel: 46, power: 38, powerPerLevel: 2.4, armor: 76, speed: 3.2, radius: 0.6, scale: 1,
    aggroRadius: 8, assistRadius: 5, preferredRange: 2.2, auto: { range: 2.9, intervalMs: 2000, base: 3, coeff: 0.45, school: 'physical', impactDelayMs: 280 }, abilities: ['e_mill_shovel', 'e_mill_sweep'], abilityGapMs: [900, 1700], xp: 92, loot: 'dungeon_trash', spoils: 'undead' },
  mill_sweeper: { ...stay, id: 'mill_sweeper', name: 'Floor Sweeper', body: 'drowned', tint: [FLOUR, 0.55], rank: 'normal', level: 15, hp: 330, hpPerLevel: 20, power: 25, powerPerLevel: 1.7, armor: 50, speed: 4, radius: 0.48, scale: 0.84,
    aggroRadius: 8, assistRadius: 6, preferredRange: 1.9, auto: { range: 2.6, intervalMs: 1700, base: 2, coeff: 0.45, school: 'physical', impactDelayMs: 240 }, abilities: ['e_mill_sweep'], abilityGapMs: [1200, 2400], xp: 34, loot: 'scant', spoils: 'undead' },
  mill_clerk: { ...stay, id: 'mill_clerk', name: 'Tally Clerk', body: 'bone_mage', tint: ['#5c5040', 0.4], rank: 'normal', level: 15, hp: 620, hpPerLevel: 42, power: 37, powerPerLevel: 2.4, armor: 44, speed: 3.4, radius: 0.55, scale: 0.96,
    aggroRadius: 10, assistRadius: 6, preferredRange: 13, auto: { range: 2.8, intervalMs: 2300, base: 1, coeff: 0.3, school: 'shadow', impactDelayMs: 260 }, abilities: ['e_mill_entry', 'e_mill_counterweight'], abilityGapMs: [700, 1500], xp: 98, loot: 'dungeon_trash', spoils: 'undead' },
  mill_carrier: { ...stay, id: 'mill_carrier', name: 'Sack Carrier', body: 'skeleton', tint: [SACK, 0.45], rank: 'normal', level: 15, hp: 700, hpPerLevel: 54, power: 35, powerPerLevel: 2.4, armor: 62, speed: 4.6, radius: 0.5, scale: 1.04,
    aggroRadius: 8, assistRadius: 6, preferredRange: 2.2, auto: { range: 2.8, intervalMs: 1700, base: 3, coeff: 0.42, school: 'physical', impactDelayMs: 260 }, abilities: ['e_mill_carry'], abilityGapMs: [800, 1500], xp: 96, loot: 'dungeon_trash', spoils: 'undead' },
  mill_rigger: { ...stay, id: 'mill_rigger', name: 'Drowned Rigger', body: 'ghoul', tint: ['#6a5a48', 0.45], rank: 'normal', level: 15, hp: 580, hpPerLevel: 36, power: 35, powerPerLevel: 2.2, armor: 56, speed: 4.4, radius: 0.52, scale: 0.98,
    aggroRadius: 9, assistRadius: 7, preferredRange: 2, auto: { range: 2.7, intervalMs: 1700, base: 2, coeff: 0.48, school: 'physical', impactDelayMs: 230 }, abilities: ['e_mill_let_go'], abilityGapMs: [700, 1400], xp: 70, loot: 'dungeon_trash', spoils: 'undead' },
  mill_sifter: { ...stay, id: 'mill_sifter', name: 'Blind Sifter', body: 'cultist', tint: [FLOUR, 0.6], rank: 'normal', level: 16, hp: 560, hpPerLevel: 34, power: 37, powerPerLevel: 2.4, armor: 38, speed: 3.6, radius: 0.5, scale: 0.94,
    aggroRadius: 10, assistRadius: 6, preferredRange: 12, auto: { range: 2.8, intervalMs: 2200, base: 1, coeff: 0.3, school: 'fire', impactDelayMs: 260 }, abilities: ['e_mill_dust'], abilityGapMs: [700, 1400], xp: 100, loot: 'dungeon_trash', spoils: 'undead' },
  mill_dresser: { ...stay, id: 'mill_dresser', name: 'Stone Dresser', body: 'revenant', tint: ['#a79f8c', 0.35], rank: 'elite', level: 16, hp: 1950, hpPerLevel: 110, power: 45, powerPerLevel: 2.8, armor: 102, speed: 3.2, radius: 0.92, scale: 1.24,
    aggroRadius: 8, assistRadius: 5, preferredRange: 2.9, auto: { range: 3.8, intervalMs: 2500, base: 5, coeff: 0.62, school: 'physical', impactDelayMs: 400 }, abilities: ['e_mill_dress', 'e_mill_furrow'], abilityGapMs: [900, 1700], xp: 300, loot: 'dungeon_trash', spoils: 'undead' },
  mill_drawn: { ...stay, id: 'mill_drawn', name: 'Drawn Under', body: 'drowned_monk', tint: [RIVER, 0.4], rank: 'normal', level: 16, hp: 640, hpPerLevel: 42, power: 39, powerPerLevel: 2.4, armor: 50, speed: 3.4, radius: 0.55, scale: 0.98,
    aggroRadius: 10, assistRadius: 6, preferredRange: 13, auto: { range: 2.8, intervalMs: 2300, base: 1, coeff: 0.3, school: 'frost', impactDelayMs: 260 }, abilities: ['e_mill_race', 'e_mill_entry'], abilityGapMs: [700, 1500], xp: 104, loot: 'dungeon_trash', spoils: 'undead' },

  weigher: { ...stay, id: 'weigher', name: 'The Weigher', title: 'Who Has Never Been Wrong by an Ounce', body: 'bone_mage', tint: ['#7a6a50', 0.42], rank: 'champion', level: 15, hp: 5300, hpPerLevel: 340, power: 26, powerPerLevel: 2.6, armor: 52, speed: 3.8, radius: 0.8, scale: 1.55,
    aggroRadius: 7, assistRadius: 0, preferredRange: 8, auto: { range: 3.4, intervalMs: 2100, base: 4, coeff: 0.42, school: 'physical', impactDelayMs: 300 }, abilities: ['e_weights', 'e_short_measure', 'e_beam_swing'], abilityGapMs: [900, 1700], stunImmune: true, xp: 900, loot: 'none', spoils: 'chief' },
  hoistman: { ...stay, id: 'hoistman', name: 'Rope', title: 'One Half of the Hoist', body: 'cutthroat', tint: ['#5a6a5c', 0.45], rank: 'champion', level: 16, hp: 3500, hpPerLevel: 290, power: 23, powerPerLevel: 2.6, armor: 84, speed: 4.4, radius: 0.8, scale: 1.4,
    aggroRadius: 8, assistRadius: 0, preferredRange: 3, auto: { range: 4, intervalMs: 2200, base: 5, coeff: 0.5, school: 'physical', impactDelayMs: 320 }, abilities: ['e_drop_in', 'e_bill_hook', 'e_loose_bags'], abilityGapMs: [1300, 2300], stunImmune: true, xp: 960, loot: 'none', spoils: 'chief' },
  sackman: { ...stay, id: 'sackman', name: 'Sack', title: 'The Other Half', body: 'cutthroat', tint: [SACK, 0.55], rank: 'elite', level: 16, hp: 1150, hpPerLevel: 80, power: 29, powerPerLevel: 2.4, armor: 80, speed: 3.8, radius: 0.85, scale: 1.45,
    aggroRadius: 24, assistRadius: 0, preferredRange: 3, auto: { range: 3.8, intervalMs: 2200, base: 4, coeff: 0.5, school: 'physical', impactDelayMs: 320 }, abilities: ['e_bill_hook'], abilityGapMs: [1400, 2400], stunImmune: true, xp: 60, loot: 'none', spoils: 'none' },
  old_grist: { ...stay, id: 'old_grist', name: 'Old Grist', title: 'What Did Not Go Through', body: 'charnel_hulk', tint: [FLOUR, 0.42], rank: 'champion', level: 16, hp: 5250, hpPerLevel: 350, power: 28, powerPerLevel: 2.8, armor: 88, speed: 3.9, radius: 1.3, scale: 1.3,
    aggroRadius: 8, assistRadius: 0, preferredRange: 3.2, auto: { range: 4.2, intervalMs: 2500, base: 6, coeff: 0.64, school: 'physical', impactDelayMs: 420 }, abilities: ['e_grist_pound', 'e_grist_sparks', 'e_grist_cough'], abilityGapMs: [1200, 2100], stunImmune: true, xp: 1040, loot: 'none', spoils: 'chief' },
  wheelbound: { ...stay, id: 'wheelbound', name: 'What the Wheel Caught', title: 'It Was on Its Way to the Sea', body: 'water_elemental', tint: [RIVER, 0.15], rank: 'champion', level: 16, hp: 5000, hpPerLevel: 340, power: 28, powerPerLevel: 2.6, armor: 60, speed: 3.6, radius: 1.2, scale: 1.7,
    aggroRadius: 8, assistRadius: 0, preferredRange: 4, auto: { range: 4.6, intervalMs: 2300, base: 5, coeff: 0.5, school: 'frost', impactDelayMs: 340 }, abilities: ['e_wheel_burst', 'e_wheel_spout', 'e_wheel_gather'], abilityGapMs: [1100, 1900], stunImmune: true, xp: 1100, loot: 'none', spoils: 'chief' },
  miller: { ...stay, id: 'miller', name: 'Quern the Miller', title: 'Whom Nobody Told to Stop', body: 'revenant', tint: [FLOUR, 0.6], rank: 'boss', level: 17, hp: 4650, hpPerLevel: 300, power: 25, powerPerLevel: 2.8, armor: 90, speed: 3.9, radius: 1.1, scale: 1.75,
    aggroRadius: 9, assistRadius: 0, preferredRange: 3.3, auto: { range: 4.6, intervalMs: 2400, base: 5, coeff: 0.5, school: 'physical', impactDelayMs: 380 }, abilities: ['e_coarse', 'e_middlings', 'e_unclaimed'], abilityGapMs: [2100, 3500], stunImmune: true, xp: 1800, loot: 'none', spoils: 'chief' },
};
