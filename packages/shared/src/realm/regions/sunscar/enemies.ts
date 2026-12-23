import type { AbilityDraft, EnemyDraft } from '../../draft.ts';

/**
 * Who one meets where it does not rain. What drinks, what waits for whoever could not, the officers of the
 * Measure, who are quite within their rights, and the dead, who were promised something.
 * Those with the rank of a boss stand in the two dungeons; NOTES.md says what they do.
 */
const SAND = '#c8a468', BONE = '#ddd0b0', SALT = '#e8e2d4', NIGHT = '#2a2630', RED = '#a8502f', BRASS = '#b08a4a', DUST = '#c09a58', MEASURE = '#4a6a8a';

export const ENEMIES: Readonly<Record<string, EnemyDraft>> = {
  // ── The dry side of the hills ──
  thirst_beetle: { name: 'Thirst Beetle', kind: 'swarm', level: 28, body: 'beetle', scale: 0.65, abilities: ['e_venom_bite'], hide: 'stone', carries: 'none' },
  rope_snake: { name: 'Well-Rope Snake', kind: 'swift', level: 28, body: 'serpent_giant', scale: 0.5, tint: [SAND, 0.55], abilities: ['e_venom_bite', 'e_leap_at'], hide: 'leather', carries: 'snake' },
  sand_scorpion: { name: 'Sand Scorpion', kind: 'brute', level: 28, body: 'scorpion', scale: 0.95, tint: [SAND, 0.4], abilities: ['e_venom_bite', 'e_trample'], hide: 'stone', carries: 'scorpion' },
  salt_dog: { name: 'Salt Dog', kind: 'swift', level: 28, body: 'hyena', tint: [SALT, 0.5], abilities: ['e_hamstring'], hide: 'leather', carries: 'dog' },
  bailiff_bird: { name: 'Bailiff Bird', kind: 'swift', level: 28, body: 'carrion_bird', tint: [DUST, 0.45], abilities: ['e_dive', 'e_rend'], hide: 'bare', carries: 'bird' },
  dust_devil: { name: 'Dust Devil', kind: 'caster', level: 30, body: 'storm_elemental', scale: 0.8, tint: [DUST, 0.7], abilities: ['e_spark', 'e_cinderfall'], hide: 'bare', carries: 'dust' },
  night_scorpion: { name: 'Night Scorpion', kind: 'brute', level: 30, body: 'scorpion', scale: 1.1, tint: [NIGHT, 0.6], abilities: ['e_venom_bite', 'e_heavy_blow'], hide: 'stone', carries: 'scorpion' },
  great_scorpion: { name: 'Pay-Chest Scorpion', kind: 'brute', rank: 'elite', level: 31, body: 'scorpion_giant', scale: 0.85, abilities: ['e_venom_spray', 'e_ground_slam', 'e_sweep_round'], hide: 'stone', carries: 'scorpion' },
  // ── People ──
  officer: { name: 'Officer of the Measure', kind: 'fighter', level: 29, body: 'skirmisher', tint: [MEASURE, 0.5], abilities: ['e_heavy_blow', 'e_net'], hide: 'mail', carries: 'measure' },
  crossbow: { name: 'Measure Crossbow', kind: 'archer', level: 29, body: 'poacher', tint: [MEASURE, 0.5], abilities: ['e_loose', 'e_piercing_shot'], hide: 'leather', carries: 'measure' },
  short_seller: { name: 'Pebble Man', kind: 'fighter', level: 29, body: 'cutthroat', tint: [RED, 0.4], abilities: ['e_lunge', 'e_dirty_cut'], hide: 'leather', carries: 'seller' },
  slinger: { name: 'Pebble Slinger', kind: 'archer', level: 29, body: 'poacher', tint: [RED, 0.4], abilities: ['e_rock_toss', 'e_volley_fire'], hide: 'leather', carries: 'seller' },
  mirror_blade: { name: 'Mirror Blade', kind: 'fighter', level: 31, body: 'nomad_blade', abilities: ['e_sabre_rush', 'e_sweeping_blade'], hide: 'leather', carries: 'mirror' },
  mirror_bow: { name: 'Mirror Bow', kind: 'archer', level: 31, body: 'nomad_archer', abilities: ['e_loose', 'e_piercing_shot'], hide: 'leather', carries: 'mirror' },
  burning_glass: { name: 'Burning Glass', kind: 'caster', level: 31, body: 'nomad_seer', abilities: ['e_firebolt', 'e_eruption'], school: 'fire', hide: 'bare', carries: 'mirror' },
  // ── The Pan ──
  laid_out: { name: 'One of the Laid-Out', kind: 'fighter', level: 31, body: 'frost_dead', tint: ['#c0a080', 0.45], abilities: ['e_heavy_blow', 'e_rend'], hide: 'leather', carries: 'laid', speed: 3.2 },
  laid_mourner: { name: 'Laid-Out Mourner', kind: 'caster', level: 31, body: 'bone_mage', tint: [SALT, 0.5], abilities: ['e_grave_bolt', 'e_grave_grasp'], hide: 'bare', carries: 'laid' },
  brine_heart: { name: 'Brine', kind: 'brute', level: 31, body: 'ooze', scale: 1.1, tint: [SALT, 0.6], abilities: ['e_bog_leap', 'e_rot_breath'], hide: 'bare', carries: 'none' },
  // ── The dunes ──
  dune_worm: { name: 'Dune Worm', kind: 'brute', level: 32, body: 'sand_worm', scale: 0.7, tint: [SAND, 0.3], abilities: ['e_pounce', 'e_venom_spray'], hide: 'leather', carries: 'worm' },
  sand_wyrm: { name: 'Sand Wyrm', kind: 'brute', rank: 'elite', level: 32, body: 'sand_worm', scale: 1.05, tint: [RED, 0.3], abilities: ['e_pounce', 'e_kings_ring', 'e_maul_swipe'], hide: 'stone', carries: 'worm' },
  // ── The kings ──
  servant: { name: 'Walled-In Servant', kind: 'fighter', level: 32, body: 'embalmed', abilities: ['e_heavy_blow', 'e_grave_grasp'], hide: 'leather', carries: 'tomb', speed: 3.2 },
  embalmer: { name: 'Embalmer', kind: 'caster', level: 32, body: 'embalmed_priest', abilities: ['e_shadow_bolt', 'e_dread', 'e_mend'], hide: 'bare', carries: 'tomb' },
  buried_archer: { name: 'Buried Archer', kind: 'archer', level: 32, body: 'bone_archer', tint: ['#a08a60', 0.4], abilities: ['e_loose', 'e_piercing_shot'], hide: 'bare', carries: 'tomb' },
  doorman: { name: 'King\'s Doorman', kind: 'brute', rank: 'elite', level: 33, body: 'tomb_guardian', abilities: ['e_ground_slam', 'e_bone_cleave'], hide: 'stone', carries: 'tomb' },
  table_stone: { name: 'Piece of the Table', kind: 'brute', level: 34, body: 'stone_elemental', scale: 0.85, tint: [RED, 0.45], abilities: ['e_ground_slam', 'e_rockfall'], hide: 'stone', carries: 'dust' },
  // ── Hook Harbour ──
  frog: { name: 'Unofficial Frog', kind: 'fighter', level: 33, body: 'frog_giant', scale: 0.85, tint: ['#6a8a4a', 0.35], abilities: ['e_bog_leap', 'e_hook'], hide: 'bare', carries: 'frog' },
  lake_jaw: { name: 'Mirejaw, Officially a Log', kind: 'brute', level: 33, body: 'mirejaw', scale: 0.95, tint: [SAND, 0.35], abilities: ['e_maul_swipe', 'e_trample'], hide: 'leather', carries: 'frog' },

  // ── Those with a name ──
  next_case: { name: 'Next Case', title: 'Was a Judge, They Say', kind: 'swift', rank: 'champion', level: 30, body: 'carrion_bird', scale: 1.7, tint: [NIGHT, 0.35], abilities: ['e_dive', 'e_screech', 'e_wail', 'sunscar:call_jury'], hide: 'leather', carries: 'chief' },
  corrow: { name: 'Pebble Corrow', title: 'Half of It Is Stones', kind: 'fighter', rank: 'champion', level: 31, body: 'rusk', scale: 1.15, tint: [RED, 0.45], abilities: ['e_dirty_cut', 'e_volley_fire', 'e_sabre_rush', 'sunscar:call_partners'], hide: 'leather', carries: 'chief' },
  paymistress: { name: 'The Paymistress', title: 'Nine Caravans\' Wages', kind: 'brute', rank: 'champion', level: 32, body: 'scorpion_giant', scale: 1.15, tint: [BRASS, 0.35], abilities: ['e_ground_slam', 'e_venom_spray', 'e_kings_ring', 'sunscar:call_clerks'], hide: 'stone', carries: 'chief' },
  first_to_lie: { name: 'First to Lie Down', title: 'He Would Like It Back', kind: 'brute', rank: 'champion', level: 33, body: 'frost_dead', scale: 1.5, tint: [SALT, 0.55], abilities: ['e_sweep_round', 'e_frost_ring', 'e_grave_grasp', 'sunscar:call_laid'], hide: 'stone', carries: 'chief' },
  nobody_you_know: { name: 'Nobody You Know', title: 'He Looks Just Like You', kind: 'caster', rank: 'champion', level: 33, body: 'nomad_seer', scale: 1.15, tint: [NIGHT, 0.45], abilities: ['e_firebolt', 'e_fire_breath', 'e_eruption', 'sunscar:call_likeness'], school: 'fire', hide: 'leather', carries: 'chief' },
  long_swallow: { name: 'The Long Swallow', title: 'Four Caravans and a Band', kind: 'brute', rank: 'champion', level: 34, body: 'sand_worm', scale: 1.6, tint: [BONE, 0.4], abilities: ['e_pounce', 'e_kings_ring', 'e_maul_swipe', 'e_mudwave'], hide: 'stone', carries: 'chief', tough: 1.15 },
  eighth_doorman: { name: 'The Eighth Doorman', title: 'Guards Nobody, He Says', kind: 'brute', rank: 'champion', level: 35, body: 'tomb_guardian', scale: 1.45, tint: ['#4f8f7c', 0.4], abilities: ['e_ground_slam', 'e_bone_cleave', 'e_hurl_rock', 'sunscar:call_household'], hide: 'stone', carries: 'chief' },
  first_measure: { name: 'The First Measure', title: 'Has a Slight Cold', kind: 'caster', rank: 'champion', level: 36, body: 'embalmed_priest', scale: 1.5, tint: [MEASURE, 0.35], abilities: ['e_shadow_bolt', 'sunscar:drain_the_cup', 'e_dread', 'sunscar:call_officers'], hide: 'mail', carries: 'chief', tough: 1.35 },
  // Rare ones. Nobody is sent after them.
  grandmother_dune: { name: 'Grandmother Dune', title: 'That Was Not There Yesterday', kind: 'brute', rank: 'elite', level: 33, body: 'sand_worm', scale: 1.5, tint: [SAND, 0.6], abilities: ['e_pounce', 'e_kings_ring'], hide: 'stone', carries: 'chief', tough: 1.2 },
  frog_of_state: { name: 'The Frog of State', title: 'Denied Twice in Writing', kind: 'brute', rank: 'elite', level: 34, body: 'frog_giant', scale: 1.6, tint: ['#3a8a5a', 0.45], abilities: ['e_bog_leap', 'e_ground_slam', 'e_hook'], hide: 'leather', carries: 'chief', tough: 1.2 },
  loose_change: { name: 'Loose Change', title: 'It Jingles', kind: 'swift', rank: 'elite', level: 31, body: 'scorpion', scale: 1.4, tint: [BRASS, 0.55], abilities: ['e_venom_bite', 'e_leap_at'], hide: 'stone', carries: 'chief', tough: 1.1 },

  // ── The Tomb of the Forgotten Kings ──
  the_household: { name: 'The Household', title: 'Steward, Cook, Groom and Nurse', kind: 'fighter', rank: 'boss', level: 33, body: 'embalmed', scale: 1.2, abilities: ['e_eruption', 'e_trample', 'e_mend'], hide: 'leather', carries: 'chief' },
  king_who_counted: { name: 'The Third King', title: 'Who Counted', kind: 'caster', rank: 'boss', level: 33, body: 'embalmed_priest', scale: 1.35, tint: [SALT, 0.4], abilities: ['e_shadow_bolt', 'e_kings_ring', 'e_dread'], hide: 'leather', carries: 'chief' },
  king_and_brother: { name: 'The Brothers', title: 'After You', kind: 'fighter', rank: 'boss', level: 34, body: 'embalmed', scale: 1.35, tint: ['#6a2c34', 0.4], abilities: ['e_sweeping_blade', 'e_venom_spray', 'e_mend'], hide: 'leather', carries: 'chief' },
  kings_scorpion: { name: 'The King\'s Scorpion', title: 'What the Sixth Was Afraid Of', kind: 'brute', rank: 'boss', level: 34, body: 'scorpion_giant', scale: 1.35, tint: [NIGHT, 0.5], abilities: ['e_ground_slam', 'e_venom_spray', 'e_pounce'], hide: 'stone', carries: 'chief' },
  seventh_king: { name: 'The Seventh King', title: 'Who Signed Last', kind: 'caster', rank: 'boss', level: 35, body: 'embalmed_priest', scale: 1.7, tint: [BRASS, 0.35], abilities: ['e_shadow_bolt', 'e_frost_ring', 'e_drag_down', 'e_wail'], hide: 'mail', carries: 'chief' },
  // ── The Glass Pit ──
  the_polisher: { name: 'The Polisher', title: 'Takes the Edge Off', kind: 'fighter', rank: 'boss', level: 32, body: 'nomad_blade', scale: 1.25, abilities: ['e_sabre_rush', 'e_sweep_round', 'e_volley_fire'], hide: 'leather', carries: 'chief' },
  two_of_you: { name: 'Two of You', title: 'You First', kind: 'fighter', rank: 'boss', level: 32, body: 'nomad_blade', scale: 1.1, tint: [SALT, 0.5], abilities: ['e_sweeping_blade', 'e_lunge', 'e_spark'], hide: 'mail', carries: 'chief' },
  the_bubble: { name: 'The Bubble', title: 'Mind the Rolling', kind: 'brute', rank: 'boss', level: 33, body: 'scorpion_giant', scale: 1.2, tint: ['#7ab0a0', 0.6], abilities: ['e_trample', 'e_venom_spray', 'e_ground_slam'], hide: 'stone', carries: 'chief' },
  the_swallower: { name: 'The Swallower', title: 'Eats Floors', kind: 'brute', rank: 'boss', level: 33, body: 'sand_worm', scale: 1.7, tint: ['#7ab0a0', 0.4], abilities: ['e_pounce', 'e_kings_ring', 'e_maul_swipe'], hide: 'stone', carries: 'chief' },
  the_last_bolt: { name: 'The Last Bolt', title: 'Has Not Landed Yet', kind: 'caster', rank: 'boss', level: 34, body: 'storm_elemental', scale: 1.8, tint: ['#8ac0ff', 0.4], abilities: ['e_spark', 'e_thunderclap', 'e_cinderfall'], hide: 'bare', carries: 'chief' },
};

const call = (name: string, enemy: string, count: number, belowHp = 0.55): AbilityDraft => ({
  name, school: 'physical', target: 'none', area: { k: 'single' }, range: 30, castMs: 1300, cooldownMs: 60_000, gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false,
  effects: [{ t: 'summon', enemy: `sunscar:${enemy}`, count }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp, oncePerFight: true },
});
export const ABILITIES: Readonly<Record<string, AbilityDraft>> = {
  /** Long, slow and plain to see: whoever lets him finish has paid. */
  drain_the_cup: {
    name: 'Collect What Is Owed', school: 'shadow', target: 'enemy', area: { k: 'single' }, range: 26, castMs: 2800, cooldownMs: 16_000, gcd: true, cost: 0, projectileSpeed: 24, impactDelayMs: 0, interruptible: true,
    effects: [{ t: 'damage', base: 9, coeff: 2.2 }, { t: 'aura', aura: 'shaken', on: 'target' }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 26, weight: 6 },
  },
  call_jury: call('Call the Jury', 'bailiff_bird', 2), call_partners: call('Partners!', 'short_seller', 1), call_clerks: call('Next Window', 'night_scorpion', 1), call_laid: call('Get Up', 'laid_out', 1),
  call_likeness: call('And Another of You', 'mirror_blade', 1), call_household: call('Visitors', 'servant', 1), call_officers: call('Officers', 'officer', 1),
};
