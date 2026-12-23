import type { AbilityDraft, EnemyDraft } from '../../draft.ts';

/**
 * Who one meets round the lake. Beasts and bad neighbours near the towns; what came off the saw at the
 * sheds; and the further north, the more one is in somebody's house. The giants fight like people who have
 * found a mouse in the flour.
 */
const SNOW = '#e6edf2', ICE = '#a9d9ec', DEEP = '#4f7f9c', FELT = '#8c6f52', GREASE = '#8f8466', TEAL = '#3f6f78';

export const ENEMIES: Readonly<Record<string, EnemyDraft>> = {
  // ── On four legs ──
  shore_wolf: { name: 'Shore Wolf', kind: 'swift', level: 30, body: 'snow_wolf', abilities: ['e_hamstring', 'e_leap_at'], carries: 'winter_fur' },
  trace_wolf: { name: 'Trace Wolf', kind: 'swift', level: 31, body: 'snow_wolf', scale: 1.08, tint: [FELT, 0.35], abilities: ['e_hamstring', 'e_rally'], carries: 'winter_fur' },
  rime_hog: { name: 'Rime Hog', kind: 'brute', level: 30, body: 'boar', scale: 1.2, tint: [SNOW, 0.55], abilities: ['e_boar_charge', 'e_maul_swipe'], carries: 'winter_meat' },
  rag_elk: { name: 'Rag Elk', kind: 'brute', level: 32, body: 'elder_stag', tint: [FELT, 0.3], abilities: ['e_trample', 'e_heavy_blow'], carries: 'winter_meat' },
  lake_bear: { name: 'Lake Bear', kind: 'brute', rank: 'elite', level: 32, body: 'bear', scale: 1.35, tint: [SNOW, 0.75], abilities: ['e_maul_swipe', 'e_ground_slam'], carries: 'winter_fur' },
  gut_crow: { name: 'Gut Crow', kind: 'swift', level: 31, body: 'carrion_bird', tint: ['#5a6470', 0.4], abilities: ['e_dive', 'e_rend'], hide: 'bare', carries: 'winter_meat' },
  sawn_bull: { name: 'Sawn Bull', kind: 'brute', rank: 'elite', level: 33, body: 'mammoth', scale: 0.85, abilities: ['e_trample', 'e_ground_slam'], carries: 'winter_fur' },
  // ── Out of the water ──
  knocker: { name: 'Hole Knocker', kind: 'fighter', level: 31, body: 'bogling', tint: [ICE, 0.5], abilities: ['e_bog_leap', 'e_heavy_blow'], hide: 'bare', carries: 'under' },
  knock_caller: { name: 'Knocker Drummer', kind: 'caster', level: 31, body: 'bogling_caller', tint: [ICE, 0.5], abilities: ['e_frost_shard', 'e_geyser'], hide: 'bare', carries: 'under' },
  stove_crab: { name: 'Stove Crab', kind: 'brute', level: 32, body: 'crab_giant', scale: 0.7, tint: [DEEP, 0.4], abilities: ['e_sweep_round', 'e_drag_down'], hide: 'stone', carries: 'under' },
  // ── Out of the sheds ──
  shiver: { name: 'Shiver', kind: 'swarm', level: 31, body: 'frost_elemental', scale: 0.5, abilities: ['e_lunge'], school: 'frost', hide: 'bare', carries: 'old_ice' },
  old_cold: { name: 'Old Cold', kind: 'caster', level: 31, body: 'frost_elemental', scale: 0.95, abilities: ['e_frost_shard', 'e_frost_ring'], school: 'frost', hide: 'stone', carries: 'old_ice' },
  walking_block: { name: 'Walking Block', kind: 'brute', level: 32, body: 'stone_elemental', scale: 0.8, tint: [ICE, 0.75], abilities: ['e_ground_slam', 'frostmere:stop_dead'], school: 'frost', hide: 'stone', carries: 'old_ice' },
  // ── On wages ──
  bailiff: { name: 'Company Bailiff', kind: 'fighter', level: 32, body: 'skirmisher', tint: [TEAL, 0.5], abilities: ['e_sweeping_blade', 'e_rally'], hide: 'mail', carries: 'company' },
  bailiff_bow: { name: 'Company Crossbow', kind: 'archer', level: 32, body: 'poacher', tint: [TEAL, 0.5], abilities: ['e_loose', 'e_piercing_shot'], carries: 'company' },
  ivory_man: { name: 'Ivory Sawyer', kind: 'fighter', level: 33, body: 'clan_raider', tint: ['#c9c2ae', 0.4], abilities: ['frostmere:saw_stroke', 'e_dirty_cut'], carries: 'ivory' },
  ivory_hook: { name: 'Ivory Harpooner', kind: 'archer', level: 33, body: 'pirate_gunner', tint: ['#c9c2ae', 0.4], abilities: ['e_hook', 'e_net'], carries: 'ivory' },
  // ── Of the House ──
  house_porter: { name: 'House Porter', kind: 'brute', rank: 'elite', level: 32, body: 'frost_giant', scale: 0.8, abilities: ['e_ground_slam', 'e_heavy_blow'], hide: 'stone', carries: 'house' },
  scullion: { name: 'Scullion', kind: 'brute', level: 34, body: 'frost_giant', scale: 0.55, tint: [GREASE, 0.4], abilities: ['frostmere:scald', 'e_sweep_round'], carries: 'house' },
  kettle_hand: { name: 'Kettle Hand', kind: 'brute', rank: 'elite', level: 35, body: 'frost_giant', scale: 0.78, tint: [GREASE, 0.5], abilities: ['frostmere:scald', 'e_hurl_rock'], hide: 'stone', carries: 'house' },
  house_singer: { name: 'House Singer', kind: 'caster', level: 34, body: 'ogre_shaman', tint: [ICE, 0.55], abilities: ['e_rockfall', 'e_mend'], school: 'frost', carries: 'house' },
  pantry_weevil: { name: 'Pantry Weevil', kind: 'swarm', level: 34, body: 'beetle', scale: 0.6, tint: [SNOW, 0.6], abilities: ['e_venom_bite'], hide: 'stone', carries: 'weevil' },
  // ── At their prayers ──
  congregant: { name: 'Frozen Congregant', kind: 'fighter', level: 33, body: 'frost_dead', abilities: ['e_heavy_blow'], hide: 'mail', carries: 'parish', speed: 3, chase: 6.8 },
  cantor: { name: 'Frozen Cantor', kind: 'caster', level: 33, body: 'bone_mage', tint: [ICE, 0.5], abilities: ['e_frost_shard', 'e_wail'], school: 'frost', hide: 'bare', carries: 'parish' },

  // ── Those with a name ──
  major: { name: 'Major', title: 'Never Missed a Day', kind: 'swift', rank: 'champion', level: 32, body: 'greymaw', scale: 1.25, tint: [FELT, 0.5], abilities: ['e_pounce', 'e_maul_swipe', 'e_hamstring', 'frostmere:call_team'], carries: 'chief' },
  number_nineteen: { name: 'Number Nineteen', title: 'From the Very Middle', kind: 'caster', rank: 'champion', level: 33, body: 'frost_elemental', scale: 1.7, abilities: ['e_frost_shard', 'e_frost_ring', 'frostmere:stop_dead', 'frostmere:call_shivers'], school: 'frost', hide: 'stone', carries: 'chief' },
  dish_boy: { name: 'The Dish-Boy', title: 'Breaks Things', kind: 'brute', rank: 'champion', level: 33, body: 'frost_giant', scale: 0.72, tint: [GREASE, 0.3], abilities: ['e_sweep_round', 'frostmere:crockery', 'e_heavy_blow', 'e_rally'], carries: 'chief' },
  third_at_fire: { name: 'The Third at the Fire', title: 'It\'s Only Me', kind: 'caster', rank: 'champion', level: 33, body: 'shade', scale: 1.25, tint: [ICE, 0.55], abilities: ['e_shadow_bolt', 'frostmere:stop_dead', 'frostmere:only_me', 'e_dread'], school: 'frost', hide: 'bare', carries: 'chief' },
  lodger: { name: 'The Lodger', title: 'Paid to Date', kind: 'brute', rank: 'champion', level: 33, body: 'serpent_giant', scale: 1.2, tint: ['#c7c2b4', 0.55], abilities: ['e_trample', 'e_venom_spray', 'e_drag_down', 'e_sweep_round'], carries: 'chief' },
  preacher_gall: { name: 'Preacher Gall', title: 'Obliged to Nobody', kind: 'caster', rank: 'champion', level: 34, body: 'bone_mage', scale: 1.4, tint: [ICE, 0.6], abilities: ['e_frost_shard', 'e_wail', 'e_dread', 'frostmere:call_pews'], school: 'frost', carries: 'chief' },
  sarn: { name: 'Bailiff Sarn', title: 'Until Paid', kind: 'fighter', rank: 'champion', level: 34, body: 'rusk', scale: 1.15, tint: [TEAL, 0.5], abilities: ['e_sabre_rush', 'e_sweeping_blade', 'e_volley_fire', 'frostmere:call_bailiffs'], hide: 'mail', carries: 'chief' },
  mrs_purchase: { name: 'Mrs Purchase', title: 'Dealer in White Goods', kind: 'archer', rank: 'champion', level: 35, body: 'pirate_captain', scale: 1.1, tint: ['#ded6c2', 0.45], abilities: ['e_net', 'e_piercing_shot', 'e_keg_rain', 'frostmere:call_hands'], hide: 'leather', carries: 'chief' },
  under_cook: { name: 'The Under-Cook', title: 'Supper Is at Supper Time', kind: 'brute', rank: 'champion', level: 36, body: 'frost_giant', scale: 1.05, tint: [GREASE, 0.55], abilities: ['frostmere:scald', 'e_kings_ring', 'frostmere:crockery', 'frostmere:call_scullions'], hide: 'stone', carries: 'chief' },
  // Rare ones. Nobody is sent after them.
  snowman: { name: 'Somebody\'s Snowman', title: 'With Somebody\'s Hat', kind: 'brute', rank: 'elite', level: 31, body: 'stone_elemental', scale: 0.75, tint: ['#f4f8fa', 0.9], abilities: ['e_sweep_round', 'e_hurl_rock'], school: 'frost', carries: 'chief', tough: 1.2 },
  mouser: { name: 'Mouser', title: 'Of the House', kind: 'swift', rank: 'elite', level: 35, body: 'marchwing', scale: 1.15, tint: [SNOW, 0.6], abilities: ['e_pounce', 'e_maul_swipe'], carries: 'chief', tough: 1.3 },
  aunt_stove: { name: 'Aunt Stove', title: 'Still Warm', kind: 'brute', rank: 'elite', level: 33, body: 'crab_giant', scale: 1.2, tint: ['#8a4a38', 0.45], abilities: ['e_sweep_round', 'e_eruption'], hide: 'stone', carries: 'chief', tough: 1.2 },
  // In the dungeons. Their rooms, their friends and what else they do: NOTES.md, and whoever builds them.
  ropewalk_jack: { name: 'Ropewalk Jack', title: 'Foreman of the Winch', kind: 'fighter', rank: 'boss', level: 35, body: 'pirate_captain', scale: 1.15, tint: ['#c9c2ae', 0.4], abilities: ['e_hook', 'frostmere:saw_stroke', 'e_volley_fire', 'frostmere:call_hands'], hide: 'leather', carries: 'chief' },
  mother_oss: { name: 'Mother Oss', title: 'Who Stopped Here First', kind: 'brute', rank: 'boss', level: 36, body: 'mammoth', scale: 1.4, tint: [ICE, 0.6], abilities: ['e_trample', 'e_ground_slam', 'e_frost_ring', 'e_maul_swipe'], school: 'frost', hide: 'stone', carries: 'chief' },
  taster: { name: 'The Taster', title: 'More Salt', kind: 'brute', rank: 'boss', level: 36, body: 'ogre', scale: 1.7, tint: [ICE, 0.45], abilities: ['e_rot_breath', 'e_ground_slam', 'frostmere:crockery', 'e_heavy_blow'], carries: 'chief' },
  cook: { name: 'Cook', title: 'Who Counts the Mammoths', kind: 'brute', rank: 'boss', level: 37, body: 'hill_giant', scale: 1.35, tint: [GREASE, 0.5], abilities: ['frostmere:scald', 'e_kings_ring', 'frostmere:crockery', 'e_sweep_round', 'frostmere:call_scullions'], hide: 'stone', carries: 'chief' },
};

const base = { gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false } as const;
const call = (name: string, enemy: string, count: number, belowHp = 0.55): AbilityDraft => ({
  ...base, name, school: 'physical', target: 'none', area: { k: 'single' }, range: 30, castMs: 1300, cooldownMs: 60_000,
  effects: [{ t: 'summon', enemy: `frostmere:${enemy}`, count }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp, oncePerFight: true },
});
export const ABILITIES: Readonly<Record<string, AbilityDraft>> = {
  /** A cold patch under whoever stands still. */
  stop_dead: { ...base, name: 'Stop Dead', school: 'frost', target: 'enemy', area: { k: 'aroundTarget', r: 3, maxTargets: 20 }, range: 20, castMs: 1500, cooldownMs: 12_000,
    effects: [{ t: 'damage', base: 4, coeff: 1.35 }, { t: 'aura', aura: 'chilled', on: 'target' }], fx: { cast: 'channel', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 3 }, at: 'target' }, ai: { minRange: 0, maxRange: 20, weight: 4 } },
  /** Steam, or soup. */
  scald: { ...base, name: 'Scald', school: 'fire', target: 'none', area: { k: 'frontCone', r: 7.5, angle: 1.2, maxTargets: 20 }, range: 7, castMs: 1500, cooldownMs: 10_500,
    effects: [{ t: 'damage', base: 4, coeff: 1.25 }, { t: 'aura', aura: 'searing', on: 'target' }], fx: { cast: 'throw', tier: 'medium' }, telegraph: { shape: { k: 'cone', r: 7.5, angle: 1.2 }, at: 'self' }, ai: { minRange: 0, maxRange: 7, weight: 4 } },
  /** Long and narrow, and it goes on for a while. */
  saw_stroke: { ...base, name: 'Long Stroke', school: 'physical', target: 'none', area: { k: 'frontCone', r: 6.5, angle: 0.5, maxTargets: 20 }, range: 6, castMs: 1200, cooldownMs: 9000,
    effects: [{ t: 'damage', base: 4, coeff: 1.3 }, { t: 'aura', aura: 'bleeding', on: 'target' }], fx: { cast: 'swing', tier: 'medium' }, telegraph: { shape: { k: 'line', len: 6.5, width: 2.2 }, at: 'self' }, ai: { minRange: 0, maxRange: 5.5, weight: 4 } },
  /** Plates. Four of them, and he is not aiming. */
  crockery: { ...base, name: 'Crockery', school: 'physical', target: 'none', area: { k: 'aroundTarget', r: 2.6, maxTargets: 20 }, range: 22, castMs: 1500, cooldownMs: 12_000,
    effects: [{ t: 'damage', base: 4, coeff: 1.3 }], fx: { cast: 'throw', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 2.6 }, at: 'scatter', count: 4, staggerMs: 300 }, ai: { minRange: 0, maxRange: 22, weight: 4 } },
  /** He says who it is. Do not let him finish. */
  only_me: { ...base, name: 'It\'s Only Me', school: 'frost', target: 'enemy', area: { k: 'single' }, range: 22, castMs: 2800, cooldownMs: 17_000, projectileSpeed: 18, interruptible: true,
    effects: [{ t: 'damage', base: 10, coeff: 2.6 }, { t: 'aura', aura: 'frost_nova', on: 'target' }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 22, weight: 5 } },
  call_team: call('Line Out', 'trace_wolf', 2), call_shivers: call('Come Apart', 'shiver', 3), call_pews: call('All Rise', 'congregant', 1), call_bailiffs: call('Distrain', 'bailiff', 1),
  call_hands: call('All Hands to the Goods', 'ivory_man', 1), call_scullions: call('Kitchen!', 'scullion', 1),
};
