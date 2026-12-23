import type { AbilityDraft, EnemyDraft } from '../../draft.ts';
import { BOSSES } from './bosses.ts';

/** Who one meets in the Amberveldt. Round Haysend it is sparks and thieves; further out, whatever follows a herd, and whoever keeps other people's. */
const DUN = '#a08050', DARK = '#4a3a34', RED = '#a8483a', CLAY = '#b0623c', SAND = '#c09a58', PALE = '#e4d8b8', ASH = '#6a6468', VIOLET = '#6a4a8a';

export const ENEMIES: Readonly<Record<string, EnemyDraft>> = {
  // ── Hay ──
  stray_spark: { name: 'Stray Spark', kind: 'swarm', level: 24, body: 'cinderwick', scale: 0.8, abilities: ['e_candle_flick'], school: 'fire', hide: 'bare', carries: 'none' },
  rick_beetle: { name: 'Rick Beetle', kind: 'brute', level: 24, body: 'beetle', tint: ['#a8643a', 0.5], abilities: ['e_trample', 'e_heavy_blow'], hide: 'stone', carries: 'beetle' },
  hay_thief: { name: 'Hay Thief', kind: 'swift', level: 24, body: 'cutthroat', tint: [SAND, 0.45], abilities: ['e_lunge', 'e_net'], carries: 'thief' },
  lake_crane: { name: 'Smith\'s Crane', kind: 'swift', level: 24, body: 'carrion_bird', scale: 1.15, tint: ['#dfe6e6', 0.6], abilities: ['e_lunge', 'e_screech'], hide: 'bare', carries: 'bird' },
  // ── The Saighe, as one meets them first ──
  saighe_rider: { name: 'Night Runner', kind: 'fighter', level: 24, body: 'veldt_lancer', tint: [DUN, 0.3], abilities: ['e_sabre_rush', 'e_heavy_blow'], carries: 'saighe' },
  saighe_archer: { name: 'Night Runner Archer', kind: 'archer', level: 24, body: 'veldt_archer', tint: [DUN, 0.3], abilities: ['e_loose', 'e_volley_fire'], carries: 'saighe' },
  // ── What the grass feeds ──
  laugher: { name: 'Laugher', kind: 'swift', level: 24, body: 'hyena', abilities: ['e_hamstring', 'e_rend'], carries: 'laugher' },
  laugher_dam: { name: 'Laughing Dam', kind: 'brute', rank: 'elite', level: 26, body: 'hyena', scale: 1.4, tint: [ASH, 0.4], abilities: ['e_maul_swipe', 'e_rally'], carries: 'laugher' },
  veldt_runner: { name: 'Gold Runner', kind: 'swift', level: 25, body: 'stag', scale: 0.85, tint: ['#d8a850', 0.5], abilities: ['e_trample', 'e_lunge'], carries: 'runner_beast' },
  quillmane: { name: 'Quillmane', kind: 'brute', level: 26, body: 'quillmane', abilities: ['e_pounce', 'e_volley_fire'], carries: 'quill' },
  dust_devil: { name: 'Lost Wind', kind: 'caster', level: 26, body: 'storm_elemental', scale: 0.85, tint: [SAND, 0.7], abilities: ['e_spark', 'e_thunderclap'], school: 'arcane', hide: 'bare', carries: 'none' },
  brand_kite: { name: 'Brand Kite', kind: 'swift', level: 26, body: 'carrion_bird', scale: 0.8, tint: [RED, 0.5], abilities: ['e_dive', 'e_cinderfall'], school: 'fire', hide: 'bare', carries: 'bird' },
  grass_fire: { name: 'Grass Fire', kind: 'caster', level: 26, body: 'fire_elemental', scale: 0.85, abilities: ['e_firebolt', 'e_eruption'], school: 'fire', hide: 'bare', carries: 'none' },
  lick_scorpion: { name: 'Salt Scorpion', kind: 'fighter', level: 26, body: 'scorpion', tint: [PALE, 0.55], abilities: ['e_venom_bite', 'e_sweep_round'], hide: 'stone', carries: 'scorpion' },
  // ── People who will not wait ──
  pusher: { name: 'Pusher', kind: 'fighter', level: 25, body: 'cutthroat', scale: 1.05, tint: [CLAY, 0.45], abilities: ['e_heavy_blow', 'e_dirty_cut'], carries: 'thief' },
  pusher_sling: { name: 'Pusher Slinger', kind: 'archer', level: 25, body: 'poacher', tint: [CLAY, 0.45], abilities: ['e_loose', 'e_rock_toss'], carries: 'thief' },
  saddle_guard: { name: 'Saddle Guard', kind: 'fighter', level: 27, body: 'skirmisher', tint: [RED, 0.45], abilities: ['e_sweeping_blade', 'e_hook'], hide: 'mail', carries: 'saddle' },
  saddle_archer: { name: 'Saddle Archer', kind: 'archer', level: 27, body: 'poacher', tint: [RED, 0.5], abilities: ['e_loose', 'e_piercing_shot'], carries: 'saddle' },
  saddle_captain: { name: 'Captain of the Saddle', kind: 'brute', rank: 'elite', level: 27, body: 'champion', scale: 0.92, tint: [RED, 0.4], abilities: ['e_ground_slam', 'e_sweeping_blade', 'e_rally'], hide: 'mail', carries: 'saddle' },
  // ── The Standing Ground ──
  clay_ram: { name: 'Baked Wether', kind: 'brute', level: 28, body: 'ram', scale: 1.1, tint: [CLAY, 0.75], abilities: ['e_trample', 'e_ground_slam'], hide: 'stone', carries: 'clay' },
  clay_drover: { name: 'Baked Drover', kind: 'fighter', level: 28, body: 'skeleton', scale: 1.1, tint: [CLAY, 0.7], abilities: ['e_bone_cleave', 'e_lunge'], hide: 'stone', carries: 'clay' },
  clay_bull: { name: 'Baked Bull', kind: 'brute', rank: 'elite', level: 28, body: 'mammoth', scale: 0.62, tint: [CLAY, 0.7], abilities: ['e_trample', 'e_sweep_round', 'e_ground_slam'], hide: 'stone', carries: 'clay' },
  // ── The edges ──
  loose_ground: { name: 'Loose Ground', kind: 'brute', level: 28, body: 'stone_elemental', scale: 0.85, tint: [CLAY, 0.4], abilities: ['e_rockfall', 'e_ground_slam'], hide: 'stone', carries: 'none' },
  edge_light: { name: 'Edge Light', kind: 'caster', level: 28, body: 'storm_elemental', scale: 0.8, tint: [VIOLET, 0.6], abilities: ['e_spark', 'e_dread'], school: 'arcane', hide: 'bare', carries: 'none' },
  gale_roc: { name: 'Gale Roc', kind: 'swift', rank: 'elite', level: 28, body: 'roc', scale: 0.85, tint: [SAND, 0.45], abilities: ['e_dive', 'e_sweep_round', 'e_screech'], carries: 'bird' },
  cold_wolf: { name: 'Cold-Grass Wolf', kind: 'swift', level: 28, body: 'snow_wolf', tint: [SAND, 0.25], abilities: ['e_leap_at', 'e_hamstring'], carries: 'wolf' },
  unled_mammoth: { name: 'Unled Mammoth', kind: 'brute', rank: 'elite', level: 29, body: 'mammoth', abilities: ['e_ground_slam', 'e_trample', 'e_sweep_round'], hide: 'leather', carries: 'mammoth' },
  front_runner: { name: 'Front Runner', kind: 'fighter', level: 29, body: 'salamander', abilities: ['e_fire_breath', 'e_sweep_round'], school: 'fire', hide: 'leather', carries: 'ash' },

  // ── Those with a name ──
  got_away: { name: 'The One That Got Away', title: 'Only a Spark, at the Time', kind: 'caster', rank: 'champion', level: 25, body: 'fire_elemental', scale: 1.15, abilities: ['e_firebolt', 'e_eruption', 'e_cinderfall', 'amberveldt:call_sparks'], school: 'fire', hide: 'bare', carries: 'chief' },
  shove: { name: 'Barl Shove', title: 'First, He Says', kind: 'brute', rank: 'champion', level: 26, body: 'rusk', scale: 1.4, tint: [CLAY, 0.5], abilities: ['e_ground_slam', 'e_trample', 'e_heavy_blow', 'amberveldt:call_pushers'], carries: 'chief' },
  merry: { name: 'Mother Merry', title: 'Has Heard This One', kind: 'swift', rank: 'champion', level: 27, body: 'hyena', scale: 1.9, tint: [ASH, 0.5], abilities: ['e_pounce', 'e_maul_swipe', 'e_screech', 'amberveldt:call_family'], carries: 'chief' },
  saltcellar: { name: 'Old Saltcellar', title: 'Licked Smooth', kind: 'brute', rank: 'champion', level: 27, body: 'scorpion_giant', scale: 1.05, tint: [PALE, 0.6], abilities: ['e_sweep_round', 'e_venom_spray', 'e_rockfall', 'e_mudwave'], hide: 'stone', carries: 'chief' },
  the_reason: { name: 'The Reason', title: 'One Sleeps Sitting Up', kind: 'swift', rank: 'champion', level: 27, body: 'quillmane', scale: 1.5, tint: ['#33304a', 0.55], abilities: ['e_pounce', 'e_volley_fire', 'e_maul_swipe', 'e_rend'], carries: 'chief' },
  girth: { name: 'Dunmar Girth', title: 'Holds the Stirrup', kind: 'fighter', rank: 'champion', level: 28, body: 'champion', scale: 1.1, tint: [RED, 0.45], abilities: ['e_sabre_rush', 'e_sweeping_blade', 'e_net', 'amberveldt:call_guard'], hide: 'mail', carries: 'chief' },
  favourite: { name: 'The Favourite', title: 'Never Lost, Never Ridden', kind: 'swift', rank: 'champion', level: 28, body: 'elder_stag', scale: 1.15, tint: ['#e8b850', 0.55], abilities: ['e_trample', 'e_sabre_rush', 'e_sweep_round', 'e_thunderclap'], carries: 'chief' },
  eldest: { name: 'The West Wind\'s Eldest', title: 'Takes Foals', kind: 'swift', rank: 'champion', level: 29, body: 'roc', scale: 1.3, tint: [SAND, 0.5], abilities: ['e_dive', 'e_screech', 'e_thunderclap', 'amberveldt:call_kites'], carries: 'chief' },
  nobody_on: { name: 'Nobody On', title: 'Still in Harness', kind: 'brute', rank: 'champion', level: 30, body: 'mammoth', scale: 1.25, abilities: ['e_ground_slam', 'e_trample', 'e_sweep_round', 'e_frost_ring'], hide: 'mail', carries: 'chief' },
  the_front: { name: 'The Front', title: 'Comes Every Year', kind: 'caster', rank: 'champion', level: 30, body: 'fire_elemental', scale: 1.7, abilities: ['e_fire_breath', 'e_eruption', 'e_kings_ring', 'amberveldt:call_runners'], school: 'fire', hide: 'bare', carries: 'chief' },
  // Rare ones. Nobody is sent after them.
  tuesday: { name: 'Tuesday', title: 'Laughs a Day Late', kind: 'swift', rank: 'elite', level: 26, body: 'hyena', scale: 1.25, tint: ['#7a8fb0', 0.55], abilities: ['e_pounce', 'e_rend', 'e_hamstring'], carries: 'chief', tough: 1.2 },
  somebodys_hat: { name: 'Somebody\'s Hat', title: 'And the Wind It Came With', kind: 'caster', rank: 'elite', level: 26, body: 'storm_elemental', scale: 0.95, tint: ['#d8c8a0', 0.6], abilities: ['e_spark', 'e_thunderclap', 'e_dread'], school: 'arcane', hide: 'bare', carries: 'chief', tough: 1.2 },
  unpaid_cow: { name: 'The Unpaid Cow', title: 'Both Families Say So', kind: 'brute', rank: 'elite', level: 29, body: 'mammoth', scale: 0.75, tint: ['#e0b080', 0.65], abilities: ['e_trample', 'e_sweep_round', 'e_ground_slam'], hide: 'stone', carries: 'chief', tough: 1.2 },
  ...BOSSES,
};

const call = (name: string, enemy: string, count: number, belowHp = 0.55): AbilityDraft => ({
  name, school: 'physical', target: 'none', area: { k: 'single' }, range: 30, castMs: 1300, cooldownMs: 60_000, gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false,
  effects: [{ t: 'summon', enemy: 'amberveldt:' + enemy, count }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp, oncePerFight: true },
});
export const ABILITIES: Readonly<Record<string, AbilityDraft>> = {
  call_sparks: call('Catch', 'stray_spark', 4), call_pushers: call('Through Here!', 'pusher', 1), call_family: call('Shared Joke', 'laugher', 2), call_guard: call('To the Saddle', 'saddle_guard', 1),
  call_kites: call('Ill Wind', 'brand_kite', 2), call_runners: call('Spread', 'front_runner', 1), call_herd: call('One Step', 'clay_ram', 2, 0.7), call_captain: call('Ride Them Down', 'saddle_guard', 2, 0.6),
};
