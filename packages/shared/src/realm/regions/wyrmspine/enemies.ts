import type { AbilityDraft, EnemyDraft } from '../../draft.ts';

/**
 * Dragons, those who open doors for them, and those who live on one. Each dragon has a colour, and whoever serves it
 * wears that: Farthing brass, Rattle red, Candle the white of tallow.
 */
const BONE = '#d8ccb0', RED = '#a03a2a', BRASS = '#b8923a', PALE = '#e6e0d0', EARTH = '#8a5a3c', SLATE = '#5a6470';

export const ENEMIES: Readonly<Record<string, EnemyDraft>> = {
  // ── On her ──
  marrow_man: { name: 'Marrow Man', kind: 'fighter', level: 45, body: 'cutthroat', tint: [BONE, 0.4], abilities: ['e_dirty_cut', 'e_heavy_blow'], hide: 'leather', carries: 'marrow_man' },
  marrow_slinger: { name: 'Marrow Slinger', kind: 'archer', level: 45, body: 'poacher', tint: [BONE, 0.4], abilities: ['e_rock_toss', 'e_net'], hide: 'leather', carries: 'marrow_man' },
  bone_beetle: { name: 'Bone Beetle', kind: 'swarm', level: 45, body: 'beetle', scale: 0.65, tint: [BONE, 0.6], abilities: ['e_rend'], hide: 'stone', carries: 'beetle' },
  marrow_worm: { name: 'Marrow Worm', kind: 'brute', rank: 'elite', level: 45, body: 'sand_worm', scale: 0.75, tint: [BONE, 0.5], abilities: ['e_rockfall', 'e_sweep_round'], hide: 'leather', carries: 'worm' },
  tallow: { name: 'Walking Tallow', kind: 'brute', level: 45, body: 'ooze', tint: [PALE, 0.65], abilities: ['wyrmspine:hot_fat', 'e_rot_breath'], hide: 'bare', carries: 'tallow' },
  rib_bats: { name: 'Rib Bats', kind: 'swift', level: 46, body: 'bat_swarm', tint: ['#c0c0c8', 0.6], abilities: ['e_rend', 'e_screech'], hide: 'bare', carries: 'bats' },
  // ── Of the country ──
  terrace_ram: { name: 'Terrace Ram', kind: 'brute', level: 45, body: 'ram', scale: 1.05, tint: [RED, 0.4], abilities: ['e_trample'], carries: 'ram' },
  quill_cat: { name: 'Quill Cat', kind: 'swift', level: 45, body: 'quillmane', tint: [EARTH, 0.35], abilities: ['e_pounce', 'wyrmspine:quills'], hide: 'leather', carries: 'cat' },
  carrion_judge: { name: 'Carrion Judge', kind: 'swift', level: 45, body: 'carrion_bird', scale: 1.1, tint: ['#6a4a44', 0.4], abilities: ['e_dive', 'e_rend'], hide: 'bare', carries: 'bird' },
  hoodoo: { name: 'Hoodoo', kind: 'brute', rank: 'elite', level: 46, body: 'stone_elemental', tint: ['#b0623c', 0.6], abilities: ['e_ground_slam', 'e_hurl_rock'], hide: 'stone', carries: 'stone' },
  rib_giant: { name: 'Rib Giant', kind: 'brute', rank: 'elite', level: 46, body: 'hill_giant', scale: 0.75, tint: [BONE, 0.35], abilities: ['e_ground_slam', 'e_sweep_round', 'e_hurl_rock'], hide: 'leather', carries: 'giant' },
  roc: { name: 'Shoulder Roc', kind: 'swift', rank: 'elite', level: 47, body: 'roc', scale: 0.85, tint: ['#8a6a50', 0.5], abilities: ['e_dive', 'e_screech', 'e_maul_swipe'], hide: 'leather', carries: 'bird' },
  // ── Dragons of no particular name yet, or none they would tell one ──
  tender_drakeling: { name: 'Tender Drakeling', kind: 'swift', level: 46, body: 'drakeling', tint: ['#c08a78', 0.6], abilities: ['e_leap_at', 'e_rend'], hide: 'bare', carries: 'drake' },
  ridge_drake: { name: 'Ridge Drake', kind: 'brute', rank: 'elite', level: 46, body: 'drake', tint: [EARTH, 0.6], abilities: ['e_fire_breath', 'e_sweep_round'], hide: 'mail', carries: 'drake' },
  rattle_drake: { name: 'Red Drake', kind: 'brute', rank: 'elite', level: 47, body: 'drake_crested', tint: [RED, 0.75], abilities: ['e_fire_breath', 'e_maul_swipe', 'e_dive'], school: 'fire', hide: 'mail', carries: 'drake' },
  old_drake: { name: 'Old Drake', kind: 'brute', rank: 'elite', level: 48, body: 'drake_spined', scale: 1.15, tint: [SLATE, 0.6], abilities: ['wyrmspine:last_smoke', 'e_sweep_round', 'e_maul_swipe'], hide: 'stone', carries: 'drake' },
  leftover: { name: 'Leftover', kind: 'brute', rank: 'elite', level: 49, body: 'bone_dragon', scale: 0.42, tint: ['#a89878', 0.4], abilities: ['e_bone_cleave', 'e_sweep_round', 'e_rot_breath'], hide: 'stone', carries: 'leftover' },
  // ── The upright ones, by whose door they keep ──
  under_bearer: { name: 'Farthing\'s Bearer', kind: 'fighter', level: 47, body: 'wyrmkin', tint: [BRASS, 0.65], abilities: ['e_sweeping_blade', 'e_lunge'], hide: 'mail', carries: 'wyrmkin' },
  red_bearer: { name: 'Rattle\'s Bearer', kind: 'fighter', level: 47, body: 'wyrmkin', tint: [RED, 0.7], abilities: ['e_heavy_blow', 'e_rend'], hide: 'mail', carries: 'wyrmkin' },
  ember_reader: { name: 'Rattle\'s Reader', kind: 'caster', level: 47, body: 'wyrmkin_seer', tint: [RED, 0.7], abilities: ['e_firebolt', 'e_eruption'], school: 'fire', hide: 'leather', carries: 'wyrmkin' },
  pale_bearer: { name: 'Candle\'s Bearer', kind: 'brute', level: 48, body: 'wyrmkin', scale: 1.08, tint: [PALE, 0.7], abilities: ['e_bone_cleave', 'wyrmspine:please_wait'], hide: 'stone', carries: 'wyrmkin' },
  pale_reader: { name: 'Candle\'s Reader', kind: 'caster', level: 48, body: 'wyrmkin_seer', tint: [PALE, 0.7], abilities: ['wyrmspine:reminder', 'e_kings_ring'], school: 'arcane', hide: 'leather', carries: 'wyrmkin' },
  // ── The Provident Rendering Company ──
  provident_man: { name: 'Provident Man', kind: 'fighter', level: 47, body: 'pirate_cutlass', tint: [SLATE, 0.6], abilities: ['e_hook', 'e_sweeping_blade'], hide: 'mail', carries: 'provident' },
  provident_nurse: { name: 'Provident Nurse', kind: 'caster', level: 47, body: 'cult_voice', tint: ['#d8d4cc', 0.6], abilities: ['e_frost_shard', 'e_mend'], school: 'frost', hide: 'bare', carries: 'provident' },
  night_borer: { name: 'Night Borer', kind: 'brute', level: 47, body: 'burrowkin', scale: 1.5, tint: [SLATE, 0.5], abilities: ['e_heavy_blow', 'e_toss_keg'], hide: 'leather', carries: 'provident' },

  // ── Those with a name ──
  weathercock: { name: 'Weathercock', title: 'Whichever Way It Blows', kind: 'swift', rank: 'champion', level: 46, body: 'drake_crested', scale: 1.3, tint: ['#3f8f8a', 0.65], abilities: ['e_dive', 'e_fire_breath', 'e_screech', 'wyrmspine:gust'], school: 'fire', hide: 'leather', carries: 'chief' },
  tallow_alderman: { name: 'The Tallow Alderman', title: 'Still Has the Chain On', kind: 'brute', rank: 'champion', level: 46, body: 'ooze', scale: 2, tint: [PALE, 0.7], abilities: ['wyrmspine:hot_fat', 'e_mudwave', 'e_drag_down', 'wyrmspine:call_council'], hide: 'leather', carries: 'chief' },
  corporal_marrow: { name: 'Corporal Marrow', title: 'Helps Himself', kind: 'fighter', rank: 'champion', level: 46, body: 'rusk', scale: 1.2, tint: [BONE, 0.45], abilities: ['e_sabre_rush', 'e_sweeping_blade', 'e_net', 'wyrmspine:call_marrow'], hide: 'mail', carries: 'chief' },
  mother_knuckle: { name: 'Mother Knuckle', title: 'Has the Whole Hand', kind: 'brute', rank: 'champion', level: 47, body: 'hill_giant', scale: 1.15, tint: [BONE, 0.45], abilities: ['e_ground_slam', 'e_hurl_rock', 'e_sweep_round', 'wyrmspine:call_beetles'], hide: 'stone', carries: 'chief' },
  rattle: { name: 'Rattle', title: 'Five, All Told', kind: 'brute', rank: 'champion', level: 48, body: 'wyrm', scale: 0.62, tint: [RED, 0.8], abilities: ['wyrmspine:great_breath', 'e_sweep_round', 'e_cinderfall', 'wyrmspine:call_reds'], school: 'fire', hide: 'stone', carries: 'chief', tough: 1.15 },
  night_foreman: { name: 'The Night Foreman', title: 'Nobody Heard a Thing', kind: 'brute', rank: 'champion', level: 48, body: 'tallowick', scale: 1.5, tint: [SLATE, 0.55], abilities: ['e_keg_rain', 'e_ground_slam', 'e_rally', 'wyrmspine:call_borers'], hide: 'mail', carries: 'chief' },
  farthing: { name: 'Farthing', title: 'Just Popping Out', kind: 'caster', rank: 'champion', level: 49, body: 'wyrm', scale: 0.55, tint: [BRASS, 0.8], abilities: ['wyrmspine:bright_side', 'e_sweep_round', 'wyrmspine:small_change', 'e_dive', 'wyrmspine:call_farthings'], school: 'fire', hide: 'stone', carries: 'chief', tough: 1.15 },
  third_notice: { name: 'Bailiff Third-Notice', title: 'There Is No Fourth', kind: 'caster', rank: 'champion', level: 49, body: 'wyrmkin_seer', scale: 1.5, tint: [PALE, 0.75], abilities: ['wyrmspine:reminder', 'e_kings_ring', 'wyrmspine:please_wait', 'wyrmspine:call_pale'], school: 'arcane', hide: 'mail', carries: 'chief' },
  candle: { name: 'Candle', title: 'The Eldest, to Whom It Is Owed', kind: 'caster', rank: 'boss', level: 50, body: 'wyrm_horned', scale: 1, tint: [PALE, 0.8], abilities: ['wyrmspine:gutter', 'wyrmspine:all_of_it_back', 'wyrmspine:great_breath', 'e_sweep_round', 'wyrmspine:draw_in', 'wyrmspine:call_pale'], school: 'fire', hide: 'stone', carries: 'chief', tough: 0.8, fierce: 0.9 },
  // Rare ones. Nobody is sent after them.
  thimble: { name: 'Thimble', title: 'Do Not Laugh', kind: 'swift', rank: 'elite', level: 46, body: 'drakeling', scale: 0.8, tint: ['#c8d0d8', 0.8], abilities: ['e_leap_at', 'e_fire_breath', 'e_rend'], school: 'fire', hide: 'stone', carries: 'chief', tough: 1.25 },
  left_boot: { name: 'Left Boot', title: 'Looking for the Other', kind: 'brute', rank: 'elite', level: 47, body: 'drake', scale: 1.25, tint: ['#5a3a2a', 0.75], abilities: ['e_ground_slam', 'e_sweep_round', 'e_fire_breath'], hide: 'mail', carries: 'chief', tough: 1.2 },
  second_helping: { name: 'Second Helping', title: 'There Was Some Left', kind: 'brute', rank: 'elite', level: 50, body: 'bone_dragon', scale: 0.6, tint: ['#8fb0c0', 0.3], abilities: ['e_bone_cleave', 'e_sweep_round', 'e_rot_breath'], hide: 'stone', carries: 'chief', tough: 1.2 },

  // ── Below: in the dungeons only. Their fights are built there, from NOTES.md ──
  the_crane: { name: 'The Crane', title: 'Lifts Her Cousins', kind: 'brute', rank: 'boss', level: 48, body: 'bone_dragon', scale: 0.9, abilities: ['e_bone_cleave', 'e_sweep_round', 'e_hook'], hide: 'stone', carries: 'chief' },
  director_penniman: { name: 'Director Penniman', title: 'Kept Excellent Records', kind: 'caster', rank: 'boss', level: 49, body: 'champion', scale: 1.1, tint: [SLATE, 0.5], abilities: ['wyrmspine:small_change', 'e_kings_ring', 'e_dread_bolt'], hide: 'mail', carries: 'chief' },
  seconds: { name: 'Seconds', title: 'Nobody Could Manage It', kind: 'brute', rank: 'boss', level: 50, body: 'bone_dragon', scale: 1.15, tint: ['#a89878', 0.4], abilities: ['e_bone_cleave', 'e_rot_breath', 'e_sweep_round'], hide: 'stone', carries: 'chief' },
};

const call = (name: string, enemy: string, count: number, belowHp = 0.55): AbilityDraft => ({
  name, school: 'physical', target: 'none', area: { k: 'single' }, range: 30, castMs: 1300, cooldownMs: 60_000, gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false,
  effects: [{ t: 'summon', enemy: `wyrmspine:${enemy}`, count }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp, oncePerFight: true },
});
const base = { gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false } as const;

export const ABILITIES: Readonly<Record<string, AbilityDraft>> = {
  // ── The great ones ──
  /** Long and narrow enough to walk out of, if one starts at once. */
  great_breath: { ...base, name: 'Great Breath', school: 'fire', target: 'none', area: { k: 'frontCone', r: 15, angle: 0.95, maxTargets: 20 }, range: 14, castMs: 2200, cooldownMs: 13_000, effects: [{ t: 'damage', base: 8, coeff: 1.95 }, { t: 'aura', aura: 'searing', on: 'target' }], fx: { cast: 'shout', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 15, angle: 0.95 }, at: 'self' }, ai: { minRange: 0, maxRange: 14, weight: 5 } },
  gust: { ...base, name: 'Change of Wind', school: 'physical', target: 'none', area: { k: 'aroundSelf', r: 7, maxTargets: 20 }, range: 7, castMs: 1500, cooldownMs: 12_000, effects: [{ t: 'damage', base: 5, coeff: 1.4 }, { t: 'aura', aura: 'hamstrung', on: 'target' }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 7 }, at: 'self' }, ai: { minRange: 0, maxRange: 6.5, weight: 4 } },
  /** Farthing shows one the bright side: safe close to him, which is just where he wants one. */
  bright_side: { ...base, name: 'The Bright Side', school: 'fire', target: 'none', area: { k: 'aroundSelf', r: 11, maxTargets: 20 }, range: 11, castMs: 2000, cooldownMs: 15_000, effects: [{ t: 'damage', base: 7, coeff: 1.7 }, { t: 'aura', aura: 'searing', on: 'target' }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'ring', inner: 4.4, r: 11 }, at: 'self' }, ai: { minRange: 0, maxRange: 10.5, weight: 5 } },
  small_change: { ...base, name: 'Small Change', school: 'fire', target: 'none', area: { k: 'aroundTarget', r: 2.6, maxTargets: 20 }, range: 24, castMs: 1600, cooldownMs: 12_000, effects: [{ t: 'damage', base: 5, coeff: 1.35 }], fx: { cast: 'throw', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.6 }, at: 'scatter', count: 6, staggerMs: 200 }, ai: { minRange: 0, maxRange: 24, weight: 4 } },
  /** Candle, nearly out: a bolt one may stop, wax that rings her round, and everything called in at once. */
  gutter: { ...base, name: 'Gutter', school: 'fire', target: 'enemy', area: { k: 'single' }, range: 22, castMs: 2000, cooldownMs: 0, projectileSpeed: 20, interruptible: true, effects: [{ t: 'damage', base: 5, coeff: 1.2 }], fx: { cast: 'channel', tier: 'medium' }, ai: { minRange: 0, maxRange: 22, weight: 3 } },
  draw_in: { ...base, name: 'Draw In', school: 'fire', target: 'none', area: { k: 'aroundSelf', r: 13, maxTargets: 20 }, range: 13, castMs: 2400, cooldownMs: 18_000, effects: [{ t: 'damage', base: 8, coeff: 1.9 }, { t: 'aura', aura: 'chilled', on: 'target' }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'ring', inner: 5, r: 13 }, at: 'self' }, ai: { minRange: 0, maxRange: 12.5, weight: 5 } },
  all_of_it_back: { ...base, name: 'All of It, Please', school: 'fire', target: 'none', area: { k: 'aroundTarget', r: 3.2, maxTargets: 20 }, range: 28, castMs: 2000, cooldownMs: 17_000, effects: [{ t: 'damage', base: 7, coeff: 1.6 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 3.2 }, at: 'scatter', count: 7, staggerMs: 240 }, ai: { minRange: 0, maxRange: 28, weight: 5 } },
  /** What an old one has left. */
  last_smoke: { ...base, name: 'Last of the Smoke', school: 'shadow', target: 'none', area: { k: 'frontCone', r: 9, angle: 1.1, maxTargets: 20 }, range: 9, castMs: 1500, cooldownMs: 10_000, effects: [{ t: 'damage', base: 4, coeff: 1.25 }, { t: 'aura', aura: 'shaken', on: 'target' }], fx: { cast: 'shout', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 9, angle: 1.1 }, at: 'self' }, ai: { minRange: 0, maxRange: 8.5, weight: 4 } },
  // ── The upright ones have manners ──
  please_wait: { ...base, name: 'If You Would Wait Here', school: 'physical', target: 'enemy', area: { k: 'aroundTarget', r: 2.8, maxTargets: 20 }, range: 14, castMs: 1500, cooldownMs: 14_000, effects: [{ t: 'damage', base: 3, coeff: 0.9 }, { t: 'aura', aura: 'grasped', on: 'target' }], fx: { cast: 'slam', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.8 }, at: 'target' }, ai: { minRange: 0, maxRange: 14, weight: 3 } },
  reminder: { ...base, name: 'A Reminder', school: 'arcane', target: 'enemy', area: { k: 'single' }, range: 21, castMs: 1900, cooldownMs: 0, projectileSpeed: 21, interruptible: true, effects: [{ t: 'damage', base: 4, coeff: 1.15 }], fx: { cast: 'channel', tier: 'medium' }, ai: { minRange: 0, maxRange: 21, weight: 4 } },
  // ── Of the country ──
  quills: { ...base, name: 'Quills', school: 'physical', target: 'none', area: { k: 'frontCone', r: 10, angle: 0.8, maxTargets: 20 }, range: 10, castMs: 1300, cooldownMs: 11_000, effects: [{ t: 'damage', base: 4, coeff: 1.25 }, { t: 'aura', aura: 'bleeding', on: 'target' }], fx: { cast: 'shoot', tier: 'medium' }, telegraph: { shape: { k: 'cone', r: 10, angle: 0.8 }, at: 'self' }, ai: { minRange: 0, maxRange: 9.5, weight: 4 } },
  hot_fat: { ...base, name: 'Hot Fat', school: 'fire', target: 'enemy', area: { k: 'aroundTarget', r: 2.8, maxTargets: 20 }, range: 16, castMs: 1500, cooldownMs: 11_000, effects: [{ t: 'damage', base: 4, coeff: 1.35 }, { t: 'aura', aura: 'hot_wax', on: 'target' }], fx: { cast: 'throw', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.8 }, at: 'target' }, ai: { minRange: 0, maxRange: 16, weight: 4 } },
  call_council: call('A Quorum', 'tallow', 1), call_marrow: call('Mind the Cart', 'marrow_man', 1), call_beetles: call('Out From Under', 'bone_beetle', 3), call_reds: call('Come Here to Me', 'tender_drakeling', 1), call_borers: call('All Right, Lads', 'night_borer', 1),
  call_farthings: call('My Associates', 'under_bearer', 1), call_pale: call('If You Would', 'pale_bearer', 1),
};
