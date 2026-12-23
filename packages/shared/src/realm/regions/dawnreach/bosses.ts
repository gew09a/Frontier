import type { EnemyDraft } from '../../draft.ts';

/**
 * Who waits in the two dungeons of Dawnreach. They stand nowhere in the open; whoever builds the dungeons puts them up
 * and gives them what NOTES.md says of each. The abilities here are the nearest shared ones.
 */
export const BOSSES: Readonly<Record<string, EnemyDraft>> = {
  // ── The Old Undercroft ──
  pym: { name: 'Candour Pym', title: 'Keeper of the Cloakroom', kind: 'fighter', rank: 'boss', level: 22, body: 'cult_blade', scale: 1.25, tint: ['#6a4a63', 0.4], abilities: ['e_sweeping_blade', 'e_net', 'e_volley_fire', 'dawnreach:call_ushers'], carries: 'chief' },
  unanimous: { name: 'The Unanimous', title: 'Carried Without Discussion', kind: 'caster', rank: 'boss', level: 22, body: 'hollow_choir', scale: 1.15, abilities: ['e_wail', 'e_kings_ring', 'e_shadow_bolt', 'e_dread'], school: 'shadow', carries: 'chief' },
  sear: { name: 'Lucan Sear', title: 'Master of Wicks', kind: 'caster', rank: 'boss', level: 23, body: 'umbral_cultist', scale: 1.25, tint: ['#c9a45a', 0.35], abilities: ['e_firebolt', 'e_eruption', 'e_piercing_shot', 'e_shadow_bolt'], school: 'fire', carries: 'chief' },
  minutes: { name: 'The Minutes', title: 'Taken as Read', kind: 'brute', rank: 'boss', level: 23, body: 'lantern_eater', scale: 1.6, tint: ['#e6dcc4', 0.4], abilities: ['e_ground_slam', 'e_screech', 'e_sweep_round', 'e_maul_swipe'], hide: 'stone', carries: 'chief' },
  the_chair: { name: 'The Chair', title: 'Nobody Remembers Who', kind: 'caster', rank: 'boss', level: 24, body: 'umbral_cultist', scale: 1.6, tint: ['#2c2a34', 0.5], abilities: ['e_shadow_bolt', 'e_dread', 'e_kings_ring', 'dawnreach:call_members'], school: 'shadow', carries: 'chief' },
  // ── Deserters' Keep ──
  pask: { name: 'Drum-Major Pask', title: 'In Time', kind: 'fighter', rank: 'boss', level: 22, body: 'champion', tint: ['#5c6f8c', 0.6], abilities: ['e_thunderclap', 'e_volley_fire', 'e_sweeping_blade', 'e_rally'], hide: 'mail', carries: 'chief' },
  crake: { name: 'Obed Crake', title: 'The Farrier', kind: 'brute', rank: 'boss', level: 22, body: 'brute', scale: 1.25, tint: ['#9a6a44', 0.4], abilities: ['e_eruption', 'e_hurl_rock', 'e_sweep_round', 'dawnreach:call_hounds'], hide: 'leather', carries: 'chief' },
  twice_hanged: { name: 'Corporal Twice-Hanged', title: 'Beg Pardon', kind: 'swift', rank: 'boss', level: 23, body: 'ghoul', scale: 1.4, tint: ['#5c6f8c', 0.5], abilities: ['e_sabre_rush', 'e_leap_at', 'e_rend', 'e_heavy_blow'], carries: 'chief' },
  colours: { name: 'The Colours', title: 'Ensign, Name Not Known', kind: 'fighter', rank: 'boss', level: 23, body: 'revenant', scale: 1.5, tint: ['#5c6f8c', 0.45], abilities: ['e_frost_ring', 'e_sweeping_blade', 'e_mend', 'e_heavy_blow'], hide: 'mail', carries: 'chief' },
  strake: { name: 'Colonel Averil Strake', title: 'Killed at the Long Dyke', kind: 'fighter', rank: 'boss', level: 24, body: 'champion', scale: 1.15, tint: ['#5c6f8c', 0.6], abilities: ['e_sabre_rush', 'e_volley_fire', 'e_sweeping_blade', 'dawnreach:call_absentee'], hide: 'mail', carries: 'chief' },
};
