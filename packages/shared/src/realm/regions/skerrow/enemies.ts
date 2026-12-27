import type { AbilityDraft, EnemyDraft } from '../../draft.ts';

/**
 * Who one meets between the goats and the last cliff. The shore has claws, the coves have the Black Pennant, the
 * graves have what lies down in a grave that nobody is using, and round the Stormglass the weather has got up.
 */
const NAVY = '#2f4668', BONE = '#cfc4a8', PALE = '#b8c4cc', SEA = '#2b5f9a', TAR = '#2c2a30', GLASS = '#8fd0c4';

export const ENEMIES: Readonly<Record<string, EnemyDraft>> = {
  // ── Shore and rigs ──
  wrack_crab: { name: 'Wrack Crab', kind: 'brute', level: 16, body: 'crab_giant', scale: 0.75, abilities: ['e_sweep_round'], hide: 'stone', carries: 'claws' },
  crabling: { name: 'Crabling', kind: 'swarm', level: 16, body: 'crab_giant', scale: 0.32, abilities: ['e_lunge'], hide: 'stone', carries: 'none' },
  conger: { name: 'Rock Conger', kind: 'swift', level: 17, body: 'serpent_giant', scale: 0.6, tint: ['#4a4f5a', 0.55], abilities: ['e_drag_down', 'e_rend'], hide: 'bare', carries: 'fish' },
  sea_goat: { name: 'Rope Goat', kind: 'brute', level: 16, body: 'ram', tint: [BONE, 0.35], abilities: ['e_trample'], carries: 'goat' },
  bonxie: { name: 'Bonxie', kind: 'swift', level: 16, body: 'carrion_bird', tint: ['#6a5a48', 0.5], abilities: ['e_dive', 'e_rend'], hide: 'bare', carries: 'plume' },
  tarling: { name: 'Spilt Tar', kind: 'brute', level: 18, body: 'ooze', tint: [TAR, 0.7], abilities: ['skerrow:stick_fast', 'e_mudwave'], school: 'nature', hide: 'bare', carries: 'tar' },
  cave_bats: { name: 'Cliff Bats', kind: 'swift', level: 18, body: 'bat_swarm', tint: ['#c0c0c8', 0.4], abilities: ['e_rend'], hide: 'bare', carries: 'none' },
  // ── Up top ──
  harpy: { name: 'Needle Harpy', kind: 'swift', level: 18, body: 'harpy', abilities: ['e_dive', 'e_rend'], hide: 'bare', carries: 'harpy' },
  harpy_caller: { name: 'Harpy Caller', kind: 'caster', level: 18, body: 'harpy', tint: ['#8a7fa0', 0.45], abilities: ['e_spark', 'skerrow:your_name'], hide: 'bare', carries: 'harpy' },
  ling_wolf: { name: 'Ling Wolf', kind: 'swift', level: 19, body: 'snow_wolf', tint: ['#8a94a0', 0.4], abilities: ['e_hamstring', 'e_leap_at'], carries: 'wolf' },
  ness_stag: { name: 'Ness Stag', kind: 'brute', level: 20, body: 'stag', tint: ['#6a5a50', 0.35], abilities: ['e_trample', 'e_ground_slam'], carries: 'stag' },
  ness_roc: { name: 'Ness Roc', kind: 'swift', rank: 'elite', level: 21, body: 'roc', scale: 0.85, tint: ['#8a9aa8', 0.4], abilities: ['e_dive', 'e_screech', 'e_thunderclap'], hide: 'leather', carries: 'plume' },
  // ── The Black Pennant ──
  pennant_hand: { name: 'Pennant Hand', kind: 'fighter', level: 17, body: 'pirate_cutlass', abilities: ['e_sabre_rush', 'e_hook'], hide: 'leather', carries: 'pennant' },
  pennant_gunner: { name: 'Pennant Gunner', kind: 'archer', level: 17, body: 'pirate_gunner', abilities: ['e_loose', 'e_piercing_shot'], hide: 'leather', carries: 'pennant' },
  pennant_lampman: { name: 'Pennant Lampman', kind: 'caster', level: 17, body: 'pirate_cutlass', tint: [NAVY, 0.45], abilities: ['e_firebolt', 'e_net'], school: 'fire', hide: 'leather', carries: 'pennant' },
  pennant_bosun: { name: 'Pennant Bosun', kind: 'fighter', rank: 'elite', level: 19, body: 'pirate_captain', scale: 0.95, tint: [BONE, 0.3], abilities: ['e_sweeping_blade', 'e_heavy_blow', 'e_rally'], hide: 'mail', carries: 'pennant' },
  // ── What lies down in an empty grave ──
  empty: { name: 'Empty', kind: 'fighter', level: 18, body: 'drowned', tint: [PALE, 0.6], abilities: ['e_heavy_blow', 'e_drag_down'], hide: 'leather', carries: 'mourned', speed: 3.4, chase: 7.1 },
  ballast: { name: 'Ballast', kind: 'brute', level: 18, body: 'stone_elemental', scale: 0.6, tint: ['#7d8590', 0.4], abilities: ['e_hurl_rock', 'e_ground_slam'], hide: 'stone', carries: 'ballast' },
  keener: { name: 'Keener', kind: 'caster', level: 18, body: 'shade', tint: [PALE, 0.55], abilities: ['e_shadow_bolt', 'e_wail'], school: 'shadow', hide: 'bare', carries: 'ribbon' },
  pallbearer: { name: 'Pallbearer', kind: 'brute', rank: 'elite', level: 20, body: 'revenant', tint: ['#4a4a52', 0.5], abilities: ['e_ground_slam', 'e_bone_cleave', 'e_grave_grasp'], hide: 'mail', carries: 'mourned' },
  // ── Weather ──
  squall: { name: 'Squall', kind: 'caster', level: 20, body: 'storm_elemental', scale: 0.7, abilities: ['e_spark', 'e_thunderclap'], school: 'arcane', hide: 'bare', carries: 'weather' },
  fulgur: { name: 'Struck Sand', kind: 'fighter', level: 20, body: 'frost_elemental', scale: 0.8, tint: [GLASS, 0.6], abilities: ['e_sweep_round', 'skerrow:splinter'], hide: 'stone', carries: 'glass' },
  // ── From next door ──
  dim_shade: { name: 'Borrower', kind: 'caster', level: 20, body: 'shade', tint: ['#4a3f6a', 0.4], abilities: ['e_shadow_bolt', 'e_dread'], school: 'shadow', hide: 'bare', carries: 'dim' },
  gloam_cat: { name: 'Gloam Cat', kind: 'swift', level: 20, body: 'gloam_stalker', scale: 0.85, abilities: ['e_pounce', 'e_rend'], school: 'shadow', carries: 'dim' },

  // ── Those with a name ──
  constant_heart: { name: 'The Constant Heart', title: 'Lost With All Hands', kind: 'brute', rank: 'champion', level: 17, body: 'boat_crab', scale: 1.4, abilities: ['e_sweep_round', 'e_trample', 'e_ground_slam', 'skerrow:call_brood'], hide: 'stone', carries: 'chief', loot: 'skerrow_wreck' },
  mr_lusk: { name: 'Mr Lusk', title: 'Never a Minute Late', kind: 'fighter', rank: 'champion', level: 18, body: 'pirate_captain', tint: [NAVY, 0.45], abilities: ['e_sabre_rush', 'e_sweeping_blade', 'e_volley_fire', 'skerrow:call_hands'], hide: 'mail', carries: 'chief', loot: 'skerrow_wreck' },
  late_thole: { name: 'The Late Mr Thole', title: 'Very Much Missed', kind: 'brute', rank: 'champion', level: 19, body: 'drowned', scale: 1.5, tint: [PALE, 0.65], abilities: ['e_heavy_blow', 'e_drag_down', 'e_dread', 'skerrow:call_neighbours'], hide: 'leather', carries: 'chief', loot: 'skerrow_mourned' },
  mother_tongue: { name: 'Mother Tongue', title: 'Never Forgets a Voice', kind: 'caster', rank: 'champion', level: 19, body: 'harpy', scale: 1.7, tint: ['#8a7fa0', 0.5], abilities: ['skerrow:your_name', 'e_dive', 'e_wail', 'skerrow:call_echoes'], hide: 'leather', carries: 'chief', loot: 'skerrow_weather' },
  uncle_hawser: { name: 'Uncle Hawser', title: 'Ties Things Down', kind: 'brute', rank: 'champion', level: 20, body: 'frost_giant', scale: 0.95, tint: ['#8a7a5a', 0.45], abilities: ['e_ground_slam', 'e_hurl_rock', 'skerrow:stick_fast', 'e_heavy_blow'], hide: 'leather', carries: 'chief', loot: 'skerrow_wreck' },
  chief_mourner: { name: 'The Chief Mourner', title: 'Cries for Everybody', kind: 'caster', rank: 'champion', level: 21, body: 'hollow_choir', abilities: ['e_shadow_bolt', 'e_wail', 'e_dread', 'skerrow:call_keeners'], school: 'shadow', hide: 'leather', carries: 'chief', loot: 'skerrow_mourned' },
  man_next_door: { name: 'The Man From Next Door', title: 'Only Came to Borrow a Light', kind: 'brute', rank: 'champion', level: 21, body: 'lantern_eater', scale: 1.15, abilities: ['e_ground_slam', 'e_dread', 'e_pounce', 'e_shadow_bolt'], school: 'shadow', hide: 'leather', carries: 'chief', loot: 'skerrow_mourned' },
  wedding_gale: { name: 'The Wedding Gale', title: 'Was Not Invited', kind: 'caster', rank: 'champion', level: 21, body: 'storm_elemental', scale: 1.4, tint: ['#dfe6ea', 0.5], abilities: ['e_spark', 'e_thunderclap', 'e_dive', 'skerrow:call_gusts'], school: 'arcane', hide: 'bare', carries: 'chief', loot: 'skerrow_weather' },
  the_gannet: { name: 'The Gannet', title: 'It Is Her Haven', kind: 'swift', rank: 'champion', level: 22, body: 'roc', scale: 1.4, tint: ['#e8e4d8', 0.6], abilities: ['e_dive', 'e_screech', 'e_thunderclap', 'e_maul_swipe'], hide: 'leather', carries: 'chief', loot: 'skerrow_weather' },
  // Rare ones. Nobody is sent after them.
  the_reverend: { name: 'The Reverend', title: 'Has Eaten Three Hymnals', kind: 'brute', rank: 'elite', level: 17, body: 'ram', scale: 1.5, tint: ['#3a3438', 0.7], abilities: ['e_trample', 'e_sweep_round'], carries: 'chief', tough: 1.2 },
  tuesday_conger: { name: 'The Tuesday Conger', title: 'Also Seen on Fridays', kind: 'swift', rank: 'elite', level: 17, body: 'serpent_giant', scale: 1.3, tint: ['#e6e4dc', 0.45], abilities: ['e_drag_down', 'e_venom_spray', 'e_rend'], hide: 'leather', carries: 'chief', tough: 1.2 },
  nobodys_lamp: { name: 'A Lamp With Nobody', title: 'Going Round Again', kind: 'caster', rank: 'elite', level: 21, body: 'bog_wraith', scale: 1.3, tint: ['#4a5a6a', 0.5], abilities: ['e_firebolt', 'e_dread', 'e_candle_flick'], school: 'fire', hide: 'bare', carries: 'chief', tough: 1.2 },

  // ── Below and above, in the two dungeons (NOTES.md). They stand nowhere on the land. ──
  figurehead: { name: 'The Figurehead', title: 'Off the Constant Heart', kind: 'brute', rank: 'boss', level: 19, body: 'treant', scale: 0.9, tint: ['#c04a3a', 0.4], abilities: ['e_ground_slam', 'e_heavy_blow', 'e_wail'], hide: 'stone', carries: 'chief' },
  captain_thrice: { name: 'Captain Thrice', title: 'Went Down Three Times', kind: 'fighter', rank: 'boss', level: 20, body: 'pirate_captain', scale: 1.15, abilities: ['e_sabre_rush', 'e_sweeping_blade', 'e_volley_fire', 'e_drag_down'], hide: 'mail', carries: 'chief' },
  long_wednesday: { name: 'The Long Wednesday', title: 'Went On for Nine Days', kind: 'caster', rank: 'boss', level: 21, body: 'water_elemental', scale: 1.5, tint: ['#7d8a94', 0.5], abilities: ['e_brine_bolt', 'e_geyser', 'e_drag_down'], school: 'frost', hide: 'bare', carries: 'chief' },
  rowan_night: { name: 'The Rowan Night', title: 'Eight Years in Glass', kind: 'caster', rank: 'boss', level: 22, body: 'storm_elemental', scale: 2.2, tint: ['#5a6a8a', 0.5], abilities: ['e_spark', 'e_thunderclap', 'e_eruption', 'e_frost_ring'], school: 'arcane', hide: 'leather', carries: 'chief' },
};

const base = { gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false } as const;
const call = (name: string, enemy: string, count: number, belowHp = 0.55): AbilityDraft => ({
  ...base, name, school: 'physical', target: 'none', area: { k: 'single' }, range: 30, castMs: 1300, cooldownMs: 60_000,
  effects: [{ t: 'summon', enemy: `skerrow:${enemy}`, count }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp, oncePerFight: true },
});
export const ABILITIES: Readonly<Record<string, AbilityDraft>> = {
  /** Somebody you know, calling. Break it off, or your knees listen. */
  your_name: { ...base, name: 'Your Name', school: 'arcane', target: 'enemy', area: { k: 'single' }, range: 18, castMs: 2100, cooldownMs: 14_000, interruptible: true,
    effects: [{ t: 'damage', base: 4, coeff: 1 }, { t: 'aura', aura: 'shaken', on: 'target' }], fx: { cast: 'channel', tier: 'medium' }, ai: { minRange: 0, maxRange: 18, weight: 4 } },
  stick_fast: { ...base, name: 'Stick Fast', school: 'physical', target: 'enemy', area: { k: 'aroundTarget', r: 2.8, maxTargets: 20 }, range: 13, castMs: 1400, cooldownMs: 14_000,
    effects: [{ t: 'damage', base: 2, coeff: 0.6 }, { t: 'aura', aura: 'netted', on: 'target' }], fx: { cast: 'throw', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.8 }, at: 'target' }, ai: { minRange: 0, maxRange: 13, weight: 3 } },
  /** A line of glass out of the sand. */
  splinter: { ...base, name: 'Splinter', school: 'arcane', target: 'none', area: { k: 'frontCone', r: 11, angle: 0.36, maxTargets: 20 }, range: 10, castMs: 1300, cooldownMs: 9500,
    effects: [{ t: 'damage', base: 5, coeff: 1.4 }, { t: 'aura', aura: 'bleeding', on: 'target' }], fx: { cast: 'slam', tier: 'medium' }, telegraph: { shape: { k: 'line', len: 11, width: 2.6 }, at: 'self' }, ai: { minRange: 0, maxRange: 10, weight: 4 } },
  call_brood: call('Something in the Hold', 'crabling', 3), call_hands: call('All Hands, Prompt', 'pennant_hand', 1), call_neighbours: call('So Good of You to Come', 'empty', 1), call_echoes: call('Say It Again', 'harpy', 2),
  call_keeners: call('Join In', 'keener', 1), call_gusts: call('And the Band', 'squall', 1),
};
