import type { AbilityDraft, EnemyDraft } from '../../draft.ts';

/**
 * Who one meets in the Riven. The four go about without anybody to answer them, which is what makes them
 * dangerous; those that have been settled make no sound at all. Between them people who live by cutting,
 * and beasts that went up with the land and have made the best of it.
 */
const CLEAR = '#c79aff', STEAM = '#e4eef0', DUSK = '#6a5f86', DRY = '#7a6a50', WAX = '#e8dcc0';

export const ENEMIES: Readonly<Record<string, EnemyDraft>> = {
  // ── The four, talking to themselves ──
  hearthless: { name: 'Hearthless Fire', kind: 'caster', level: 47, body: 'fire_elemental', school: 'fire', abilities: ['e_firebolt', 'e_eruption'], hide: 'bare', carries: 'fire' },
  spark: { name: 'Stray Spark', kind: 'swarm', level: 47, body: 'cinderwick', school: 'fire', abilities: ['e_candle_flick'], hide: 'bare', carries: 'none' },
  scaldling: { name: 'Scaldling', kind: 'swift', level: 47, body: 'water_elemental', scale: 0.8, tint: [STEAM, 0.6], school: 'fire', abilities: ['e_geyser', 'e_leap_at'], hide: 'bare', carries: 'water' },
  underfire: { name: 'Underfire', kind: 'brute', level: 49, body: 'magma_brute', school: 'fire', abilities: ['e_ground_slam', 'e_fire_breath'], hide: 'stone', carries: 'fire' },
  undertow: { name: 'Undertow', kind: 'brute', level: 48, body: 'water_elemental', scale: 1.05, school: 'frost', abilities: ['e_drag_down', 'e_mudwave'], hide: 'bare', carries: 'water' },
  squall: { name: 'Squall', kind: 'caster', level: 48, body: 'storm_elemental', scale: 0.9, school: 'arcane', abilities: ['e_spark', 'e_thunderclap'], hide: 'bare', carries: 'air' },
  walking_wall: { name: 'Walking Wall', kind: 'brute', level: 48, body: 'stone_elemental', scale: 0.72, abilities: ['e_lunge', 'e_heavy_blow'], hide: 'stone', carries: 'stone' },
  walking_cairn: { name: 'Walking Cairn', kind: 'brute', rank: 'elite', level: 48, body: 'stone_elemental', scale: 1.1, abilities: ['e_ground_slam', 'e_rockfall'], hide: 'stone', carries: 'stone' },
  // ── Settled. They do not call out, and nothing can be interrupted ──
  settled_fire: { name: 'Settled Fire', kind: 'brute', level: 48, body: 'frost_elemental', scale: 0.95, tint: ['#ff9a5a', 0.5], school: 'arcane', abilities: ['e_bone_cleave', 'e_sweep_round'], hide: 'stone', carries: 'clear' },
  settled_water: { name: 'Settled Water', kind: 'fighter', level: 49, body: 'frost_elemental', scale: 0.9, tint: [CLEAR, 0.5], school: 'arcane', abilities: ['e_frost_ring', 'e_heavy_blow'], hide: 'stone', carries: 'clear' },
  // ── People ──
  line_cutter: { name: 'Line-Cutter', kind: 'fighter', level: 47, body: 'cutthroat', tint: [DUSK, 0.45], abilities: ['e_dirty_cut', 'e_lunge'], hide: 'leather', carries: 'cutter' },
  cutter_bow: { name: 'Line-Cutter Lookout', kind: 'archer', level: 47, body: 'poacher', tint: [DUSK, 0.45], abilities: ['e_loose', 'e_net'], hide: 'leather', carries: 'cutter' },
  usher: { name: 'Usher of the Assize', kind: 'fighter', level: 48, body: 'rusk', tint: ['#dcdce6', 0.55], abilities: ['e_sweeping_blade', 'e_heavy_blow'], hide: 'mail', carries: 'assize' },
  pleader: { name: 'Pleader of the Assize', kind: 'caster', level: 48, body: 'cult_voice', tint: ['#d8d4cc', 0.45], school: 'arcane', abilities: ['e_spark', 'e_mend'], hide: 'bare', carries: 'assize' },
  dredger: { name: 'Dredger', kind: 'fighter', level: 48, body: 'pirate_cutlass', tint: ['#2f4668', 0.35], abilities: ['e_hook', 'e_rend'], hide: 'leather', carries: 'dredger' },
  dredger_gun: { name: 'Dredger Gunner', kind: 'archer', level: 48, body: 'pirate_gunner', tint: ['#2f4668', 0.35], abilities: ['e_loose', 'e_volley_fire'], hide: 'leather', carries: 'dredger' },
  // ── Who has not finished ──
  hauled_dead: { name: 'Hauled-Up Dead', kind: 'fighter', level: 47, body: 'drowned', tint: [DRY, 0.5], abilities: ['e_heavy_blow', 'e_rend'], hide: 'leather', carries: 'hauled', speed: 3.2, chase: 7 },
  sleeper: { name: 'Midmost Sleeper', kind: 'caster', level: 48, body: 'shade', tint: ['#8f93c4', 0.45], school: 'shadow', abilities: ['e_shadow_bolt', 'e_dread'], hide: 'bare', carries: 'sleeper' },
  juror: { name: 'Juror, Still Out', kind: 'fighter', level: 48, body: 'skeleton', scale: 1.1, tint: [WAX, 0.4], abilities: ['e_bone_cleave', 'e_sweep_round'], hide: 'mail', carries: 'assize' },
  // ── Beasts ──
  ledge_goat: { name: 'Ledge Goat', kind: 'brute', level: 47, body: 'ram', scale: 1.05, tint: ['#8a7f96', 0.4], abilities: ['e_trample'], carries: 'goat' },
  line_vulture: { name: 'Line Vulture', kind: 'swift', level: 47, body: 'carrion_bird', tint: [DUSK, 0.35], abilities: ['e_dive', 'e_rend'], carries: 'bird' },
  glass_beetle: { name: 'Glass Beetle', kind: 'brute', level: 48, body: 'beetle', tint: [CLEAR, 0.45], abilities: ['e_sweep_round', 'e_venom_spray'], hide: 'stone', carries: 'beetle' },
  lamp_moth: { name: 'Lamp Moth', kind: 'swift', level: 48, body: 'moth_giant', scale: 0.8, tint: ['#f07ad0', 0.4], abilities: ['e_dive', 'e_rot_breath'], hide: 'bare', carries: 'moth' },
  tide_crab: { name: 'Stranded Crab', kind: 'brute', level: 48, body: 'crab_giant', scale: 0.75, abilities: ['e_sweep_round', 'e_heavy_blow'], hide: 'stone', carries: 'crab' },
  seam_eel: { name: 'Seam Eel', kind: 'swift', level: 49, body: 'serpent_giant', scale: 0.6, tint: ['#4a4a6a', 0.5], abilities: ['e_venom_bite', 'e_leap_at'], hide: 'leather', carries: 'eel' },
  rift_drake: { name: 'Rift Drake', kind: 'brute', rank: 'elite', level: 49, body: 'drake_crested', tint: ['#6a4a8a', 0.6], abilities: ['e_fire_breath', 'e_dive'], hide: 'leather', carries: 'drake' },

  // ── Those with a name ──
  corin_slack: { name: 'Corin Slack', title: 'By the Fathom', kind: 'fighter', rank: 'champion', level: 48, body: 'rusk', scale: 1.12, tint: [DUSK, 0.6], abilities: ['e_sabre_rush', 'e_net', 'e_dirty_cut', 'riven:call_gang'], hide: 'leather', carries: 'chief' },
  old_simmer: { name: 'Old Simmer', title: 'Kept in One Pot', kind: 'caster', rank: 'champion', level: 48, body: 'water_elemental', scale: 1.45, tint: [STEAM, 0.7], school: 'fire', abilities: ['e_firebolt', 'e_geyser', 'e_frost_ring', 'riven:boil_over'], hide: 'bare', carries: 'chief' },
  gaffer_clear: { name: 'Gaffer Clear', title: 'Foreman of Number Four', kind: 'brute', rank: 'champion', level: 48, body: 'frost_elemental', scale: 1.4, tint: [CLEAR, 0.6], school: 'arcane', abilities: ['e_bone_cleave', 'e_rockfall', 'e_sweep_round', 'riven:call_shift'], hide: 'stone', carries: 'chief' },
  borrower: { name: 'The Borrower', title: 'A Wind With Pockets', kind: 'caster', rank: 'champion', level: 49, body: 'storm_elemental', scale: 1.5, tint: ['#7a8f6a', 0.35], school: 'arcane', abilities: ['e_spark', 'e_thunderclap', 'riven:turn_out', 'riven:call_gust'], hide: 'bare', carries: 'chief' },
  immovable: { name: 'Old Immovable', title: 'Moved Once', kind: 'brute', rank: 'champion', level: 49, body: 'stone_elemental', scale: 1.7, abilities: ['e_ground_slam', 'e_hurl_rock', 'e_kings_ring', 'riven:call_walls'], hide: 'stone', carries: 'chief' },
  lord_ormerod: { name: 'Lord Justice Ormerod', title: 'Still Sitting', kind: 'caster', rank: 'champion', level: 49, body: 'bone_mage', scale: 1.5, tint: ['#8a3a3a', 0.5], school: 'shadow', abilities: ['e_shadow_bolt', 'riven:read_out', 'e_dread', 'riven:call_ushers'], hide: 'leather', carries: 'chief' },
  ravel: { name: 'Ravel', title: 'Nests in Rope', kind: 'brute', rank: 'champion', level: 50, body: 'drake_crested', scale: 1.4, tint: ['#4a7a6a', 0.6], abilities: ['e_fire_breath', 'e_dive', 'e_sweep_round', 'riven:call_brood'], hide: 'leather', carries: 'chief' },
  last_word: { name: 'The Last Word', title: 'It Always Has It', kind: 'brute', rank: 'champion', level: 50, body: 'fire_elemental', scale: 1.75, tint: ['#ffd070', 0.3], school: 'fire', abilities: ['e_fire_breath', 'e_eruption', 'riven:and_another', 'riven:call_sparks'], hide: 'stone', carries: 'chief' },
  // Rare ones. Nobody is sent after them.
  low_tide: { name: 'Low Tide', title: 'Any Day Now', kind: 'brute', rank: 'elite', level: 49, body: 'crab_giant', scale: 1.6, tint: ['#c0b090', 0.35], abilities: ['e_sweep_round', 'e_heavy_blow', 'e_geyser'], hide: 'stone', carries: 'chief', tough: 1.2 },
  room_seven: { name: 'The Guest From Seven', title: 'Paid in Advance', kind: 'caster', rank: 'elite', level: 49, body: 'shade', scale: 1.2, tint: ['#8f93c4', 0.5], school: 'shadow', abilities: ['e_shadow_bolt', 'e_wail'], hide: 'bare', carries: 'chief', tough: 1.2 },
  lampwidow: { name: 'Lampwidow', title: 'Once Round Every Light', kind: 'swift', rank: 'elite', level: 48, body: 'moth_giant', scale: 1.5, tint: ['#7ae0f0', 0.5], abilities: ['e_dive', 'e_rot_breath'], hide: 'bare', carries: 'chief', tough: 1.2 },

  // ── Down below (see NOTES.md) ──
  watchman: { name: 'The Watchman Who Dozed', title: 'Cooper Street, Nights', kind: 'fighter', rank: 'boss', level: 49, body: 'revenant', scale: 1.4, tint: ['#7a7a5a', 0.4], abilities: ['e_sweeping_blade', 'e_heavy_blow', 'e_dread'], hide: 'mail', carries: 'chief' },
  left_on: { name: 'The Oven, Left On', title: 'Since That Evening', kind: 'brute', rank: 'boss', level: 49, body: 'magma_brute', scale: 1.3, school: 'fire', abilities: ['e_fire_breath', 'e_cinderfall', 'e_ground_slam'], hide: 'stone', carries: 'chief' },
  mattress: { name: 'The Good Mattress', title: 'Nobody Ever Got Up From It', kind: 'brute', rank: 'boss', level: 49, body: 'ooze', scale: 1.6, tint: [WAX, 0.6], abilities: ['e_ground_slam', 'e_sweep_round'], hide: 'leather', carries: 'chief' },
  seamstress: { name: 'The Seamstress', title: 'All Alterations', kind: 'caster', rank: 'boss', level: 50, body: 'silkmother', scale: 1.2, tint: [DUSK, 0.5], abilities: ['e_web_shot', 'e_venom_spray', 'e_volley_fire'], hide: 'leather', carries: 'chief' },
  good_night: { name: 'The Good Night', title: 'Everybody Slept Beautifully', kind: 'caster', rank: 'boss', level: 50, body: 'hollow_choir', scale: 1.6, tint: ['#2f3f6a', 0.6], school: 'shadow', abilities: ['e_shadow_bolt', 'e_dread', 'e_wail'], hide: 'bare', carries: 'chief' },
  plaintiff: { name: 'The Plaintiff', title: 'Fire, First Quarter', kind: 'caster', rank: 'boss', level: 50, body: 'fire_elemental', scale: 1.8, school: 'fire', abilities: ['e_firebolt', 'e_fire_breath', 'e_eruption'], hide: 'bare', carries: 'chief' },
  respondent: { name: 'The Respondent', title: 'Water, Second Quarter', kind: 'brute', rank: 'boss', level: 50, body: 'water_elemental', scale: 1.8, school: 'frost', abilities: ['e_drag_down', 'e_mudwave', 'e_frost_ring'], hide: 'bare', carries: 'chief' },
  witness: { name: 'The Witness', title: 'Stone, Third Quarter', kind: 'brute', rank: 'boss', level: 50, body: 'stone_elemental', scale: 1.7, abilities: ['e_ground_slam', 'e_rockfall', 'e_kings_ring'], hide: 'stone', carries: 'chief' },
  ruling: { name: 'The Ruling', title: 'In Force', kind: 'brute', rank: 'boss', level: 50, body: 'tomb_guardian', scale: 1.5, tint: ['#e6e2d2', 0.7], school: 'arcane', abilities: ['e_bone_cleave', 'e_ground_slam', 'e_kings_ring', 'e_dread'], hide: 'stone', carries: 'chief' },
  appeal: { name: 'The Appeal', title: 'Air, Never Settled', kind: 'caster', rank: 'boss', level: 50, body: 'storm_elemental', scale: 1.7, school: 'arcane', abilities: ['e_spark', 'e_thunderclap', 'e_dive'], hide: 'bare', carries: 'chief' },
  warden: { name: 'The Warden of the Ruling', title: 'All Four, Sworn', kind: 'brute', rank: 'boss', level: 50, body: 'rift_warden', school: 'arcane', abilities: ['e_ground_slam', 'e_eruption', 'e_frost_ring', 'e_thunderclap'], hide: 'stone', carries: 'chief' },
};

const call = (name: string, enemy: string, count: number, belowHp = 0.55): AbilityDraft => ({
  name, school: 'physical', target: 'none', area: { k: 'single' }, range: 30, castMs: 1300, cooldownMs: 60_000, gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false,
  effects: [{ t: 'summon', enemy: `riven:${enemy}`, count }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp, oncePerFight: true },
});
const own = { gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false } as const;
export const ABILITIES: Readonly<Record<string, AbilityDraft>> = {
  call_gang: call('Mind the Rope!', 'line_cutter', 1), call_shift: call('Night Shift', 'glass_beetle', 1), call_gust: call('And a Friend', 'squall', 1), call_walls: call('Make a Field', 'walking_wall', 1),
  call_ushers: call('Remove Them', 'juror', 2), call_brood: call('Loose Ends', 'line_vulture', 2), call_sparks: call('And Furthermore', 'spark', 4),
  // Simmer lifts the lid: out of its reach, or right at its feet.
  boil_over: { ...own, name: 'Boil Over', school: 'fire', target: 'none', area: { k: 'aroundSelf', r: 8.5, maxTargets: 20 }, range: 8.5, castMs: 2100, cooldownMs: 17_000,
    effects: [{ t: 'damage', base: 6, coeff: 1.7 }, { t: 'aura', aura: 'searing', on: 'target' }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'ring', inner: 3, r: 8.5 }, at: 'self' }, ai: { minRange: 0, maxRange: 8, weight: 4 } },
  // Everything it ever took off somebody, all at once: keep moving.
  turn_out: { ...own, name: 'Turn Out the Pockets', school: 'physical', target: 'none', area: { k: 'aroundTarget', r: 2.6, maxTargets: 20 }, range: 24, castMs: 1500, cooldownMs: 14_000,
    effects: [{ t: 'damage', base: 4, coeff: 1.3 }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 2.6 }, at: 'scatter', count: 5, staggerMs: 240 }, ai: { minRange: 0, maxRange: 24, weight: 5 } },
  // He reads the Ruling. Nobody should let him get to the end of a paragraph.
  read_out: { ...own, name: 'Read Out the Ruling', school: 'shadow', target: 'none', area: { k: 'aroundSelf', r: 14, maxTargets: 20 }, range: 14, castMs: 2600, cooldownMs: 16_000, interruptible: true,
    effects: [{ t: 'damage', base: 9, coeff: 2.1 }, { t: 'aura', aura: 'shaken', on: 'target' }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 14, weight: 5 } },
  // It has one more thing to say, in a straight line.
  and_another: { ...own, name: 'And Another Thing', school: 'fire', target: 'none', area: { k: 'frontCone', r: 16, angle: 0.36, maxTargets: 20 }, range: 16, castMs: 1500, cooldownMs: 9000,
    effects: [{ t: 'damage', base: 7, coeff: 1.8 }, { t: 'aura', aura: 'searing', on: 'target' }], fx: { cast: 'shout', tier: 'large' }, telegraph: { shape: { k: 'line', len: 16, width: 4 }, at: 'self' }, ai: { minRange: 0, maxRange: 15, weight: 5 } },
};
