import type { AbilityDraft, EnemyDraft } from '../../draft.ts';

/**
 * Who one meets between the falls and the pass. The clans fight by rules and in good voice. The dead only do it
 * because they are being sung. The ogres would like it to be right.
 */
const GREEN = '#3f6a3c', BLUE = '#2f5a86', RED = '#8a3a2c', PLUM = '#6a3f66', SLATE = '#6a6a68', SONG = '#b9a86a';

export const ENEMIES: Readonly<Record<string, EnemyDraft>> = {
  // ── On four legs, and on two wings ──
  hill_ram: { name: 'March Ram', kind: 'brute', level: 20, body: 'ram', scale: 1.1, abilities: ['e_trample', 'e_heavy_blow'], carries: 'fleece' },
  shaggy_bull: { name: 'Shaggy Bull', kind: 'brute', level: 21, body: 'ram', scale: 1.5, tint: ['#7a4a2c', 0.55], abilities: ['e_trample', 'e_ground_slam'], carries: 'fleece' },
  scree_wolf: { name: 'Scree Wolf', kind: 'swift', level: 20, body: 'snow_wolf', tint: [SLATE, 0.4], abilities: ['e_hamstring', 'e_leap_at'], carries: 'wolf' },
  roof_crow: { name: 'Roof Crow', kind: 'swift', level: 20, body: 'carrion_bird', scale: 0.9, tint: ['#2f3038', 0.6], abilities: ['e_dive', 'e_rend'], hide: 'bare', carries: 'crow' },
  royal_stag: { name: 'Royal Stag', kind: 'swift', level: 21, body: 'elder_stag', scale: 0.95, abilities: ['e_trample', 'e_lunge'], carries: 'stag' },
  hill_bear: { name: 'Turf Bear', kind: 'brute', level: 22, body: 'bear', scale: 1.15, tint: ['#8a6a4a', 0.35], abilities: ['e_maul_swipe', 'e_ground_slam'], carries: 'bear' },
  crag_harpy: { name: 'Crag Harpy', kind: 'swift', level: 22, body: 'harpy', tint: ['#7a5a4a', 0.5], abilities: ['e_dive', 'e_screech'], hide: 'bare', carries: 'crow' },
  fledgling: { name: 'Young Marchwing', kind: 'swift', level: 23, body: 'marchwing', scale: 0.62, abilities: ['e_dive', 'e_rend'], carries: 'wing' },
  marchwing: { name: 'Marchwing', kind: 'brute', rank: 'elite', level: 24, body: 'marchwing', scale: 1.05, abilities: ['e_dive', 'e_maul_swipe', 'e_screech'], carries: 'wing' },
  // ── The two sides ──
  tolm_raider: { name: 'Tolm Raider', kind: 'swift', level: 20, body: 'clan_raider', tint: [BLUE, 0.35], abilities: ['e_sabre_rush', 'e_rend'], carries: 'clan' },
  tolm_slinger: { name: 'Tolm Slinger', kind: 'archer', level: 20, body: 'hedge_slinger', tint: [BLUE, 0.45], abilities: ['e_rock_toss', 'e_net'], carries: 'clan' },
  varrick_raider: { name: 'Varrick Raider', kind: 'fighter', level: 21, body: 'clan_raider', tint: [GREEN, 0.35], abilities: ['e_heavy_blow', 'e_lunge'], carries: 'clan' },
  varrick_seer: { name: 'Varrick Rain-Caller', kind: 'caster', level: 21, body: 'clan_seer', tint: [GREEN, 0.35], abilities: ['e_spark', 'e_mend'], school: 'arcane', hide: 'bare', carries: 'clan' },
  hothead: { name: 'Verse Ninety-Niner', kind: 'fighter', level: 23, body: 'clan_raider', scale: 1.05, tint: [RED, 0.45], abilities: ['e_sweeping_blade', 'e_rally'], carries: 'clan' },
  red_seer: { name: 'Reciter', kind: 'caster', level: 23, body: 'clan_seer', tint: [RED, 0.45], abilities: ['e_firebolt', 'e_cinderfall'], school: 'fire', hide: 'bare', carries: 'clan' },
  // ── The trade ──
  chorus_man: { name: 'Man of the Chorus', kind: 'fighter', level: 21, body: 'cutthroat', tint: [PLUM, 0.5], abilities: ['e_dirty_cut', 'e_heavy_blow'], carries: 'chorus' },
  prompter: { name: 'Prompter', kind: 'archer', level: 21, body: 'poacher', tint: [PLUM, 0.5], abilities: ['e_loose', 'e_piercing_shot'], carries: 'chorus' },
  // ── The sung ──
  sung_dead: { name: 'Sung Dead', kind: 'fighter', level: 22, body: 'skeleton', scale: 1.05, tint: [SONG, 0.35], abilities: ['e_heavy_blow', 'e_lunge'], carries: 'sung' },
  sung_archer: { name: 'Sung Archer', kind: 'archer', level: 22, body: 'bone_archer', tint: [SONG, 0.35], abilities: ['e_loose', 'e_volley_fire'], carries: 'sung' },
  sung_hero: { name: 'Sung Hero', kind: 'brute', rank: 'elite', level: 23, body: 'revenant', tint: [SONG, 0.4], abilities: ['e_bone_cleave', 'e_sweep_round', 'e_rally'], hide: 'mail', carries: 'sung' },
  // ── Below ──
  gallery_kin: { name: 'Gallery Burrowkin', kind: 'fighter', level: 22, body: 'burrowkin', scale: 1.1, tint: [SLATE, 0.4], abilities: ['e_candle_flick', 'e_lunge'], carries: 'burrowkin' },
  gallery_fuse: { name: 'Gallery Fusetosser', kind: 'archer', level: 22, body: 'fusetosser', scale: 1.1, tint: [SLATE, 0.4], abilities: ['e_rock_toss', 'e_keg_rain'], carries: 'burrowkin' },
  pit_beetle: { name: 'Pit Beetle', kind: 'fighter', level: 22, body: 'beetle', tint: ['#a8643a', 0.5], abilities: ['e_lunge', 'e_sweep_round'], hide: 'stone', carries: 'ore' },
  pit_bats: { name: 'Pit Bats', kind: 'swift', level: 23, body: 'bat_swarm', abilities: ['e_screech', 'e_rend'], hide: 'bare', carries: 'none' },
  walking_spoil: { name: 'Walking Spoil', kind: 'brute', level: 24, body: 'stone_elemental', scale: 0.8, tint: ['#4a5566', 0.6], abilities: ['e_ground_slam', 'e_rockfall'], hide: 'stone', carries: 'ore' },
  // ── Large, and in the right ──
  march_ogre: { name: 'March Ogre', kind: 'brute', rank: 'elite', level: 23, body: 'ogre', tint: ['#7a7478', 0.4], abilities: ['e_hurl_rock', 'e_ground_slam', 'e_heavy_blow'], carries: 'ogre' },
  ogre_mason: { name: 'Ogre Mason', kind: 'brute', rank: 'elite', level: 25, body: 'ogre', scale: 1.1, tint: ['#9a9488', 0.5], abilities: ['e_rockfall', 'e_sweep_round', 'e_heavy_blow'], hide: 'stone', carries: 'ogre' },
  ogre_drummer: { name: 'Ogre Drummer', kind: 'caster', rank: 'elite', level: 25, body: 'ogre_shaman', tint: ['#7a7478', 0.4], abilities: ['e_thunderclap', 'e_spark', 'e_mend'], school: 'arcane', carries: 'ogre' },
  pass_giant: { name: 'Pass Giant', kind: 'brute', rank: 'elite', level: 25, body: 'hill_giant', scale: 0.9, abilities: ['e_ground_slam', 'e_hurl_rock', 'e_sweep_round'], hide: 'leather', carries: 'giant' },
  old_tower: { name: 'Watchtower, Never Relieved', kind: 'brute', rank: 'elite', level: 24, body: 'stone_golem', scale: 0.85, abilities: ['e_ground_slam', 'e_rockfall'], hide: 'stone', carries: 'ore' },

  // ── Those with a name ──
  old_argument: { name: 'Old Argument', title: 'Has Never Lost One', kind: 'brute', rank: 'champion', level: 21, body: 'ram', scale: 1.7, tint: ['#3a3438', 0.55], abilities: ['e_trample', 'e_ground_slam', 'e_heavy_blow', 'highmarch:call_flock'], carries: 'chief', loot: 'highmarch_grass' },
  refrain: { name: 'Refrain', title: 'You Heard Him. You Heard Him', kind: 'fighter', rank: 'champion', level: 23, body: 'rusk', scale: 1.25, tint: [PLUM, 0.5], abilities: ['e_sweeping_blade', 'e_heavy_blow', 'e_dirty_cut', 'highmarch:call_chorus'], hide: 'leather', carries: 'chief', loot: 'highmarch_song' },
  gorrin: { name: 'Gorrin Varrick', title: 'Verse Ninety-Nine', kind: 'fighter', rank: 'champion', level: 24, body: 'clan_raider', scale: 1.3, tint: [RED, 0.5], abilities: ['e_sabre_rush', 'e_sweep_round', 'e_rally', 'highmarch:call_red'], hide: 'mail', carries: 'chief', loot: 'highmarch_song' },
  kell: { name: 'Kell the Bold', title: 'Verses One to Eight', kind: 'fighter', rank: 'champion', level: 24, body: 'revenant', scale: 1.4, tint: [SONG, 0.5], abilities: ['e_bone_cleave', 'e_sabre_rush', 'e_wail', 'highmarch:call_verse'], hide: 'mail', carries: 'chief', loot: 'highmarch_song' },
  grandmother_gust: { name: 'Grandmother Gust', title: 'Sixty Helmets', kind: 'brute', rank: 'champion', level: 25, body: 'marchwing', scale: 1.5, tint: ['#e4e0d4', 0.5], abilities: ['e_dive', 'e_maul_swipe', 'e_screech', 'highmarch:call_brood'], carries: 'chief', loot: 'highmarch_top' },
  ugmund: { name: 'Ugmund', title: 'King, He Says', kind: 'brute', rank: 'champion', level: 25, body: 'ogre', scale: 1.4, tint: ['#9a5a3c', 0.45], abilities: ['e_ground_slam', 'e_hurl_rock', 'e_heavy_blow', 'highmarch:call_court'], carries: 'chief', loot: 'highmarch_top' },
  old_upright: { name: 'Old Upright', title: 'Will Move When He Is Ready', kind: 'brute', rank: 'champion', level: 26, body: 'hill_giant', scale: 1.25, tint: ['#6d6a58', 0.35], abilities: ['e_ground_slam', 'e_hurl_rock', 'e_sweep_round', 'highmarch:call_rubble'], hide: 'stone', carries: 'chief', loot: 'highmarch_top' },
  // Rare ones. Nobody is sent after them.
  ninth_cow: { name: 'The Ninth Cow', title: 'Forty Times Over the Hill', kind: 'brute', rank: 'elite', level: 22, body: 'ram', scale: 1.6, tint: ['#a8502f', 0.65], abilities: ['e_trample', 'e_sweep_round'], carries: 'chief', tough: 1.2, loot: 'highmarch_grass_seldom' },
  nobody: { name: 'Nobody in Particular', title: 'He Was There Too', kind: 'fighter', rank: 'elite', level: 23, body: 'skeleton', scale: 1.3, tint: ['#8a9094', 0.4], abilities: ['e_bone_cleave', 'e_lunge'], carries: 'chief', tough: 1.2 },
  umpires_goat: { name: 'The Umpire\'s Goat', title: 'Still Disputed', kind: 'swift', rank: 'elite', level: 21, body: 'ram', scale: 0.95, tint: ['#e8e4da', 0.6], abilities: ['e_trample', 'e_leap_at'], carries: 'chief', tough: 1.2, loot: 'highmarch_grass_seldom' },

  // ── In Griffon Shaft and the Ogre Halls. Whoever builds the dungeons gives them their real fights: NOTES.md ──
  the_load: { name: 'The Load', title: 'Eleven Weeks, Nobody to Tip It', kind: 'brute', rank: 'boss', level: 25, body: 'stone_elemental', scale: 1.4, tint: ['#4a5566', 0.6], abilities: ['e_ground_slam', 'e_rockfall', 'e_sweep_round'], hide: 'stone', carries: 'chief' },
  canary: { name: 'The Canary', title: 'Nobody Went Back For It', kind: 'swift', rank: 'boss', level: 25, body: 'harpy', scale: 2.2, tint: ['#e8c23a', 0.75], abilities: ['e_screech', 'e_dive', 'e_wail'], hide: 'leather', carries: 'chief' },
  orm: { name: 'Orm the Exact', title: 'High Mason, Ahead of Schedule', kind: 'brute', rank: 'boss', level: 26, body: 'ogre', scale: 1.5, tint: ['#9a9488', 0.6], abilities: ['e_ground_slam', 'e_rockfall', 'e_kings_ring', 'e_heavy_blow'], hide: 'stone', carries: 'chief' },
};

const call = (name: string, enemy: string, count: number, belowHp = 0.55): AbilityDraft => ({
  name, school: 'physical', target: 'none', area: { k: 'single' }, range: 30, castMs: 1300, cooldownMs: 60_000, gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false,
  effects: [{ t: 'summon', enemy: `highmarch:${enemy}`, count }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp, oncePerFight: true },
});
export const ABILITIES: Readonly<Record<string, AbilityDraft>> = {
  call_flock: call('And Another Thing', 'hill_ram', 1), call_chorus: call('All Together Now', 'chorus_man', 1), call_red: call('Ninety-Nine!', 'hothead', 1), call_verse: call('Second Verse', 'sung_dead', 2), call_brood: call('Dinner', 'fledgling', 2),
  call_court: call('Kneel, He Says', 'scree_wolf', 2), call_rubble: call('Shift', 'walking_spoil', 1),
};
