import type { AbilityDraft, EnemyDraft } from '../../draft.ts';

/**
 * Who one meets between the river mouth and the edge of the rain. Beasts in the wet, people who mind something
 * with a weapon in the hand, and what has been left behind in good order for two hundred years.
 * Those with the rank of a boss stand in the two dungeons; the tales ask for them, NOTES.md says what they do.
 */
const JADE = '#3f8f6f', MOSS = '#5f7f4a', TIDE = '#4a7f8f', RUST = '#9a5a3a', BONE = '#d8cfae', BELL = '#8a4a6a';

export const ENEMIES: Readonly<Record<string, EnemyDraft>> = {
  // ── The river, and what was gardens ──
  mirejaw: { name: 'Mirejaw', kind: 'brute', level: 26, body: 'mirejaw', scale: 0.9, abilities: ['e_maul_swipe', 'e_trample'], hide: 'leather', carries: 'mirejaw' },
  landing_crab: { name: 'Landing Crab', kind: 'brute', level: 26, body: 'crab_giant', scale: 0.7, tint: [RUST, 0.3], abilities: ['e_sweep_round'], hide: 'stone', carries: 'crab', tough: 0.9 },
  barker: { name: 'Barking Frog', kind: 'fighter', level: 26, body: 'frog_giant', scale: 0.8, tint: [JADE, 0.35], abilities: ['e_bog_leap', 'e_hook'], hide: 'bare', carries: 'frog' },
  midges: { name: 'Blood Midges', kind: 'swarm', level: 26, body: 'sprite_swarm', scale: 0.8, tint: [RUST, 0.6], abilities: ['e_venom_bite'], hide: 'bare', carries: 'none' },
  plank_spider: { name: 'Plank Spider', kind: 'swift', level: 26, body: 'spinner', scale: 0.9, tint: [MOSS, 0.4], abilities: ['e_leap_at', 'e_venom_bite'], hide: 'bare', carries: 'spider' },
  // ── The coast by Low Palms ──
  stilt_crab: { name: 'Stilt Crab', kind: 'brute', level: 26, body: 'crab_giant', scale: 0.85, tint: [TIDE, 0.4], abilities: ['e_sweep_round', 'e_rock_toss'], hide: 'stone', carries: 'crab' },
  leech: { name: 'Root Leech', kind: 'swarm', level: 26, body: 'ooze', scale: 0.55, tint: ['#5a2f35', 0.6], abilities: ['e_rend'], hide: 'bare', carries: 'none' },
  salvor: { name: 'Tide Salvor', kind: 'fighter', level: 27, body: 'pirate_cutlass', tint: [TIDE, 0.3], abilities: ['e_lunge', 'e_sweeping_blade'], hide: 'leather', carries: 'salvor' },
  salvor_gun: { name: 'Tide Gunner', kind: 'archer', level: 27, body: 'pirate_gunner', tint: [TIDE, 0.3], abilities: ['e_loose', 'e_piercing_shot'], hide: 'leather', carries: 'salvor' },
  // ── The drowned courts ──
  court_ward: { name: 'Court Ward', kind: 'brute', level: 27, body: 'tomb_guardian', scale: 0.85, tint: [JADE, 0.45], abilities: ['e_sweep_round', 'e_heavy_blow'], hide: 'stone', carries: 'ward' },
  court_warden: { name: 'Blind Warden', kind: 'brute', rank: 'elite', level: 28, body: 'tomb_guardian', scale: 1.15, tint: [MOSS, 0.5], abilities: ['e_ground_slam', 'e_bone_cleave'], hide: 'stone', carries: 'ward' },
  stayer: { name: 'One Who Stayed', kind: 'fighter', level: 27, body: 'drowned', tint: [BONE, 0.45], abilities: ['e_heavy_blow', 'e_drag_down'], hide: 'leather', carries: 'stayer', speed: 3.2 },
  stayer_novice: { name: 'Novice Who Stayed', kind: 'caster', level: 27, body: 'drowned_monk', tint: [JADE, 0.4], abilities: ['e_brine_bolt', 'e_geyser'], hide: 'bare', carries: 'stayer' },
  // ── The Knuckles ──
  knuckle_ape: { name: 'Knuckle Ape', kind: 'brute', level: 28, body: 'giant_ape', scale: 0.72, abilities: ['e_ground_slam'], hide: 'leather', carries: 'ape' },
  ape_thrower: { name: 'Ape on the Ledge', kind: 'archer', level: 28, body: 'giant_ape', scale: 0.62, tint: [RUST, 0.35], abilities: ['e_rock_toss', 'e_rockfall'], hide: 'leather', carries: 'ape' },
  ape_uncle: { name: 'Ape Uncle', kind: 'brute', rank: 'elite', level: 29, body: 'giant_ape', scale: 0.95, tint: ['#8a8f96', 0.4], abilities: ['e_sweep_round', 'e_heavy_blow', 'e_rally'], hide: 'leather', carries: 'ape' },
  // ── The drowsing wood ──
  fever_moth: { name: 'Fever Moth', kind: 'caster', level: 28, body: 'moth_giant', scale: 0.8, tint: ['#b0a6c8', 0.5], abilities: ['e_spark', 'e_rot_breath'], school: 'nature', hide: 'bare', carries: 'moth' },
  strangler: { name: 'Strangler', kind: 'brute', level: 28, body: 'osier', scale: 1.15, tint: [MOSS, 0.45], abilities: ['e_grave_grasp', 'e_heavy_blow'], hide: 'leather', carries: 'wood' },
  old_strangler: { name: 'Old Strangler', kind: 'brute', rank: 'elite', level: 29, body: 'treant', scale: 0.85, tint: [JADE, 0.4], abilities: ['e_grave_grasp', 'e_ground_slam', 'e_mend'], hide: 'stone', carries: 'wood' },
  // ── The stair and the terraces ──
  hooded: { name: 'Hooded Serpent', kind: 'swift', level: 28, body: 'serpent_giant', scale: 0.6, abilities: ['e_venom_bite', 'e_leap_at'], hide: 'leather', carries: 'serpent' },
  spitter: { name: 'Banded Spitter', kind: 'caster', level: 29, body: 'serpent_giant', scale: 0.65, tint: ['#c9a04a', 0.5], abilities: ['e_brine_bolt', 'e_venom_spray'], school: 'nature', hide: 'leather', carries: 'serpent' },
  stair_coil: { name: 'Coil on the Stair', kind: 'brute', rank: 'elite', level: 29, body: 'serpent_giant', scale: 0.95, tint: ['#7a3f35', 0.4], abilities: ['e_kings_ring', 'e_venom_spray', 'e_sweep_round'], hide: 'leather', carries: 'serpent' },
  lamp_beetle: { name: 'Lamp Beetle', kind: 'swarm', level: 28, body: 'beetle', scale: 0.7, tint: ['#e0b84a', 0.5], abilities: ['e_candle_flick'], hide: 'stone', carries: 'none' },
  // ── The Company ──
  season_man: { name: 'Season Man', kind: 'fighter', level: 28, body: 'cutthroat', tint: [JADE, 0.45], abilities: ['e_hook', 'e_heavy_blow'], hide: 'mail', carries: 'company' },
  season_shot: { name: 'Season Marksman', kind: 'archer', level: 28, body: 'poacher', tint: [JADE, 0.45], abilities: ['e_loose', 'e_volley_fire'], hide: 'leather', carries: 'company' },
  // ── Rain nobody minds, and those who ring for it ──
  loose_water: { name: 'Loose Water', kind: 'caster', level: 29, body: 'water_elemental', scale: 0.85, tint: [TIDE, 0.3], abilities: ['e_brine_bolt', 'e_geyser'], school: 'frost', hide: 'bare', carries: 'water' },
  bell_spear: { name: 'Bell Spear', kind: 'fighter', level: 30, body: 'lizard_hunter', tint: [BELL, 0.4], abilities: ['e_lunge', 'e_trample'], hide: 'leather', carries: 'bell' },
  bell_singer: { name: 'Bell Singer', kind: 'caster', level: 30, body: 'lizard_shaman', tint: [BELL, 0.4], abilities: ['e_brine_bolt', 'e_thunderclap'], school: 'frost', hide: 'bare', carries: 'bell' },
  bell_hauler: { name: 'Bell Hauler', kind: 'brute', rank: 'elite', level: 30, body: 'lizard_hunter', scale: 1.35, tint: [BELL, 0.55], abilities: ['e_ground_slam', 'e_sweep_round', 'e_rally'], hide: 'mail', carries: 'bell' },

  // ── Those with a name ──
  third_step: { name: 'Third Step', title: 'Mind Your Luggage', kind: 'brute', rank: 'champion', level: 27, body: 'mirejaw', scale: 1.45, tint: ['#8f8d78', 0.45], abilities: ['e_maul_swipe', 'e_trample', 'e_mudwave', 'jadewater:call_steps'], hide: 'stone', carries: 'chief' },
  peg: { name: 'Peg Second-Hand', title: 'Import and Import', kind: 'fighter', rank: 'champion', level: 28, body: 'pirate_captain', scale: 1.12, tint: [TIDE, 0.35], abilities: ['e_sabre_rush', 'e_volley_fire', 'e_dirty_cut', 'jadewater:call_buyers'], hide: 'leather', carries: 'chief' },
  leech_wife: { name: 'The Leech Wife', title: 'She Means You to Eat', kind: 'caster', rank: 'champion', level: 28, body: 'fen_hag', scale: 1.25, tint: ['#5a4a5f', 0.35], abilities: ['e_shadow_bolt', 'e_drag_down', 'e_mend', 'jadewater:call_leeches'], hide: 'bare', carries: 'chief' },
  hostess: { name: 'The Hostess', title: 'They Will Be Back Directly', kind: 'caster', rank: 'champion', level: 29, body: 'drowned_monk', scale: 1.45, tint: [BONE, 0.45], abilities: ['e_brine_bolt', 'e_frost_ring', 'e_drag_down', 'jadewater:call_guests'], school: 'frost', hide: 'bare', carries: 'chief' },
  out_of_time: { name: 'Out-of-Time', title: 'He Has the Drum', kind: 'brute', rank: 'champion', level: 30, body: 'giant_ape', scale: 1.15, tint: ['#6a2f2a', 0.45], abilities: ['e_ground_slam', 'e_rockfall', 'e_kings_ring', 'jadewater:call_cousins'], hide: 'leather', carries: 'chief' },
  grey_lullaby: { name: 'The Grey Lullaby', title: 'Light Sleepers Only', kind: 'caster', rank: 'champion', level: 30, body: 'moth_giant', scale: 1.7, tint: ['#8d8a9f', 0.6], abilities: ['e_shadow_bolt', 'e_rot_breath', 'e_dread', 'jadewater:call_moths'], school: 'nature', hide: 'bare', carries: 'chief' },
  early_supper: { name: 'Early Supper', title: 'The Eldest Child', kind: 'brute', rank: 'champion', level: 30, body: 'serpent_giant', scale: 1.35, tint: ['#a04a2f', 0.45], abilities: ['e_kings_ring', 'e_venom_spray', 'e_pounce', 'jadewater:call_siblings'], hide: 'leather', carries: 'chief' },
  stobbs: { name: 'Halk Stobbs', title: 'Overseer, Unpaid', kind: 'fighter', rank: 'champion', level: 31, body: 'rusk', scale: 1.2, tint: [JADE, 0.45], abilities: ['e_sweeping_blade', 'e_net', 'e_keg_rain', 'jadewater:call_shift'], hide: 'mail', carries: 'chief' },
  tenth_of_bells: { name: 'Tenth of Bells', title: 'Who Rings at Night', kind: 'brute', rank: 'champion', level: 31, body: 'lizard_shaman', scale: 1.55, tint: [BELL, 0.55], abilities: ['jadewater:toll', 'e_thunderclap', 'e_brine_bolt', 'jadewater:call_ringers'], school: 'frost', hide: 'leather', carries: 'chief' },
  first_of_bells: { name: 'First of Bells', title: 'Who Says Mine', kind: 'caster', rank: 'champion', tough: 1.35, level: 32, body: 'lizard_shaman', scale: 1.8, tint: [BELL, 0.6], abilities: ['jadewater:toll', 'e_dread', 'e_brine_bolt', 'jadewater:call_ringers'], school: 'frost', hide: 'leather', carries: 'chief' },
  // Rare ones. Nobody is sent after them.
  umbrella: { name: 'The Lady\'s Umbrella', title: 'Open Indoors', kind: 'caster', rank: 'elite', level: 29, body: 'moth_giant', scale: 1.35, tint: ['#c98a5a', 0.6], abilities: ['e_spark', 'e_dread'], hide: 'bare', carries: 'chief', tough: 1.2 },
  uncle_barnacle: { name: 'Uncle Barnacle', title: 'He Was Here First', kind: 'brute', rank: 'elite', level: 28, body: 'crab_giant', scale: 1.35, tint: [BONE, 0.4], abilities: ['e_sweep_round', 'e_hurl_rock'], hide: 'stone', carries: 'chief', tough: 1.2 },
  two_lamps: { name: 'Old Two Lamps', title: 'The First Lamplighter', kind: 'caster', rank: 'elite', level: 31, body: 'lizard_shaman', scale: 1.3, tint: ['#e0c06a', 0.55], abilities: ['e_firebolt', 'e_fire_breath'], school: 'fire', hide: 'bare', carries: 'chief', tough: 1.2 },

  // ── The Serpent Stair ──
  door_knot: { name: 'The Door Knot', title: 'Two of Them', kind: 'brute', rank: 'boss', level: 28, body: 'serpent_giant', scale: 1.1, abilities: ['e_venom_spray', 'e_trample'], hide: 'leather', carries: 'chief' },
  brother_ladle: { name: 'Brother Ladle', title: 'Still Cross About the Ovens', kind: 'brute', rank: 'boss', level: 29, body: 'drowned_monk', scale: 1.6, tint: [RUST, 0.4], abilities: ['e_eruption', 'e_bone_cleave', 'e_rot_breath'], hide: 'leather', carries: 'chief' },
  sister_of_the_bowl: { name: 'The Sister of the Bowl', title: 'She Washes Up', kind: 'caster', rank: 'boss', level: 29, body: 'drowned_monk', scale: 1.4, tint: [BONE, 0.5], abilities: ['e_brine_bolt', 'e_mudwave', 'e_wail'], school: 'frost', hide: 'bare', carries: 'chief' },
  too_many_mouths: { name: 'Too Many Mouths', title: 'The Brood', kind: 'caster', rank: 'boss', level: 30, body: 'serpent_giant', scale: 1.2, tint: ['#a04a2f', 0.4], abilities: ['e_venom_spray', 'e_eruption', 'e_leap_at'], school: 'nature', hide: 'leather', carries: 'chief' },
  her_downstairs: { name: 'Her Downstairs', title: 'Has Always Lived There', kind: 'brute', rank: 'boss', level: 31, body: 'serpent_giant', scale: 2.1, tint: [BONE, 0.35], abilities: ['e_kings_ring', 'e_venom_spray', 'e_pounce', 'e_sweep_round'], hide: 'stone', carries: 'chief' },
  // ── The Temple of Rain ──
  gutter_warden: { name: 'The Gutter Warden', title: 'He Has Lost His Place', kind: 'brute', rank: 'boss', level: 31, body: 'tomb_guardian', scale: 1.7, tint: [MOSS, 0.5], abilities: ['e_ground_slam', 'e_trample', 'e_mudwave'], hide: 'stone', carries: 'chief' },
  third_of_bells: { name: 'Third of Bells', title: 'A Beat Early', kind: 'caster', rank: 'boss', level: 31, body: 'lizard_shaman', scale: 1.35, tint: [BELL, 0.5], abilities: ['e_brine_bolt', 'e_wail', 'e_geyser'], school: 'frost', hide: 'bare', carries: 'chief', tough: 0.6 },
  fourth_of_bells: { name: 'Fourth of Bells', title: 'A Beat Late', kind: 'caster', rank: 'boss', level: 31, body: 'lizard_shaman', scale: 1.35, tint: ['#4a5f8a', 0.5], abilities: ['e_spark', 'e_wail', 'e_thunderclap'], hide: 'bare', carries: 'chief', tough: 0.6 },
  mister_cope: { name: 'Mr. Cope', title: 'For a Percentage', kind: 'fighter', rank: 'boss', level: 31, body: 'pirate_captain', scale: 1.2, tint: [JADE, 0.4], abilities: ['e_sabre_rush', 'e_volley_fire', 'e_net'], hide: 'leather', carries: 'chief' },
  the_overstayed: { name: 'The Overstayed', title: 'Nobody Is Minding Her', kind: 'caster', rank: 'boss', level: 32, body: 'water_elemental', scale: 1.9, abilities: ['e_brine_bolt', 'e_geyser', 'e_frost_ring', 'e_mudwave'], school: 'frost', hide: 'bare', carries: 'chief' },
  the_host: { name: 'The Host', title: 'He Has Her Coat', kind: 'caster', rank: 'boss', level: 32, body: 'drowned_monk', scale: 1.7, tint: [JADE, 0.45], abilities: ['e_frost_ring', 'e_drag_down', 'e_wail', 'e_brine_bolt'], school: 'frost', hide: 'leather', carries: 'chief' },
};

const call = (name: string, enemy: string, count: number, belowHp = 0.55): AbilityDraft => ({
  name, school: 'physical', target: 'none', area: { k: 'single' }, range: 30, castMs: 1300, cooldownMs: 60_000, gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false,
  effects: [{ t: 'summon', enemy: `jadewater:${enemy}`, count }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp, oncePerFight: true },
});
export const ABILITIES: Readonly<Record<string, AbilityDraft>> = {
  /** The bell itself: safe close by, safe far off. What the temple teaches, taught outside first. */
  toll: {
    name: 'Tenth Bell', school: 'arcane', target: 'none', area: { k: 'aroundSelf', r: 11, maxTargets: 20 }, range: 11, castMs: 2000, cooldownMs: 14_000, gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false,
    effects: [{ t: 'damage', base: 7, coeff: 1.7 }, { t: 'aura', aura: 'soaked', on: 'target' }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'ring', inner: 4, r: 11 }, at: 'self' }, ai: { minRange: 0, maxRange: 11, weight: 5 },
  },
  call_steps: call('Fourth and Fifth', 'mirejaw', 1), call_buyers: call('Any Offers', 'salvor', 1), call_leeches: call('Little Ones', 'leech', 3), call_guests: call('Do Sit Down', 'stayer', 1), call_cousins: call('Make Them Listen', 'knuckle_ape', 1),
  call_moths: call('Hush', 'fever_moth', 1), call_siblings: call('Come and Eat', 'hooded', 1), call_shift: call('All Shifts', 'season_man', 1), call_ringers: call('Ring With Me', 'bell_spear', 1),
};
