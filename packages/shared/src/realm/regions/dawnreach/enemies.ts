import type { AbilityDraft, EnemyDraft } from '../../draft.ts';
import { BOSSES } from './bosses.ts';

/**
 * Who one meets in Dawnreach. In the corn it is straw, in the hops it is soldiers, in the fine houses it is servants,
 * and up north it is soldiers again, only later.
 */
const DRAB = '#7c7a5c', NINTH = '#5c6f8c', PLUM = '#6a4a63', INK = '#4c5a78', RUST = '#9a6a44', DUSK = '#5a5478';

export const ENEMIES: Readonly<Record<string, EnemyDraft>> = {
  // ── The garrison ──
  straw_recruit: { name: 'Straw Recruit', kind: 'fighter', level: 18, body: 'hedge_strawman', abilities: ['e_lunge', 'e_heavy_blow'], hide: 'bare', carries: 'straw' },
  straw_slinger: { name: 'Straw Skirmisher', kind: 'archer', level: 18, body: 'hedge_slinger', abilities: ['e_loose', 'e_volley_fire'], hide: 'bare', carries: 'straw' },
  straw_corporal: { name: 'Straw Corporal', kind: 'brute', rank: 'elite', level: 19, body: 'hedge_strawman', scale: 1.3, tint: [NINTH, 0.3], abilities: ['e_sweep_round', 'e_rally'], hide: 'leather', carries: 'straw' },
  straw_settler: { name: 'Straw Settler', kind: 'brute', level: 20, body: 'hedge_strawman', scale: 1.05, tint: [RUST, 0.35], abilities: ['e_heavy_blow', 'e_bone_cleave'], hide: 'bare', carries: 'straw', speed: 2.6 },
  // ── Fur and feather ──
  hop_boar: { name: 'Hop Boar', kind: 'brute', level: 18, body: 'boar', scale: 1.2, tint: [RUST, 0.3], abilities: ['e_boar_charge', 'e_trample'], carries: 'boar' },
  letter_crow: { name: 'Letter Crow', kind: 'swift', level: 18, body: 'carrion_bird', scale: 0.85, tint: [INK, 0.4], abilities: ['e_dive', 'e_rend'], hide: 'bare', carries: 'crow' },
  kennel_hound: { name: 'Let-Go Hound', kind: 'swift', level: 19, body: 'wolf', tint: ['#a8865c', 0.5], abilities: ['e_leap_at', 'e_hamstring'], carries: 'hound' },
  chase_stag: { name: 'Chase Stag', kind: 'brute', level: 21, body: 'stag', abilities: ['e_trample', 'e_sweep_round'], carries: 'deer' },
  chase_bear: { name: 'Orchard Bear', kind: 'brute', rank: 'elite', level: 21, body: 'bear', scale: 1.1, tint: [RUST, 0.25], abilities: ['e_maul_swipe', 'e_ground_slam'], carries: 'bear' },
  tenter_spider: { name: 'Tenter Spider', kind: 'swift', level: 20, body: 'spinner', scale: 0.9, tint: ['#dcd8cc', 0.45], abilities: ['e_web_shot', 'e_venom_bite'], hide: 'bare', carries: 'spider' },
  meadow_toad: { name: 'Meadow Toad', kind: 'brute', level: 20, body: 'frog_giant', scale: 0.9, abilities: ['e_bog_leap', 'e_venom_spray'], hide: 'bare', carries: 'toad' },
  sluice_jaw: { name: 'Sluice Jaw', kind: 'brute', level: 20, body: 'mirejaw', abilities: ['e_maul_swipe', 'e_lunge'], hide: 'mail', carries: 'toad' },
  standing_water: { name: 'Standing Water', kind: 'caster', level: 20, body: 'water_elemental', tint: [DRAB, 0.35], abilities: ['e_brine_bolt', 'e_geyser'], school: 'frost', hide: 'bare', carries: 'none' },
  vat_slough: { name: 'Vat Slough', kind: 'fighter', level: 20, body: 'ooze', tint: ['#c8c2b4', 0.5], abilities: ['e_rot_breath', 'e_mudwave'], hide: 'bare', carries: 'vat' },
  // ── People who need money ──
  forager: { name: 'Forager', kind: 'fighter', level: 18, body: 'cutthroat', tint: [DRAB, 0.45], abilities: ['e_dirty_cut', 'e_heavy_blow'], carries: 'forager' },
  forager_bow: { name: 'Forager Bowman', kind: 'archer', level: 18, body: 'poacher', tint: [DRAB, 0.45], abilities: ['e_loose', 'e_net'], carries: 'forager' },
  paper_runner: { name: 'Paper Runner', kind: 'swift', level: 19, body: 'cutthroat', tint: [INK, 0.5], abilities: ['e_dirty_cut', 'e_candle_flick'], carries: 'runner' },
  press_hand: { name: 'Press Hand', kind: 'brute', level: 19, body: 'rusk', scale: 1.08, tint: [INK, 0.6], abilities: ['e_ground_slam', 'e_heavy_blow'], carries: 'runner' },
  night_bargee: { name: 'Night Bargee', kind: 'fighter', level: 21, body: 'pirate_cutlass', tint: [DRAB, 0.4], abilities: ['e_hook', 'e_sweeping_blade'], carries: 'bargee' },
  barge_gunner: { name: 'Barge Gunner', kind: 'archer', level: 21, body: 'pirate_gunner', tint: [DRAB, 0.4], abilities: ['e_piercing_shot', 'e_keg_rain'], carries: 'bargee' },
  // ── People who have it ──
  footman: { name: 'House Footman', kind: 'fighter', level: 20, body: 'guard', tint: [PLUM, 0.5], abilities: ['e_heavy_blow', 'e_sweeping_blade'], hide: 'mail', carries: 'house' },
  lamp_bearer: { name: 'Lamp-Bearer', kind: 'swarm', level: 21, body: 'cult_thrall', tint: [PLUM, 0.45], abilities: ['e_rend'], hide: 'bare', carries: 'society' },
  usher: { name: 'Evening Usher', kind: 'fighter', level: 21, body: 'cult_blade', tint: [PLUM, 0.45], abilities: ['e_sabre_rush', 'e_dirty_cut'], carries: 'society' },
  reader: { name: 'Evening Reader', kind: 'caster', level: 21, body: 'cult_voice', tint: [PLUM, 0.45], abilities: ['e_shadow_bolt', 'e_dread'], school: 'shadow', hide: 'bare', carries: 'society' },
  put_out: { name: 'Something Put Out', kind: 'caster', level: 22, body: 'shade', tint: ['#c9a45a', 0.3], abilities: ['e_shadow_bolt', 'e_grave_grasp'], school: 'shadow', hide: 'bare', carries: 'shade_lamp' },
  wick_wraith: { name: 'Wick Wraith', kind: 'caster', level: 22, body: 'bog_wraith', tint: ['#c9a45a', 0.35], abilities: ['e_drag_down', 'e_mend'], school: 'shadow', hide: 'bare', carries: 'shade_lamp' },
  // ── The Ninth of Foot ──
  provost_man: { name: 'Provost\'s Man', kind: 'fighter', level: 19, body: 'skirmisher', scale: 0.96, tint: [NINTH, 0.6], abilities: ['e_net', 'e_lunge'], carries: 'ninth' },
  ninth_foot: { name: 'Soldier of the Ninth', kind: 'fighter', level: 22, body: 'skirmisher', tint: [NINTH, 0.6], abilities: ['e_heavy_blow', 'e_rally'], hide: 'mail', carries: 'ninth' },
  ninth_bow: { name: 'Bowman of the Ninth', kind: 'archer', level: 22, body: 'poacher', tint: [NINTH, 0.6], abilities: ['e_loose', 'e_volley_fire'], carries: 'ninth' },
  ninth_provost: { name: 'Provost Sergeant', kind: 'brute', rank: 'elite', level: 22, body: 'brute', scale: 0.92, tint: [NINTH, 0.6], abilities: ['e_ground_slam', 'e_net', 'e_sweep_round'], hide: 'mail', carries: 'ninth' },
  // ── The rest of it, walking home ──
  footsore: { name: 'Footsore Dead', kind: 'fighter', level: 23, body: 'skeleton', scale: 1.05, tint: [NINTH, 0.35], abilities: ['e_bone_cleave', 'e_lunge'], hide: 'mail', carries: 'undead', speed: 3 },
  still_aiming: { name: 'Still Aiming', kind: 'archer', level: 23, body: 'bone_archer', tint: [NINTH, 0.35], abilities: ['e_piercing_shot', 'e_volley_fire'], carries: 'undead' },
  dead_captain: { name: 'Captain, Deceased', kind: 'fighter', rank: 'elite', level: 23, body: 'revenant', tint: [NINTH, 0.4], abilities: ['e_sweeping_blade', 'e_frost_ring', 'e_rally'], hide: 'mail', carries: 'undead' },
  man_in_the_road: { name: 'Man in the Road', kind: 'caster', level: 23, body: 'shade', tint: [DUSK, 0.4], abilities: ['e_shadow_bolt', 'e_dread'], school: 'shadow', hide: 'bare', carries: 'shade_lamp' },
  dusk_cat: { name: 'Dusk Cat', kind: 'swift', level: 23, body: 'gloam_stalker', scale: 0.85, tint: [DUSK, 0.3], abilities: ['e_pounce', 'e_rend'], carries: 'cat' },

  // ── Those with a name ──
  stook: { name: 'Sergeant Stook', title: 'Who Answers for Them', kind: 'fighter', rank: 'champion', level: 19, body: 'hedge_reeve', scale: 1.35, tint: [NINTH, 0.35], abilities: ['e_sweeping_blade', 'e_volley_fire', 'e_heavy_blow', 'dawnreach:call_stook'], carries: 'chief', loot: 'dawnreach_post' },
  larder: { name: 'Jack Larder', title: 'Quartermaster to the Dead', kind: 'brute', rank: 'champion', level: 20, body: 'rusk', scale: 1.3, tint: [DRAB, 0.5], abilities: ['e_ground_slam', 'e_hook', 'e_keg_rain', 'dawnreach:call_larder'], hide: 'mail', carries: 'chief', loot: 'dawnreach_receipts' },
  postmistress: { name: 'The Postmistress', title: 'Return to Sender', kind: 'swift', rank: 'champion', level: 20, body: 'roc', scale: 0.9, tint: [INK, 0.55], abilities: ['e_dive', 'e_screech', 'e_sweep_round', 'dawnreach:call_postmistress'], carries: 'chief', loot: 'dawnreach_post' },
  farthing: { name: 'Gentleman Farthing', title: 'Pays on Demand', kind: 'fighter', rank: 'champion', level: 20, body: 'pirate_captain', scale: 1.1, tint: [INK, 0.55], abilities: ['e_sabre_rush', 'e_cinderfall', 'e_dirty_cut', 'dawnreach:call_farthing'], carries: 'chief', loot: 'dawnreach_receipts' },
  lockkeeper: { name: 'The Lockkeeper', title: 'Lives in the Gate', kind: 'brute', rank: 'champion', level: 21, body: 'mirejaw', scale: 1.7, tint: [DRAB, 0.35], abilities: ['e_maul_swipe', 'e_drag_down', 'e_sweep_round', 'e_mudwave'], hide: 'stone', carries: 'chief', loot: 'dawnreach_receipts' },
  vat_nine: { name: 'Vat Nine', title: 'What the Wash Left', kind: 'brute', rank: 'champion', level: 21, body: 'ooze', scale: 2, tint: [NINTH, 0.5], abilities: ['e_mudwave', 'e_rot_breath', 'e_geyser', 'dawnreach:call_vat'], hide: 'bare', carries: 'chief', tough: 1.1, loot: 'dawnreach_receipts' },
  perquisite: { name: 'The Perquisite', title: 'The King\'s, by Right', kind: 'brute', rank: 'champion', level: 22, body: 'elder_stag', scale: 1.3, tint: ['#e6dcc4', 0.45], abilities: ['e_trample', 'e_sweep_round', 'e_thunderclap', 'dawnreach:call_perquisite'], hide: 'mail', carries: 'chief', loot: 'dawnreach_post' },
  vail: { name: 'Alderman Vail', title: 'Deputy Chair', kind: 'caster', rank: 'champion', level: 22, body: 'umbral_cultist', scale: 1.2, tint: [PLUM, 0.4], abilities: ['e_shadow_bolt', 'e_dread', 'e_wail', 'dawnreach:call_vail'], school: 'shadow', carries: 'chief', loot: 'dawnreach_ninth' },
  marl: { name: 'Provost Marl', title: 'Nobody Goes Home', kind: 'fighter', rank: 'champion', level: 22, body: 'champion', scale: 0.95, tint: [NINTH, 0.6], abilities: ['e_net', 'e_sweeping_blade', 'e_sabre_rush', 'dawnreach:call_marl'], hide: 'mail', carries: 'chief', loot: 'dawnreach_ninth' },
  gate_man: { name: 'The Man at the Gate', title: 'Put Out Forty Times', kind: 'caster', rank: 'champion', level: 23, body: 'shade', scale: 1.6, tint: [NINTH, 0.5], abilities: ['e_frost_ring', 'e_dread', 'e_grave_grasp', 'dawnreach:call_gate'], school: 'frost', carries: 'chief', loot: 'dawnreach_ninth' },
  toll: { name: 'Sergeant-Major Toll', title: 'Bringing Them In', kind: 'fighter', rank: 'champion', level: 24, body: 'revenant', scale: 1.35, tint: [NINTH, 0.4], abilities: ['e_sweeping_blade', 'e_kings_ring', 'e_heavy_blow', 'dawnreach:call_toll'], hide: 'mail', carries: 'chief', loot: 'dawnreach_ninth' },
  // Rare ones. Nobody is sent after them.
  sir_barley: { name: 'Sir Barley', title: 'Knighted by a Child', kind: 'fighter', rank: 'elite', level: 21, body: 'hedge_reeve', scale: 1.15, tint: ['#e8c860', 0.5], abilities: ['e_sabre_rush', 'e_sweeping_blade'], carries: 'chief', tough: 1.2 },
  threepenny: { name: 'Threepenny', title: 'A Leg Short, and Quicker for It', kind: 'swift', rank: 'elite', level: 22, body: 'greymaw', scale: 0.95, tint: ['#a8865c', 0.5], abilities: ['e_pounce', 'e_rend', 'e_hamstring'], carries: 'chief', tough: 1.2 },
  absent_friend: { name: 'The Absent Friend', title: 'They Drink to Him', kind: 'caster', rank: 'elite', level: 24, body: 'shade', scale: 1.4, tint: ['#8f3a4a', 0.5], abilities: ['e_shadow_bolt', 'e_wail', 'e_grave_grasp'], school: 'shadow', carries: 'chief', tough: 1.2 },
  ...BOSSES,
};

const call = (name: string, enemy: string, count: number, belowHp = 0.55): AbilityDraft => ({
  name, school: 'physical', target: 'none', area: { k: 'single' }, range: 30, castMs: 1300, cooldownMs: 60_000, gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false,
  effects: [{ t: 'summon', enemy: 'dawnreach:' + enemy, count }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp, oncePerFight: true },
});
export const ABILITIES: Readonly<Record<string, AbilityDraft>> = {
  call_stook: call('Fall In', 'straw_recruit', 2), call_larder: call('Issue Rations', 'forager', 1), call_postmistress: call('Second Delivery', 'letter_crow', 2), call_farthing: call('Small Change', 'paper_runner', 2),
  call_vat: call('Spill', 'vat_slough', 1), call_perquisite: call('Bellow', 'chase_stag', 1), call_vail: call('Seconded', 'lamp_bearer', 3), call_marl: call('Provosts!', 'provost_man', 2), call_gate: call('Open the Gate', 'put_out', 1), call_toll: call('Close Up There', 'footsore', 2),
  call_ushers: call('Ushers', 'usher', 2, 0.6), call_hounds: call('Here, Boys', 'kennel_hound', 2), call_absentee: call('Absent Without Leave', 'footsore', 1, 0.7), call_members: call('Any Other Business', 'lamp_bearer', 4, 0.6),
};
