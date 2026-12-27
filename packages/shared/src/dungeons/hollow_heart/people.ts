import type { EnemyDef } from '../../data/enemies.ts';
import type { AuraDef, EnemyAbilityDef } from '../../data/types.ts';

/**
 * Who is in the oldest tree of the wood: the Fairlight Company, with papers; what the Company could not pump; beetles, who
 * were there first; two landlords, who have shut a door; and what is behind it. Numbers are for one player of the same
 * level in uncommon gear. Whatever somebody with a name does, somebody without one has done before, for less:
 * thrusts the tappers, charges the coopers, casts to break the lampmen, what holds one's feet the resin, rings and
 * jumps the beetles, draughts the small landlords, half a room at a time the shades.
 */
export type HeartEnemyId =
  | 'heart_tapper' | 'heart_cooper' | 'heart_lampman' | 'heart_marksman' | 'heart_resin' | 'heart_beetle' | 'heart_landlord' | 'heart_shade'
  | 'ames' | 'vat' | 'vat_drip' | 'great_deathwatch' | 'stayed_long' | 'stayed_short' | 'subtenant' | 'lit_amber';

const base = { desc: '', gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false } as const;
const single = { k: 'single' } as const;
const TAU = Math.PI * 2;

export const HEART_ABILITIES: readonly EnemyAbilityDef[] = [
  // ── The Company ──
  { ...base, id: 'e_brace_and_bit', name: 'Brace and Bit', school: 'physical', target: 'none', area: { k: 'frontCone', r: 8, angle: 0.5, maxTargets: 20 }, range: 7, castMs: 1300, cooldownMs: 5000,
    effects: [{ t: 'damage', base: 14, coeff: 1.3, life: 0.52 }], fx: { cast: 'swing', tier: 'medium' }, telegraph: { shape: { k: 'line', len: 8, width: 2.2 }, at: 'self' }, ai: { minRange: 0, maxRange: 6.5, weight: 4 } },
  { ...base, id: 'e_hot_rag', name: 'Hot Rag', school: 'fire', target: 'enemy', area: { k: 'aroundTarget', r: 2.4, maxTargets: 20 }, range: 18, castMs: 1300, cooldownMs: 7000,
    effects: [{ t: 'damage', base: 7, coeff: 0.8, life: 0.36 }], fx: { cast: 'throw', tier: 'small' }, telegraph: { shape: { k: 'circle', r: 2.4 }, at: 'target' }, ai: { minRange: 0, maxRange: 18, weight: 2 } },
  { ...base, id: 'e_mind_the_barrel', name: 'Mind the Barrel', school: 'physical', target: 'none', area: { k: 'frontCone', r: 12, angle: 0.42, maxTargets: 20 }, range: 12, castMs: 1500, cooldownMs: 6000,
    effects: [{ t: 'dash', dir: 'forward', distance: 9, seconds: 0.4, hop: 0 }, { t: 'damage', base: 15, coeff: 1.4, life: 0.52 }], fx: { cast: 'slam', tier: 'medium' }, telegraph: { shape: { k: 'line', len: 11, width: 2.8 }, at: 'self' }, ai: { minRange: 0, maxRange: 11, weight: 4 } },
  { ...base, id: 'e_bung_starter', name: 'Bung Starter', school: 'physical', target: 'none', area: { k: 'aroundSelf', r: 4.8, maxTargets: 20 }, range: 4.8, castMs: 1500, cooldownMs: 7000,
    effects: [{ t: 'damage', base: 16, coeff: 1.5, life: 0.52 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 4.8 }, at: 'self' }, ai: { minRange: 0, maxRange: 4.6, weight: 4 } },
  /** The first rule on the board, broken. Run out of it, or put him out. */
  { ...base, id: 'e_naked_flame', name: 'Naked Flame', school: 'fire', target: 'none', area: { k: 'aroundSelf', r: 7, maxTargets: 20 }, range: 14, castMs: 2600, cooldownMs: 9000, interruptible: true,
    effects: [{ t: 'damage', base: 16, coeff: 1.5, life: 0.55 }], fx: { cast: 'channel', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 7 }, at: 'self' }, ai: { minRange: 0, maxRange: 14, weight: 4 } },
  { ...base, id: 'e_wick_ends', name: 'Wick Ends', school: 'fire', target: 'none', area: { k: 'aroundTarget', r: 2.4, maxTargets: 20 }, range: 24, castMs: 1500, cooldownMs: 4500,
    effects: [{ t: 'damage', base: 8, coeff: 0.8, life: 0.36 }], fx: { cast: 'throw', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.4 }, at: 'scatter', count: 2, staggerMs: 300 }, ai: { minRange: 0, maxRange: 24, weight: 4 } },
  { ...base, id: 'e_right_through', name: 'Right Through', school: 'physical', target: 'none', area: { k: 'frontCone', r: 24, angle: 0.14, maxTargets: 20 }, range: 24, castMs: 1500, cooldownMs: 5000,
    effects: [{ t: 'damage', base: 14, coeff: 1.2, life: 0.52 }], fx: { cast: 'throw', tier: 'medium' }, telegraph: { shape: { k: 'line', len: 24, width: 1.7 }, at: 'self' }, ai: { minRange: 0, maxRange: 22, weight: 4 } },
  { ...base, id: 'e_company_bolt', name: 'Company Bolt', school: 'physical', target: 'enemy', area: single, range: 24, castMs: 1300, cooldownMs: 3000, projectileSpeed: 30,
    effects: [{ t: 'damage', base: 5, coeff: 0.5 }], fx: { cast: 'throw', tier: 'small' }, ai: { minRange: 0, maxRange: 24, weight: 3 } },
  // ── Resin, beetles, and the rest who live here ──
  { ...base, id: 'e_sets_fast', name: 'Sets Fast', school: 'nature', target: 'enemy', area: { k: 'aroundTarget', r: 2.8, maxTargets: 20 }, range: 20, castMs: 1500, cooldownMs: 6500,
    effects: [{ t: 'damage', base: 8, coeff: 0.8, life: 0.4 }, { t: 'aura', aura: 'set_fast', on: 'target' }], fx: { cast: 'throw', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.8 }, at: 'target' }, ai: { minRange: 0, maxRange: 20, weight: 4 } },
  { ...base, id: 'e_slop_over', name: 'Slop Over', school: 'nature', target: 'none', area: { k: 'aroundSelf', r: 4.4, maxTargets: 20 }, range: 4.4, castMs: 1400, cooldownMs: 6000,
    effects: [{ t: 'damage', base: 14, coeff: 1.3, life: 0.46 }], fx: { cast: 'slam', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 4.4 }, at: 'self' }, ai: { minRange: 0, maxRange: 4.2, weight: 4 } },
  { ...base, id: 'e_tick', name: 'Tick', school: 'physical', target: 'none', area: { k: 'aroundSelf', r: 8.5, maxTargets: 20 }, range: 8, castMs: 1600, cooldownMs: 6500,
    effects: [{ t: 'damage', base: 14, coeff: 1.3, life: 0.46 }], fx: { cast: 'slam', tier: 'medium' }, telegraph: { shape: { k: 'ring', inner: 3.6, r: 8.5 }, at: 'self' }, ai: { minRange: 0, maxRange: 8, weight: 4 } },
  { ...base, id: 'e_bore_through', name: 'Bore', school: 'physical', target: 'none', area: { k: 'frontCone', r: 11, angle: 0.4, maxTargets: 20 }, range: 11, castMs: 1300, cooldownMs: 5000,
    effects: [{ t: 'dash', dir: 'forward', distance: 9, seconds: 0.38, hop: 0 }, { t: 'damage', base: 13, coeff: 1.2, life: 0.42 }], fx: { cast: 'slam', tier: 'medium' }, telegraph: { shape: { k: 'line', len: 10.5, width: 2.4 }, at: 'self' }, ai: { minRange: 0, maxRange: 10, weight: 4 } },
  { ...base, id: 'e_draught', name: 'Draught', school: 'frost', target: 'none', area: { k: 'frontCone', r: 13, angle: 0.36, maxTargets: 20 }, range: 13, castMs: 1500, cooldownMs: 5000,
    effects: [{ t: 'damage', base: 10, coeff: 1, life: 0.41 }, { t: 'aura', aura: 'chilled_through', on: 'target' }], fx: { cast: 'shout', tier: 'medium' }, telegraph: { shape: { k: 'line', len: 13, width: 3 }, at: 'self' }, ai: { minRange: 0, maxRange: 12, weight: 4 } },
  { ...base, id: 'e_bend_back', name: 'Bend Back', school: 'nature', target: 'none', area: single, range: 30, castMs: 2600, cooldownMs: 11_000, interruptible: true,
    effects: [{ t: 'aura', aura: 'bent_back', on: 'self' }], fx: { cast: 'bless', tier: 'medium' }, ai: { minRange: 0, maxRange: 30, weight: 4, belowHp: 0.85 } },
  /** Half of what there is goes dark: the half before it. */
  { ...base, id: 'e_half_dark', name: 'Half Dark', school: 'shadow', target: 'none', area: { k: 'frontCone', r: 7.5, angle: TAU * 0.46, maxTargets: 20 }, range: 7, castMs: 1600, cooldownMs: 5500,
    effects: [{ t: 'damage', base: 14, coeff: 1.3, life: 0.5 }], fx: { cast: 'shout', tier: 'medium' }, telegraph: { shape: { k: 'cone', r: 7.5, angle: TAU * 0.46 }, at: 'self' }, ai: { minRange: 0, maxRange: 6.5, weight: 4 } },
  { ...base, id: 'e_snuff', name: 'Snuff', school: 'shadow', target: 'enemy', area: single, range: 22, castMs: 2400, cooldownMs: 6000, projectileSpeed: 18, interruptible: true,
    effects: [{ t: 'damage', base: 11, coeff: 1.1, life: 0.34 }], fx: { cast: 'channel', tier: 'medium' }, ai: { minRange: 0, maxRange: 22, weight: 4 } },
  // ── Head Tapper Ames, at the mains ──
  { ...base, id: 'e_long_bit', name: 'The Long Bit', school: 'physical', target: 'none', area: { k: 'frontCone', r: 14, angle: 0.3, maxTargets: 20 }, range: 13, castMs: 1500, cooldownMs: 11_000,
    effects: [{ t: 'damage', base: 20, coeff: 1.7, life: 0.41 }], fx: { cast: 'swing', tier: 'large' }, telegraph: { shape: { k: 'line', len: 14, width: 2.7 }, at: 'self' }, ai: { minRange: 0, maxRange: 12.5, weight: 5 } },
  { ...base, id: 'e_quarter_turn', name: 'Quarter Turn', school: 'physical', target: 'none', area: { k: 'frontCone', r: 5.4, angle: TAU * 0.4, maxTargets: 20 }, range: 5.4, castMs: 1500, cooldownMs: 12_000,
    effects: [{ t: 'damage', base: 19, coeff: 1.6, life: 0.42 }], fx: { cast: 'swing', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 5.4, angle: TAU * 0.4 }, at: 'self' }, ai: { minRange: 0, maxRange: 5, weight: 4 } },
  { ...base, id: 'e_all_hands', name: 'Lamp Oil, Loose', school: 'fire', target: 'none', area: { k: 'aroundTarget', r: 2.8, maxTargets: 20 }, range: 30, castMs: 1600, cooldownMs: 17_000,
    effects: [{ t: 'damage', base: 14, coeff: 1.2, life: 0.3 }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 2.8 }, at: 'scatter', count: 3, staggerMs: 260 }, ai: { minRange: 0, maxRange: 30, weight: 4 } },
  /** He lights the lamp on his own hat, among the oil. Put him out, or be somewhere else. */
  { ...base, id: 'e_health_and_safety', name: 'Health and Safety', school: 'fire', target: 'none', area: { k: 'aroundSelf', r: 10, maxTargets: 20 }, range: 40, castMs: 3400, cooldownMs: 26_000, interruptible: true,
    effects: [{ t: 'damage', base: 30, coeff: 2.4, life: 0.6 }], fx: { cast: 'channel', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 10 }, at: 'self' }, ai: { minRange: 0, maxRange: 40, weight: 6, belowHp: 0.7 } },
  // ── The Vat, in the cistern ──
  { ...base, id: 'e_heave', name: 'Heave', school: 'nature', target: 'none', area: { k: 'aroundSelf', r: 6.6, maxTargets: 20 }, range: 6.6, castMs: 1700, cooldownMs: 10_500,
    effects: [{ t: 'damage', base: 20, coeff: 1.7, life: 0.43 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 6.6 }, at: 'self' }, ai: { minRange: 0, maxRange: 6, weight: 4 } },
  { ...base, id: 'e_gobs', name: 'Gobs', school: 'nature', target: 'none', area: { k: 'aroundTarget', r: 2.9, maxTargets: 20 }, range: 30, castMs: 1700, cooldownMs: 11_000,
    effects: [{ t: 'damage', base: 12, coeff: 1.1, life: 0.41 }, { t: 'aura', aura: 'set_fast', on: 'target' }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 2.9 }, at: 'scatter', count: 4, staggerMs: 280 }, ai: { minRange: 0, maxRange: 30, weight: 4 } },
  /** Whoever is in it when it closes goes along (see `carries`). */
  { ...base, id: 'e_swallow', name: 'Swallow', school: 'nature', target: 'enemy', area: { k: 'aroundTarget', r: 3, maxTargets: 1 }, range: 26, castMs: 1700, cooldownMs: 24_000,
    effects: [{ t: 'damage', base: 8, coeff: 0.8, life: 0.16 }, { t: 'aura', aura: 'swallowed', on: 'target' }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 3 }, at: 'target' }, ai: { minRange: 0, maxRange: 26, weight: 6 } },
  { ...base, id: 'e_keep', name: 'Keep', school: 'nature', target: 'none', area: single, range: 40, castMs: 4200, cooldownMs: 0, interruptible: true,
    effects: [{ t: 'damage', base: 26, coeff: 2.2, life: 0.56 }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
  { ...base, id: 'e_drip_burst', name: 'Splash', school: 'nature', target: 'none', area: { k: 'aroundSelf', r: 3, maxTargets: 20 }, range: 3, castMs: 1400, cooldownMs: 5000,
    effects: [{ t: 'damage', base: 7, coeff: 0.8, life: 0.3 }], fx: { cast: 'slam', tier: 'small' }, telegraph: { shape: { k: 'circle', r: 3 }, at: 'self' }, ai: { minRange: 0, maxRange: 2.8, weight: 4 } },
  // ── The deathwatch, in the clock room ──
  { ...base, id: 'e_quarter_past', name: 'Quarter Past', school: 'physical', target: 'none', area: { k: 'aroundSelf', r: 11.5, maxTargets: 20 }, range: 11, castMs: 1800, cooldownMs: 10_000,
    effects: [{ t: 'damage', base: 19, coeff: 1.6, life: 0.52 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'ring', inner: 4.6, r: 11.5 }, at: 'self' }, ai: { minRange: 0, maxRange: 11, weight: 4 } },
  { ...base, id: 'e_shears', name: 'Shears', school: 'physical', target: 'none', area: { k: 'frontCone', r: 6.2, angle: TAU * 0.34, maxTargets: 20 }, range: 6, castMs: 1500, cooldownMs: 10_500,
    effects: [{ t: 'damage', base: 19, coeff: 1.6, life: 0.45 }], fx: { cast: 'swing', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 6.2, angle: TAU * 0.34 }, at: 'self' }, ai: { minRange: 0, maxRange: 5.6, weight: 4 } },
  { ...base, id: 'e_straight_grain', name: 'With the Grain', school: 'physical', target: 'none', area: { k: 'frontCone', r: 17, angle: 0.36, maxTargets: 20 }, range: 17, castMs: 1600, cooldownMs: 13_000,
    effects: [{ t: 'dash', dir: 'forward', distance: 14, seconds: 0.55, hop: 0 }, { t: 'damage', base: 19, coeff: 1.6, life: 0.4 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'line', len: 17, width: 3.6 }, at: 'self' }, ai: { minRange: 3, maxRange: 17, weight: 5 } },
  /** Twelve strokes, and at the last the whole room comes down as powder. The three knotholes are above it. */
  { ...base, id: 'e_twelve', name: 'Twelve', school: 'nature', target: 'none', area: single, range: 0, castMs: 5400, cooldownMs: 0,
    effects: [{ t: 'damage', base: 28, coeff: 2.3, life: 0.46 }, { t: 'aura', aura: 'dust_choked', on: 'target' }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
  // ── The two who stayed ──
  { ...base, id: 'e_lean', name: 'Lean', school: 'nature', target: 'none', area: { k: 'frontCone', r: 15, angle: 0.4, maxTargets: 20 }, range: 14, castMs: 1600, cooldownMs: 8500,
    effects: [{ t: 'damage', base: 17, coeff: 1.5, life: 0.42 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'line', len: 15, width: 4 }, at: 'self' }, ai: { minRange: 0, maxRange: 13, weight: 4 } },
  { ...base, id: 'e_withy_round', name: 'All the Way Round', school: 'nature', target: 'none', area: { k: 'aroundSelf', r: 6, maxTargets: 20 }, range: 6, castMs: 1600, cooldownMs: 11_000,
    effects: [{ t: 'damage', base: 18, coeff: 1.6, life: 0.43 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 6 }, at: 'self' }, ai: { minRange: 0, maxRange: 5.6, weight: 4 } },
  { ...base, id: 'e_notice_served', name: 'Notice', school: 'arcane', target: 'enemy', area: { k: 'aroundTarget', r: 3, maxTargets: 20 }, range: 30, castMs: 1700, cooldownMs: 8000,
    effects: [{ t: 'damage', base: 11, coeff: 1.1, life: 0.42 }], fx: { cast: 'throw', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 3 }, at: 'target' }, ai: { minRange: 0, maxRange: 30, weight: 4 } },
  { ...base, id: 'e_mend_the_door', name: 'Mend the Door', school: 'nature', target: 'none', area: single, range: 40, castMs: 3200, cooldownMs: 24_000, interruptible: true,
    effects: [{ t: 'aura', aura: 'bent_back', on: 'self' }], fx: { cast: 'bless', tier: 'large' }, ai: { minRange: 0, maxRange: 40, weight: 5, belowHp: 0.8 } },
  // ── The Subtenant, where the heart was ──
  { ...base, id: 'e_makes_room', name: 'Makes Room', school: 'shadow', target: 'none', area: { k: 'aroundSelf', r: 6.4, maxTargets: 20 }, range: 6.4, castMs: 1700, cooldownMs: 12_000,
    effects: [{ t: 'damage', base: 21, coeff: 1.7, life: 0.38 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 6.4 }, at: 'self' }, ai: { minRange: 0, maxRange: 6, weight: 4 } },
  { ...base, id: 'e_lodgers_supper', name: 'Lodger\'s Supper', school: 'shadow', target: 'none', area: { k: 'aroundTarget', r: 3, maxTargets: 20 }, range: 30, castMs: 1700, cooldownMs: 14_000,
    effects: [{ t: 'damage', base: 14, coeff: 1.2, life: 0.28 }, { t: 'aura', aura: 'lamp_eaten', on: 'target' }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 3 }, at: 'scatter', count: 3, staggerMs: 320 }, ai: { minRange: 0, maxRange: 30, weight: 4 } },
  { ...base, id: 'e_arrears', name: 'Reach In', school: 'shadow', target: 'none', area: { k: 'frontCone', r: 13, angle: 0.34, maxTargets: 20 }, range: 12, castMs: 1500, cooldownMs: 12_000,
    effects: [{ t: 'damage', base: 19, coeff: 1.6, life: 0.38 }], fx: { cast: 'swing', tier: 'large' }, telegraph: { shape: { k: 'line', len: 13, width: 3.4 }, at: 'self' }, ai: { minRange: 0, maxRange: 11, weight: 4 } },
  { ...base, id: 'e_last_lamp', name: 'The Last Lamp', school: 'shadow', target: 'enemy', area: single, range: 40, castMs: 3200, cooldownMs: 24_000, projectileSpeed: 24, interruptible: true,
    effects: [{ t: 'damage', base: 26, coeff: 2.2, life: 0.38 }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 40, weight: 6, belowHp: 0.75 } },
  /** Its side of the room. The other one is somebody else's. */
  { ...base, id: 'e_its_side', name: 'Its Side of the Room', school: 'shadow', target: 'none', area: { k: 'aroundTarget', r: 20, maxTargets: 20 }, range: 60, castMs: 2700, cooldownMs: 0,
    effects: [{ t: 'damage', base: 26, coeff: 2.1, life: 0.42 }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'line', len: 38, width: 17.6 }, at: 'target' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
  /** Dark everywhere but round one piece of amber. */
  { ...base, id: 'e_lease_is_up', name: 'The Lease Is Up', school: 'shadow', target: 'none', area: { k: 'aroundTarget', r: 44, maxTargets: 20 }, range: 60, castMs: 4200, cooldownMs: 0,
    effects: [{ t: 'damage', base: 28, coeff: 2.3, life: 0.54 }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'ring', inner: 4.4, r: 44 }, at: 'target' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
  { ...base, id: 'e_still_lit', name: 'Still Lit', school: 'holy', target: 'none', area: single, range: 0, castMs: 60_000, cooldownMs: 0,
    effects: [], fx: { cast: 'channel', tier: 'small' }, ai: { minRange: 0, maxRange: 0, weight: 0 } },
];

export const HEART_AURAS: readonly AuraDef[] = [
  { id: 'set_fast', name: 'Set Fast', desc: 'Movement slowed by 60%.', school: 'nature', harmful: true, durationMs: 2600, maxStacks: 1, speedMult: 0.4 },
  { id: 'chilled_through', name: 'Chilled Through', desc: 'Movement slowed by 30%.', school: 'frost', harmful: true, durationMs: 3000, maxStacks: 1, speedMult: 0.7 },
  { id: 'bent_back', name: 'Bent Back Into Shape', desc: 'Restores health.', school: 'nature', harmful: false, durationMs: 8000, maxStacks: 1, tick: { everyMs: 1000, kind: 'heal', base: 26, coeff: 1.1 } },
  { id: 'swallowed', name: 'Swallowed', desc: 'It is warm in here, and very quiet, and one cannot move.', school: 'nature', harmful: true, durationMs: 5200, maxStacks: 1 },
  { id: 'dust_choked', name: 'Three Hundred Years of Dust', desc: 'Movement slowed by 40%.', school: 'nature', harmful: true, durationMs: 3000, maxStacks: 1, speedMult: 0.6 },
  { id: 'lamp_eaten', name: 'Lamp Eaten', desc: 'You cannot see far. Movement slowed by 20%.', school: 'shadow', harmful: true, durationMs: 5000, maxStacks: 1, speedMult: 0.8 },
  { id: 'borrowed_light', name: 'Living on Somebody Else\'s Light', desc: 'Damage taken reduced by 50% while a piece of amber is still lit.', school: 'holy', harmful: false, durationMs: 0, maxStacks: 1, damageTakenMult: 0.5 },
  { id: 'warm_amber', name: 'Something Small and Warm', desc: 'Damage dealt increased by 6%. It is not much of a light. It is yours for a while.', school: 'holy', harmful: false, durationMs: 1_800_000, maxStacks: 1, damageDoneMult: 1.06 },
];

const stay = { leashRadius: 46, respawnMs: 0, chaseSpeed: 7.2 } as const;
const enemy = (d: EnemyDef): EnemyDef => d;
const BARK = '#6e5238', RESIN = '#b2600d', COAT = '#3f6a6e', DUSK = '#2b2836';

export const HEART_ENEMIES: Readonly<Record<HeartEnemyId, EnemyDef>> = {
  heart_tapper: enemy({ ...stay, id: 'heart_tapper', name: 'Company Tapper', body: 'cutthroat', tint: [COAT, 0.5], rank: 'normal', level: 19, hp: 900, hpPerLevel: 52, power: 45, powerPerLevel: 2.6, armor: 96, speed: 3.6, radius: 0.5, scale: 1,
    aggroRadius: 8, assistRadius: 5, preferredRange: 2.4, auto: { range: 2.9, intervalMs: 1900, base: 3, coeff: 0.42, school: 'physical', impactDelayMs: 260 }, abilities: ['e_brace_and_bit', 'e_hot_rag'], abilityGapMs: [900, 1700], xp: 108, loot: 'dungeon_trash', spoils: 'elderwood:company' }),
  heart_cooper: enemy({ ...stay, id: 'heart_cooper', name: 'Company Cooper', body: 'brute', tint: [COAT, 0.45], rank: 'normal', level: 19, hp: 1120, hpPerLevel: 62, power: 46, powerPerLevel: 2.6, armor: 108, speed: 3.4, radius: 0.72, scale: 0.86,
    aggroRadius: 8, assistRadius: 5, preferredRange: 2.6, auto: { range: 3.2, intervalMs: 2300, base: 4, coeff: 0.48, school: 'physical', impactDelayMs: 340 }, abilities: ['e_mind_the_barrel', 'e_bung_starter'], abilityGapMs: [900, 1700], xp: 124, loot: 'dungeon_trash', spoils: 'elderwood:company' }),
  heart_lampman: enemy({ ...stay, id: 'heart_lampman', name: 'Company Lampman', body: 'cultist', tint: [COAT, 0.55], rank: 'normal', level: 19, hp: 720, hpPerLevel: 44, power: 44, powerPerLevel: 2.6, armor: 40, speed: 3.6, radius: 0.5, scale: 1,
    aggroRadius: 10, assistRadius: 6, preferredRange: 10, auto: { range: 2.6, intervalMs: 2200, base: 2, coeff: 0.3, school: 'fire', impactDelayMs: 240 }, abilities: ['e_wick_ends', 'e_naked_flame'], abilityGapMs: [700, 1500], xp: 114, loot: 'dungeon_trash', spoils: 'elderwood:company' }),
  heart_marksman: enemy({ ...stay, id: 'heart_marksman', name: 'Company Marksman', body: 'poacher', tint: [COAT, 0.5], rank: 'normal', level: 19, hp: 700, hpPerLevel: 42, power: 44, powerPerLevel: 2.6, armor: 60, speed: 3.8, radius: 0.5, scale: 1,
    aggroRadius: 10, assistRadius: 6, preferredRange: 14, auto: { range: 2.6, intervalMs: 2200, base: 2, coeff: 0.3, school: 'physical', impactDelayMs: 240 }, abilities: ['e_company_bolt', 'e_right_through'], abilityGapMs: [600, 1300], xp: 112, loot: 'dungeon_trash', spoils: 'elderwood:company' }),
  heart_resin: enemy({ ...stay, id: 'heart_resin', name: 'Old Resin', body: 'ooze', tint: [RESIN, 0.85], rank: 'normal', level: 19, hp: 1020, hpPerLevel: 58, power: 45, powerPerLevel: 2.6, armor: 30, speed: 2.8, radius: 0.75, scale: 0.92,
    aggroRadius: 8, assistRadius: 5, preferredRange: 2.4, auto: { range: 3, intervalMs: 2300, base: 3, coeff: 0.42, school: 'nature', impactDelayMs: 300 }, abilities: ['e_sets_fast', 'e_slop_over'], abilityGapMs: [900, 1700], xp: 116, loot: 'dungeon_trash', spoils: 'elderwood:resin' }),
  heart_beetle: enemy({ ...stay, id: 'heart_beetle', name: 'Ring Borer', body: 'beetle', tint: [BARK, 0.4], rank: 'normal', level: 19, hp: 960, hpPerLevel: 56, power: 45, powerPerLevel: 2.6, armor: 130, speed: 4.2, radius: 0.75, scale: 0.95,
    aggroRadius: 8, assistRadius: 6, preferredRange: 2.4, auto: { range: 3, intervalMs: 1900, base: 3, coeff: 0.42, school: 'physical', impactDelayMs: 260 }, abilities: ['e_tick', 'e_bore_through'], abilityGapMs: [800, 1500], xp: 116, loot: 'dungeon_trash', spoils: 'elderwood:beetle' }),
  heart_landlord: enemy({ ...stay, id: 'heart_landlord', name: 'Landlord of the Rings', body: 'osier', tint: [BARK, 0.2], rank: 'normal', level: 19, hp: 780, hpPerLevel: 46, power: 44, powerPerLevel: 2.6, armor: 44, speed: 3.8, radius: 0.45, scale: 0.66,
    aggroRadius: 9, assistRadius: 6, preferredRange: 9, auto: { range: 2.4, intervalMs: 2000, base: 2, coeff: 0.32, school: 'nature', impactDelayMs: 240 }, abilities: ['e_draught', 'e_bend_back'], abilityGapMs: [800, 1500], xp: 112, loot: 'dungeon_trash', spoils: 'elderwood:arrears' }),
  heart_shade: enemy({ ...stay, id: 'heart_shade', name: 'What Got Out', body: 'shade', tint: [DUSK, 0.35], rank: 'normal', level: 20, hp: 860, hpPerLevel: 50, power: 47, powerPerLevel: 2.6, armor: 30, speed: 4, radius: 0.5, scale: 0.98,
    aggroRadius: 9, assistRadius: 6, preferredRange: 4, auto: { range: 3.2, intervalMs: 2100, base: 3, coeff: 0.38, school: 'shadow', impactDelayMs: 260 }, abilities: ['e_half_dark', 'e_snuff'], abilityGapMs: [800, 1500], xp: 122, loot: 'dungeon_trash', spoils: 'elderwood:dusk' }),

  ames: enemy({ ...stay, id: 'ames', name: 'Head Tapper Ames', title: 'Health and Safety', body: 'folk_miner', tint: [COAT, 0.3], rank: 'champion', level: 19, hp: 4100, hpPerLevel: 400, power: 34, powerPerLevel: 2.8, armor: 120, speed: 4, radius: 0.85, scale: 1.45,
    aggroRadius: 8, assistRadius: 0, preferredRange: 3.2, auto: { range: 4, intervalMs: 2400, base: 6, coeff: 0.46, school: 'physical', impactDelayMs: 380 }, abilities: ['e_long_bit', 'e_quarter_turn', 'e_all_hands', 'e_health_and_safety'], abilityGapMs: [1700, 3000], stunImmune: true, xp: 1150, loot: 'none', spoils: 'chief' }),
  vat: enemy({ ...stay, id: 'vat', name: 'The Vat', title: 'What Was Too Thick to Pump', body: 'ooze', tint: [RESIN, 0.85], rank: 'champion', level: 19, hp: 4800, hpPerLevel: 400, power: 34, powerPerLevel: 2.8, armor: 40, speed: 3.2, radius: 1.7, scale: 2.5,
    aggroRadius: 9, assistRadius: 0, preferredRange: 3.6, auto: { range: 4.8, intervalMs: 2500, base: 6, coeff: 0.42, school: 'nature', impactDelayMs: 420 }, abilities: ['e_heave', 'e_gobs', 'e_swallow'], abilityGapMs: [1200, 2200], stunImmune: true, xp: 1200, loot: 'none', spoils: 'chief' }),
  vat_drip: enemy({ ...stay, id: 'vat_drip', name: 'A Drip', body: 'ooze', tint: [RESIN, 0.85], rank: 'normal', level: 18, hp: 330, hpPerLevel: 20, power: 30, powerPerLevel: 1.8, armor: 10, speed: 3.8, radius: 0.45, scale: 0.55,
    aggroRadius: 22, assistRadius: 0, preferredRange: 1.8, auto: { range: 2.4, intervalMs: 1900, base: 2, coeff: 0.34, school: 'nature', impactDelayMs: 240 }, abilities: ['e_drip_burst'], abilityGapMs: [1200, 2200], xp: 14, loot: 'none', spoils: 'none' }),
  great_deathwatch: enemy({ ...stay, id: 'great_deathwatch', name: 'The Deathwatch', title: 'Three Hundred Years, and Never Slow', body: 'beetle', tint: ['#2f2a33', 0.5], rank: 'champion', level: 20, hp: 4200, hpPerLevel: 400, power: 35, powerPerLevel: 2.8, armor: 140, speed: 4, radius: 1.5, scale: 2.5,
    aggroRadius: 9, assistRadius: 0, preferredRange: 3.4, auto: { range: 4.6, intervalMs: 2400, base: 6, coeff: 0.46, school: 'physical', impactDelayMs: 360 }, abilities: ['e_quarter_past', 'e_shears', 'e_straight_grain'], abilityGapMs: [1600, 2900], stunImmune: true, xp: 1250, loot: 'none', spoils: 'chief' }),
  stayed_long: enemy({ ...stay, id: 'stayed_long', name: 'The Long One', title: 'Who Stayed', body: 'osier', tint: ['#7b6a45', 0.25], rank: 'champion', level: 20, hp: 3000, hpPerLevel: 260, power: 30, powerPerLevel: 2.6, armor: 70, speed: 3.8, radius: 0.95, scale: 1.65,
    aggroRadius: 8, assistRadius: 0, preferredRange: 3.2, auto: { range: 4.2, intervalMs: 2500, base: 5, coeff: 0.44, school: 'nature', impactDelayMs: 380 }, abilities: ['e_lean', 'e_withy_round'], abilityGapMs: [1400, 2600], stunImmune: true, xp: 1300, loot: 'none', spoils: 'chief' }),
  stayed_short: enemy({ ...stay, id: 'stayed_short', name: 'The Short One', title: 'Who Stayed as Well', body: 'osier', tint: ['#5f7f45', 0.25], rank: 'champion', level: 20, hp: 2350, hpPerLevel: 190, power: 27, powerPerLevel: 2.4, armor: 50, speed: 4, radius: 0.75, scale: 1.15,
    aggroRadius: 8, assistRadius: 0, preferredRange: 11, auto: { range: 3, intervalMs: 2300, base: 3, coeff: 0.36, school: 'nature', impactDelayMs: 300 }, abilities: ['e_notice_served', 'e_mend_the_door'], abilityGapMs: [1600, 2900], stunImmune: true, xp: 0, loot: 'none', spoils: 'none' }),
  subtenant: enemy({ ...stay, id: 'subtenant', name: 'The Subtenant', title: 'What Moved In', body: 'lantern_eater', tint: [DUSK, 0.5], rank: 'boss', level: 20, hp: 4500, hpPerLevel: 420, power: 32, powerPerLevel: 2.8, armor: 110, speed: 4, radius: 1.4, scale: 1.5,
    aggroRadius: 9, assistRadius: 0, preferredRange: 3.6, auto: { range: 4.8, intervalMs: 2500, base: 6, coeff: 0.35, school: 'shadow', impactDelayMs: 400 }, abilities: ['e_makes_room', 'e_lodgers_supper', 'e_arrears', 'e_last_lamp'], abilityGapMs: [2300, 4000], stunImmune: true, xp: 1900, loot: 'none', spoils: 'chief' }),
  lit_amber: enemy({ ...stay, id: 'lit_amber', name: 'Lit Amber', body: 'ooze', tint: ['#ffc861', 0.95], rank: 'normal', level: 19, hp: 620, hpPerLevel: 34, power: 20, powerPerLevel: 1.6, armor: 0, speed: 0, radius: 0.6, scale: 0.8,
    aggroRadius: 0, assistRadius: 0, preferredRange: 2, auto: { range: 2.4, intervalMs: 2400, base: 1, coeff: 0.2, school: 'nature', impactDelayMs: 260 }, abilities: ['e_still_lit'], abilityGapMs: [2000, 3000], xp: 12, loot: 'none', spoils: 'none' }),
};
