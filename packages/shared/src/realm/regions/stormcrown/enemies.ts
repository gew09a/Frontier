import type { AbilityDraft, EnemyDraft } from '../../draft.ts';

/**
 * Who grazes above the clouds. The beasts are weather, and they are not wicked, they are overdue. The walls that kept
 * them in have got up and gone after them. The rest are people who have come a long way for something.
 */
const VIOLET = '#5a4a8a', SNOW = '#dfeaf4', SLATE = '#4a5566', OCHRE = '#a8803a', GOLD = '#e8c25a', TAR = '#2c2a30';

export const ENEMIES: Readonly<Record<string, EnemyDraft>> = {
  // ── The herd ──
  stray_squall: { name: 'Stray Squall', kind: 'swift', level: 42, body: 'storm_elemental', scale: 0.7, abilities: ['e_leap_at', 'e_thunderclap'], school: 'arcane', hide: 'bare', carries: 'weather' },
  snow_yearling: { name: 'Snow Yearling', kind: 'caster', level: 43, body: 'storm_elemental', scale: 0.8, tint: [SNOW, 0.6], abilities: ['e_frost_shard', 'e_frost_ring'], school: 'frost', hide: 'bare', carries: 'weather' },
  unmilked: { name: 'Unmilked Cloud', kind: 'brute', level: 43, body: 'storm_elemental', scale: 1.15, tint: [SLATE, 0.5], abilities: ['e_thunderclap', 'e_geyser'], school: 'arcane', hide: 'bare', carries: 'weather' },
  hail_ewe: { name: 'Hail Ewe', kind: 'fighter', level: 44, body: 'frost_elemental', scale: 0.8, tint: ['#e8f4ff', 0.4], abilities: ['e_frost_shard', 'e_volley_fire'], school: 'frost', hide: 'stone', carries: 'weather' },
  thunderhead: { name: 'Thunderhead', kind: 'brute', rank: 'elite', level: 45, body: 'storm_elemental', scale: 1.35, tint: [VIOLET, 0.55], abilities: ['e_thunderclap', 'e_eruption', 'e_spark'], school: 'arcane', hide: 'leather', carries: 'weather' },
  spark: { name: 'Spark, Second Form', kind: 'swarm', level: 42, body: 'sprite_swarm', scale: 0.6, tint: [GOLD, 0.5], abilities: ['e_candle_flick'], school: 'arcane', hide: 'bare', carries: 'none' },
  prefect: { name: 'Prefect', kind: 'caster', rank: 'elite', level: 42, body: 'storm_elemental', scale: 0.9, tint: [GOLD, 0.4], abilities: ['e_spark', 'e_thunderclap'], school: 'arcane', hide: 'bare', carries: 'weather' },
  // ── Stone that was meant to stay put ──
  scree_walker: { name: 'Scree Walker', kind: 'brute', level: 42, body: 'stone_elemental', scale: 0.75, tint: [SLATE, 0.6], abilities: ['e_rockfall', 'e_heavy_blow'], hide: 'stone', carries: 'stone' },
  fold_wall: { name: 'Fold Wall, Got Up', kind: 'brute', level: 43, body: 'stone_elemental', scale: 0.95, tint: ['#8d8a7c', 0.5], abilities: ['e_ground_slam', 'e_sweep_round'], hide: 'stone', carries: 'stone' },
  choir_stone: { name: 'Choir Stone', kind: 'brute', rank: 'elite', level: 44, body: 'stone_golem', scale: 0.85, tint: [SLATE, 0.4], abilities: ['e_wail', 'e_ground_slam', 'e_rockfall'], hide: 'stone', carries: 'stone' },
  // ── On wings ──
  storm_crow: { name: 'Storm Crow', kind: 'swift', level: 42, body: 'carrion_bird', tint: [TAR, 0.6], abilities: ['e_dive', 'e_rend'], hide: 'bare', carries: 'wing' },
  cloud_moth: { name: 'Cloud Moth', kind: 'swift', level: 42, body: 'moth_giant', tint: [SNOW, 0.6], abilities: ['e_dive', 'e_rot_breath'], hide: 'bare', carries: 'wool' },
  gale_harpy: { name: 'Gale Harpy', kind: 'swift', level: 43, body: 'harpy', tint: [SLATE, 0.4], abilities: ['e_dive', 'e_screech'], hide: 'bare', carries: 'wing' },
  roc_chick: { name: 'Roc Chick', kind: 'swift', level: 43, body: 'roc', scale: 0.5, tint: ['#d8d0c0', 0.5], abilities: ['e_dive', 'e_rend'], carries: 'wing' },
  roc: { name: 'Roc', kind: 'brute', rank: 'elite', level: 45, body: 'roc', tint: ['#8a9aa8', 0.5], abilities: ['e_dive', 'e_maul_swipe', 'e_thunderclap'], carries: 'wing' },
  weather_drake: { name: 'Weather Drake', kind: 'brute', rank: 'elite', level: 45, body: 'drake', tint: [VIOLET, 0.6], abilities: ['e_fire_breath', 'e_sweep_round', 'e_thunderclap'], school: 'arcane', carries: 'drake' },
  // ── On foot ──
  crown_ram: { name: 'Summit Ram', kind: 'brute', level: 42, body: 'ram', scale: 1.25, tint: [SNOW, 0.5], abilities: ['e_trample', 'e_heavy_blow'], carries: 'wool' },
  summit_wolf: { name: 'Summit Wolf', kind: 'swift', level: 42, body: 'snow_wolf', scale: 1.1, abilities: ['e_hamstring', 'e_leap_at'], carries: 'wolf' },
  mountain_giant: { name: 'The Neighbours', kind: 'brute', rank: 'elite', level: 46, body: 'frost_giant', scale: 0.95, abilities: ['e_ground_slam', 'e_hurl_rock', 'e_sweep_round'], hide: 'leather', carries: 'giant' },
  nearly_there: { name: 'Climber, Nearly There', kind: 'fighter', level: 43, body: 'frost_dead', abilities: ['e_heavy_blow', 'e_hook'], school: 'frost', carries: 'climber' },
  // ── From the dry valleys ──
  rain_thief: { name: 'Rain Thief', kind: 'fighter', level: 43, body: 'cutthroat', tint: [OCHRE, 0.55], abilities: ['e_dirty_cut', 'e_lunge'], carries: 'dry' },
  cloud_netter: { name: 'Cloud Netter', kind: 'archer', level: 43, body: 'poacher', tint: [OCHRE, 0.55], abilities: ['e_loose', 'e_net'], carries: 'dry' },
  well_singer: { name: 'Well Singer', kind: 'caster', level: 44, body: 'nomad_seer', tint: ['#eee6d2', 0.4], abilities: ['e_firebolt', 'e_mend'], school: 'fire', hide: 'bare', carries: 'dry' },
  // ── What people say about it ──
  mutter: { name: 'Mutter', kind: 'caster', level: 44, body: 'bog_wraith', tint: [TAR, 0.6], abilities: ['e_shadow_bolt', 'e_rot_breath'], school: 'shadow', hide: 'bare', carries: 'none' },

  // ── Those with a name ──
  headmaster: { name: 'The Headmaster', title: 'You Were Not Told to Move', kind: 'caster', rank: 'champion', level: 43, body: 'storm_elemental', scale: 1.4, tint: [GOLD, 0.5], abilities: ['e_spark', 'e_thunderclap', 'e_kings_ring', 'stormcrown:call_form'], school: 'arcane', hide: 'leather', carries: 'chief', loot: 'stormcrown_waiting' },
  number_one: { name: 'Number One', title: 'Was Here First', kind: 'fighter', rank: 'champion', level: 43, body: 'frost_dead', scale: 1.4, abilities: ['e_bone_cleave', 'e_sweep_round', 'e_frost_ring', 'stormcrown:call_behind'], school: 'frost', hide: 'mail', carries: 'chief', loot: 'stormcrown_waiting' },
  aunt_hail: { name: 'Aunt Hail', title: 'Means Well', kind: 'brute', rank: 'champion', level: 44, body: 'frost_elemental', scale: 1.35, tint: ['#e8f4ff', 0.4], abilities: ['e_volley_fire', 'e_frost_ring', 'e_ground_slam', 'stormcrown:call_ewes'], school: 'frost', hide: 'stone', carries: 'chief', loot: 'stormcrown_weather' },
  harl_dry_well: { name: 'Harl Dry-Well', title: 'Promised Them', kind: 'fighter', rank: 'champion', level: 44, body: 'rusk', scale: 1.25, tint: [OCHRE, 0.55], abilities: ['e_sabre_rush', 'e_sweeping_blade', 'e_net', 'stormcrown:call_thirsty'], hide: 'leather', carries: 'chief', loot: 'stormcrown_weather' },
  long_fold: { name: 'The Long Fold', title: 'Keeps Things In', kind: 'brute', rank: 'champion', level: 45, body: 'stone_golem', scale: 1.4, tint: ['#8d8a7c', 0.5], abilities: ['e_ground_slam', 'e_rockfall', 'e_kings_ring', 'stormcrown:call_courses'], hide: 'stone', carries: 'chief', loot: 'stormcrown_top' },
  the_mutter: { name: 'Typical', title: 'And On a Saturday', kind: 'caster', rank: 'champion', level: 45, body: 'bog_wraith', scale: 1.6, tint: [TAR, 0.65], abilities: ['e_shadow_bolt', 'e_dread', 'e_rot_breath', 'stormcrown:call_mutters'], school: 'shadow', hide: 'leather', carries: 'chief', loot: 'stormcrown_top' },
  her_upstairs: { name: 'Her Upstairs', title: 'Eats Out', kind: 'brute', rank: 'champion', level: 46, body: 'roc', scale: 1.4, tint: ['#d8d0c0', 0.6], abilities: ['e_dive', 'e_maul_swipe', 'e_thunderclap', 'stormcrown:call_brood'], carries: 'chief', loot: 'stormcrown_top' },
  // Rare ones. Nobody is sent after them.
  fine_day: { name: 'A Fine Day', title: 'Seldom Seen', kind: 'swift', rank: 'elite', level: 43, body: 'storm_elemental', scale: 1, tint: ['#fff0b8', 0.75], abilities: ['e_leap_at', 'e_thunderclap'], school: 'arcane', carries: 'chief', tough: 1.2, loot: 'stormcrown_waiting_seldom' },
  last_weeks_fog: { name: 'Last Week\'s Fog', title: 'Still Here', kind: 'brute', rank: 'elite', level: 44, body: 'storm_elemental', scale: 1.3, tint: ['#b8b8b4', 0.7], abilities: ['e_geyser', 'e_dread'], school: 'frost', carries: 'chief', tough: 1.2, loot: 'stormcrown_weather_seldom' },
  other_shoe: { name: 'The Other Shoe', title: 'Seventy-Two Years Later', kind: 'brute', rank: 'elite', level: 46, body: 'ram', scale: 1.7, tint: ['#e8dcd0', 0.6], abilities: ['e_trample', 'e_ground_slam'], carries: 'chief', tough: 1.2, loot: 'stormcrown_top_seldom' },

  // ── In the Cloud Vault and on the Anvil. Whoever builds the dungeons gives them their real fights: NOTES.md ──
  grievance: { name: 'The Grievance', title: 'And Another Thing', kind: 'caster', rank: 'boss', level: 46, body: 'eclipse_horror', scale: 0.7, abilities: ['e_shadow_bolt', 'e_dread', 'e_wail', 'e_kings_ring'], school: 'shadow', carries: 'chief' },
  old_red: { name: 'Old Red', title: 'Has Not Rained in Fifty-Five Years', kind: 'brute', rank: 'boss', level: 47, body: 'storm_elemental', scale: 2.2, tint: ['#a83a2c', 0.6], abilities: ['e_trample', 'e_thunderclap', 'e_eruption', 'e_ground_slam'], school: 'arcane', hide: 'leather', carries: 'chief' },
};

const call = (name: string, enemy: string, count: number, belowHp = 0.55): AbilityDraft => ({
  name, school: 'arcane', target: 'none', area: { k: 'single' }, range: 30, castMs: 1300, cooldownMs: 60_000, gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false,
  effects: [{ t: 'summon', enemy: `stormcrown:${enemy}`, count }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp, oncePerFight: true },
});
export const ABILITIES: Readonly<Record<string, AbilityDraft>> = {
  call_form: call('Second Form, Stand', 'spark', 4), call_behind: call('There Is a Queue', 'nearly_there', 1), call_ewes: call('Shoo', 'hail_ewe', 1), call_thirsty: call('For the Valley', 'rain_thief', 1), call_courses: call('Another Course', 'fold_wall', 1),
  call_mutters: call('Just Saying', 'mutter', 1), call_brood: call('Dinner', 'roc_chick', 2),
};
