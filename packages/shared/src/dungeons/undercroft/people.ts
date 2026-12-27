import type { EnemyDef } from '../../data/enemies.ts';
import type { AuraDef, EnemyAbilityDef } from '../../data/types.ts';

/**
 * The Evening Society, and what they have put down here so as not to know it. Upstairs they are well dressed and have
 * something to break off; downstairs it is what they have thrown away, and that has nothing to lose. Numbers are for one
 * player of the same level in uncommon gear. What the five with a name ask for, somebody ordinary has asked for less:
 * ushers draw lines, readers have to be interrupted, lamp-bearers go off under one's feet, what is put out makes rings,
 * wraiths smoke, and the stewards do two things one after the other.
 */
export type UndercroftEnemyId =
  | 'under_usher' | 'under_reader' | 'under_bearer' | 'under_steward' | 'under_put_out' | 'under_wraith'
  | 'pym' | 'coat_hook' | 'unanimous' | 'dissenter' | 'sear' | 'snuffer' | 'minutes' | 'the_chair' | 'other_business';

const base = { desc: '', gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false } as const;
const single = { k: 'single' } as const;
const TAU = Math.PI * 2;

export const UNDERCROFT_ABILITIES: readonly EnemyAbilityDef[] = [
  // ── The Society, and its staff ──
  { ...base, id: 'e_this_way_please', name: 'This Way, Please', school: 'physical', target: 'none', area: { k: 'frontCone', r: 11, angle: 0.4, maxTargets: 20 }, range: 11, castMs: 1300, cooldownMs: 5500,
    effects: [{ t: 'dash', dir: 'forward', distance: 9, seconds: 0.36, hop: 0 }, { t: 'damage', base: 15, coeff: 1.3, life: 0.5 }], fx: { cast: 'slam', tier: 'medium' }, telegraph: { shape: { k: 'line', len: 10.5, width: 2.3 }, at: 'self' }, ai: { minRange: 0, maxRange: 10, weight: 4 } },
  { ...base, id: 'e_not_in_those_shoes', name: 'Not in Those Shoes', school: 'physical', target: 'none', area: { k: 'frontCone', r: 4.6, angle: TAU * 0.28, maxTargets: 20 }, range: 4.2, castMs: 1200, cooldownMs: 6000,
    effects: [{ t: 'damage', base: 10, coeff: 0.9, life: 0.36 }], fx: { cast: 'swing', tier: 'small' }, telegraph: { shape: { k: 'cone', r: 4.6, angle: TAU * 0.28 }, at: 'self' }, ai: { minRange: 0, maxRange: 3.8, weight: 3 } },
  { ...base, id: 'e_from_the_top', name: 'From the Top', school: 'shadow', target: 'enemy', area: single, range: 24, castMs: 2300, cooldownMs: 5500, projectileSpeed: 18, interruptible: true,
    effects: [{ t: 'damage', base: 12, coeff: 1.1, life: 0.34 }], fx: { cast: 'channel', tier: 'medium' }, ai: { minRange: 0, maxRange: 24, weight: 4 } },
  { ...base, id: 'e_clears_throat', name: 'Clears His Throat', school: 'shadow', target: 'none', area: { k: 'frontCone', r: 8.5, angle: TAU * 0.2, maxTargets: 20 }, range: 8, castMs: 1500, cooldownMs: 7000,
    effects: [{ t: 'damage', base: 13, coeff: 1.2, life: 0.46 }], fx: { cast: 'shout', tier: 'medium' }, telegraph: { shape: { k: 'cone', r: 8.5, angle: TAU * 0.2 }, at: 'self' }, ai: { minRange: 0, maxRange: 8, weight: 3 } },
  { ...base, id: 'e_drops_it', name: 'Drops It', school: 'fire', target: 'none', area: { k: 'aroundSelf', r: 3.4, maxTargets: 20 }, range: 3, castMs: 1500, cooldownMs: 5000,
    effects: [{ t: 'damage', base: 9, coeff: 0.9, life: 0.38 }], fx: { cast: 'slam', tier: 'small' }, telegraph: { shape: { k: 'circle', r: 3.4 }, at: 'self' }, ai: { minRange: 0, maxRange: 2.8, weight: 4 } },
  { ...base, id: 'e_dinner_gong', name: 'Dinner Gong', school: 'physical', target: 'none', area: { k: 'aroundSelf', r: 5.2, maxTargets: 20 }, range: 5, castMs: 1500, cooldownMs: 7000,
    effects: [{ t: 'damage', base: 18, coeff: 1.6, life: 0.54 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 5.2 }, at: 'self' }, ai: { minRange: 0, maxRange: 4.8, weight: 4 } },
  { ...base, id: 'e_second_sitting', name: 'Second Sitting', school: 'physical', target: 'none', area: { k: 'aroundSelf', r: 9.5, maxTargets: 20 }, range: 9, castMs: 1800, cooldownMs: 8000,
    effects: [{ t: 'damage', base: 18, coeff: 1.6, life: 0.54 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'ring', inner: 4, r: 9.5 }, at: 'self' }, ai: { minRange: 0, maxRange: 9, weight: 4 } },
  // ── What has been put out ──
  { ...base, id: 'e_somebody_knocks', name: 'Somebody Knocks', school: 'shadow', target: 'none', area: { k: 'aroundSelf', r: 8, maxTargets: 20 }, range: 7.6, castMs: 1600, cooldownMs: 6500,
    effects: [{ t: 'damage', base: 14, coeff: 1.3, life: 0.48 }], fx: { cast: 'nova', tier: 'medium' }, telegraph: { shape: { k: 'ring', inner: 3.4, r: 8 }, at: 'self' }, ai: { minRange: 0, maxRange: 7.6, weight: 4 } },
  { ...base, id: 'e_do_you_know_me', name: 'Do You Know Me', school: 'shadow', target: 'enemy', area: { k: 'aroundTarget', r: 2.6, maxTargets: 20 }, range: 20, castMs: 1500, cooldownMs: 6000,
    effects: [{ t: 'damage', base: 11, coeff: 1, life: 0.42 }, { t: 'aura', aura: 'half_forgotten', on: 'target' }], fx: { cast: 'throw', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.6 }, at: 'target' }, ai: { minRange: 0, maxRange: 20, weight: 4 } },
  { ...base, id: 'e_wet_wick', name: 'Wet Wick', school: 'shadow', target: 'none', area: { k: 'aroundTarget', r: 2.5, maxTargets: 20 }, range: 22, castMs: 1500, cooldownMs: 5000,
    effects: [{ t: 'damage', base: 8, coeff: 0.8, life: 0.36 }, { t: 'aura', aura: 'lamp_smoke', on: 'target' }], fx: { cast: 'throw', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.5 }, at: 'scatter', count: 2, staggerMs: 300 }, ai: { minRange: 0, maxRange: 22, weight: 4 } },
  { ...base, id: 'e_burns_low', name: 'Burns Low', school: 'fire', target: 'none', area: single, range: 30, castMs: 2500, cooldownMs: 10_000, interruptible: true,
    effects: [{ t: 'aura', aura: 'turned_up', on: 'self' }], fx: { cast: 'bless', tier: 'medium' }, ai: { minRange: 0, maxRange: 30, weight: 4, belowHp: 0.85 } },
  // ── Candour Pym, in the cloakroom ──
  { ...base, id: 'e_hatpin', name: 'Hatpin', school: 'physical', target: 'none', area: { k: 'frontCone', r: 13, angle: 0.26, maxTargets: 20 }, range: 12, castMs: 1400, cooldownMs: 10_000,
    effects: [{ t: 'damage', base: 20, coeff: 1.6, life: 0.44 }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'line', len: 13, width: 2.4 }, at: 'self' }, ai: { minRange: 0, maxRange: 11, weight: 4 } },
  { ...base, id: 'e_umbrella_stand', name: 'Umbrella Stand', school: 'physical', target: 'none', area: { k: 'frontCone', r: 6, angle: TAU * 0.4, maxTargets: 20 }, range: 5.4, castMs: 1500, cooldownMs: 11_000,
    effects: [{ t: 'damage', base: 20, coeff: 1.6, life: 0.4 }], fx: { cast: 'swing', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 6, angle: TAU * 0.4 }, at: 'self' }, ai: { minRange: 0, maxRange: 5.2, weight: 4 } },
  /** Whoever stands in it has been relieved of something, and it hangs on a hook. */
  { ...base, id: 'e_your_things_please', name: 'Your Things, Please', school: 'arcane', target: 'none', area: { k: 'aroundTarget', r: 2.7, maxTargets: 20 }, range: 30, castMs: 1600, cooldownMs: 15_000,
    effects: [{ t: 'damage', base: 11, coeff: 1, life: 0.32 }, { t: 'aura', aura: 'hung_up', on: 'target' }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 2.7 }, at: 'scatter', count: 3, staggerMs: 280 }, ai: { minRange: 0, maxRange: 30, weight: 4 } },
  { ...base, id: 'e_two_queues', name: 'Two Queues, Please', school: 'arcane', target: 'none', area: single, range: 40, castMs: 3200, cooldownMs: 0,
    effects: [], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
  { ...base, id: 'e_wrong_queue', name: 'The Longer Queue', school: 'arcane', target: 'none', area: { k: 'aroundTarget', r: 7.4, maxTargets: 20 }, range: 60, castMs: 2000, cooldownMs: 0,
    effects: [{ t: 'damage', base: 24, coeff: 2, life: 0.5 }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 7.4 }, at: 'target' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
  // ── The Unanimous, in the chapter house ──
  { ...base, id: 'e_those_against', name: 'Those Against', school: 'shadow', target: 'none', area: { k: 'aroundSelf', r: 12, maxTargets: 20 }, range: 11, castMs: 1800, cooldownMs: 11_000,
    effects: [{ t: 'damage', base: 20, coeff: 1.6, life: 0.46 }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'ring', inner: 4.6, r: 12 }, at: 'self' }, ai: { minRange: 0, maxRange: 11, weight: 4 } },
  { ...base, id: 'e_all_in_favour', name: 'All in Favour', school: 'shadow', target: 'enemy', area: single, range: 40, castMs: 3200, cooldownMs: 22_000, projectileSpeed: 24, interruptible: true,
    effects: [{ t: 'damage', base: 26, coeff: 2.1, life: 0.48 }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 40, weight: 6 } },
  { ...base, id: 'e_abstentions', name: 'Abstentions', school: 'shadow', target: 'none', area: { k: 'aroundTarget', r: 2.8, maxTargets: 20 }, range: 30, castMs: 1600, cooldownMs: 12_000,
    effects: [{ t: 'damage', base: 13, coeff: 1.1, life: 0.38 }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 2.8 }, at: 'scatter', count: 4, staggerMs: 260 }, ai: { minRange: 0, maxRange: 30, weight: 4 } },
  { ...base, id: 'e_point_of_view', name: 'A Second Opinion', school: 'shadow', target: 'none', area: { k: 'frontCone', r: 9, angle: TAU * 0.24, maxTargets: 20 }, range: 8, castMs: 1500, cooldownMs: 9000,
    effects: [{ t: 'damage', base: 18, coeff: 1.5, life: 0.4 }], fx: { cast: 'shout', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 9, angle: TAU * 0.24 }, at: 'self' }, ai: { minRange: 0, maxRange: 7.5, weight: 4 } },
  // ── Lucan Sear, in the trimming room ──
  { ...base, id: 'e_trim', name: 'Trim', school: 'fire', target: 'none', area: { k: 'frontCone', r: 16, angle: 0.24, maxTargets: 20 }, range: 15, castMs: 1400, cooldownMs: 9000,
    effects: [{ t: 'damage', base: 20, coeff: 1.6, life: 0.45 }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'line', len: 16, width: 2.6 }, at: 'self' }, ai: { minRange: 0, maxRange: 14, weight: 5 } },
  { ...base, id: 'e_hot_wax', name: 'Hot Wax', school: 'fire', target: 'none', area: { k: 'aroundTarget', r: 2.8, maxTargets: 20 }, range: 30, castMs: 1600, cooldownMs: 11_000,
    effects: [{ t: 'damage', base: 13, coeff: 1.1, life: 0.4 }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 2.8 }, at: 'scatter', count: 4, staggerMs: 260 }, ai: { minRange: 0, maxRange: 30, weight: 4 } },
  { ...base, id: 'e_wick_and_all', name: 'Wick and All', school: 'fire', target: 'none', area: { k: 'aroundSelf', r: 6, maxTargets: 20 }, range: 6, castMs: 1600, cooldownMs: 11_000,
    effects: [{ t: 'damage', base: 20, coeff: 1.6, life: 0.42 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 6 }, at: 'self' }, ai: { minRange: 0, maxRange: 5.6, weight: 4 } },
  { ...base, id: 'e_snuffing', name: 'Holding the Snuffer', school: 'shadow', target: 'none', area: single, range: 0, castMs: 60_000, cooldownMs: 0,
    effects: [], fx: { cast: 'channel', tier: 'small' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
  /** What hangs on a hook, and whoever sits there and is not of one mind: busy with it until somebody comes. */
  { ...base, id: 'e_hanging_there', name: 'Hanging There', school: 'arcane', target: 'none', area: single, range: 0, castMs: 60_000, cooldownMs: 0,
    effects: [], fx: { cast: 'channel', tier: 'small' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
  { ...base, id: 'e_says_no', name: 'Says No', school: 'shadow', target: 'none', area: single, range: 0, castMs: 60_000, cooldownMs: 0,
    effects: [], fx: { cast: 'channel', tier: 'small' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
  // ── The Minutes, among the records ──
  { ...base, id: 'e_strike_out', name: 'Strike It Out', school: 'physical', target: 'none', area: { k: 'aroundSelf', r: 6.2, maxTargets: 20 }, range: 6, castMs: 1700, cooldownMs: 9500,
    effects: [{ t: 'damage', base: 21, coeff: 1.7, life: 0.44 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 6.2 }, at: 'self' }, ai: { minRange: 0, maxRange: 5.8, weight: 4 } },
  { ...base, id: 'e_read_out', name: 'Read Out', school: 'shadow', target: 'none', area: { k: 'frontCone', r: 11, angle: TAU * 0.2, maxTargets: 20 }, range: 10, castMs: 1700, cooldownMs: 10_000,
    effects: [{ t: 'damage', base: 18, coeff: 1.5, life: 0.42 }], fx: { cast: 'shout', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 11, angle: TAU * 0.2 }, at: 'self' }, ai: { minRange: 0, maxRange: 9.5, weight: 4 } },
  /** Whoever is in it when the hand closes is on record (see `carries`). */
  { ...base, id: 'e_take_it_down', name: 'Take It Down', school: 'physical', target: 'enemy', area: { k: 'aroundTarget', r: 3, maxTargets: 1 }, range: 24, castMs: 1700, cooldownMs: 24_000,
    effects: [{ t: 'damage', base: 9, coeff: 0.8, life: 0.22 }, { t: 'aura', aura: 'on_record', on: 'target' }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 3 }, at: 'target' }, ai: { minRange: 0, maxRange: 24, weight: 6 } },
  { ...base, id: 'e_filed', name: 'Filed', school: 'shadow', target: 'none', area: single, range: 40, castMs: 4200, cooldownMs: 0, interruptible: true,
    effects: [{ t: 'damage', base: 27, coeff: 2.2, life: 0.54 }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
  /** A whole row of shelves comes over. */
  { ...base, id: 'e_the_whole_row', name: 'The Whole Row', school: 'physical', target: 'none', area: { k: 'aroundTarget', r: 30, maxTargets: 20 }, range: 60, castMs: 2300, cooldownMs: 0,
    effects: [{ t: 'damage', base: 24, coeff: 2, life: 0.46 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'line', len: 31, width: 7 }, at: 'target' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
  // ── The Chair ──
  { ...base, id: 'e_order_order', name: 'Order, Order', school: 'shadow', target: 'none', area: { k: 'aroundSelf', r: 6.2, maxTargets: 20 }, range: 6, castMs: 1600, cooldownMs: 11_000,
    effects: [{ t: 'damage', base: 21, coeff: 1.7, life: 0.4 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 6.2 }, at: 'self' }, ai: { minRange: 0, maxRange: 5.8, weight: 4 } },
  { ...base, id: 'e_through_the_chair', name: 'Through the Chair', school: 'shadow', target: 'none', area: { k: 'frontCone', r: 15, angle: 0.28, maxTargets: 20 }, range: 14, castMs: 1500, cooldownMs: 10_000,
    effects: [{ t: 'damage', base: 20, coeff: 1.6, life: 0.42 }], fx: { cast: 'swing', tier: 'large' }, telegraph: { shape: { k: 'line', len: 15, width: 3 }, at: 'self' }, ai: { minRange: 0, maxRange: 13, weight: 4 } },
  { ...base, id: 'e_matters_arising', name: 'Matters Arising', school: 'shadow', target: 'none', area: { k: 'aroundTarget', r: 2.9, maxTargets: 20 }, range: 30, castMs: 1700, cooldownMs: 13_000,
    effects: [{ t: 'damage', base: 14, coeff: 1.2, life: 0.34 }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 2.9 }, at: 'scatter', count: 4, staggerMs: 280 }, ai: { minRange: 0, maxRange: 30, weight: 4 } },
  { ...base, id: 'e_motion_to_forget', name: 'Motion to Forget', school: 'shadow', target: 'enemy', area: single, range: 40, castMs: 3300, cooldownMs: 24_000, projectileSpeed: 24, interruptible: true,
    effects: [{ t: 'damage', base: 27, coeff: 2.2, life: 0.48 }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 40, weight: 6, belowHp: 0.8 } },
  { ...base, id: 'e_point_of_order', name: 'Point of Order', school: 'arcane', target: 'none', area: single, range: 40, castMs: 3200, cooldownMs: 0,
    effects: [], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
  { ...base, id: 'e_out_of_order', name: 'Out of Order', school: 'arcane', target: 'none', area: { k: 'aroundTarget', r: 30, maxTargets: 20 }, range: 60, castMs: 2400, cooldownMs: 0,
    effects: [{ t: 'damage', base: 26, coeff: 2.1, life: 0.48 }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'line', len: 32, width: 13 }, at: 'target' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
  /** Everything goes out but one lamp. */
  { ...base, id: 'e_adjourned', name: 'Adjourned', school: 'shadow', target: 'none', area: { k: 'aroundTarget', r: 40, maxTargets: 20 }, range: 60, castMs: 4200, cooldownMs: 0,
    effects: [{ t: 'damage', base: 28, coeff: 2.3, life: 0.54 }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'ring', inner: 4.4, r: 40 }, at: 'target' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
];

export const UNDERCROFT_AURAS: readonly AuraDef[] = [
  { id: 'half_forgotten', name: 'Half Forgotten', desc: 'Movement slowed by 30%.', school: 'shadow', harmful: true, durationMs: 3000, maxStacks: 1, speedMult: 0.7 },
  { id: 'lamp_smoke', name: 'Lamp Smoke', desc: 'Shadow damage over time.', school: 'shadow', harmful: true, durationMs: 6000, maxStacks: 1, tick: { everyMs: 1500, kind: 'damage', base: 2, coeff: 0.12 } },
  { id: 'turned_up', name: 'Turned Up', desc: 'Damage dealt increased by 25%.', school: 'fire', harmful: false, durationMs: 9000, maxStacks: 1, damageDoneMult: 1.25 },
  { id: 'hung_up', name: 'Hung Up', desc: 'Something of yours is hanging on a hook. Damage dealt reduced by 40%.', school: 'arcane', harmful: true, durationMs: 9000, maxStacks: 1, damageDoneMult: 0.6 },
  { id: 'carried_unread', name: 'Carried', desc: 'Damage taken reduced by 45% while somebody still disagrees and is not heard.', school: 'shadow', harmful: false, durationMs: 0, maxStacks: 1, damageTakenMult: 0.55 },
  { id: 'nobody_there', name: 'Nobody There', desc: 'The lamps are out. Damage taken reduced by half until one of them burns.', school: 'shadow', harmful: false, durationMs: 0, maxStacks: 1, damageTakenMult: 0.5 },
  { id: 'on_record', name: 'On Record', desc: 'You are being taken down, word for word, and cannot move.', school: 'shadow', harmful: true, durationMs: 5200, maxStacks: 1 },
  { id: 'edmunds_lamp', name: 'Somebody Is Minding', desc: 'Damage taken reduced by 8%. A lamp is burning for you somewhere, and somebody knows why.', school: 'holy', harmful: false, durationMs: 1_800_000, maxStacks: 1, damageTakenMult: 0.92 },
];

const stay = { leashRadius: 46, respawnMs: 0, chaseSpeed: 7.2 } as const;
const enemy = (d: EnemyDef): EnemyDef => d;
const PLUM = '#6a4a63', WICK = '#c9a45a', PAPER = '#e6dcc4', DUSK = '#2c2a34';

export const UNDERCROFT_ENEMIES: Readonly<Record<UndercroftEnemyId, EnemyDef>> = {
  under_usher: enemy({ ...stay, id: 'under_usher', name: 'Evening Usher', body: 'cult_blade', tint: [PLUM, 0.45], rank: 'normal', level: 22, hp: 1020, hpPerLevel: 56, power: 50, powerPerLevel: 2.8, armor: 104, speed: 3.8, radius: 0.5, scale: 1,
    aggroRadius: 8, assistRadius: 5, preferredRange: 2.4, auto: { range: 2.9, intervalMs: 1900, base: 3, coeff: 0.42, school: 'physical', impactDelayMs: 260 }, abilities: ['e_this_way_please', 'e_not_in_those_shoes'], abilityGapMs: [900, 1700], xp: 132, loot: 'dungeon_trash', spoils: 'dawnreach:society' }),
  under_reader: enemy({ ...stay, id: 'under_reader', name: 'Evening Reader', body: 'cult_voice', tint: [PLUM, 0.45], rank: 'normal', level: 22, hp: 820, hpPerLevel: 46, power: 49, powerPerLevel: 2.8, armor: 42, speed: 3.5, radius: 0.5, scale: 1,
    aggroRadius: 10, assistRadius: 6, preferredRange: 11, auto: { range: 2.8, intervalMs: 2200, base: 2, coeff: 0.3, school: 'shadow', impactDelayMs: 250 }, abilities: ['e_from_the_top', 'e_clears_throat'], abilityGapMs: [700, 1500], xp: 136, loot: 'dungeon_trash', spoils: 'dawnreach:society' }),
  under_bearer: enemy({ ...stay, id: 'under_bearer', name: 'Lamp-Bearer', body: 'cult_thrall', tint: [PLUM, 0.45], rank: 'normal', level: 22, hp: 430, hpPerLevel: 24, power: 36, powerPerLevel: 2, armor: 20, speed: 4, radius: 0.45, scale: 0.92,
    aggroRadius: 8, assistRadius: 6, preferredRange: 1.9, auto: { range: 2.6, intervalMs: 1900, base: 2, coeff: 0.36, school: 'fire', impactDelayMs: 240 }, abilities: ['e_drops_it'], abilityGapMs: [1200, 2400], xp: 48, loot: 'scant', spoils: 'dawnreach:society' }),
  under_steward: enemy({ ...stay, id: 'under_steward', name: 'Steward of the Second Sitting', body: 'cult_blade', tint: ['#3f2f3e', 0.5], rank: 'elite', level: 22, hp: 2900, hpPerLevel: 150, power: 56, powerPerLevel: 3, armor: 130, speed: 3.6, radius: 0.72, scale: 1.24,
    aggroRadius: 8, assistRadius: 5, preferredRange: 2.7, auto: { range: 3.4, intervalMs: 2300, base: 5, coeff: 0.5, school: 'physical', impactDelayMs: 340 }, abilities: ['e_dinner_gong', 'e_second_sitting'], abilityGapMs: [900, 1700], xp: 400, loot: 'dungeon_trash', spoils: 'dawnreach:society' }),
  under_put_out: enemy({ ...stay, id: 'under_put_out', name: 'Something Put Out', body: 'shade', tint: [WICK, 0.3], rank: 'normal', level: 23, hp: 960, hpPerLevel: 54, power: 52, powerPerLevel: 2.8, armor: 34, speed: 3.9, radius: 0.5, scale: 1,
    aggroRadius: 9, assistRadius: 6, preferredRange: 5, auto: { range: 3, intervalMs: 2100, base: 3, coeff: 0.38, school: 'shadow', impactDelayMs: 260 }, abilities: ['e_somebody_knocks', 'e_do_you_know_me'], abilityGapMs: [800, 1600], xp: 144, loot: 'dungeon_trash', spoils: 'dawnreach:shade_lamp' }),
  under_wraith: enemy({ ...stay, id: 'under_wraith', name: 'Wick Wraith', body: 'bog_wraith', tint: [WICK, 0.35], rank: 'normal', level: 23, hp: 860, hpPerLevel: 48, power: 51, powerPerLevel: 2.8, armor: 30, speed: 3.6, radius: 0.5, scale: 0.98,
    aggroRadius: 10, assistRadius: 6, preferredRange: 12, auto: { range: 2.6, intervalMs: 2200, base: 2, coeff: 0.3, school: 'shadow', impactDelayMs: 240 }, abilities: ['e_wet_wick', 'e_burns_low'], abilityGapMs: [700, 1500], xp: 142, loot: 'dungeon_trash', spoils: 'dawnreach:shade_lamp' }),

  pym: enemy({ ...stay, id: 'pym', name: 'Candour Pym', title: 'Keeper of the Cloakroom', body: 'cult_blade', tint: [PLUM, 0.4], rank: 'champion', level: 22, hp: 5000, hpPerLevel: 300, power: 38, powerPerLevel: 3, armor: 110, speed: 4.1, radius: 0.75, scale: 1.35,
    aggroRadius: 9, assistRadius: 0, preferredRange: 3.2, auto: { range: 3.8, intervalMs: 2300, base: 6, coeff: 0.44, school: 'physical', impactDelayMs: 340 }, abilities: ['e_hatpin', 'e_umbrella_stand', 'e_your_things_please'], abilityGapMs: [1300, 2400], stunImmune: true, xp: 1500, loot: 'none', spoils: 'chief' }),
  coat_hook: enemy({ ...stay, id: 'coat_hook', name: 'Hook Forty-One', body: 'tally_post', rank: 'normal', level: 22, hp: 520, hpPerLevel: 28, power: 20, powerPerLevel: 1.6, armor: 0, speed: 0, radius: 0.45, scale: 0.85,
    aggroRadius: 0, assistRadius: 0, preferredRange: 2, auto: { range: 2.4, intervalMs: 2400, base: 1, coeff: 0.2, school: 'physical', impactDelayMs: 260 }, abilities: ['e_hanging_there'], abilityGapMs: [2000, 3000], xp: 12, loot: 'none', spoils: 'none' }),
  unanimous: enemy({ ...stay, id: 'unanimous', name: 'The Unanimous', title: 'Carried Without Discussion', body: 'hollow_choir', tint: [PLUM, 0.3], rank: 'champion', level: 22, hp: 4900, hpPerLevel: 300, power: 38, powerPerLevel: 3, armor: 60, speed: 3.6, radius: 1.1, scale: 1.3,
    aggroRadius: 9, assistRadius: 0, preferredRange: 7, auto: { range: 3.8, intervalMs: 2300, base: 5, coeff: 0.42, school: 'shadow', impactDelayMs: 320 }, abilities: ['e_those_against', 'e_all_in_favour', 'e_abstentions', 'e_point_of_view'], abilityGapMs: [1300, 2400], stunImmune: true, xp: 1550, loot: 'none', spoils: 'chief' }),
  dissenter: enemy({ ...stay, id: 'dissenter', name: 'The One Who Said No', body: 'cult_voice', tint: ['#b9a9bd', 0.45], rank: 'normal', level: 22, hp: 560, hpPerLevel: 30, power: 24, powerPerLevel: 1.8, armor: 0, speed: 0, radius: 0.5, scale: 0.9,
    aggroRadius: 0, assistRadius: 0, preferredRange: 2, auto: { range: 2.4, intervalMs: 2400, base: 1, coeff: 0.2, school: 'shadow', impactDelayMs: 260 }, abilities: ['e_says_no'], abilityGapMs: [2000, 3000], xp: 14, loot: 'none', spoils: 'none' }),
  sear: enemy({ ...stay, id: 'sear', name: 'Lucan Sear', title: 'Master of Wicks', body: 'umbral_cultist', tint: ['#c08a35', 0.55], rank: 'champion', level: 23, hp: 5000, hpPerLevel: 300, power: 39, powerPerLevel: 3, armor: 70, speed: 4, radius: 0.8, scale: 1.35,
    aggroRadius: 9, assistRadius: 0, preferredRange: 8, auto: { range: 3.6, intervalMs: 2300, base: 5, coeff: 0.42, school: 'fire', impactDelayMs: 320 }, abilities: ['e_trim', 'e_hot_wax', 'e_wick_and_all'], abilityGapMs: [1200, 2200], stunImmune: true, xp: 1600, loot: 'none', spoils: 'chief' }),
  snuffer: enemy({ ...stay, id: 'snuffer', name: 'Thrall at a Dark Lamp', body: 'cult_thrall', tint: [DUSK, 0.4], rank: 'normal', level: 22, hp: 480, hpPerLevel: 26, power: 24, powerPerLevel: 1.8, armor: 0, speed: 0, radius: 0.45, scale: 0.95,
    aggroRadius: 0, assistRadius: 0, preferredRange: 2, auto: { range: 2.4, intervalMs: 2400, base: 1, coeff: 0.2, school: 'shadow', impactDelayMs: 260 }, abilities: ['e_snuffing'], abilityGapMs: [2000, 3000], xp: 14, loot: 'none', spoils: 'none' }),
  minutes: enemy({ ...stay, id: 'minutes', name: 'The Minutes', title: 'Taken as Read', body: 'lantern_eater', tint: [PAPER, 0.7], rank: 'champion', level: 23, hp: 5200, hpPerLevel: 310, power: 39, powerPerLevel: 3, armor: 120, speed: 4, radius: 1.35, scale: 1.5,
    aggroRadius: 9, assistRadius: 0, preferredRange: 3.6, auto: { range: 4.6, intervalMs: 2500, base: 6, coeff: 0.44, school: 'physical', impactDelayMs: 400 }, abilities: ['e_strike_out', 'e_read_out', 'e_take_it_down'], abilityGapMs: [1300, 2400], stunImmune: true, xp: 1650, loot: 'none', spoils: 'chief' }),
  the_chair: enemy({ ...stay, id: 'the_chair', name: 'The Chair', title: 'Nobody Remembers Who', body: 'umbral_cultist', tint: ['#1d1a20', 0.72], rank: 'boss', level: 24, hp: 5400, hpPerLevel: 320, power: 38, powerPerLevel: 3, armor: 100, speed: 4, radius: 0.95, scale: 1.75,
    aggroRadius: 10, assistRadius: 0, preferredRange: 4, auto: { range: 4.4, intervalMs: 2500, base: 6, coeff: 0.42, school: 'shadow', impactDelayMs: 380 }, abilities: ['e_order_order', 'e_through_the_chair', 'e_matters_arising', 'e_motion_to_forget'], abilityGapMs: [1700, 3000], stunImmune: true, xp: 2300, loot: 'none', spoils: 'chief' }),
  other_business: enemy({ ...stay, id: 'other_business', name: 'Any Other Business', body: 'cult_thrall', tint: [WICK, 0.3], rank: 'normal', level: 22, hp: 420, hpPerLevel: 24, power: 34, powerPerLevel: 2, armor: 10, speed: 4.2, radius: 0.45, scale: 0.92,
    aggroRadius: 24, assistRadius: 0, preferredRange: 1.9, auto: { range: 2.5, intervalMs: 1900, base: 2, coeff: 0.34, school: 'fire', impactDelayMs: 240 }, abilities: ['e_drops_it'], abilityGapMs: [1200, 2300], xp: 14, loot: 'none', spoils: 'none' }),
};
