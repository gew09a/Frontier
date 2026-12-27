import type { EnemyDef } from '../../data/enemies.ts';
import type { AuraDef, EnemyAbilityDef } from '../../data/types.ts';

/**
 * Who is left in Number Nine: the winding house and its offices, which nobody has told that the shift is over, what steals props, eleven weeks of rock, one
 * canary, and at the top those who were there before anybody dug. Numbers are for one player of the same level in uncommon gear.
 * What the five with a name ask for, somebody ordinary has asked for less: burrowkin draw cones and roll things, time offices make
 * rings and strike round themselves, spoil sits down on people and sheds, harpies swoop and have to be interrupted, young marchwings stoop.
 */
export type ShaftEnemyId =
  | 'shaft_kin' | 'shaft_fuse' | 'shaft_bats' | 'shaft_office' | 'shaft_spoil' | 'shaft_harpy' | 'shaft_fledgling'
  | 'cageman' | 'nock' | 'latch' | 'the_load' | 'shaft_heap' | 'canary' | 'mother_of_nine' | 'shaft_nestling';

const base = { desc: '', gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false } as const;
const single = { k: 'single' } as const;
const TAU = Math.PI * 2;

export const SHAFT_ABILITIES: readonly EnemyAbilityDef[] = [
  // ── Burrowkin, on the books and off them ──
  { ...base, id: 'e_mattock', name: 'Mattock', school: 'physical', target: 'none', area: { k: 'frontCone', r: 5, angle: TAU * 0.3, maxTargets: 20 }, range: 4.6, castMs: 1200, cooldownMs: 5500,
    effects: [{ t: 'damage', base: 14, coeff: 1.2, life: 0.46 }], fx: { cast: 'swing', tier: 'medium' }, telegraph: { shape: { k: 'cone', r: 5, angle: TAU * 0.3 }, at: 'self' }, ai: { minRange: 0, maxRange: 4.2, weight: 4 } },
  { ...base, id: 'e_undermine', name: 'Undermine', school: 'physical', target: 'enemy', area: { k: 'aroundTarget', r: 3, maxTargets: 20 }, range: 14, castMs: 1500, cooldownMs: 7000,
    effects: [{ t: 'damage', base: 13, coeff: 1.2, life: 0.46 }], fx: { cast: 'slam', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 3 }, at: 'target' }, ai: { minRange: 0, maxRange: 13, weight: 3 } },
  { ...base, id: 'e_short_fuse', name: 'Short Fuse', school: 'fire', target: 'none', area: { k: 'aroundTarget', r: 2.5, maxTargets: 20 }, range: 22, castMs: 1500, cooldownMs: 5000,
    effects: [{ t: 'damage', base: 9, coeff: 0.9, life: 0.38 }], fx: { cast: 'throw', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.5 }, at: 'scatter', count: 2, staggerMs: 320 }, ai: { minRange: 0, maxRange: 22, weight: 4 } },
  { ...base, id: 'e_rolls_one', name: 'Rolls One Over', school: 'fire', target: 'none', area: { k: 'frontCone', r: 15, angle: 0.24, maxTargets: 20 }, range: 14, castMs: 1500, cooldownMs: 7500,
    effects: [{ t: 'damage', base: 14, coeff: 1.2, life: 0.48 }], fx: { cast: 'throw', tier: 'medium' }, telegraph: { shape: { k: 'line', len: 15, width: 2.4 }, at: 'self' }, ai: { minRange: 0, maxRange: 13, weight: 4 } },
  // ── Bats ──
  { ...base, id: 'e_all_at_once', name: 'All at Once', school: 'physical', target: 'none', area: { k: 'aroundSelf', r: 4.6, maxTargets: 20 }, range: 4.4, castMs: 1300, cooldownMs: 5500,
    effects: [{ t: 'damage', base: 10, coeff: 1, life: 0.4 }], fx: { cast: 'nova', tier: 'small' }, telegraph: { shape: { k: 'circle', r: 4.6 }, at: 'self' }, ai: { minRange: 0, maxRange: 4, weight: 4 } },
  { ...base, id: 'e_too_high_to_hear', name: 'Too High to Hear', school: 'arcane', target: 'enemy', area: single, range: 20, castMs: 2300, cooldownMs: 8000, interruptible: true,
    effects: [{ t: 'damage', base: 11, coeff: 1, life: 0.32 }], fx: { cast: 'shout', tier: 'medium' }, ai: { minRange: 0, maxRange: 20, weight: 3 } },
  // ── What the pit is made of ──
  { ...base, id: 'e_clocks_you_in', name: 'Clocks Everybody In', school: 'physical', target: 'none', area: { k: 'aroundSelf', r: 9, maxTargets: 20 }, range: 8.6, castMs: 1700, cooldownMs: 7500,
    effects: [{ t: 'damage', base: 18, coeff: 1.6, life: 0.52 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'ring', inner: 3.8, r: 9 }, at: 'self' }, ai: { minRange: 0, maxRange: 8.6, weight: 4 } },
  { ...base, id: 'e_docks_an_hour', name: 'Docks an Hour', school: 'physical', target: 'none', area: { k: 'aroundSelf', r: 4.8, maxTargets: 20 }, range: 4.6, castMs: 1500, cooldownMs: 6500,
    effects: [{ t: 'damage', base: 18, coeff: 1.6, life: 0.52 }], fx: { cast: 'swing', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 4.8 }, at: 'self' }, ai: { minRange: 0, maxRange: 4.4, weight: 4 } },
  { ...base, id: 'e_sits_on_it', name: 'Sits On It', school: 'nature', target: 'enemy', area: { k: 'aroundTarget', r: 3.4, maxTargets: 20 }, range: 12, castMs: 1700, cooldownMs: 6500,
    effects: [{ t: 'damage', base: 16, coeff: 1.4, life: 0.5 }], fx: { cast: 'slam', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 3.4 }, at: 'target' }, ai: { minRange: 0, maxRange: 11, weight: 4 } },
  { ...base, id: 'e_sheds', name: 'Sheds', school: 'nature', target: 'none', area: { k: 'frontCone', r: 8, angle: TAU * 0.22, maxTargets: 20 }, range: 7.4, castMs: 1400, cooldownMs: 6500,
    effects: [{ t: 'damage', base: 14, coeff: 1.3, life: 0.46 }], fx: { cast: 'slam', tier: 'medium' }, telegraph: { shape: { k: 'cone', r: 8, angle: TAU * 0.22 }, at: 'self' }, ai: { minRange: 0, maxRange: 7, weight: 4 } },
  // ── Whoever was here first ──
  { ...base, id: 'e_down_the_wind', name: 'Down the Wind', school: 'physical', target: 'none', area: { k: 'frontCone', r: 12, angle: 0.36, maxTargets: 20 }, range: 12, castMs: 1300, cooldownMs: 6000,
    effects: [{ t: 'dash', dir: 'forward', distance: 10, seconds: 0.38, hop: 0.6 }, { t: 'damage', base: 14, coeff: 1.3, life: 0.48 }], fx: { cast: 'slam', tier: 'medium' }, telegraph: { shape: { k: 'line', len: 12, width: 2.6 }, at: 'self' }, ai: { minRange: 0, maxRange: 11, weight: 4 } },
  { ...base, id: 'e_second_verse', name: 'The Second Verse', school: 'arcane', target: 'enemy', area: single, range: 24, castMs: 2400, cooldownMs: 6500, projectileSpeed: 20, interruptible: true,
    effects: [{ t: 'damage', base: 13, coeff: 1.2, life: 0.36 }], fx: { cast: 'shout', tier: 'medium' }, ai: { minRange: 0, maxRange: 24, weight: 4 } },
  { ...base, id: 'e_tries_a_stoop', name: 'Tries a Stoop', school: 'physical', target: 'enemy', area: { k: 'aroundTarget', r: 2.8, maxTargets: 20 }, range: 16, castMs: 1500, cooldownMs: 6000,
    effects: [{ t: 'damage', base: 13, coeff: 1.2, life: 0.46 }], fx: { cast: 'slam', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.8 }, at: 'target' }, ai: { minRange: 0, maxRange: 15, weight: 4 } },
  { ...base, id: 'e_all_elbows', name: 'All Elbows', school: 'physical', target: 'none', area: { k: 'frontCone', r: 5.4, angle: TAU * 0.36, maxTargets: 20 }, range: 5, castMs: 1200, cooldownMs: 6000,
    effects: [{ t: 'damage', base: 12, coeff: 1.1, life: 0.44 }], fx: { cast: 'swing', tier: 'medium' }, telegraph: { shape: { k: 'cone', r: 5.4, angle: TAU * 0.36 }, at: 'self' }, ai: { minRange: 0, maxRange: 4.6, weight: 4 } },
  // ── The Cageman, on the bank ──
  { ...base, id: 'e_loose_rope', name: 'Loose Rope', school: 'physical', target: 'none', area: { k: 'frontCone', r: 16, angle: 0.24, maxTargets: 20 }, range: 15, castMs: 1500, cooldownMs: 10_000,
    effects: [{ t: 'damage', base: 23, coeff: 1.8, life: 0.42 }], fx: { cast: 'swing', tier: 'large' }, telegraph: { shape: { k: 'line', len: 16, width: 2.8 }, at: 'self' }, ai: { minRange: 0, maxRange: 14, weight: 4 } },
  { ...base, id: 'e_buffers', name: 'Buffers', school: 'physical', target: 'none', area: { k: 'aroundSelf', r: 6.2, maxTargets: 20 }, range: 6, castMs: 1600, cooldownMs: 11_000,
    effects: [{ t: 'damage', base: 23, coeff: 1.8, life: 0.42 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 6.2 }, at: 'self' }, ai: { minRange: 0, maxRange: 5.8, weight: 4 } },
  { ...base, id: 'e_short_measure', name: 'Off the Top of the Tub', school: 'nature', target: 'none', area: { k: 'aroundTarget', r: 2.8, maxTargets: 20 }, range: 30, castMs: 1600, cooldownMs: 13_000,
    effects: [{ t: 'damage', base: 14, coeff: 1.2, life: 0.35 }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 2.8 }, at: 'scatter', count: 4, staggerMs: 260 }, ai: { minRange: 0, maxRange: 30, weight: 4 } },
  /** Whoever moves in the last moment of it. */
  { ...base, id: 'e_one_bell', name: 'One Bell: Stand Still', school: 'arcane', target: 'none', area: single, range: 60, castMs: 2600, cooldownMs: 0,
    effects: [{ t: 'damage', base: 25, coeff: 2, life: 0.46 }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
  { ...base, id: 'e_two_bells', name: 'Two Bells: Off the Cage', school: 'physical', target: 'none', area: { k: 'aroundTarget', r: 14, maxTargets: 20 }, range: 60, castMs: 2400, cooldownMs: 0,
    effects: [{ t: 'damage', base: 26, coeff: 2.1, life: 0.5 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'line', len: 9.6, width: 9 }, at: 'target' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
  { ...base, id: 'e_three_bells', name: 'Three Bells: Men Riding', school: 'nature', target: 'none', area: single, range: 60, castMs: 5200, cooldownMs: 0,
    effects: [{ t: 'damage', base: 28, coeff: 2.3, life: 0.52 }, { t: 'aura', aura: 'pit_water', on: 'target' }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
  // ── The night shift, in the crosscut ──
  { ...base, id: 'e_double_hander', name: 'Double-Hander', school: 'physical', target: 'none', area: { k: 'frontCone', r: 6, angle: TAU * 0.36, maxTargets: 20 }, range: 5.6, castMs: 1400, cooldownMs: 9500,
    effects: [{ t: 'damage', base: 22, coeff: 1.7, life: 0.42 }], fx: { cast: 'swing', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 6, angle: TAU * 0.36 }, at: 'self' }, ai: { minRange: 0, maxRange: 5.2, weight: 4 } },
  { ...base, id: 'e_out_of_my_way', name: 'Coming Through', school: 'physical', target: 'none', area: { k: 'frontCone', r: 14, angle: 0.34, maxTargets: 20 }, range: 14, castMs: 1500, cooldownMs: 11_000,
    effects: [{ t: 'dash', dir: 'forward', distance: 12, seconds: 0.5, hop: 0 }, { t: 'damage', base: 21, coeff: 1.7, life: 0.42 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'line', len: 14, width: 3 }, at: 'self' }, ai: { minRange: 2, maxRange: 13, weight: 4 } },
  { ...base, id: 'e_pocketful', name: 'A Pocketful', school: 'fire', target: 'none', area: { k: 'aroundTarget', r: 2.8, maxTargets: 20 }, range: 30, castMs: 1600, cooldownMs: 10_500,
    effects: [{ t: 'damage', base: 14, coeff: 1.2, life: 0.37 }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 2.8 }, at: 'scatter', count: 3, staggerMs: 300 }, ai: { minRange: 0, maxRange: 30, weight: 4 } },
  { ...base, id: 'e_big_one', name: 'The Big One', school: 'fire', target: 'none', area: { k: 'aroundSelf', r: 9, maxTargets: 20 }, range: 40, castMs: 3200, cooldownMs: 24_000, interruptible: true,
    effects: [{ t: 'damage', base: 26, coeff: 2.1, life: 0.48 }], fx: { cast: 'channel', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 9 }, at: 'self' }, ai: { minRange: 0, maxRange: 40, weight: 6 } },
  // ── The Load, in the stope ──
  { ...base, id: 'e_settling', name: 'Settling', school: 'nature', target: 'enemy', area: { k: 'aroundTarget', r: 5.4, maxTargets: 20 }, range: 26, castMs: 2100, cooldownMs: 13_000,
    effects: [{ t: 'damage', base: 25, coeff: 2, life: 0.46 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 5.4 }, at: 'target' }, ai: { minRange: 0, maxRange: 24, weight: 4 } },
  { ...base, id: 'e_overburden', name: 'Overburden', school: 'nature', target: 'none', area: { k: 'frontCone', r: 9.5, angle: TAU * 0.26, maxTargets: 20 }, range: 8.6, castMs: 1600, cooldownMs: 10_000,
    effects: [{ t: 'damage', base: 23, coeff: 1.8, life: 0.42 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 9.5, angle: TAU * 0.26 }, at: 'self' }, ai: { minRange: 0, maxRange: 8, weight: 4 } },
  { ...base, id: 'e_tips_itself', name: 'Tips Itself', school: 'nature', target: 'none', area: { k: 'frontCone', r: 16, angle: 0.4, maxTargets: 20 }, range: 16, castMs: 1700, cooldownMs: 13_000,
    effects: [{ t: 'dash', dir: 'forward', distance: 13, seconds: 0.6, hop: 0 }, { t: 'damage', base: 23, coeff: 1.8, life: 0.42 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'line', len: 16, width: 4 }, at: 'self' }, ai: { minRange: 3, maxRange: 15, weight: 4 } },
  { ...base, id: 'e_loose_stone', name: 'Loose Stone', school: 'nature', target: 'none', area: { k: 'aroundTarget', r: 2.7, maxTargets: 20 }, range: 30, castMs: 1600, cooldownMs: 12_000,
    effects: [{ t: 'damage', base: 14, coeff: 1.2, life: 0.35 }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 2.7 }, at: 'scatter', count: 4, staggerMs: 260 }, ai: { minRange: 0, maxRange: 30, weight: 4 } },
  // ── The Canary, in the first Number Nine ──
  { ...base, id: 'e_peck', name: 'Peck', school: 'physical', target: 'none', area: { k: 'frontCone', r: 7, angle: TAU * 0.24, maxTargets: 20 }, range: 6.4, castMs: 1300, cooldownMs: 9000,
    effects: [{ t: 'damage', base: 22, coeff: 1.7, life: 0.4 }], fx: { cast: 'swing', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 7, angle: TAU * 0.24 }, at: 'self' }, ai: { minRange: 0, maxRange: 6, weight: 4 } },
  { ...base, id: 'e_bar_to_bar', name: 'From Bar to Bar', school: 'physical', target: 'none', area: { k: 'frontCone', r: 17, angle: 0.36, maxTargets: 20 }, range: 17, castMs: 1500, cooldownMs: 11_000,
    effects: [{ t: 'dash', dir: 'forward', distance: 14, seconds: 0.5, hop: 1 }, { t: 'damage', base: 22, coeff: 1.7, life: 0.42 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'line', len: 17, width: 3.4 }, at: 'self' }, ai: { minRange: 3, maxRange: 16, weight: 4 } },
  { ...base, id: 'e_seed_husks', name: 'Seed and Husks', school: 'physical', target: 'none', area: { k: 'aroundTarget', r: 2.7, maxTargets: 20 }, range: 30, castMs: 1500, cooldownMs: 12_000,
    effects: [{ t: 'damage', base: 14, coeff: 1.2, life: 0.35 }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 2.7 }, at: 'scatter', count: 4, staggerMs: 240 }, ai: { minRange: 0, maxRange: 30, weight: 4 } },
  /** Every lamp there is bursts at it, and most ears. */
  { ...base, id: 'e_high_c', name: 'High C', school: 'arcane', target: 'enemy', area: single, range: 40, castMs: 3200, cooldownMs: 24_000, projectileSpeed: 30, interruptible: true,
    effects: [{ t: 'damage', base: 27, coeff: 2.2, life: 0.42 }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 40, weight: 6, belowHp: 0.8 } },
  // ── Mother of Nine, in the open ──
  { ...base, id: 'e_beat_of_wings', name: 'One Beat', school: 'physical', target: 'none', area: { k: 'frontCone', r: 8.6, angle: TAU * 0.32, maxTargets: 20 }, range: 8, castMs: 1500, cooldownMs: 10_000,
    effects: [{ t: 'damage', base: 24, coeff: 1.9, life: 0.4 }], fx: { cast: 'swing', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 8.6, angle: TAU * 0.32 }, at: 'self' }, ai: { minRange: 0, maxRange: 7.4, weight: 4 } },
  { ...base, id: 'e_the_stoop', name: 'The Stoop', school: 'physical', target: 'enemy', area: { k: 'aroundTarget', r: 5.2, maxTargets: 20 }, range: 34, castMs: 2000, cooldownMs: 14_000,
    effects: [{ t: 'damage', base: 26, coeff: 2.1, life: 0.44 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 5.2 }, at: 'target' }, ai: { minRange: 0, maxRange: 32, weight: 4 } },
  { ...base, id: 'e_turns_on_the_spot', name: 'All the Way Round', school: 'physical', target: 'none', area: { k: 'aroundSelf', r: 12, maxTargets: 20 }, range: 11, castMs: 1800, cooldownMs: 13_000,
    effects: [{ t: 'damage', base: 24, coeff: 1.9, life: 0.42 }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'ring', inner: 5, r: 12 }, at: 'self' }, ai: { minRange: 0, maxRange: 11, weight: 3 } },
  /** Whoever is under it when it closes goes along (see `carries`). */
  { ...base, id: 'e_picks_one', name: 'Picks One', school: 'physical', target: 'enemy', area: { k: 'aroundTarget', r: 3, maxTargets: 1 }, range: 30, castMs: 1700, cooldownMs: 26_000,
    effects: [{ t: 'damage', base: 10, coeff: 0.9, life: 0.14 }, { t: 'aura', aura: 'taken_up', on: 'target' }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 3 }, at: 'target' }, ai: { minRange: 0, maxRange: 28, weight: 6 } },
  { ...base, id: 'e_lets_go', name: 'Lets Go', school: 'physical', target: 'none', area: single, range: 40, castMs: 4200, cooldownMs: 0, interruptible: true,
    effects: [{ t: 'damage', base: 28, coeff: 2.3, life: 0.52 }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
];

export const SHAFT_AURAS: readonly AuraDef[] = [
  { id: 'pit_water', name: 'Pit Water', desc: 'It is as cold as the inside of a hill. Movement slowed by 30%.', school: 'frost', harmful: true, durationMs: 4000, maxStacks: 1, speedMult: 0.7 },
  { id: 'bad_air', name: 'Bad Air', desc: 'Damage dealt reduced by 20%.', school: 'nature', harmful: true, durationMs: 3000, maxStacks: 1, damageDoneMult: 0.8 },
  { id: 'thinks_it_is_night', name: 'Thinks It Is Night', desc: 'There is a cloth over it. Takes 35% more damage.', school: 'shadow', harmful: true, durationMs: 6000, maxStacks: 1, damageTakenMult: 1.35 },
  { id: 'taken_up', name: 'Taken Up', desc: 'You can see both halls from here. You cannot move.', school: 'physical', harmful: true, durationMs: 5200, maxStacks: 1 },
  { id: 'counted_up', name: 'Counted Up', desc: 'Damage taken reduced by 8%. The board says as many up as down.', school: 'holy', harmful: false, durationMs: 1_800_000, maxStacks: 1, damageTakenMult: 0.92 },
];

const stay = { leashRadius: 46, respawnMs: 0, chaseSpeed: 7.2 } as const;
const enemy = (d: EnemyDef): EnemyDef => d;
const SLATE = '#4a5566', RUST = '#7a4a2e', LAMP = '#c98a3a', CHALK = '#d8d4c4', COAT = '#5a5a4a';

export const SHAFT_ENEMIES: Readonly<Record<ShaftEnemyId, EnemyDef>> = {
  shaft_kin: enemy({ ...stay, id: 'shaft_kin', name: 'Prop Thief', body: 'burrowkin', tint: [SLATE, 0.35], rank: 'normal', level: 24, hp: 1140, hpPerLevel: 62, power: 53, powerPerLevel: 2.9, armor: 112, speed: 3.8, radius: 0.5, scale: 1.15,
    aggroRadius: 8, assistRadius: 5, preferredRange: 2.3, auto: { range: 2.8, intervalMs: 1900, base: 3, coeff: 0.42, school: 'physical', impactDelayMs: 260 }, abilities: ['e_mattock', 'e_undermine'], abilityGapMs: [900, 1700], xp: 152, loot: 'dungeon_trash', spoils: 'highmarch:ore' }),
  shaft_fuse: enemy({ ...stay, id: 'shaft_fuse', name: 'Fuse Thief', body: 'fusetosser', tint: [LAMP, 0.35], rank: 'normal', level: 24, hp: 900, hpPerLevel: 50, power: 52, powerPerLevel: 2.9, armor: 46, speed: 3.6, radius: 0.5, scale: 1.15,
    aggroRadius: 10, assistRadius: 6, preferredRange: 11, auto: { range: 2.8, intervalMs: 2200, base: 2, coeff: 0.3, school: 'fire', impactDelayMs: 250 }, abilities: ['e_short_fuse', 'e_rolls_one'], abilityGapMs: [800, 1600], xp: 156, loot: 'dungeon_trash', spoils: 'highmarch:ore' }),
  shaft_bats: enemy({ ...stay, id: 'shaft_bats', name: 'Bats of Number Nine', body: 'bat_swarm', tint: [SLATE, 0.3], rank: 'normal', level: 24, hp: 700, hpPerLevel: 40, power: 48, powerPerLevel: 2.7, armor: 10, speed: 4.6, radius: 0.5, scale: 1.1,
    aggroRadius: 9, assistRadius: 6, preferredRange: 2, auto: { range: 2.6, intervalMs: 1700, base: 2, coeff: 0.32, school: 'physical', impactDelayMs: 200 }, abilities: ['e_all_at_once', 'e_too_high_to_hear'], abilityGapMs: [900, 1800], xp: 120, loot: 'scant', spoils: 'highmarch:crow' }),
  shaft_office: enemy({ ...stay, id: 'shaft_office', name: 'A Time Office', body: 'stone_golem', tint: [SLATE, 0.5], rank: 'elite', level: 24, hp: 3200, hpPerLevel: 160, power: 59, powerPerLevel: 3.1, armor: 150, speed: 3.3, radius: 0.8, scale: 0.78,
    aggroRadius: 8, assistRadius: 5, preferredRange: 2.8, auto: { range: 3.6, intervalMs: 2400, base: 5, coeff: 0.5, school: 'physical', impactDelayMs: 360 }, abilities: ['e_clocks_you_in', 'e_docks_an_hour'], abilityGapMs: [900, 1700], xp: 440, loot: 'dungeon_trash', spoils: 'highmarch:ore' }),
  shaft_spoil: enemy({ ...stay, id: 'shaft_spoil', name: 'A Tub of It', body: 'stone_elemental', tint: [SLATE, 0.6], rank: 'normal', level: 24, hp: 1320, hpPerLevel: 70, power: 54, powerPerLevel: 2.9, armor: 130, speed: 3.4, radius: 0.6, scale: 0.72,
    aggroRadius: 8, assistRadius: 5, preferredRange: 2.4, auto: { range: 3, intervalMs: 2200, base: 3, coeff: 0.42, school: 'nature', impactDelayMs: 320 }, abilities: ['e_sits_on_it', 'e_sheds'], abilityGapMs: [900, 1800], xp: 158, loot: 'dungeon_trash', spoils: 'highmarch:ore' }),
  shaft_harpy: enemy({ ...stay, id: 'shaft_harpy', name: 'Shaft Harpy', body: 'harpy', tint: [CHALK, 0.4], rank: 'normal', level: 25, hp: 1040, hpPerLevel: 56, power: 54, powerPerLevel: 3, armor: 50, speed: 4.2, radius: 0.5, scale: 1.05,
    aggroRadius: 10, assistRadius: 6, preferredRange: 6, auto: { range: 3, intervalMs: 2000, base: 3, coeff: 0.38, school: 'physical', impactDelayMs: 250 }, abilities: ['e_down_the_wind', 'e_second_verse'], abilityGapMs: [800, 1600], xp: 164, loot: 'dungeon_trash', spoils: 'highmarch:crow' }),
  shaft_fledgling: enemy({ ...stay, id: 'shaft_fledgling', name: 'One of Last Year\'s', body: 'marchwing', tint: [CHALK, 0.3], rank: 'normal', level: 25, hp: 1260, hpPerLevel: 68, power: 55, powerPerLevel: 3, armor: 80, speed: 4.2, radius: 0.7, scale: 0.66,
    aggroRadius: 9, assistRadius: 6, preferredRange: 2.8, auto: { range: 3.2, intervalMs: 2000, base: 3, coeff: 0.42, school: 'physical', impactDelayMs: 280 }, abilities: ['e_tries_a_stoop', 'e_all_elbows'], abilityGapMs: [900, 1700], xp: 170, loot: 'dungeon_trash', spoils: 'highmarch:wing' }),

  cageman: enemy({ ...stay, id: 'cageman', name: 'The Cageman', title: 'Counts Them Down, and Counts Them Up', body: 'stone_golem', tint: ['#5c4a3e', 0.62], rank: 'champion', level: 24, hp: 5500, hpPerLevel: 320, power: 40, powerPerLevel: 3, armor: 150, speed: 3.6, radius: 1.2, scale: 1.35,
    aggroRadius: 9, assistRadius: 0, preferredRange: 3.4, auto: { range: 4.4, intervalMs: 2500, base: 6, coeff: 0.44, school: 'physical', impactDelayMs: 400 }, abilities: ['e_loose_rope', 'e_buffers', 'e_short_measure'], abilityGapMs: [1700, 3000], stunImmune: true, xp: 1750, loot: 'none', spoils: 'chief' }),
  nock: enemy({ ...stay, id: 'nock', name: 'Nock', title: 'The Front Half of the Night Shift', body: 'burrowkin', tint: [COAT, 0.5], rank: 'champion', level: 24, hp: 3700, hpPerLevel: 220, power: 36, powerPerLevel: 2.8, armor: 110, speed: 4.2, radius: 0.7, scale: 1.7,
    aggroRadius: 8, assistRadius: 0, preferredRange: 3, auto: { range: 3.8, intervalMs: 2200, base: 5, coeff: 0.42, school: 'physical', impactDelayMs: 320 }, abilities: ['e_double_hander', 'e_out_of_my_way'], abilityGapMs: [1500, 2700], stunImmune: true, xp: 1750, loot: 'none', spoils: 'chief' }),
  latch: enemy({ ...stay, id: 'latch', name: 'Latch', title: 'The Other Half', body: 'fusetosser', tint: [COAT, 0.5], rank: 'champion', level: 24, hp: 3000, hpPerLevel: 180, power: 33, powerPerLevel: 2.6, armor: 50, speed: 4, radius: 0.65, scale: 1.55,
    aggroRadius: 8, assistRadius: 0, preferredRange: 11, auto: { range: 3.2, intervalMs: 2300, base: 3, coeff: 0.34, school: 'fire', impactDelayMs: 300 }, abilities: ['e_pocketful', 'e_big_one'], abilityGapMs: [1700, 3000], stunImmune: true, xp: 0, loot: 'none', spoils: 'none' }),
  the_load: enemy({ ...stay, id: 'the_load', name: 'The Load', title: 'Eleven Weeks, Nobody to Tip It', body: 'stone_elemental', tint: [SLATE, 0.6], rank: 'champion', level: 24, hp: 5600, hpPerLevel: 320, power: 40, powerPerLevel: 3, armor: 140, speed: 3.2, radius: 1.6, scale: 2.05,
    aggroRadius: 9, assistRadius: 0, preferredRange: 3.6, auto: { range: 4.8, intervalMs: 2600, base: 6, coeff: 0.44, school: 'nature', impactDelayMs: 420 }, abilities: ['e_settling', 'e_overburden', 'e_tips_itself', 'e_loose_stone'], abilityGapMs: [1700, 3000], stunImmune: true, xp: 1850, loot: 'none', spoils: 'chief' }),
  shaft_heap: enemy({ ...stay, id: 'shaft_heap', name: 'What Fell Off It', body: 'stone_elemental', tint: [SLATE, 0.6], rank: 'normal', level: 24, hp: 460, hpPerLevel: 26, power: 36, powerPerLevel: 2, armor: 60, speed: 3.8, radius: 0.45, scale: 0.48,
    aggroRadius: 24, assistRadius: 0, preferredRange: 2, auto: { range: 2.6, intervalMs: 2000, base: 2, coeff: 0.34, school: 'nature', impactDelayMs: 260 }, abilities: ['e_sheds'], abilityGapMs: [1600, 2800], xp: 16, loot: 'none', spoils: 'none' }),
  canary: enemy({ ...stay, id: 'canary', name: 'The Canary', title: 'Nobody Went Back For It', body: 'harpy', tint: ['#f2b705', 0.92], rank: 'champion', level: 25, hp: 5500, hpPerLevel: 320, power: 40, powerPerLevel: 3, armor: 70, speed: 4.4, radius: 1.1, scale: 2.2,
    aggroRadius: 10, assistRadius: 0, preferredRange: 3.6, auto: { range: 4.4, intervalMs: 2300, base: 5, coeff: 0.42, school: 'physical', impactDelayMs: 320 }, abilities: ['e_peck', 'e_bar_to_bar', 'e_seed_husks', 'e_high_c'], abilityGapMs: [1700, 3000], stunImmune: true, xp: 1950, loot: 'none', spoils: 'chief' }),
  mother_of_nine: enemy({ ...stay, id: 'mother_of_nine', name: 'Mother of Nine', title: 'Has Counted Twice, and It Is Eight', body: 'marchwing', tint: ['#ece6d6', 0.45], rank: 'boss', level: 25, hp: 6000, hpPerLevel: 340, power: 41, powerPerLevel: 3, armor: 120, speed: 4.4, radius: 1.6, scale: 1.65,
    aggroRadius: 11, assistRadius: 0, preferredRange: 4, auto: { range: 5, intervalMs: 2500, base: 6, coeff: 0.42, school: 'physical', impactDelayMs: 400 }, abilities: ['e_beat_of_wings', 'e_the_stoop', 'e_turns_on_the_spot', 'e_picks_one'], abilityGapMs: [1900, 3300], stunImmune: true, xp: 2700, loot: 'none', spoils: 'chief' }),
  shaft_nestling: enemy({ ...stay, id: 'shaft_nestling', name: 'One of This Year\'s', body: 'marchwing', tint: ['#f2ecdc', 0.5], rank: 'normal', level: 24, hp: 440, hpPerLevel: 24, power: 36, powerPerLevel: 2, armor: 10, speed: 4.4, radius: 0.45, scale: 0.42,
    aggroRadius: 24, assistRadius: 0, preferredRange: 2, auto: { range: 2.6, intervalMs: 1800, base: 2, coeff: 0.34, school: 'physical', impactDelayMs: 240 }, abilities: ['e_all_elbows'], abilityGapMs: [1600, 2800], xp: 16, loot: 'none', spoils: 'none' }),
};
