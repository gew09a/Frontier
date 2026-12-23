import type { AbilityDraft, EnemyDraft } from '../../draft.ts';

/**
 * Who one meets in the dark. The beasts have adapted. The Unlit are kind until there is a flame in the room. The
 * travellers in hats want something that is in your hand, and it is a while before one understands what it is to them.
 */
const SOOT = '#3d3a44', WAX = '#d8cfae', PALE = '#d6d3e2', ROSE = '#8f3a4a', THORN = '#5a2f3a', NIGHT = '#33304a';

export const ENEMIES: Readonly<Record<string, EnemyDraft>> = {
  // ── What can live here ──
  eyeless_boar: { name: 'Eyeless Boar', kind: 'brute', level: 35, body: 'boar', scale: 1.3, tint: [PALE, 0.55], abilities: ['e_boar_charge', 'e_maul_swipe'], carries: 'tallow_pig' },
  soot_moth: { name: 'Soot Moth', kind: 'swift', level: 35, body: 'moth_giant', scale: 1.05, tint: [SOOT, 0.6], abilities: ['e_dive', 'e_rot_breath'], hide: 'bare', carries: 'soot' },
  gloam_stalker: { name: 'Gloam Stalker', kind: 'swift', level: 35, body: 'gloam_stalker', abilities: ['e_pounce', 'e_rend'], school: 'shadow', carries: 'gloam_cat' },
  grey_hart: { name: 'Grey Hart', kind: 'brute', level: 36, body: 'elder_stag', scale: 0.95, tint: ['#4a4668', 0.5], abilities: ['e_trample', 'e_sweep_round'], carries: 'hart' },
  undertaker: { name: 'Undertaker', kind: 'swift', level: 36, body: 'carrion_bird', scale: 1.1, tint: [SOOT, 0.5], abilities: ['e_dive', 'e_screech'], hide: 'bare', carries: 'bird' },
  white_bats: { name: 'White Bats', kind: 'swift', level: 37, body: 'bat_swarm', tint: ['#c0c0c8', 0.6], abilities: ['e_screech', 'e_rend'], hide: 'bare', carries: 'none' },
  blind_adder: { name: 'Blind Adder', kind: 'caster', level: 37, body: 'serpent_giant', scale: 0.7, tint: ['#e6e4dc', 0.55], abilities: ['e_venom_spray', 'e_venom_bite', 'e_web_shot'], school: 'nature', carries: 'adder' },
  lampblack: { name: 'Lampblack', kind: 'brute', level: 37, body: 'ooze', tint: ['#2c2a30', 0.7], abilities: ['e_sweep_round', 'e_rot_breath'], school: 'shadow', hide: 'bare', carries: 'soot' },
  lantern_eater: { name: 'Lantern Eater', kind: 'brute', rank: 'elite', level: 36, body: 'lantern_eater', abilities: ['e_ground_slam', 'e_hurl_rock', 'e_heavy_blow'], hide: 'stone', carries: 'eater' },
  // ── Half of somebody ──
  thin_traveller: { name: 'Thin Traveller', kind: 'caster', level: 35, body: 'shade', abilities: ['e_shadow_bolt', 'e_dread'], school: 'shadow', hide: 'bare', carries: 'thin' },
  old_watch: { name: 'Watchman, Not Relieved', kind: 'fighter', level: 36, body: 'revenant', tint: ['#7a7a5a', 0.4], abilities: ['e_bone_cleave', 'e_heavy_blow'], hide: 'mail', carries: 'watch' },
  grave_light: { name: 'Grave Light', kind: 'caster', level: 37, body: 'bog_wraith', tint: ['#4a5a6a', 0.5], abilities: ['e_grave_bolt', 'e_grave_grasp'], school: 'shadow', hide: 'bare', carries: 'thin' },
  guest: { name: 'Guest of the House', kind: 'fighter', level: 39, body: 'shade', tint: [ROSE, 0.5], abilities: ['e_lunge', 'e_dread'], school: 'shadow', hide: 'bare', carries: 'guest' },
  footman: { name: 'Footman', kind: 'fighter', level: 39, body: 'wight', scale: 1.1, tint: [ROSE, 0.4], abilities: ['e_sabre_rush', 'e_bone_cleave'], hide: 'leather', carries: 'guest' },
  small_orchestra: { name: 'The Small Orchestra', kind: 'caster', rank: 'elite', level: 40, body: 'hollow_choir', tint: ['#a08a50', 0.4], abilities: ['e_wail', 'e_dread', 'e_shadow_bolt'], school: 'shadow', hide: 'bare', carries: 'guest' },
  old_clerk: { name: 'Clerk of Arrears', kind: 'caster', level: 40, body: 'bone_mage', tint: ['#a08a60', 0.35], abilities: ['e_grave_bolt', 'e_kings_ring'], school: 'shadow', hide: 'bare', carries: 'clerk' },
  // ── The wood, burnt out ──
  burnt_out: { name: 'Burnt-Out Oak', kind: 'brute', rank: 'elite', level: 38, body: 'treant', scale: 1.1, tint: ['#3f3a48', 0.6], abilities: ['e_ground_slam', 'e_sweep_round', 'e_grave_grasp'], hide: 'stone', carries: 'charwood' },
  knocker: { name: 'Knocker', kind: 'fighter', level: 36, body: 'osier', scale: 0.65, tint: [THORN, 0.5], abilities: ['e_hook', 'e_thunderclap'], school: 'shadow', hide: 'bare', carries: 'bowl' },
  dead_spark: { name: 'Dead Spark', kind: 'swarm', level: 36, body: 'sprite_swarm', scale: 0.6, tint: [NIGHT, 0.6], abilities: ['e_leap_at'], school: 'shadow', hide: 'bare', carries: 'none' },
  snuffed_wick: { name: 'Snuffed Wick', kind: 'swarm', level: 36, body: 'cinderwick', scale: 0.8, tint: ['#3a3040', 0.7], abilities: ['e_candle_flick'], school: 'fire', hide: 'bare', carries: 'soot' },
  // ── The Unlit ──
  snuffer: { name: 'Snuffer', kind: 'fighter', level: 36, body: 'cult_thrall', abilities: ['e_heavy_blow', 'e_dirty_cut'], carries: 'unlit' },
  wickcutter: { name: 'Wick-Cutter', kind: 'swift', level: 37, body: 'cult_blade', abilities: ['e_sabre_rush', 'e_rend'], carries: 'unlit' },
  evening_voice: { name: 'Evening Voice', kind: 'caster', level: 37, body: 'cult_voice', abilities: ['e_dread_bolt', 'e_mend'], school: 'shadow', hide: 'bare', carries: 'unlit' },
  masked: { name: 'Unlit Reader', kind: 'caster', level: 39, body: 'umbral_cultist', tint: ['#7a2f4a', 0.4], abilities: ['e_shadow_bolt', 'e_dread', 'e_frost_ring'], school: 'shadow', carries: 'unlit' },
  // ── The Wake House ──
  trimmer: { name: 'Trimmer', kind: 'fighter', level: 38, body: 'cutthroat', scale: 1.05, tint: [WAX, 0.5], abilities: ['e_lunge', 'e_sweeping_blade'], carries: 'chandlery' },
  sitter: { name: 'Sitter', kind: 'caster', level: 38, body: 'drowned_monk', tint: [SOOT, 0.6], abilities: ['e_shadow_bolt', 'e_mend'], school: 'shadow', hide: 'bare', carries: 'chandlery' },

  // ── Those with a name ──
  old_swallow: { name: 'Old Swallow', title: 'Nineteen, All Lit', kind: 'brute', rank: 'champion', level: 36, body: 'lantern_eater', scale: 1.45, tint: ['#4a6a5a', 0.4], abilities: ['e_ground_slam', 'e_hurl_rock', 'e_sweep_round', 'gloamwood:call_strays'], hide: 'stone', carries: 'chief' },
  verdict: { name: 'The Verdict', title: 'On the Wall', kind: 'swift', rank: 'champion', level: 37, body: 'carrion_bird', scale: 1.9, tint: [NIGHT, 0.55], abilities: ['e_dive', 'e_screech', 'e_maul_swipe', 'gloamwood:call_jury'], hide: 'leather', carries: 'chief' },
  deacon_hush: { name: 'Deacon Hush', title: 'You Have to Lean In', kind: 'caster', rank: 'champion', level: 38, body: 'cult_voice', scale: 1.25, tint: ['#7a2430', 0.4], abilities: ['e_dread_bolt', 'e_dread', 'e_kings_ring', 'gloamwood:call_flock'], school: 'shadow', hide: 'leather', carries: 'chief' },
  soft: { name: 'Soft', title: 'There, Now', kind: 'swift', rank: 'champion', level: 39, body: 'gloam_stalker', scale: 1.55, tint: ['#2f8f7f', 0.5], abilities: ['e_pounce', 'e_maul_swipe', 'e_hamstring', 'gloamwood:call_litter'], school: 'shadow', carries: 'chief' },
  evensong: { name: 'Evensong', title: 'Nine Faces, One Opinion', kind: 'caster', rank: 'champion', level: 39, body: 'hollow_choir', scale: 1.25, abilities: ['e_wail', 'e_shadow_bolt', 'e_frost_ring', 'gloamwood:call_descant'], school: 'shadow', hide: 'leather', carries: 'chief' },
  landlord_north: { name: 'The Landlord of the North', title: 'Has Been Very Patient', kind: 'fighter', rank: 'champion', level: 40, body: 'osier', scale: 1.9, tint: [THORN, 0.55], abilities: ['e_thunderclap', 'e_hook', 'e_grave_grasp', 'gloamwood:call_bowls'], school: 'shadow', hide: 'stone', carries: 'chief' },
  mr_fairlight: { name: 'Mr Fairlight', title: 'At Home', kind: 'caster', rank: 'champion', level: 40, body: 'pale_regent', scale: 0.85, tint: [ROSE, 0.35], abilities: ['e_shadow_bolt', 'e_kings_ring', 'e_fire_breath', 'gloamwood:call_dance'], school: 'shadow', hide: 'mail', carries: 'chief' },
  // Rare ones. Nobody is sent after them.
  number_212: { name: 'Number Two Hundred and Twelve', title: 'There Are 211 Houses', kind: 'caster', rank: 'elite', level: 38, body: 'shade', scale: 1.3, tint: ['#8a94a0', 0.5], abilities: ['e_shadow_bolt', 'e_dread', 'e_wail'], school: 'shadow', carries: 'chief', tough: 1.2 },
  noon: { name: 'Noon', title: 'Do Not Look Straight at Him', kind: 'brute', rank: 'elite', level: 37, body: 'elder_stag', scale: 1.35, tint: ['#fff2c8', 0.75], abilities: ['e_trample', 'e_thunderclap'], school: 'arcane', carries: 'chief', tough: 1.2 },
  else_shadow: { name: 'Somebody Else\'s Shadow', title: 'Looking for Him', kind: 'fighter', rank: 'elite', level: 40, body: 'shade', scale: 1.6, tint: ['#1f1d28', 0.7], abilities: ['e_sweep_round', 'e_dread', 'e_hook'], school: 'shadow', carries: 'chief', tough: 1.2 },

  // ── In the Wake House and the Unlit Abbey. Whoever builds the dungeons gives them their real fights: NOTES.md ──
  under_sitters: { name: 'The Under-Sitters', title: 'One on Each Side', kind: 'caster', rank: 'boss', level: 38, body: 'drowned_monk', scale: 1.3, tint: [SOOT, 0.6], abilities: ['e_shadow_bolt', 'e_grave_grasp', 'e_mend'], school: 'shadow', carries: 'chief' },
  patience: { name: 'Sister Patience', title: 'It Is Quite All Right', kind: 'caster', rank: 'boss', level: 38, body: 'umbral_cultist', scale: 1.25, tint: [WAX, 0.55], abilities: ['e_wail', 'e_dread', 'e_mend'], school: 'shadow', carries: 'chief' },
  chandler: { name: 'Ivo Fairlight', title: 'Master Chandler', kind: 'caster', rank: 'boss', level: 39, body: 'cultist', scale: 1.3, tint: [WAX, 0.6], abilities: ['e_firebolt', 'e_cinderfall', 'e_kings_ring', 'e_fire_breath'], school: 'fire', hide: 'mail', carries: 'chief' },
  doorkeeper: { name: 'The Doorkeeper', title: 'Your Lamp, Please', kind: 'brute', rank: 'boss', level: 40, body: 'lantern_eater', scale: 1.5, abilities: ['e_ground_slam', 'e_sweep_round', 'e_hurl_rock'], hide: 'stone', carries: 'chief' },
  one_note: { name: 'The Choir of One Note', title: 'And Hold', kind: 'caster', rank: 'boss', level: 40, body: 'hollow_choir', scale: 1.4, tint: ['#a08a50', 0.4], abilities: ['e_wail', 'e_dread', 'e_frost_ring'], school: 'shadow', carries: 'chief' },
  pell: { name: 'Ansgar Pell', title: 'Rent Clerk, Up to Date', kind: 'caster', rank: 'boss', level: 41, body: 'bone_mage', scale: 1.35, tint: ['#8a3a3a', 0.4], abilities: ['e_grave_bolt', 'e_kings_ring', 'e_dread', 'e_wail'], school: 'shadow', carries: 'chief' },
  arrears: { name: 'The Arrears', title: 'Carried Forward', kind: 'brute', rank: 'boss', level: 41, body: 'eclipse_horror', abilities: ['e_ground_slam', 'e_eruption', 'e_kings_ring', 'e_shadow_bolt'], school: 'shadow', hide: 'stone', carries: 'chief' },
};

const call = (name: string, enemy: string, count: number, belowHp = 0.55): AbilityDraft => ({
  name, school: 'shadow', target: 'none', area: { k: 'single' }, range: 30, castMs: 1300, cooldownMs: 60_000, gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false,
  effects: [{ t: 'summon', enemy: `gloamwood:${enemy}`, count }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp, oncePerFight: true },
});
export const ABILITIES: Readonly<Record<string, AbilityDraft>> = {
  call_strays: call('Something Else That Shone', 'soot_moth', 2), call_jury: call('Jury', 'undertaker', 2), call_flock: call('Come Closer', 'snuffer', 2), call_litter: call('There, There', 'gloam_stalker', 1), call_descant: call('Descant', 'evening_voice', 1),
  call_bowls: call('Arrears', 'knocker', 2), call_dance: call('Do Dance', 'guest', 2),
};
