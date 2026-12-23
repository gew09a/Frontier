import type { EnemyDraft } from '../../draft.ts';

/** Who waits in the Red Kraal and in the Buried Herd. NOTES.md says what each of them does; the abilities here are the nearest shared ones. */
const RED = '#a8483a', CLAY = '#b0623c', SAND = '#c09a58';
export const BOSSES: Readonly<Record<string, EnemyDraft>> = {
  // ── The Red Kraal ──
  first: { name: 'First', title: 'Your Turn', kind: 'swift', rank: 'boss', level: 27, body: 'hyena', scale: 1.8, tint: [RED, 0.4], abilities: ['e_pounce', 'e_maul_swipe', 'e_rend'], carries: 'chief', tough: 0.55 },
  second: { name: 'Second', title: 'No, Yours', kind: 'swift', rank: 'boss', level: 27, body: 'hyena', scale: 1.8, tint: ['#6a6468', 0.5], abilities: ['e_pounce', 'e_screech', 'e_rend'], carries: 'chief', tough: 0.55 },
  gate_book: { name: 'The Gate Book', title: 'Name and Number', kind: 'caster', rank: 'boss', level: 27, body: 'clan_seer', scale: 1.2, tint: [RED, 0.4], abilities: ['e_shadow_bolt', 'e_volley_fire', 'e_kings_ring', 'e_net'], carries: 'chief' },
  eighteen: { name: 'One of the Eighteen', title: 'Was Asked to Wait', kind: 'fighter', rank: 'champion', level: 28, body: 'clan_raider', tint: [RED, 0.35], abilities: ['e_sweeping_blade', 'e_heavy_blow', 'e_sabre_rush'], hide: 'mail', carries: 'chief', tough: 0.4 },
  ogan: { name: 'Ogan Never-Down', title: 'Nineteen Years in the Saddle', kind: 'fighter', rank: 'boss', level: 29, body: 'veldt_lancer', scale: 1.45, tint: ['#4a3a34', 0.6], abilities: ['e_sabre_rush', 'e_trample', 'e_sweeping_blade', 'amberveldt:call_captain'], hide: 'mail', carries: 'chief' },
  // ── The Buried Herd ──
  bellcow: { name: 'The Bellcow', title: 'They Followed Her', kind: 'brute', rank: 'boss', level: 28, body: 'mammoth', scale: 1.05, tint: [CLAY, 0.75], abilities: ['e_trample', 'e_ground_slam', 'e_thunderclap', 'amberveldt:call_herd'], hide: 'stone', carries: 'chief' },
  immel: { name: 'Baked Immel', title: 'Went In to Fetch Them', kind: 'fighter', rank: 'boss', level: 28, body: 'revenant', scale: 1.25, tint: [CLAY, 0.7], abilities: ['e_sweeping_blade', 'e_hook', 'e_heavy_blow', 'e_rally'], hide: 'stone', carries: 'chief' },
  standing_wind: { name: 'The Standing Wind', title: 'Could Not Get Out', kind: 'caster', rank: 'boss', level: 29, body: 'storm_elemental', scale: 1.5, tint: [SAND, 0.7], abilities: ['e_spark', 'e_thunderclap', 'e_kings_ring', 'e_dread'], school: 'arcane', hide: 'bare', carries: 'chief' },
  slow_match: { name: 'The Slow Match', title: 'Sixty Years Along One Root', kind: 'swift', rank: 'boss', level: 29, body: 'cinderwick', scale: 2.4, abilities: ['e_sabre_rush', 'e_cinderfall', 'e_eruption', 'e_candle_flick'], school: 'fire', hide: 'bare', carries: 'chief' },
  long_summer: { name: 'The Long Summer', title: 'It Has Not Finished', kind: 'caster', rank: 'boss', level: 30, body: 'fire_elemental', scale: 2.2, abilities: ['e_fire_breath', 'e_eruption', 'e_kings_ring', 'e_firebolt'], school: 'fire', hide: 'bare', carries: 'chief' },
};
