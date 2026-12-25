import type { AbilityDraft, EnemyDraft } from '../../draft.ts';

/**
 * Who one meets where the river stops. In the north whatever lives in reeds; in the middle whatever was laid in
 * the peat to keep and has been dug up; toward the sea the hags and the withy men they weave to help them hold.
 */
const REED = '#8f8a55', PEAT = '#7a6a50', GREEN = '#5f8f7a', COMPANY = '#7d8794', FLOUR = '#d8d2c2';

export const ENEMIES: Readonly<Record<string, EnemyDraft>> = {
  // ── Reeds and water ──
  elver: { name: 'Elver', kind: 'swarm', level: 12, body: 'serpent_giant', scale: 0.28, abilities: ['e_lunge'], hide: 'bare', carries: 'eel' },
  long_eel: { name: 'Long Eel', kind: 'swift', level: 13, body: 'serpent_giant', scale: 0.55, tint: ['#4f5a48', 0.4], abilities: ['e_hamstring', 'e_lunge'], hide: 'bare', carries: 'eel' },
  bittern: { name: 'Bull Bittern', kind: 'swift', level: 12, body: 'carrion_bird', tint: [REED, 0.55], abilities: ['e_screech', 'e_rend'], hide: 'bare', carries: 'bird' },
  kettle_toad: { name: 'Kettle Toad', kind: 'brute', level: 13, body: 'frog_giant', scale: 0.6, tint: [REED, 0.3], abilities: ['e_pounce', 'e_rot_breath'], hide: 'leather', carries: 'toad' },
  driftjaw: { name: 'Driftjaw', kind: 'brute', level: 13, body: 'mirejaw', scale: 0.85, tint: ['#6b5a45', 0.45], abilities: ['e_maul_swipe', 'e_lunge'], hide: 'mail', carries: 'jaw' },
  lantern_moth: { name: 'Lantern Moth', kind: 'caster', level: 12, body: 'moth_giant', tint: ['#e0c070', 0.45], abilities: ['e_spark', 'e_venom_spray'], hide: 'bare', carries: 'moth' },
  cockle_crab: { name: 'Cockle Crab', kind: 'brute', level: 13, body: 'crab_giant', scale: 0.6, tint: ['#a08c74', 0.35], abilities: ['e_sweep_round'], hide: 'stone', carries: 'crab' },
  slub: { name: 'Slub', kind: 'brute', level: 15, body: 'ooze', tint: [PEAT, 0.5], abilities: ['e_rot_breath', 'e_mudwave'], school: 'nature', hide: 'bare', carries: 'slub' },
  oak_root: { name: 'Walking Root', kind: 'brute', rank: 'elite', level: 15, body: 'treant', scale: 0.8, tint: ['#6d6a58', 0.4], abilities: ['e_ground_slam', 'e_grave_grasp'], hide: 'stone', carries: 'root' },
  standing_water: { name: 'Standing Water', kind: 'caster', level: 17, body: 'water_elemental', tint: [GREEN, 0.4], abilities: ['e_brine_bolt', 'e_geyser', 'e_frost_ring'], school: 'frost', hide: 'bare', carries: 'water' },
  // ── The congregation ──
  pew_bogling: { name: 'Pew Bogling', kind: 'fighter', level: 12, body: 'bogling', tint: [REED, 0.3], abilities: ['e_bog_leap'], hide: 'bare', carries: 'bogling' },
  bogling_deacon: { name: 'Bogling Deacon', kind: 'caster', level: 12, body: 'bogling_caller', tint: [REED, 0.3], abilities: ['e_brine_bolt', 'e_mend'], hide: 'bare', carries: 'bogling' },
  bogling_beadle: { name: 'Bogling Beadle', kind: 'brute', rank: 'elite', level: 14, body: 'mudwallow', scale: 0.62, tint: [REED, 0.3], abilities: ['e_ground_slam', 'e_mudwave'], carries: 'bogling' },
  // ── Those who cannot wait ──
  hurrier: { name: 'Hurrier', kind: 'fighter', level: 13, body: 'cutthroat', tint: ['#5a6650', 0.45], abilities: ['e_hook', 'e_dirty_cut'], hide: 'leather', carries: 'hurrier' },
  grappler: { name: 'Hurry Grappler', kind: 'archer', level: 13, body: 'poacher', tint: ['#5a6650', 0.45], abilities: ['e_loose', 'e_net'], hide: 'leather', carries: 'hurrier' },
  leveller: { name: 'Leveller', kind: 'fighter', level: 15, body: 'skirmisher', tint: [COMPANY, 0.5], abilities: ['e_heavy_blow', 'e_rally'], hide: 'mail', carries: 'leveller' },
  sapper: { name: 'Leveller Sapper', kind: 'archer', level: 15, body: 'poacher', tint: [COMPANY, 0.5], abilities: ['e_rock_toss', 'e_keg_rain'], hide: 'leather', carries: 'leveller' },
  // ── Laid to keep ──
  peat_man: { name: 'Peat Man', kind: 'fighter', level: 13, body: 'drowned', tint: [PEAT, 0.55], abilities: ['e_heavy_blow', 'e_grave_grasp'], hide: 'leather', carries: 'peat', speed: 3.2, chase: 7 },
  marsh_light: { name: 'Marsh Light', kind: 'caster', level: 14, body: 'bog_wraith', scale: 0.85, abilities: ['e_shadow_bolt', 'e_candle_flick'], school: 'shadow', hide: 'bare', carries: 'light' },
  staked_man: { name: 'Staked Man', kind: 'brute', rank: 'elite', level: 15, body: 'barrow_guard', tint: [PEAT, 0.6], abilities: ['e_bone_cleave', 'e_sweep_round', 'e_grave_grasp'], hide: 'leather', carries: 'peat' },
  settled: { name: 'Settled Dead', kind: 'fighter', level: 15, body: 'drowned', tint: [GREEN, 0.45], abilities: ['e_heavy_blow', 'e_rend'], hide: 'leather', carries: 'settled', speed: 3.4, chase: 7.1 },
  late_passenger: { name: 'Late Passenger', kind: 'caster', level: 15, body: 'drowned_monk', tint: ['#5a6a8a', 0.45], abilities: ['e_brine_bolt', 'e_drag_down'], hide: 'bare', carries: 'settled' },
  grist_man: { name: 'Grist Man', kind: 'brute', level: 16, body: 'drowned', scale: 1.15, tint: [FLOUR, 0.7], abilities: ['e_ground_slam', 'e_heavy_blow'], hide: 'leather', carries: 'grist' },
  // ── Those who keep it ──
  fen_hag: { name: 'Fen Hag', kind: 'caster', level: 15, body: 'fen_hag', abilities: ['e_shadow_bolt', 'e_web_shot', 'e_mend'], school: 'shadow', hide: 'bare', carries: 'hag' },
  elder_hand: { name: 'Elder Hand', kind: 'caster', rank: 'elite', level: 17, body: 'fen_hag', scale: 1.2, tint: ['#8f98a0', 0.45], abilities: ['e_shadow_bolt', 'e_wail', 'e_drag_down'], school: 'shadow', hide: 'leather', carries: 'hag' },
  hurdle_man: { name: 'Hurdle Man', kind: 'fighter', level: 15, body: 'osier', abilities: ['e_sweep_round', 'sallowfen:woven_in'], hide: 'leather', carries: 'withy' },

  // ── Those with a name ──
  pike_hurry: { name: 'Pike Hurry', title: 'Who Cannot Wait', kind: 'fighter', rank: 'champion', level: 14, body: 'rusk', scale: 1.15, tint: ['#5a6650', 0.5], abilities: ['e_sabre_rush', 'e_hook', 'e_sweeping_blade', 'sallowfen:call_hurry'], hide: 'mail', carries: 'chief' },
  item_forty: { name: 'Item Forty', title: 'Entered as Timber', kind: 'brute', rank: 'champion', level: 14, body: 'mirejaw', scale: 1.5, tint: ['#6b5a45', 0.5], abilities: ['e_maul_swipe', 'e_trample', 'e_drag_down'], hide: 'mail', carries: 'chief' },
  old_compline: { name: 'Old Compline', title: 'Who Ate the Bell', kind: 'brute', rank: 'champion', level: 14, body: 'frog_giant', scale: 1.6, abilities: ['sallowfen:toll', 'e_pounce', 'e_rot_breath', 'sallowfen:call_flock'], hide: 'leather', carries: 'chief' },
  first_nay: { name: 'The First Nay', title: 'Voted Against', kind: 'brute', rank: 'champion', level: 15, body: 'barrow_guard', scale: 1.5, tint: [PEAT, 0.65], abilities: ['e_bone_cleave', 'e_grave_grasp', 'e_kings_ring', 'sallowfen:call_nays'], hide: 'mail', carries: 'chief' },
  goody_lack: { name: 'Goody Lack', title: 'Keeps the Living Too', kind: 'caster', rank: 'champion', level: 16, body: 'fen_hag', scale: 1.5, tint: ['#7a5a6a', 0.45], abilities: ['e_shadow_bolt', 'sallowfen:woven_in', 'e_dread', 'sallowfen:call_hurdle'], school: 'shadow', hide: 'leather', carries: 'chief' },
  captain_flatt: { name: 'Captain Flatt', title: 'Likes a Straight Line', kind: 'fighter', rank: 'champion', level: 16, body: 'champion', scale: 1.1, tint: [COMPANY, 0.5], abilities: ['sallowfen:straight_line', 'e_ground_slam', 'e_keg_rain', 'e_rally'], hide: 'mail', carries: 'chief' },
  reeve_tobias: { name: 'Reeve Tobias', title: 'Still Looking for a Light', kind: 'caster', rank: 'champion', level: 17, body: 'revenant', scale: 1.3, tint: [GREEN, 0.5], abilities: ['e_shadow_bolt', 'e_heavy_blow', 'e_dread', 'e_wail'], school: 'shadow', hide: 'mail', carries: 'chief' },
  nineteenth_hurdle: { name: 'The Nineteenth Hurdle', title: 'Has Never Let Go', kind: 'brute', rank: 'champion', level: 17, body: 'osier', scale: 2.2, abilities: ['e_sweep_round', 'sallowfen:woven_in', 'e_ground_slam', 'sallowfen:call_hurdle'], hide: 'stone', carries: 'chief' },
  undertow: { name: 'The Undertow', title: 'It Only Wants to Get Past', kind: 'caster', rank: 'champion', level: 18, body: 'water_elemental', scale: 1.8, abilities: ['e_brine_bolt', 'e_geyser', 'e_frost_ring', 'e_drag_down'], school: 'frost', hide: 'bare', carries: 'chief' },
  // Rare ones. Nobody is sent after them.
  lost_property: { name: 'Lost Property', title: 'Unclaimed', kind: 'brute', rank: 'elite', level: 15, body: 'ooze', scale: 1.5, tint: ['#9a8f60', 0.4], abilities: ['e_rot_breath', 'e_mudwave'], school: 'nature', hide: 'leather', carries: 'chief', tough: 1.2 },
  whitejaw: { name: 'Whitejaw', title: 'Nobody Has Picked Up Twice', kind: 'brute', rank: 'elite', level: 16, body: 'mirejaw', scale: 1.4, tint: ['#e8e4d8', 0.7], abilities: ['e_maul_swipe', 'e_drag_down'], hide: 'mail', carries: 'chief', tough: 1.2 },
  good_intent: { name: 'The Good Intent', title: 'Out of Wethercross, Overdue', kind: 'brute', rank: 'elite', level: 17, body: 'crab_giant', scale: 1.4, abilities: ['e_sweep_round', 'e_heavy_blow', 'e_trample'], hide: 'stone', carries: 'chief', tough: 1.2 },

  // ── Below, in the two dungeons (NOTES.md). They stand nowhere on the land. ──
  weigher: { name: 'The Weigher', title: 'Short Measure', kind: 'caster', rank: 'boss', level: 15, body: 'bone_mage', scale: 1.4, tint: [PEAT, 0.5], abilities: ['e_grave_bolt', 'e_rockfall', 'e_mend'], school: 'shadow', carries: 'chief' },
  old_grist: { name: 'Old Grist', title: 'What Did Not Go Through', kind: 'brute', rank: 'boss', level: 16, body: 'charnel_hulk', scale: 1.2, tint: [FLOUR, 0.3], abilities: ['e_ground_slam', 'e_heavy_blow', 'e_cinderfall'], carries: 'chief' },
  miller: { name: 'Quern', title: 'The Miller', kind: 'brute', rank: 'boss', level: 17, body: 'revenant', scale: 1.4, tint: [FLOUR, 0.7], abilities: ['e_kings_ring', 'e_bone_cleave', 'e_ground_slam'], hide: 'mail', carries: 'chief' },
  aunt_linen: { name: 'Aunt Linen', title: 'Tucks Them In', kind: 'caster', rank: 'boss', level: 17, body: 'fen_hag', scale: 1.4, tint: [FLOUR, 0.6], abilities: ['e_shadow_bolt', 'e_web_shot', 'e_mend'], school: 'shadow', carries: 'chief' },
  hagmother: { name: 'Sabeth', title: 'The Hagmother', kind: 'caster', rank: 'boss', level: 18, body: 'fen_hag', scale: 2.2, abilities: ['e_shadow_bolt', 'e_drag_down', 'e_wail', 'sallowfen:woven_in'], school: 'shadow', hide: 'stone', carries: 'chief' },
};

const base = { gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false } as const;
/** For help, and only when there is more than one against them: mostly one comes alone. */
const call = (name: string, enemy: string, count: number, belowHp = 0.55): AbilityDraft => ({
  ...base, name, school: 'physical', target: 'none', area: { k: 'single' }, range: 30, castMs: 1300, cooldownMs: 60_000,
  effects: [{ t: 'summon', enemy: `sallowfen:${enemy}`, count }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp, oncePerFight: true, minFoes: 2 },
});
export const ABILITIES: Readonly<Record<string, AbilityDraft>> = {
  /** The bell inside it. Close to the toad one hardly hears it. */
  toll: { ...base, name: 'Compline', school: 'arcane', target: 'none', area: { k: 'aroundSelf', r: 10, maxTargets: 20 }, range: 10, castMs: 1900, cooldownMs: 14_000,
    effects: [{ t: 'damage', base: 6, coeff: 1.6 }, { t: 'aura', aura: 'shaken', on: 'target' }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'ring', inner: 3.8, r: 10 }, at: 'self' }, ai: { minRange: 0, maxRange: 10, weight: 5 } },
  /** Withies out of the ground. */
  woven_in: { ...base, name: 'Woven In', school: 'nature', target: 'enemy', area: { k: 'aroundTarget', r: 2.6, maxTargets: 20 }, range: 14, castMs: 1400, cooldownMs: 15_000,
    effects: [{ t: 'damage', base: 2, coeff: 0.6 }, { t: 'aura', aura: 'netted', on: 'target' }], fx: { cast: 'throw', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.6 }, at: 'target' }, ai: { minRange: 0, maxRange: 14, weight: 3 } },
  straight_line: { ...base, name: 'Straight Line', school: 'physical', target: 'none', area: { k: 'frontCone', r: 15, angle: 0.36, maxTargets: 20 }, range: 14, castMs: 1500, cooldownMs: 9000,
    effects: [{ t: 'dash', dir: 'forward', distance: 12, seconds: 0.45, hop: 0 }, { t: 'damage', base: 7, coeff: 1.7 }], fx: { cast: 'dash', tier: 'large' }, telegraph: { shape: { k: 'line', len: 14, width: 3.4 }, at: 'self' }, ai: { minRange: 3, maxRange: 14, weight: 5 } },
  call_hurry: call('Hurry Up', 'hurrier', 1), call_flock: call('Evensong', 'pew_bogling', 2), call_nays: call('Any More Against?', 'peat_man', 2), call_hurdle: call('A Pair of Hands', 'hurdle_man', 1),
};
