import type { AbilityDraft, EnemyDraft } from '../../draft.ts';

/**
 * Who one meets between the hedges and the river. The downs have beasts and bad neighbours; the closer
 * to the Wend, the more of them have been dead for a while.
 */
const WET = '#5f8f94', CHALK = '#d9d6c6', CLAY = '#8a6a4a', MOSS = '#6f7f4c';

export const ENEMIES: Readonly<Record<string, EnemyDraft>> = {
  // ── Up on the grass ──
  hedge_boar: { name: 'Hedge Boar', kind: 'brute', level: 8, body: 'boar', scale: 1.05, tint: [CLAY, 0.25], abilities: ['e_boar_charge'], hide: 'leather', carries: 'boar', tough: 0.9 },
  down_wolf: { name: 'Down Wolf', kind: 'swift', level: 8, body: 'wolf', tint: [CHALK, 0.22], abilities: ['e_hamstring'], carries: 'wolf' },
  tor_ram: { name: 'Tor Ram', kind: 'brute', level: 9, body: 'ram', abilities: ['e_trample'], carries: 'flock' },
  harpy: { name: 'Stone Harpy', kind: 'swift', level: 10, body: 'harpy', abilities: ['e_dive', 'e_rend'], hide: 'bare', carries: 'harpy' },
  harpy_scold: { name: 'Harpy Scold', kind: 'caster', level: 10, body: 'harpy', tint: [MOSS, 0.3], abilities: ['e_spark', 'e_screech'], hide: 'bare', carries: 'harpy' },
  tor_ogre: { name: 'Tor Ogre', kind: 'brute', rank: 'elite', level: 11, body: 'ogre', scale: 1.05, abilities: ['e_ground_slam', 'e_heavy_blow'], hide: 'leather', carries: 'ogre' },
  // ── Bad neighbours ──
  tollman: { name: 'Tollman', kind: 'fighter', level: 8, body: 'cutthroat', tint: [MOSS, 0.35], abilities: ['e_lunge', 'e_dirty_cut'], hide: 'leather', carries: 'tollman' },
  toll_archer: { name: 'Toll Archer', kind: 'archer', level: 8, body: 'poacher', tint: [MOSS, 0.35], abilities: ['e_loose', 'e_piercing_shot'], hide: 'leather', carries: 'tollman' },
  low_water_man: { name: 'Low Water Man', kind: 'fighter', level: 10, body: 'cutthroat', tint: ['#4a5f7a', 0.45], abilities: ['e_hook', 'e_heavy_blow'], hide: 'leather', carries: 'wrecker' },
  low_water_netter: { name: 'Low Water Netter', kind: 'archer', level: 10, body: 'poacher', tint: ['#4a5f7a', 0.45], abilities: ['e_loose', 'e_net'], hide: 'leather', carries: 'wrecker' },
  // ── The river ──
  osier_bogling: { name: 'Osier Bogling', kind: 'fighter', level: 9, body: 'bogling', scale: 0.95, tint: [MOSS, 0.3], abilities: ['e_bog_leap'], hide: 'bare', carries: 'bogling' },
  osier_croaker: { name: 'Osier Croaker', kind: 'caster', level: 9, body: 'bogling_caller', tint: [MOSS, 0.3], abilities: ['e_brine_bolt', 'e_geyser'], hide: 'bare', carries: 'bogling' },
  // ── What it brought down ──
  unclaimed: { name: 'Unclaimed Dead', kind: 'fighter', level: 10, body: 'drowned', tint: [WET, 0.35], abilities: ['e_heavy_blow'], hide: 'leather', carries: 'drowned', speed: 3.2, chase: 7 },
  drowned_pilgrim: { name: 'Drowned Pilgrim', kind: 'caster', level: 11, body: 'drowned_monk', tint: [WET, 0.3], abilities: ['e_brine_bolt', 'e_drag_down'], hide: 'bare', carries: 'drowned' },
  bell_walker: { name: 'Bell Walker', kind: 'fighter', level: 12, body: 'drowned', scale: 1.05, tint: [WET, 0.55], abilities: ['e_heavy_blow', 'e_rend'], hide: 'mail', carries: 'drowned' },
  lay_brother: { name: 'Drowned Lay Brother', kind: 'brute', level: 13, body: 'drowned_monk', scale: 1.1, tint: [WET, 0.5], abilities: ['e_bone_cleave', 'e_rot_breath'], hide: 'leather', carries: 'abbey' },
  sister_of_the_hook: { name: 'Sister of the Hook', kind: 'caster', level: 13, body: 'drowned_monk', tint: ['#9fb8c4', 0.5], abilities: ['e_shadow_bolt', 'e_drag_down'], hide: 'bare', carries: 'abbey' },
  // ── What came for them ──
  ghoul: { name: 'Downs Ghoul', kind: 'swift', level: 10, body: 'ghoul', abilities: ['e_leap_at', 'e_rend'], hide: 'bare', carries: 'ghoul' },
  gorged_ghoul: { name: 'Gorged Ghoul', kind: 'brute', rank: 'elite', level: 11, body: 'ghoul', scale: 1.45, tint: [CLAY, 0.3], abilities: ['e_sweep_round', 'e_rot_breath'], hide: 'leather', carries: 'ghoul' },
  penny_shade: { name: 'Penny Shade', kind: 'caster', level: 11, body: 'wight', tint: ['#c9b46a', 0.25], abilities: ['e_shadow_bolt', 'e_grave_grasp'], hide: 'bare', carries: 'shade' },
  // ── What won ──
  prize_sow: { name: 'Prize Sow', kind: 'brute', level: 11, body: 'boar', scale: 1.35, tint: ['#e2a79c', 0.6], abilities: ['e_boar_charge'], hide: 'leather', carries: 'prize' },
  prize_tup: { name: 'Prize Tup', kind: 'brute', level: 11, body: 'ram', scale: 1.2, tint: ['#f0e6c8', 0.45], abilities: ['e_trample'], carries: 'prize' },
  prize_cockerel: { name: 'Prize Cockerel', kind: 'swift', level: 11, body: 'carrion_bird', scale: 0.9, tint: ['#c4512f', 0.6], abilities: ['e_rend'], hide: 'bare', carries: 'prize' },

  // ── Those with a name ──
  grey_nan: { name: 'Grey Nan', title: 'Who Buried Four Dogs', kind: 'swift', rank: 'champion', level: 10, body: 'greymaw', scale: 1.35, tint: [CHALK, 0.4], abilities: ['e_pounce', 'e_maul_swipe', 'e_hamstring', 'hollowdown:call_daughters'], carries: 'chief' },
  mag_harrow: { name: 'Mag Harrow', title: 'Keeper of Tolls', kind: 'fighter', rank: 'champion', level: 10, body: 'rusk', scale: 1.15, tint: [MOSS, 0.4], abilities: ['e_sabre_rush', 'e_sweeping_blade', 'e_dirty_cut', 'hollowdown:call_collectors'], hide: 'mail', carries: 'chief' },
  eldest_aunt: { name: 'The Eldest Aunt', title: 'Tenth of Nine', kind: 'fighter', rank: 'champion', level: 11, body: 'harpy', scale: 1.7, tint: ['#8d8f96', 0.5], abilities: ['e_dive', 'e_screech', 'e_wail', 'hollowdown:call_nieces'], hide: 'stone', carries: 'chief' },
  grumbald: { name: 'Grumbald', title: 'Shepherd of the Tor', kind: 'brute', rank: 'champion', level: 12, body: 'ogre', scale: 1.5, abilities: ['e_ground_slam', 'e_hurl_rock', 'e_heavy_blow', 'hollowdown:call_bellwether'], hide: 'leather', carries: 'chief' },
  mother_midden: { name: 'Mother Midden', title: 'Who Wastes Nothing', kind: 'brute', rank: 'champion', level: 12, body: 'ghoul', scale: 2.1, tint: [CLAY, 0.45], abilities: ['e_rot_breath', 'e_sweep_round', 'e_pounce', 'hollowdown:call_litter'], hide: 'leather', carries: 'chief' },
  jess_low_water: { name: 'Jess Low-Water', title: 'Lamplighter', kind: 'fighter', rank: 'champion', level: 12, body: 'rusk', scale: 1.15, tint: ['#4a5f7a', 0.55], abilities: ['e_sweeping_blade', 'e_net', 'e_volley_fire', 'hollowdown:call_crew'], hide: 'mail', carries: 'chief' },
  almoner: { name: 'The Almoner', title: 'Keeper of Other People\'s Pennies', kind: 'caster', rank: 'champion', level: 13, body: 'drowned_monk', scale: 1.5, tint: ['#c9b46a', 0.35], abilities: ['e_shadow_bolt', 'e_grave_grasp', 'e_dread', 'hollowdown:call_debtors'], hide: 'leather', carries: 'chief' },
  old_ferryman: { name: 'The Old Ferryman', title: 'Still on His Round', kind: 'brute', rank: 'champion', level: 14, body: 'drowned', scale: 1.7, tint: [WET, 0.5], abilities: ['e_sweep_round', 'e_drag_down', 'e_hook', 'e_frost_ring'], hide: 'mail', carries: 'chief' },
  lady_marigold: { name: 'Lady Marigold', title: 'Best in Show', kind: 'brute', rank: 'champion', level: 12, body: 'boar', scale: 2.1, tint: ['#e2a79c', 0.7], abilities: ['e_boar_charge', 'e_ground_slam', 'e_trample', 'hollowdown:call_runners_up'], hide: 'leather', carries: 'chief' },
  // Rare ones. Nobody is sent after them.
  tethera: { name: 'Tethera', title: 'The Lost Bellwether', kind: 'brute', rank: 'elite', level: 9, body: 'ram', scale: 1.6, tint: ['#f0e6c8', 0.35], abilities: ['e_trample', 'e_sweep_round'], carries: 'chief', tough: 1.2 },
  keelback: { name: 'Keelback', title: 'Somebody\'s Boat, Once', kind: 'brute', rank: 'elite', level: 12, body: 'crab_giant', scale: 1.2, abilities: ['e_sweep_round', 'e_heavy_blow'], hide: 'stone', carries: 'chief', tough: 1.2 },
  wet_walter: { name: 'Wet Walter', title: 'Looking for His Hat', kind: 'fighter', rank: 'elite', level: 13, body: 'drowned', scale: 1.25, tint: ['#7fa0c0', 0.5], abilities: ['e_heavy_blow', 'e_drag_down'], hide: 'leather', carries: 'chief', tough: 1.2 },
};

/** For help, and only when there is more than one against them: one comes here at eleven, mostly alone, and with a second one beside her not a mage and hardly a ranger got the better of any of them. */
const call = (name: string, enemy: string, count: number, belowHp = 0.55): AbilityDraft => ({
  name, school: 'physical', target: 'none', area: { k: 'single' }, range: 30, castMs: 1300, cooldownMs: 60_000, gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false,
  effects: [{ t: 'summon', enemy: `hollowdown:${enemy}`, count }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp, oncePerFight: true, minFoes: 2 },
});
export const ABILITIES: Readonly<Record<string, AbilityDraft>> = {
  call_daughters: call('Four Daughters', 'down_wolf', 2), call_collectors: call('Collect!', 'tollman', 1), call_nieces: call('Company', 'harpy', 2), call_bellwether: call('Here, Girl', 'tor_ram', 1),
  call_litter: call('Supper', 'ghoul', 2), call_crew: call('All Hands', 'low_water_man', 1), call_debtors: call('Call In the Debt', 'penny_shade', 1), call_runners_up: call('Runners-Up', 'prize_sow', 1),
};
