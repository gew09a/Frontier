import type { EnemyDef } from './enemies.ts';
import type { EnemyAbilityDef } from './types.ts';
import { VALE_RARES, VALE_RARE_ABILITIES, type ValeRareId } from './valeRares.ts';

/**
 * What lives in Briarvale. The same rules as everywhere, gentler numbers: a first enemy teaches one
 * thing. Boars charge, wolves come in packs, tossers must be dodged, callers interrupted; the bosses
 * ask for all of it at once.
 */
export type ValeEnemyId =
  | 'straw_man' | 'heath_fire' | 'boar' | 'orchard_goat' | 'old_sow' | 'wolf' | 'greymaw' | 'bear'
  | 'bogling' | 'bogling_caller' | 'mudwallow'
  | 'burrowkin' | 'fusetosser' | 'tallowick'
  | 'spinner' | 'spiderling' | 'silkmother'
  | 'cutthroat' | 'poacher' | 'rusk'
  | 'skeleton' | 'wight' | 'barrow_guard' | 'hollow_king'
  // Their cousins further off, and those who are paid to be here.
  | ValeRareId | 'late_walker' | 'scarecrow'
  | 'road_wolf' | 'nailed_captain' | 'levyman' | 'levy_bow' | 'grole' | 'dole';

const base = { desc: '', gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false } as const;
const single = { k: 'single' } as const;

export const VALE_ENEMY_ABILITIES: readonly EnemyAbilityDef[] = [
  ...VALE_RARE_ABILITIES,
  { ...base, id: 'e_cold_hand', like: 'e_dirty_cut', name: 'Cold Hand', school: 'shadow', target: 'enemy', area: single, range: 3.4, castMs: 0, cooldownMs: 10_000, impactDelayMs: 240,
    effects: [{ t: 'damage', base: 2, coeff: 0.6 }, { t: 'aura', aura: 'hamstrung', on: 'target' }], fx: { cast: 'swing', tier: 'small' }, ai: { minRange: 0, maxRange: 3.2, weight: 2 } },
  // ── Beasts ──
  { ...base, id: 'e_boar_charge', name: 'Charge', school: 'physical', target: 'enemy', area: single, range: 12, castMs: 750, cooldownMs: 11_000, impactDelayMs: 300,
    effects: [{ t: 'dash', dir: 'forward', distance: 9, seconds: 0.4, hop: 0 }, { t: 'damage', base: 4, coeff: 0.8 }], fx: { cast: 'dash', tier: 'small' }, ai: { minRange: 4.5, maxRange: 12, weight: 4 } },
  { ...base, id: 'e_hamstring', name: 'Hamstring', school: 'physical', target: 'enemy', area: single, range: 3.4, castMs: 0, cooldownMs: 12_000, impactDelayMs: 220,
    effects: [{ t: 'damage', base: 2, coeff: 0.6 }, { t: 'aura', aura: 'hamstrung', on: 'target' }], fx: { cast: 'swing', tier: 'small' }, ai: { minRange: 0, maxRange: 3, weight: 2 } },
  { ...base, id: 'e_pounce', name: 'Pounce', school: 'physical', target: 'enemy', area: { k: 'aroundTarget', r: 2.8, maxTargets: 20 }, range: 16, castMs: 1100, cooldownMs: 12_000,
    effects: [{ t: 'dash', dir: 'forward', distance: 8, seconds: 0.35, hop: 3.4 }, { t: 'damage', base: 8, coeff: 1.4 }], fx: { cast: 'dash', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.8 }, at: 'target' }, ai: { minRange: 4, maxRange: 16, weight: 4 } },
  { ...base, id: 'e_call_pack', name: 'Howl', school: 'physical', target: 'none', area: single, range: 30, castMs: 1300, cooldownMs: 60_000,
    effects: [{ t: 'summon', enemy: 'wolf', count: 2 }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp: 0.55, oncePerFight: true } },
  { ...base, id: 'e_maul_swipe', name: 'Great Swipe', school: 'physical', target: 'none', area: { k: 'frontCone', r: 5.6, angle: Math.PI * 0.7, maxTargets: 20 }, range: 5, castMs: 1400, cooldownMs: 8500,
    effects: [{ t: 'damage', base: 11, coeff: 1.7 }], fx: { cast: 'swing', tier: 'medium' }, telegraph: { shape: { k: 'cone', r: 5.6, angle: Math.PI * 0.7 }, at: 'self' }, ai: { minRange: 0, maxRange: 4.6, weight: 4 } },
  // ── Boglings ──
  { ...base, id: 'e_bog_leap', name: 'Bog Leap', school: 'physical', target: 'enemy', area: single, range: 13, castMs: 0, cooldownMs: 10_000, impactDelayMs: 380,
    effects: [{ t: 'dash', dir: 'forward', distance: 8, seconds: 0.36, hop: 4 }, { t: 'damage', base: 4, coeff: 0.7 }], fx: { cast: 'dash', tier: 'small' }, ai: { minRange: 4.5, maxRange: 13, weight: 4 } },
  { ...base, id: 'e_brine_bolt', name: 'Brine Bolt', school: 'frost', target: 'enemy', area: single, range: 19, castMs: 2000, cooldownMs: 0, projectileSpeed: 18, interruptible: true,
    effects: [{ t: 'damage', base: 6, coeff: 1.15 }, { t: 'aura', aura: 'soaked', on: 'target' }], fx: { cast: 'channel', tier: 'medium' }, ai: { minRange: 0, maxRange: 19, weight: 4 } },
  { ...base, id: 'e_geyser', name: 'Geyser', school: 'frost', target: 'enemy', area: { k: 'aroundTarget', r: 2.8, maxTargets: 20 }, range: 20, castMs: 1500, cooldownMs: 12_000,
    effects: [{ t: 'damage', base: 9, coeff: 1.5 }], fx: { cast: 'shout', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.8 }, at: 'target' }, ai: { minRange: 0, maxRange: 20, weight: 3 } },
  { ...base, id: 'e_mudwave', name: 'Mudwave', school: 'nature', target: 'none', area: { k: 'frontCone', r: 8.5, angle: Math.PI * 0.45, maxTargets: 20 }, range: 8, castMs: 1600, cooldownMs: 9000,
    effects: [{ t: 'damage', base: 12, coeff: 1.6 }, { t: 'aura', aura: 'soaked', on: 'target' }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 8.5, angle: Math.PI * 0.45 }, at: 'self' }, ai: { minRange: 0, maxRange: 8, weight: 4 } },
  // ── Burrowkin ──
  { ...base, id: 'e_candle_flick', name: 'Hot Wax', school: 'fire', target: 'enemy', area: single, range: 4, castMs: 0, cooldownMs: 11_000, impactDelayMs: 240,
    effects: [{ t: 'damage', base: 2, coeff: 0.4 }, { t: 'aura', aura: 'hot_wax', on: 'target' }], fx: { cast: 'throw', tier: 'small' }, ai: { minRange: 0, maxRange: 3.6, weight: 2 } },
  { ...base, id: 'e_rock_toss', name: 'Rock Toss', school: 'physical', target: 'enemy', area: single, range: 18, castMs: 900, cooldownMs: 1400, projectileSpeed: 20,
    effects: [{ t: 'damage', base: 4, coeff: 0.7 }], fx: { cast: 'throw', tier: 'small' }, ai: { minRange: 3, maxRange: 18, weight: 2 } },
  { ...base, id: 'e_toss_keg', name: 'Lit Keg', school: 'fire', target: 'enemy', area: { k: 'aroundTarget', r: 3, maxTargets: 20 }, range: 20, castMs: 1700, cooldownMs: 8500,
    effects: [{ t: 'damage', base: 11, coeff: 1.7 }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 3 }, at: 'target' }, ai: { minRange: 4, maxRange: 20, weight: 5 } },
  { ...base, id: 'e_keg_rain', name: 'Everything Must Go', school: 'fire', target: 'none', area: { k: 'aroundTarget', r: 3, maxTargets: 20 }, range: 24, castMs: 1800, cooldownMs: 13_000,
    effects: [{ t: 'damage', base: 12, coeff: 1.6 }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 3 }, at: 'scatter', count: 4, staggerMs: 280 }, ai: { minRange: 0, maxRange: 24, weight: 4 } },
  // ── Spiders ──
  { ...base, id: 'e_venom_bite', name: 'Venom Bite', school: 'nature', target: 'enemy', area: single, range: 3.4, castMs: 0, cooldownMs: 9000, impactDelayMs: 220,
    effects: [{ t: 'damage', base: 3, coeff: 0.5 }, { t: 'aura', aura: 'spider_venom', on: 'target' }], fx: { cast: 'swing', tier: 'small' }, ai: { minRange: 0, maxRange: 3.2, weight: 3 } },
  { ...base, id: 'e_web_shot', name: 'Web Shot', school: 'nature', target: 'enemy', area: single, range: 17, castMs: 1500, cooldownMs: 12_000, projectileSpeed: 22, interruptible: true,
    effects: [{ t: 'damage', base: 2, coeff: 0.4 }, { t: 'aura', aura: 'webbed', on: 'target' }], fx: { cast: 'channel', tier: 'small' }, ai: { minRange: 4, maxRange: 17, weight: 4 } },
  { ...base, id: 'e_venom_spray', name: 'Venom Spray', school: 'nature', target: 'none', area: { k: 'frontCone', r: 9, angle: Math.PI * 0.5, maxTargets: 20 }, range: 8, castMs: 1500, cooldownMs: 9000,
    effects: [{ t: 'damage', base: 12, coeff: 1.5 }, { t: 'aura', aura: 'spider_venom', on: 'target' }], fx: { cast: 'shout', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 9, angle: Math.PI * 0.5 }, at: 'self' }, ai: { minRange: 0, maxRange: 8, weight: 4 } },
  { ...base, id: 'e_call_brood', name: 'Hatching', school: 'nature', target: 'none', area: single, range: 30, castMs: 1300, cooldownMs: 60_000,
    effects: [{ t: 'summon', enemy: 'spiderling', count: 3 }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp: 0.6, oncePerFight: true } },
  // ── Bandits ──
  { ...base, id: 'e_dirty_cut', name: 'Dirty Cut', school: 'physical', target: 'enemy', area: single, range: 3.4, castMs: 0, cooldownMs: 9000, impactDelayMs: 200,
    effects: [{ t: 'damage', base: 3, coeff: 0.6 }, { t: 'aura', aura: 'bleeding', on: 'target' }], fx: { cast: 'swing', tier: 'small' }, ai: { minRange: 0, maxRange: 3.2, weight: 3 } },
  { ...base, id: 'e_loose', name: 'Loose', school: 'physical', target: 'enemy', area: single, range: 22, castMs: 1300, cooldownMs: 500, projectileSpeed: 40,
    effects: [{ t: 'damage', base: 5, coeff: 0.85 }], fx: { cast: 'shoot', tier: 'small' }, ai: { minRange: 0, maxRange: 22, weight: 2 } },
  { ...base, id: 'e_piercing_shot', name: 'Piercing Shot', school: 'physical', target: 'none', area: { k: 'frontCone', r: 20, angle: 0.2, maxTargets: 20 }, range: 20, castMs: 1700, cooldownMs: 10_000,
    effects: [{ t: 'damage', base: 13, coeff: 1.7 }], fx: { cast: 'shoot', tier: 'large' }, telegraph: { shape: { k: 'line', len: 20, width: 2.2 }, at: 'self' }, ai: { minRange: 0, maxRange: 19, weight: 5 } },
  { ...base, id: 'e_sabre_rush', name: 'Sabre Rush', school: 'physical', target: 'none', area: { k: 'frontCone', r: 13, angle: 0.4, maxTargets: 20 }, range: 13, castMs: 1300, cooldownMs: 11_000,
    effects: [{ t: 'dash', dir: 'forward', distance: 11, seconds: 0.35, hop: 0 }, { t: 'damage', base: 13, coeff: 1.6 }], fx: { cast: 'dash', tier: 'large' }, telegraph: { shape: { k: 'line', len: 13, width: 3 }, at: 'self' }, ai: { minRange: 3, maxRange: 13, weight: 5 } },
  { ...base, id: 'e_call_sashes', name: 'To Me!', school: 'physical', target: 'none', area: single, range: 30, castMs: 1200, cooldownMs: 60_000,
    effects: [{ t: 'summon', enemy: 'cutthroat', count: 1 }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp: 0.5, oncePerFight: true } },
  // ── The Host ──
  { ...base, id: 'e_call_levy', name: 'Fall In', school: 'physical', target: 'none', area: single, range: 30, castMs: 1200, cooldownMs: 60_000,
    effects: [{ t: 'summon', enemy: 'levyman', count: 1 }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp: 0.5, oncePerFight: true } },
  { ...base, id: 'e_exact_change', name: 'Exact Change', school: 'physical', target: 'none', area: { k: 'aroundTarget', r: 2.6, maxTargets: 20 }, range: 22, castMs: 1600, cooldownMs: 12_000,
    effects: [{ t: 'damage', base: 11, coeff: 1.5 }], fx: { cast: 'throw', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.6 }, at: 'scatter', count: 3, staggerMs: 320 }, ai: { minRange: 0, maxRange: 22, weight: 4 } },
  // ── The dead ──
  { ...base, id: 'e_bone_cleave', name: 'Bone Cleave', school: 'physical', target: 'none', area: { k: 'frontCone', r: 4.8, angle: Math.PI * 0.55, maxTargets: 20 }, range: 4.4, castMs: 1200, cooldownMs: 9000,
    effects: [{ t: 'damage', base: 8, coeff: 1.4 }], fx: { cast: 'swing', tier: 'medium' }, telegraph: { shape: { k: 'cone', r: 4.8, angle: Math.PI * 0.55 }, at: 'self' }, ai: { minRange: 0, maxRange: 4, weight: 3 } },
  { ...base, id: 'e_grave_bolt', name: 'Grave Bolt', school: 'shadow', target: 'enemy', area: single, range: 20, castMs: 2100, cooldownMs: 0, projectileSpeed: 18, interruptible: true,
    effects: [{ t: 'damage', base: 8, coeff: 1.2 }], fx: { cast: 'channel', tier: 'medium' }, ai: { minRange: 0, maxRange: 20, weight: 4 } },
  { ...base, id: 'e_grave_grasp', name: 'Grasping Hands', school: 'shadow', target: 'enemy', area: { k: 'aroundTarget', r: 3.2, maxTargets: 20 }, range: 20, castMs: 1600, cooldownMs: 13_000,
    effects: [{ t: 'damage', base: 10, coeff: 1.4 }, { t: 'aura', aura: 'grasped', on: 'target' }], fx: { cast: 'shout', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 3.2 }, at: 'target' }, ai: { minRange: 0, maxRange: 20, weight: 3 } },
  { ...base, id: 'e_kings_ring', name: 'Crown of Thorns', school: 'shadow', target: 'none', area: { k: 'aroundSelf', r: 11, maxTargets: 20 }, range: 11, castMs: 2000, cooldownMs: 15_000,
    effects: [{ t: 'damage', base: 20, coeff: 1.9 }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'ring', inner: 4, r: 11 }, at: 'self' }, ai: { minRange: 0, maxRange: 11, weight: 4 } },
  { ...base, id: 'e_call_dead', name: 'Rise and Serve', school: 'shadow', target: 'none', area: single, range: 30, castMs: 1400, cooldownMs: 60_000,
    effects: [{ t: 'summon', enemy: 'skeleton', count: 2 }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp: 0.5, oncePerFight: true } },
];

const stay = { leashRadius: 32, respawnMs: 210_000 } as const;
const enemy = (d: EnemyDef): EnemyDef => d;

/** What a boar is in a fight. The goat shares it, to the last number. */
const BOAR_FIGHT: Pick<EnemyDef, 'hp' | 'hpPerLevel' | 'power' | 'powerPerLevel' | 'armor' | 'speed' | 'chaseSpeed' | 'aggroRadius' | 'assistRadius' | 'preferredRange' | 'auto' | 'abilities' | 'abilityGapMs' | 'xp'> = {
  hp: 107, hpPerLevel: 31, power: 8.4, powerPerLevel: 2.8, armor: 10, speed: 3.2, chaseSpeed: 7.1,
  aggroRadius: 5.5, assistRadius: 0, preferredRange: 2, auto: { range: 2.7, intervalMs: 2000, base: 2, coeff: 0.7, school: 'physical', impactDelayMs: 240 }, abilities: ['e_boar_charge'], abilityGapMs: [1500, 2600], xp: 26,
};

export const VALE_ENEMIES: Readonly<Record<ValeEnemyId, EnemyDef>> = {
  ...VALE_RARES,
  // On the roads after dark, and only then. It was late when they set out, and it has not got any earlier.
  late_walker: enemy({ ...stay, id: 'late_walker', name: 'Late Walker', rank: 'normal', level: 2, body: 'shade', tint: ['#9fb4c8', 0.35], hp: 138, hpPerLevel: 41, power: 12.4, powerPerLevel: 3.7, armor: 6, speed: 3.4, chaseSpeed: 7.2, radius: 0.5, scale: 1.1,
    aggroRadius: 7, assistRadius: 0, preferredRange: 2, auto: { range: 2.7, intervalMs: 1900, base: 2, coeff: 0.6, school: 'shadow', impactDelayMs: 250 }, abilities: ['e_cold_hand'], abilityGapMs: [1600, 3000], xp: 34, loot: 'common', spoils: 'undead' }),
  // Set up to scare the crows. The crows were the clever ones.
  scarecrow: enemy({ ...stay, id: 'scarecrow', name: 'Straw Guard', rank: 'normal', level: 2, body: 'hedge_strawman', hp: 134, hpPerLevel: 38, power: 11.4, powerPerLevel: 3.4, armor: 4, speed: 3.2, chaseSpeed: 7, radius: 0.5, scale: 1.05,
    aggroRadius: 4.5, assistRadius: 0, preferredRange: 2, auto: { range: 2.7, intervalMs: 2000, base: 2, coeff: 0.65, school: 'physical', impactDelayMs: 250 }, abilities: [], abilityGapMs: [1600, 3000], xp: 33, loot: 'common', spoils: 'undead' }),
  // Sparks from Bet Ashlock's stack (server world/vale/pieces/stack.ts): one blow of any kind, and it is out.
  heath_fire: enemy({ ...stay, id: 'heath_fire', name: 'Small Fire', rank: 'normal', level: 1, body: 'heath_fire', still: true, hp: 4, hpPerLevel: 0, power: 1, powerPerLevel: 0, armor: 0, speed: 0, chaseSpeed: 0, radius: 0.5, scale: 1,
    aggroRadius: 0, assistRadius: 0, preferredRange: 2, auto: { range: 0, intervalMs: 9_000_000, base: 0, coeff: 0, school: 'fire', impactDelayMs: 200 }, abilities: [], abilityGapMs: [9_000_000, 9_000_000], xp: 0, loot: 'none', spoils: 'none', respawnMs: 0 }),
  // Beside each trainer in Larkwell (vale/straw.ts): something that does not hit back.
  straw_man: enemy({ ...stay, id: 'straw_man', name: 'Straw Man', title: 'Does Not Hit Back', rank: 'normal', level: 1, body: 'practice_dummy', still: true, hp: 96, hpPerLevel: 0, power: 1, powerPerLevel: 0, armor: 0, speed: 0, chaseSpeed: 0, radius: 0.55, scale: 1,
    aggroRadius: 0, assistRadius: 0, preferredRange: 2, auto: { range: 0, intervalMs: 60_000, base: 0, coeff: 0, school: 'physical', impactDelayMs: 0 }, abilities: [], abilityGapMs: [60_000, 60_000], xp: 10, loot: 'none', spoils: 'none', respawnMs: 6000 }),
  boar: enemy({ ...stay, ...BOAR_FIGHT, id: 'boar', name: 'Briar Boar', rank: 'normal', level: 1, radius: 0.6, scale: 1.25, loot: 'scant', spoils: 'boar' }),
  // In the orchard, for the apples and the washing (vale/wild.ts). Whoever can fight a boar can fight this: it is the same fight, with horns.
  orchard_goat: enemy({ ...stay, ...BOAR_FIGHT, id: 'orchard_goat', name: 'Stray Goat', rank: 'normal', level: 1, body: 'ram', tint: ['#b9a68a', 0.4], radius: 0.55, scale: 0.8, loot: 'scant', spoils: 'goat' }),
  // Only when the hollow comes up the track (server world/vale/pieces/stampede.ts).
  old_sow: enemy({ ...stay, id: 'old_sow', name: 'Agnes', title: 'The Old Sow of Sowhollow', rank: 'normal', level: 2, body: 'boar', hp: 260, hpPerLevel: 60, power: 8.4, powerPerLevel: 2.6, armor: 14, speed: 3.6, chaseSpeed: 7.1, radius: 0.95, scale: 2,
    aggroRadius: 12, assistRadius: 0, preferredRange: 2.4, auto: { range: 3.3, intervalMs: 2200, base: 3, coeff: 0.7, school: 'physical', impactDelayMs: 280 }, abilities: ['e_boar_charge', 'e_maul_swipe'], abilityGapMs: [1800, 3000], xp: 70, loot: 'elite', spoils: 'boar' }),
  wolf: enemy({ ...stay, id: 'wolf', name: 'Southwood Wolf', rank: 'normal', level: 1, hp: 107, hpPerLevel: 33, power: 9.6, powerPerLevel: 3.4, armor: 6, speed: 5, chaseSpeed: 7.8, radius: 0.5, scale: 1.2,
    aggroRadius: 7.5, assistRadius: 8, preferredRange: 1.9, auto: { range: 2.6, intervalMs: 1500, base: 1.5, coeff: 0.6, school: 'physical', impactDelayMs: 200 }, abilities: ['e_hamstring'], abilityGapMs: [2000, 3500], xp: 28, loot: 'scant', spoils: 'wolf' }),
  greymaw: enemy({ ...stay, id: 'greymaw', name: 'Greymaw', title: 'Terror of the Southwood', rank: 'elite', level: 3, crowd: 1, leashRadius: 42, hp: 446, hpPerLevel: 94, power: 11.9, powerPerLevel: 3.4, armor: 14, speed: 5, chaseSpeed: 7.8, radius: 0.85, scale: 1.7,
    aggroRadius: 9, assistRadius: 6, preferredRange: 2.2, auto: { range: 3.2, intervalMs: 1700, base: 3, coeff: 0.7, school: 'physical', impactDelayMs: 240 }, abilities: ['e_pounce', 'e_maul_swipe', 'e_hamstring', 'e_call_pack'], abilityGapMs: [1600, 2800], xp: 130, loot: 'greymaw', spoils: 'wolf', respawnMs: 120_000 }),
  bear: enemy({ ...stay, id: 'bear', name: 'Old Oak Bear', rank: 'elite', level: 3, hp: 493, hpPerLevel: 119, power: 15.3, powerPerLevel: 4.2, armor: 22, speed: 3.4, chaseSpeed: 7.1, radius: 0.95, scale: 1.45,
    aggroRadius: 6, assistRadius: 0, preferredRange: 2.5, auto: { range: 3.3, intervalMs: 2300, base: 4, coeff: 0.75, school: 'physical', impactDelayMs: 320 }, abilities: ['e_maul_swipe'], abilityGapMs: [2200, 3600], xp: 95, loot: 'elite', spoils: 'bear', respawnMs: 240_000 }),
  bogling: enemy({ ...stay, id: 'bogling', name: 'Stillmere Bogling', rank: 'normal', level: 3, hp: 207, hpPerLevel: 46, power: 17.5, powerPerLevel: 3.9, armor: 12, speed: 4.2, chaseSpeed: 7.4, radius: 0.5, scale: 1.08,
    aggroRadius: 7, assistRadius: 7, preferredRange: 2, auto: { range: 2.7, intervalMs: 1700, base: 2, coeff: 0.62, school: 'physical', impactDelayMs: 230 }, abilities: ['e_bog_leap'], abilityGapMs: [1400, 2600], xp: 34, loot: 'common', spoils: 'bogling' }),
  bogling_caller: enemy({ ...stay, id: 'bogling_caller', name: 'Bogling Tidecaller', rank: 'normal', level: 3, hp: 196, hpPerLevel: 46, power: 17.1, powerPerLevel: 4.4, armor: 4, speed: 3.8, chaseSpeed: 7.2, radius: 0.5, scale: 1.14,
    aggroRadius: 9, assistRadius: 7, preferredRange: 12, auto: { range: 2.7, intervalMs: 2200, base: 1, coeff: 0.35, school: 'physical', impactDelayMs: 240 }, abilities: ['e_brine_bolt', 'e_geyser'], abilityGapMs: [600, 1300], xp: 40, loot: 'common', spoils: 'bogling' }),
  mudwallow: enemy({ ...stay, id: 'mudwallow', name: 'Old Mudwallow', title: 'Drinker of the Lake', rank: 'elite', level: 4, crowd: 1, leashRadius: 42, hp: 952, hpPerLevel: 187, power: 18.7, powerPerLevel: 4.2, armor: 24, speed: 3.6, chaseSpeed: 7, radius: 1.1, scale: 1.8,
    aggroRadius: 8, assistRadius: 6, preferredRange: 2.8, auto: { range: 3.8, intervalMs: 2400, base: 4, coeff: 0.75, school: 'physical', impactDelayMs: 360 }, abilities: ['e_mudwave', 'e_geyser'], abilityGapMs: [1700, 2900], xp: 170, loot: 'mudwallow', spoils: 'bogling', respawnMs: 120_000 }),
  burrowkin: enemy({ ...stay, id: 'burrowkin', name: 'Burrowkin Digger', rank: 'normal', level: 3, hp: 203, hpPerLevel: 47, power: 17, powerPerLevel: 3.7, armor: 14, speed: 3.9, chaseSpeed: 7.3, radius: 0.45, scale: 0.98,
    aggroRadius: 6.5, assistRadius: 6, preferredRange: 1.9, auto: { range: 2.6, intervalMs: 1700, base: 2, coeff: 0.62, school: 'physical', impactDelayMs: 240 }, abilities: ['e_candle_flick'], abilityGapMs: [1800, 3200], xp: 34, loot: 'common', spoils: 'burrowkin' }),
  fusetosser: enemy({ ...stay, id: 'fusetosser', name: 'Burrowkin Fusetosser', rank: 'normal', level: 3, hp: 192, hpPerLevel: 48, power: 15.3, powerPerLevel: 3.7, armor: 8, speed: 3.9, chaseSpeed: 7.2, radius: 0.45, scale: 0.98,
    aggroRadius: 9, assistRadius: 6, preferredRange: 12, auto: { range: 2.6, intervalMs: 2200, base: 1, coeff: 0.35, school: 'physical', impactDelayMs: 240 }, abilities: ['e_toss_keg', 'e_rock_toss'], abilityGapMs: [700, 1500], xp: 40, loot: 'common', spoils: 'burrowkin' }),
  tallowick: enemy({ ...stay, id: 'tallowick', name: 'Tallowick', title: 'Lord of Candles', rank: 'champion', level: 5, crowd: 1, leashRadius: 42, hp: 1242, hpPerLevel: 241, power: 16.2, powerPerLevel: 3.5, armor: 26, speed: 4, chaseSpeed: 7.2, radius: 0.85, scale: 1.35,
    aggroRadius: 8, assistRadius: 5, preferredRange: 2.6, auto: { range: 3.6, intervalMs: 2200, base: 4, coeff: 0.6, school: 'physical', impactDelayMs: 340 }, abilities: ['e_keg_rain', 'e_ground_slam', 'e_candle_flick'], abilityGapMs: [1700, 2900], stunImmune: true, xp: 270, loot: 'tallowick', spoils: 'chief', respawnMs: 150_000 }),
  spinner: enemy({ ...stay, id: 'spinner', name: 'Webwood Spinner', rank: 'normal', level: 4, hp: 266, hpPerLevel: 54, power: 18.6, powerPerLevel: 3.6, armor: 14, speed: 4.6, chaseSpeed: 7.4, radius: 0.65, scale: 1.22,
    aggroRadius: 7, assistRadius: 4, preferredRange: 2, auto: { range: 2.8, intervalMs: 1800, base: 2, coeff: 0.6, school: 'nature', impactDelayMs: 220 }, abilities: ['e_web_shot', 'e_venom_bite'], abilityGapMs: [1300, 2400], xp: 42, loot: 'common', spoils: 'spider' }),
  spiderling: enemy({ ...stay, id: 'spiderling', name: 'Spiderling', rank: 'normal', level: 4, hp: 62, hpPerLevel: 15, power: 11.2, powerPerLevel: 2.5, armor: 0, speed: 5.4, chaseSpeed: 7.6, radius: 0.35, scale: 0.45,
    aggroRadius: 12, assistRadius: 0, preferredRange: 1.6, auto: { range: 2.2, intervalMs: 1500, base: 1, coeff: 0.35, school: 'nature', impactDelayMs: 180 }, abilities: [], abilityGapMs: [1000, 2000], xp: 8, loot: 'none', spoils: 'none', respawnMs: 0 }),
  silkmother: enemy({ ...stay, id: 'silkmother', name: 'The Silkmother', title: 'Heart of the Webwood', rank: 'champion', level: 6, crowd: 1, leashRadius: 42, hp: 1418, hpPerLevel: 252, power: 16.2, powerPerLevel: 3.4, armor: 26, speed: 4.2, chaseSpeed: 7.3, radius: 1.5, scale: 2.2,
    aggroRadius: 9, assistRadius: 0, preferredRange: 3.2, auto: { range: 4.4, intervalMs: 2200, base: 5, coeff: 0.6, school: 'nature', impactDelayMs: 340 }, abilities: ['e_venom_spray', 'e_web_shot', 'e_pounce', 'e_call_brood'], abilityGapMs: [1700, 2900], stunImmune: true, xp: 330, loot: 'silkmother', spoils: 'spider', respawnMs: 180_000 }),
  cutthroat: enemy({ ...stay, id: 'cutthroat', name: 'Redsash Cutthroat', rank: 'normal', level: 5, hp: 318, hpPerLevel: 56, power: 22.4, powerPerLevel: 3.8, armor: 26, speed: 4.4, chaseSpeed: 7.5, radius: 0.5, scale: 1.08,
    aggroRadius: 7.5, assistRadius: 6, preferredRange: 2.1, auto: { range: 2.8, intervalMs: 1500, base: 2, coeff: 0.55, school: 'physical', impactDelayMs: 220 }, abilities: ['e_lunge', 'e_dirty_cut'], abilityGapMs: [1300, 2500], xp: 46, loot: 'common', spoils: 'bandit' }),
  poacher: enemy({ ...stay, id: 'poacher', name: 'Redsash Poacher', rank: 'normal', level: 5, hp: 289, hpPerLevel: 55, power: 22.1, powerPerLevel: 4.1, armor: 14, speed: 4.2, chaseSpeed: 7.3, radius: 0.5, scale: 1.08,
    aggroRadius: 10, assistRadius: 6, preferredRange: 14, auto: { range: 2.7, intervalMs: 2100, base: 1, coeff: 0.35, school: 'physical', impactDelayMs: 240 }, abilities: ['e_loose', 'e_piercing_shot'], abilityGapMs: [600, 1300], xp: 48, loot: 'common', spoils: 'bandit' }),
  rusk: enemy({ ...stay, id: 'rusk', name: 'Captain Rusk', title: 'The Red Sash', rank: 'champion', level: 7, crowd: 1, leashRadius: 42, hp: 1568, hpPerLevel: 256, power: 15.8, powerPerLevel: 2.9, armor: 40, speed: 4.6, chaseSpeed: 7.5, radius: 0.7, scale: 1.25,
    aggroRadius: 9, assistRadius: 6, preferredRange: 2.6, auto: { range: 3.6, intervalMs: 1800, base: 4, coeff: 0.55, school: 'physical', impactDelayMs: 280 }, abilities: ['e_sabre_rush', 'e_sweeping_blade', 'e_dirty_cut', 'e_call_sashes'], abilityGapMs: [1600, 2700], stunImmune: true, xp: 380, loot: 'rusk', spoils: 'chief', respawnMs: 180_000 }),
  skeleton: enemy({ ...stay, id: 'skeleton', name: 'Barrow Skeleton', rank: 'normal', level: 6, hp: 374, hpPerLevel: 60, power: 31.2, powerPerLevel: 4.9, armor: 34, speed: 3.6, chaseSpeed: 7.2, radius: 0.5, scale: 1.1,
    aggroRadius: 7, assistRadius: 5, preferredRange: 2.2, auto: { range: 2.9, intervalMs: 1900, base: 3, coeff: 0.62, school: 'physical', impactDelayMs: 280 }, abilities: ['e_bone_cleave'], abilityGapMs: [1600, 3000], xp: 52, loot: 'common', spoils: 'undead' }),
  wight: enemy({ ...stay, id: 'wight', name: 'Barrow Wight', rank: 'normal', level: 6, hp: 378, hpPerLevel: 66, power: 26.6, powerPerLevel: 4.8, armor: 10, speed: 3.6, chaseSpeed: 7.1, radius: 0.5, scale: 1.2,
    aggroRadius: 9, assistRadius: 5, preferredRange: 13, auto: { range: 2.8, intervalMs: 2200, base: 1, coeff: 0.35, school: 'shadow', impactDelayMs: 260 }, abilities: ['e_grave_bolt', 'e_grave_grasp'], abilityGapMs: [600, 1300], xp: 58, loot: 'common', spoils: 'undead' }),
  barrow_guard: enemy({ ...stay, id: 'barrow_guard', name: 'Barrow Guardian', rank: 'elite', level: 7, hp: 992, hpPerLevel: 152, power: 27.2, powerPerLevel: 4.3, armor: 46, speed: 3.4, chaseSpeed: 7, radius: 0.85, scale: 1.45,
    aggroRadius: 7, assistRadius: 0, preferredRange: 2.8, auto: { range: 3.7, intervalMs: 2500, base: 5, coeff: 0.7, school: 'physical', impactDelayMs: 400 }, abilities: ['e_ground_slam', 'e_bone_cleave'], abilityGapMs: [1900, 3200], xp: 165, loot: 'elite', spoils: 'undead', respawnMs: 240_000 }),
  hollow_king: enemy({ ...stay, id: 'hollow_king', name: 'The Hollow King', title: 'Last Lord of Thornkeep', rank: 'champion', level: 8, crowd: 1, leashRadius: 42, hp: 1950, hpPerLevel: 265, power: 13.6, powerPerLevel: 2.5, armor: 48, speed: 4, chaseSpeed: 7.2, radius: 1.05, scale: 1.8,
    aggroRadius: 9, assistRadius: 0, preferredRange: 3.2, auto: { range: 4.3, intervalMs: 2300, base: 6, coeff: 0.6, school: 'physical', impactDelayMs: 380 }, abilities: ['e_sweeping_blade', 'e_kings_ring', 'e_grave_grasp', 'e_dread_bolt', 'e_call_dead'], abilityGapMs: [1600, 2800], stunImmune: true, xp: 700, loot: 'hoard', spoils: 'chief', respawnMs: 240_000 }),

  // The same wolf after a winter of following carts.
  road_wolf: enemy({ ...stay, id: 'road_wolf', name: 'Road Wolf', rank: 'normal', level: 2, body: 'wolf', tint: ['#4a4038', 0.4], hp: 140, hpPerLevel: 33, power: 13, powerPerLevel: 3.4, armor: 8, speed: 5, chaseSpeed: 7.8, radius: 0.5, scale: 1.28,
    aggroRadius: 7.5, assistRadius: 8, preferredRange: 1.9, auto: { range: 2.6, intervalMs: 1500, base: 1.5, coeff: 0.6, school: 'physical', impactDelayMs: 200 }, abilities: ['e_hamstring'], abilityGapMs: [2000, 3500], xp: 28, loot: 'scant', spoils: 'wolf' }),
  nailed_captain: enemy({ ...stay, id: 'nailed_captain', name: 'Nailed Captain', rank: 'normal', level: 7, body: 'wight', tint: ['#7a5a3a', 0.3], hp: 452, hpPerLevel: 66, power: 31.4, powerPerLevel: 4.8, armor: 18, speed: 3.6, chaseSpeed: 7.1, radius: 0.55, scale: 1.24,
    aggroRadius: 9, assistRadius: 5, preferredRange: 13, auto: { range: 2.8, intervalMs: 2200, base: 1, coeff: 0.35, school: 'shadow', impactDelayMs: 260 }, abilities: ['e_grave_bolt', 'e_bone_cleave'], abilityGapMs: [600, 1300], xp: 62, loot: 'common', spoils: 'undead' }),
  // The Host has no quarrel with the vale. It has an entry for it.
  levyman: enemy({ ...stay, id: 'levyman', name: 'Host Levyman', rank: 'normal', level: 4, body: 'host_levy', hp: 262, hpPerLevel: 56, power: 19.2, powerPerLevel: 3.9, armor: 24, speed: 4, chaseSpeed: 7.4, radius: 0.5, scale: 1.08,
    aggroRadius: 7.5, assistRadius: 7, preferredRange: 2.1, auto: { range: 2.8, intervalMs: 1700, base: 2, coeff: 0.6, school: 'physical', impactDelayMs: 230 }, abilities: ['e_lunge'], abilityGapMs: [1500, 2800], xp: 44, loot: 'common', spoils: 'bandit' }),
  levy_bow: enemy({ ...stay, id: 'levy_bow', name: 'Host Bowman', rank: 'normal', level: 4, body: 'poacher', tint: ['#8f8c86', 0.55], hp: 236, hpPerLevel: 55, power: 18.4, powerPerLevel: 4.1, armor: 12, speed: 4, chaseSpeed: 7.2, radius: 0.5, scale: 1.08,
    aggroRadius: 10, assistRadius: 6, preferredRange: 14, auto: { range: 2.7, intervalMs: 2100, base: 1, coeff: 0.35, school: 'physical', impactDelayMs: 240 }, abilities: ['e_loose', 'e_piercing_shot'], abilityGapMs: [600, 1300], xp: 46, loot: 'common', spoils: 'bandit' }),
  grole: enemy({ ...stay, id: 'grole', name: 'Lantern-Sergeant Grole', title: 'Counts You In', rank: 'elite', level: 5, crowd: 1, leashRadius: 42, body: 'host_levy', hp: 1090, hpPerLevel: 200, power: 18.6, powerPerLevel: 3.8, armor: 30, speed: 4, chaseSpeed: 7.2, radius: 0.75, scale: 1.2,
    aggroRadius: 8, assistRadius: 5, preferredRange: 2.6, auto: { range: 3.5, intervalMs: 2200, base: 4, coeff: 0.65, school: 'physical', impactDelayMs: 330 }, abilities: ['e_sweeping_blade', 'e_dirty_cut', 'e_call_levy'], abilityGapMs: [1700, 2900], xp: 200, loot: 'elite', spoils: 'chief', respawnMs: 240_000 }),
  dole: enemy({ ...stay, id: 'dole', name: 'Paymaster Dole', title: 'Exact Change', rank: 'champion', level: 7, crowd: 1, leashRadius: 42, body: 'host_ganger', hp: 1540, hpPerLevel: 254, power: 15.4, powerPerLevel: 2.9, armor: 34, speed: 4.2, chaseSpeed: 7.3, radius: 0.75, scale: 1.2,
    aggroRadius: 9, assistRadius: 6, preferredRange: 2.8, auto: { range: 3.7, intervalMs: 2000, base: 4, coeff: 0.58, school: 'physical', impactDelayMs: 300 }, abilities: ['e_exact_change', 'e_sweeping_blade', 'e_call_levy'], abilityGapMs: [1600, 2700], stunImmune: true, xp: 380, loot: 'champion', spoils: 'chief', respawnMs: 240_000 }),
};
