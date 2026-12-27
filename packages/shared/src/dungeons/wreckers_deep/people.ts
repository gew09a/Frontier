import type { EnemyDef } from '../../data/enemies.ts';
import type { AuraDef, EnemyAbilityDef, TelegraphShape } from '../../data/types.ts';

/**
 * Who lives off ships. Numbers are for one player of the same level in uncommon gear (scaling.ts does the rest), `life` is what a mistake costs
 * (docs/danger.md). Taught by somebody ordinary first: cones by the hands, lines by the haulers and the gunners, casts to break and fire
 * on the floor by the lampmen, leaps by the powder monkeys, slow puddles by the tar, circles and rings by the bosuns.
 */
export type WreckEnemyId =
  | 'wreck_hand' | 'wreck_hauler' | 'wreck_lampman' | 'wreck_gunner' | 'wreck_monkey' | 'wreck_tar' | 'wreck_crabling' | 'wreck_bosun'
  | 'figurehead' | 'press_gang' | 'gang_gag' | 'gang_tie' | 'bower' | 'purser' | 'purser_mate' | 'captain_thrice';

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
/** Only ever called for by the script. */
const NEVER = { minRange: 0, maxRange: 0, weight: 0 } as const;

export const WRECK_ABILITIES: readonly EnemyAbilityDef[] = [
  // ── Those who take ships apart ──
  cone(5, TAU * 0.28, { id: 'e_wreck_mallet', name: 'Caulking Mallet', like: 'e_sodden_swing', school: 'physical', range: 4.6, castMs: 1400, cooldownMs: 4600, effects: [{ t: 'damage', base: 10, coeff: 1.3, life: 0.65 }], fx: { cast: 'swing', tier: 'medium' }, ai: { minRange: 0, maxRange: 4.2, weight: 4 } }),
  line(11, 2.2, 0.28, { id: 'e_wreck_line', name: 'Made Fast', like: 'e_quill_cut', school: 'physical', range: 11, castMs: 1450, cooldownMs: 5600, effects: [{ t: 'damage', base: 9, coeff: 1.1, life: 0.58 }, { t: 'aura', aura: 'wreck_fast', on: 'target' }], fx: { cast: 'throw', tier: 'medium' }, ai: { minRange: 0, maxRange: 10.5, weight: 4 } }),
  { ...base, id: 'e_wreck_false_light', name: 'A Light in the Wrong Place', like: 'e_low_chant', school: 'fire', target: 'enemy', area: single, range: 22, castMs: 2300, cooldownMs: 6000, projectileSpeed: 16, interruptible: true,
    effects: [{ t: 'damage', base: 9, coeff: 1.1, life: 0.41 }], fx: { cast: 'channel', tier: 'medium' }, ai: { minRange: 0, maxRange: 22, weight: 4 } },
  under(2.6, { id: 'e_wreck_oil', name: 'Lamp Oil', like: 'e_wick_spit', school: 'fire', range: 20, castMs: 1500, cooldownMs: 5600, effects: [{ t: 'damage', base: 6, coeff: 0.8, life: 0.48 }, { t: 'aura', aura: 'searing', on: 'target' }], fx: { cast: 'throw', tier: 'medium' }, ai: { minRange: 0, maxRange: 20, weight: 3 } }),
  line(17, 1.8, 0.16, { id: 'e_wreck_shot', name: 'Swivel Gun', like: 'e_quill_cut', school: 'physical', range: 17, castMs: 1500, cooldownMs: 5200, effects: [{ t: 'damage', base: 11, coeff: 1.25, life: 0.65 }], fx: { cast: 'throw', tier: 'medium' }, ai: { minRange: 0, maxRange: 16, weight: 4 } }),
  under(2.3, { id: 'e_wreck_keg', name: 'Lit and Running', like: 'e_lurker_leap', school: 'fire', range: 14, castMs: 1300, cooldownMs: 5200, effects: [{ t: 'dash', dir: 'forward', distance: 9, seconds: 0.4, hop: 2.6 }, { t: 'damage', base: 6, coeff: 0.9, life: 0.54 }], fx: { cast: 'dash', tier: 'medium' }, ai: { minRange: 0, maxRange: 14, weight: 5 } }),
  under(2.8, { id: 'e_wreck_pitch', name: 'Warm Pitch', like: 'e_ink_blot', school: 'nature', range: 18, castMs: 1500, cooldownMs: 5200, effects: [{ t: 'damage', base: 7, coeff: 0.9, life: 0.50 }, { t: 'aura', aura: 'wreck_tarred', on: 'target' }], fx: { cast: 'throw', tier: 'medium' }, ai: { minRange: 0, maxRange: 18, weight: 4 } }),
  about({ k: 'circle', r: 5 }, { id: 'e_wreck_stamp', name: 'All Hands Below', like: 'e_warden_slam', school: 'physical', range: 5, castMs: 1500, cooldownMs: 7000, effects: [{ t: 'damage', base: 16, coeff: 1.7, life: 0.67 }], fx: { cast: 'slam', tier: 'large' }, ai: { minRange: 0, maxRange: 5, weight: 4 } }),
  about({ k: 'ring', inner: 4, r: 9.5 }, { id: 'e_wreck_rope_end', name: 'The Long End of the Rope', like: 'e_warden_ring', school: 'physical', range: 9, castMs: 1800, cooldownMs: 8000, effects: [{ t: 'damage', base: 16, coeff: 1.7, life: 0.67 }], fx: { cast: 'slam', tier: 'large' }, ai: { minRange: 0, maxRange: 9, weight: 4 } }),
  // ── The Figurehead ──
  cone(8, TAU * 0.28, { id: 'e_lady_bough', name: 'Carved to Lean Out', like: 'e_tail_sweep', school: 'physical', range: 7, castMs: 1600, cooldownMs: 9000, effects: [{ t: 'damage', base: 16, coeff: 1.5, life: 0.46 }], fx: { cast: 'swing', tier: 'large' }, ai: { minRange: 0, maxRange: 6.5, weight: 4 } }),
  under(2.7, { id: 'e_lady_splinters', name: 'What Is Left of the Bow', like: 'e_ink_rain', school: 'physical', range: 30, castMs: 1700, cooldownMs: 11_000, effects: [{ t: 'damage', base: 10, coeff: 1.1, life: 0.38 }], fx: { cast: 'throw', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 5 } }, { count: 4, staggerMs: 280 }),
  /** Broken off, or everybody's feet go to the rail. */
  { ...base, id: 'e_lady_song', name: 'Over the Rail', like: 'e_hymn', school: 'arcane', target: 'none', area: { k: 'aroundSelf', r: 40, maxTargets: 20 }, range: 40, castMs: 3000, cooldownMs: 22_000, interruptible: true,
    effects: [{ t: 'damage', base: 14, coeff: 1.3, life: 0.30 }, { t: 'aura', aura: 'wreck_to_the_rail', on: 'target' }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 40, weight: 6, belowHp: 0.92 } },
  // ── The Press Gang: one hooks, one gags, one ties ──
  line(15, 2.6, 0.24, { id: 'e_gang_hook', name: 'You Will Do', like: 'e_quill_cut', school: 'physical', range: 15, castMs: 1500, cooldownMs: 8000, effects: [{ t: 'damage', base: 9, coeff: 0.9, life: 0.22 }, { t: 'aura', aura: 'wreck_hooked', on: 'target' }], fx: { cast: 'throw', tier: 'large' }, ai: { minRange: 0, maxRange: 14, weight: 5 } }),
  cone(6.5, TAU * 0.3, { id: 'e_gang_cudgel', name: 'Volunteered', like: 'e_crozier', school: 'physical', range: 5.6, castMs: 1500, cooldownMs: 8500, effects: [{ t: 'damage', base: 16, coeff: 1.5, life: 0.35 }], fx: { cast: 'swing', tier: 'large' }, ai: { minRange: 0, maxRange: 5.4, weight: 4 } }),
  { ...base, id: 'e_gang_gag', name: 'Not Another Word', like: 'e_last_rites', school: 'shadow', target: 'enemy', area: single, range: 40, castMs: 2800, cooldownMs: 17_000, projectileSpeed: 24, interruptible: true,
    effects: [{ t: 'damage', base: 18, coeff: 1.7, life: 0.28 }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 40, weight: 6 } },
  under(2.9, { id: 'e_gang_tie', name: 'Hands Behind You', like: 'e_corked', school: 'physical', range: 24, castMs: 1500, cooldownMs: 9000, effects: [{ t: 'damage', base: 11, coeff: 1.1, life: 0.36 }, { t: 'aura', aura: 'netted', on: 'target' }], fx: { cast: 'throw', tier: 'large' }, ai: { minRange: 0, maxRange: 24, weight: 5 } }),
  // Where he drags whom he has hooked. Broken, or paid for with blows, he lets go.
  { ...base, id: 'e_gang_turn', name: 'Round We Go', like: 'e_last_rites', school: 'physical', target: 'none', area: single, range: 40, castMs: 3200, cooldownMs: 0, interruptible: true,
    effects: [{ t: 'damage', base: 15, coeff: 1.4, life: 0.4 }], fx: { cast: 'swing', tier: 'large' }, ai: NEVER },
  under(3.4, { id: 'e_gang_net', name: 'A Net of Barrels', like: 'e_corked', school: 'physical', range: 0, castMs: 2100, cooldownMs: 0, effects: [{ t: 'damage', base: 16, coeff: 1.5, life: 0.48 }], fx: { cast: 'slam', tier: 'large' }, ai: NEVER }),
  // ── The Bower ──
  line(14, 4, 0.36, { id: 'e_bower_way', name: 'Under Way', like: 'e_last_orders', school: 'physical', range: 16, castMs: 1650, cooldownMs: 10_500, effects: [{ t: 'dash', dir: 'forward', distance: 13, seconds: 0.55, hop: 0 }, { t: 'damage', base: 18, coeff: 1.6, life: 0.50 }], fx: { cast: 'slam', tier: 'large' }, ai: { minRange: 0, maxRange: 15, weight: 5 } }),
  cone(7, TAU * 0.26, { id: 'e_bower_claw', name: 'Wharf Timber', like: 'e_crozier', school: 'physical', range: 6.6, castMs: 1500, cooldownMs: 8500, effects: [{ t: 'damage', base: 16, coeff: 1.5, life: 0.33 }], fx: { cast: 'swing', tier: 'large' }, ai: { minRange: 0, maxRange: 6.2, weight: 4 } }),
  /** Only the bubbles show where she comes up. */
  under(4.2, { id: 'e_bower_up', name: 'Bubbles', like: 'e_drag_under', school: 'frost', range: 0, castMs: 2000, cooldownMs: 0, effects: [{ t: 'damage', base: 16, coeff: 1.5, life: 0.38 }], fx: { cast: 'slam', tier: 'large' }, ai: NEVER }),
  // ── The Purser ──
  under(2.6, { id: 'e_purse', name: 'Paid in Full', like: 'e_ink_rain', school: 'physical', range: 30, castMs: 1600, cooldownMs: 9000, effects: [{ t: 'damage', base: 10, coeff: 1.1, life: 0.36 }], fx: { cast: 'throw', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 5 } }, { count: 5, staggerMs: 240 }),
  line(18, 2.2, 0.16, { id: 'e_purser_shot', name: 'Deduction', like: 'e_quill_cut', school: 'physical', range: 18, castMs: 1450, cooldownMs: 7500, effects: [{ t: 'damage', base: 14, coeff: 1.4, life: 0.40 }], fx: { cast: 'throw', tier: 'large' }, ai: { minRange: 0, maxRange: 17, weight: 4 } }),
  about({ k: 'circle', r: 5 }, { id: 'e_purser_box', name: 'Away From the Box', like: 'e_stave_in', school: 'physical', range: 5, castMs: 1500, cooldownMs: 11_000, effects: [{ t: 'damage', base: 16, coeff: 1.5, life: 0.44 }], fx: { cast: 'slam', tier: 'large' }, ai: { minRange: 0, maxRange: 4.6, weight: 5 } }),
  /** Whoever stands at the box has paid. */
  about({ k: 'ring', inner: 5, r: 17 }, { id: 'e_purser_fine', name: 'The Fine', like: 'e_warden_ring', school: 'physical', range: 0, castMs: 3000, cooldownMs: 0, effects: [{ t: 'damage', base: 18, coeff: 1.7, life: 0.46 }], fx: { cast: 'slam', tier: 'large' }, ai: NEVER }),
  // ── Captain Thrice ──
  line(13, 2.8, 0.26, { id: 'e_thrice_rush', name: 'First Ship', like: 'e_answer_bell', school: 'physical', range: 15, castMs: 1550, cooldownMs: 8000, effects: [{ t: 'dash', dir: 'forward', distance: 12, seconds: 0.42, hop: 0 }, { t: 'damage', base: 15, coeff: 1.4, life: 0.49 }], fx: { cast: 'dash', tier: 'large' }, ai: { minRange: 0, maxRange: 14, weight: 5 } }),
  cone(7, TAU * 0.32, { id: 'e_thrice_sabre', name: 'As She Settles', like: 'e_crozier', school: 'physical', range: 6, castMs: 1500, cooldownMs: 8500, effects: [{ t: 'damage', base: 16, coeff: 1.5, life: 0.5 }], fx: { cast: 'swing', tier: 'large' }, ai: { minRange: 0, maxRange: 5.6, weight: 4 } }),
  under(3, { id: 'e_thrice_puddle', name: 'It Follows Her', like: 'e_drag_under', school: 'frost', range: 30, castMs: 1700, cooldownMs: 10_500, effects: [{ t: 'damage', base: 11, coeff: 1.1, life: 0.57 }, { t: 'aura', aura: 'dragged', on: 'target' }], fx: { cast: 'throw', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 5 } }, { count: 4, staggerMs: 300 }),
  /** The sea wants her back on her feet. Somebody has to say no. */
  { ...base, id: 'e_thrice_again', name: 'The Sea Hands Her Back', like: 'e_good_year', school: 'frost', target: 'none', area: single, range: 40, castMs: 2900, cooldownMs: 20_000, interruptible: true,
    effects: [{ t: 'aura', aura: 'wreck_handed_back', on: 'self' }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 40, weight: 8 } },
  { ...base, id: 'e_thrice_tide', name: 'The Third Time', like: 'e_undertow', school: 'frost', target: 'none', area: single, range: 0, castMs: 3700, cooldownMs: 0,
    effects: [{ t: 'damage', base: 24, coeff: 2.2, life: 0.46 }, { t: 'aura', aura: 'dragged', on: 'target' }], fx: { cast: 'nova', tier: 'large' }, ai: NEVER },
];

export const WRECK_AURAS: readonly AuraDef[] = [
  { id: 'wreck_fast', name: 'Made Fast', desc: 'There is a line on you. Movement slowed by 40%.', school: 'physical', harmful: true, durationMs: 2500, maxStacks: 1, speedMult: 0.6 },
  { id: 'wreck_tarred', name: 'Tarred', desc: 'Movement slowed by 35%.', school: 'nature', harmful: true, durationMs: 3500, maxStacks: 1, speedMult: 0.65 },
  { id: 'wreck_to_the_rail', name: 'Over the Rail', desc: 'It is quite a nice tune. Movement slowed by 50%.', school: 'arcane', harmful: true, durationMs: 4000, maxStacks: 1, speedMult: 0.5 },
  { id: 'wreck_hooked', name: 'On the Hook', desc: 'He has you. Break his grip, or hit him until he lets go.', school: 'physical', harmful: true, durationMs: 5000, maxStacks: 1, speedMult: 0.6 },
  { id: 'wreck_gang_bars', name: 'Behind the Bars', desc: 'Damage taken reduced by 85% while somebody else does the work.', school: 'physical', harmful: false, durationMs: 0, maxStacks: 1, damageTakenMult: 0.15 },
  { id: 'wreck_hull', name: 'Somebody\'s Hull', desc: 'Good oak. Damage taken reduced by 20%. A dock gate would open it.', school: 'physical', harmful: false, durationMs: 0, maxStacks: 1, damageTakenMult: 0.8 },
  { id: 'wreck_stove_in', name: 'Stove In', desc: 'The gate won. Stunned, and damage taken increased by 70%.', school: 'physical', harmful: true, durationMs: 6000, maxStacks: 1, damageTakenMult: 1.7, stun: true },
  { id: 'wreck_under_water', name: 'Under Water', desc: 'Damage taken reduced by 85%. Watch the bubbles.', school: 'frost', harmful: false, durationMs: 0, maxStacks: 1, damageTakenMult: 0.15 },
  { id: 'wreck_shutters', name: 'Closed', desc: 'The shutters are down. Damage taken reduced by 80% until the clerks have been seen to.', school: 'physical', harmful: false, durationMs: 0, maxStacks: 1, damageTakenMult: 0.2 },
  { id: 'wreck_gone_down', name: 'Gone Down', desc: 'Not for good. Damage taken reduced by 90%.', school: 'frost', harmful: false, durationMs: 0, maxStacks: 1, damageTakenMult: 0.1 },
  { id: 'wreck_handed_back', name: 'Handed Back', desc: 'The sea does not want her either.', school: 'frost', harmful: false, durationMs: 6000, maxStacks: 1, tick: { everyMs: 1000, kind: 'heal', base: 26, coeff: 1.1 } },
  { id: 'wreck_mallets', name: 'Forty Mallets', desc: 'Somebody is behind you, for once. Damage dealt increased by 6%.', school: 'holy', harmful: false, durationMs: 900_000, maxStacks: 1, damageDoneMult: 1.06 },
  { id: 'wreck_cork_jacket', name: 'Cork Jacket', desc: 'Handed up through a hatch by somebody who is supposed to be hammering. It takes a blow for you.', school: 'holy', harmful: false, durationMs: 20_000, maxStacks: 1, absorb: { base: 0, coeff: 0, hp: 0.1 } },
];

const stay = { leashRadius: 46, respawnMs: 0, chaseSpeed: 7.2 } as const;
const TAR = '#2c2a30', NAVY = '#2f4668', BONE = '#cfc4a8', PALE = '#b8c4cc', PAINT = '#c04a3a', RUST = '#8a5038';

export const WRECK_ENEMIES: Readonly<Record<WreckEnemyId, EnemyDef>> = {
  wreck_hand: { ...stay, id: 'wreck_hand', name: 'Breaker', body: 'pirate_cutlass', tint: [RUST, 0.35], rank: 'normal', level: 18, hp: 1070, hpPerLevel: 61, power: 51, powerPerLevel: 2.4, armor: 80, speed: 3.6, radius: 0.6, scale: 1,
    aggroRadius: 8, assistRadius: 5, preferredRange: 2.2, auto: { range: 2.9, intervalMs: 1950, base: 3, coeff: 0.44, school: 'physical', impactDelayMs: 270 }, abilities: ['e_wreck_mallet'], abilityGapMs: [500, 1100], xp: 112, loot: 'dungeon_trash', spoils: 'none' },
  wreck_hauler: { ...stay, id: 'wreck_hauler', name: 'Hauler', body: 'cutthroat', tint: [BONE, 0.35], rank: 'normal', level: 18, hp: 1000, hpPerLevel: 56, power: 49, powerPerLevel: 2.4, armor: 66, speed: 3.8, radius: 0.55, scale: 1.05,
    aggroRadius: 9, assistRadius: 5, preferredRange: 6, auto: { range: 2.9, intervalMs: 2000, base: 2, coeff: 0.4, school: 'physical', impactDelayMs: 260 }, abilities: ['e_wreck_line'], abilityGapMs: [500, 1100], xp: 112, loot: 'dungeon_trash', spoils: 'none' },
  wreck_lampman: { ...stay, id: 'wreck_lampman', name: 'False Lampman', body: 'pirate_cutlass', tint: [NAVY, 0.5], rank: 'normal', level: 18, hp: 900, hpPerLevel: 51, power: 48, powerPerLevel: 2.4, armor: 48, speed: 3.7, radius: 0.55, scale: 0.96,
    aggroRadius: 10, assistRadius: 6, preferredRange: 12, auto: { range: 2.8, intervalMs: 2200, base: 1, coeff: 0.32, school: 'fire', impactDelayMs: 260 }, abilities: ['e_wreck_false_light', 'e_wreck_oil'], abilityGapMs: [500, 1100], xp: 116, loot: 'dungeon_trash', spoils: 'none' },
  wreck_gunner: { ...stay, id: 'wreck_gunner', name: 'Swivel Gunner', body: 'pirate_gunner', rank: 'normal', level: 19, hp: 950, hpPerLevel: 51, power: 51, powerPerLevel: 2.4, armor: 56, speed: 3.6, radius: 0.55, scale: 1,
    aggroRadius: 10, assistRadius: 6, preferredRange: 13, auto: { range: 2.8, intervalMs: 2200, base: 1, coeff: 0.32, school: 'physical', impactDelayMs: 260 }, abilities: ['e_wreck_shot'], abilityGapMs: [500, 1100], xp: 118, loot: 'dungeon_trash', spoils: 'none' },
  wreck_monkey: { ...stay, id: 'wreck_monkey', name: 'Powder Monkey', body: 'cutthroat', tint: [TAR, 0.5], rank: 'normal', level: 18, hp: 510, hpPerLevel: 29, power: 34, powerPerLevel: 1.8, armor: 44, speed: 4.6, radius: 0.45, scale: 0.8,
    aggroRadius: 8, assistRadius: 6, preferredRange: 1.9, auto: { range: 2.5, intervalMs: 1700, base: 2, coeff: 0.42, school: 'physical', impactDelayMs: 220 }, abilities: ['e_wreck_keg'], abilityGapMs: [1000, 2000], xp: 46, loot: 'scant', spoils: 'none' },
  wreck_tar: { ...stay, id: 'wreck_tar', name: 'Tar That Got Away', body: 'ooze', tint: [TAR, 0.7], rank: 'normal', level: 19, hp: 1170, hpPerLevel: 63, power: 51, powerPerLevel: 2.4, armor: 60, speed: 3.2, radius: 0.75, scale: 1,
    aggroRadius: 8, assistRadius: 5, preferredRange: 2.4, auto: { range: 3, intervalMs: 2100, base: 3, coeff: 0.42, school: 'nature', impactDelayMs: 300 }, abilities: ['e_wreck_pitch'], abilityGapMs: [500, 1100], xp: 116, loot: 'dungeon_trash', spoils: 'none' },
  wreck_crabling: { ...stay, id: 'wreck_crabling', name: 'Bilge Crab', body: 'crab_giant', tint: [RUST, 0.3], rank: 'normal', level: 18, hp: 460, hpPerLevel: 27, power: 32, powerPerLevel: 1.7, armor: 90, speed: 4, radius: 0.45, scale: 0.36,
    aggroRadius: 7, assistRadius: 6, preferredRange: 1.9, auto: { range: 2.4, intervalMs: 1700, base: 2, coeff: 0.46, school: 'physical', impactDelayMs: 220 }, abilities: [], abilityGapMs: [1500, 2500], xp: 40, loot: 'scant', spoils: 'none' },
  wreck_bosun: { ...stay, id: 'wreck_bosun', name: 'Bosun Below', body: 'pirate_captain', tint: [BONE, 0.3], rank: 'elite', level: 19, hp: 2740, hpPerLevel: 149, power: 57, powerPerLevel: 2.8, armor: 96, speed: 3.6, radius: 0.8, scale: 1.02,
    aggroRadius: 8, assistRadius: 5, preferredRange: 2.8, auto: { range: 3.7, intervalMs: 2400, base: 5, coeff: 0.6, school: 'physical', impactDelayMs: 360 }, abilities: ['e_wreck_stamp', 'e_wreck_rope_end'], abilityGapMs: [900, 1700], xp: 340, loot: 'dungeon_trash', spoils: 'none' },

  figurehead: { ...stay, id: 'figurehead', name: 'The Figurehead', title: 'Off the Constant Heart', body: 'treant', tint: [PAINT, 0.4], rank: 'champion', level: 18, hp: 5000, hpPerLevel: 330, power: 27, powerPerLevel: 2.6, armor: 90, speed: 3.6, radius: 1.1, scale: 0.9,
    aggroRadius: 8, assistRadius: 0, preferredRange: 3.2, auto: { range: 4.3, intervalMs: 2300, base: 5, coeff: 0.46, school: 'physical', impactDelayMs: 340 }, abilities: ['e_lady_bough', 'e_lady_splinters', 'e_lady_song'], abilityGapMs: [1300, 2300], stunImmune: true, xp: 1100, loot: 'none', spoils: 'chief' },
  press_gang: { ...stay, id: 'press_gang', name: 'Mr Hook', title: 'Of the Press Gang', body: 'pirate_cutlass', tint: [NAVY, 0.4], rank: 'champion', level: 19, hp: 4500, hpPerLevel: 300, power: 23, powerPerLevel: 2.6, armor: 86, speed: 4, radius: 0.75, scale: 1.3,
    aggroRadius: 8, assistRadius: 0, preferredRange: 3, auto: { range: 3.9, intervalMs: 2200, base: 5, coeff: 0.46, school: 'physical', impactDelayMs: 300 }, abilities: ['e_gang_hook', 'e_gang_cudgel'], abilityGapMs: [1300, 2300], stunImmune: true, xp: 1160, loot: 'none', spoils: 'chief' },
  gang_gag: { ...stay, id: 'gang_gag', name: 'Mr Gag', title: 'Of the Press Gang', body: 'pirate_cutlass', tint: [TAR, 0.45], rank: 'elite', level: 19, hp: 950, hpPerLevel: 64, power: 26, powerPerLevel: 2.4, armor: 76, speed: 3.8, radius: 0.7, scale: 1.2,
    aggroRadius: 24, assistRadius: 0, preferredRange: 3, auto: { range: 3.7, intervalMs: 2200, base: 3, coeff: 0.42, school: 'physical', impactDelayMs: 300 }, abilities: ['e_gang_gag', 'e_gang_cudgel'], abilityGapMs: [1700, 2900], stunImmune: true, xp: 80, loot: 'none', spoils: 'none' },
  gang_tie: { ...stay, id: 'gang_tie', name: 'Mr Tye', title: 'Of the Press Gang', body: 'pirate_cutlass', tint: [BONE, 0.45], rank: 'elite', level: 19, hp: 950, hpPerLevel: 64, power: 26, powerPerLevel: 2.4, armor: 76, speed: 3.8, radius: 0.7, scale: 1.25,
    aggroRadius: 24, assistRadius: 0, preferredRange: 3, auto: { range: 3.7, intervalMs: 2200, base: 3, coeff: 0.42, school: 'physical', impactDelayMs: 300 }, abilities: ['e_gang_tie', 'e_gang_cudgel'], abilityGapMs: [1700, 2900], stunImmune: true, xp: 80, loot: 'none', spoils: 'none' },
  bower: { ...stay, id: 'bower', name: 'The Bower', title: 'Let Go, and Came Back', body: 'boat_crab', rank: 'champion', level: 19, hp: 4600, hpPerLevel: 310, power: 28, powerPerLevel: 2.6, armor: 76, speed: 3.8, radius: 1.5, scale: 1.8,
    aggroRadius: 9, assistRadius: 0, preferredRange: 3.8, auto: { range: 4.9, intervalMs: 2400, base: 5, coeff: 0.46, school: 'physical', impactDelayMs: 380 }, abilities: ['e_bower_way', 'e_bower_claw'], abilityGapMs: [1300, 2300], stunImmune: true, xp: 1240, loot: 'none', spoils: 'chief' },
  purser: { ...stay, id: 'purser', name: 'The Purser', title: 'Everybody Gets What They Are Owed', body: 'pirate_gunner', tint: ['#c9a45c', 0.35], rank: 'champion', level: 19, hp: 4800, hpPerLevel: 320, power: 27, powerPerLevel: 2.6, armor: 70, speed: 3.6, radius: 0.75, scale: 1.25,
    aggroRadius: 8, assistRadius: 0, preferredRange: 8, auto: { range: 3.8, intervalMs: 2200, base: 4, coeff: 0.44, school: 'physical', impactDelayMs: 300 }, abilities: ['e_purse', 'e_purser_shot', 'e_purser_box'], abilityGapMs: [1300, 2300], stunImmune: true, xp: 1240, loot: 'none', spoils: 'chief' },
  purser_mate: { ...stay, id: 'purser_mate', name: 'Clerk of the Fines', body: 'pirate_gunner', tint: [PALE, 0.45], rank: 'normal', level: 19, hp: 520, hpPerLevel: 30, power: 26, powerPerLevel: 1.9, armor: 46, speed: 3.8, radius: 0.5, scale: 0.92,
    aggroRadius: 24, assistRadius: 0, preferredRange: 2.4, auto: { range: 2.9, intervalMs: 2100, base: 2, coeff: 0.36, school: 'physical', impactDelayMs: 260 }, abilities: ['e_wreck_mallet'], abilityGapMs: [1800, 3000], xp: 30, loot: 'none', spoils: 'none' },
  captain_thrice: { ...stay, id: 'captain_thrice', name: 'Captain Thrice', title: 'Went Down Three Times', body: 'pirate_captain', rank: 'boss', level: 20, hp: 5600, hpPerLevel: 330, power: 28, powerPerLevel: 2.7, armor: 90, speed: 4, radius: 0.8, scale: 1.15,
    aggroRadius: 9, assistRadius: 0, preferredRange: 3.2, auto: { range: 4.3, intervalMs: 2300, base: 5, coeff: 0.48, school: 'physical', impactDelayMs: 340 }, abilities: ['e_thrice_rush', 'e_thrice_sabre'], abilityGapMs: [1300, 2300], stunImmune: true, xp: 2000, loot: 'none', spoils: 'chief' },
};
