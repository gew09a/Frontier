import type { AbilityDraft, EnemyDraft } from '../../draft.ts';

/**
 * Who one meets round Old Mother. Half of them lived inside her while she was full, and are only looking for
 * somewhere warm. The other half are paid.
 */
const ASH = '#8d8780', SLATE = '#4d5561', SULPHUR = '#d8c04a', GLASS = '#7fb8a0', RUST = '#9a5a3a', COLD = '#6f7f8f';

export const ENEMIES: Readonly<Record<string, EnemyDraft>> = {
  // ── In the fields ──
  clinker_beetle: { name: 'Clinker Beetle', kind: 'swarm', level: 40, body: 'beetle', scale: 0.6, tint: [ASH, 0.45], abilities: ['e_rend'], hide: 'stone', carries: 'beetle' },
  soot_ram: { name: 'Soot Ram', kind: 'brute', level: 40, body: 'ram', tint: ['#4a4644', 0.6], abilities: ['e_trample'], carries: 'ram' },
  cinder_hound: { name: 'Cinder Hound', kind: 'swift', level: 40, body: 'hyena', tint: [ASH, 0.55], abilities: ['e_hamstring', 'e_leap_at'], carries: 'hound' },
  furrow_worm: { name: 'Furrow Worm', kind: 'brute', rank: 'elite', level: 40, body: 'sand_worm', scale: 0.75, tint: ['#6b5a4c', 0.55], abilities: ['e_rockfall', 'e_sweep_round'], hide: 'leather', carries: 'worm' },
  // ── What goes about burning ──
  cinderwick: { name: 'Cinderwick', kind: 'swarm', level: 40, body: 'cinderwick', abilities: ['e_candle_flick'], school: 'fire', hide: 'bare', carries: 'none' },
  house_fire: { name: 'House Fire', kind: 'caster', level: 42, body: 'fire_elemental', scale: 0.9, abilities: ['e_firebolt', 'cinderlands:falling_beam'], school: 'fire', hide: 'bare', carries: 'embers' },
  homeless_hearth: { name: 'Homeless Hearth', kind: 'fighter', level: 45, body: 'fire_elemental', scale: 1.15, tint: ['#ff7a3a', 0.3], abilities: ['cinderlands:ring_of_hearth', 'e_eruption'], school: 'fire', hide: 'leather', carries: 'embers' },
  slag_brute: { name: 'Slag Brute', kind: 'brute', level: 43, body: 'magma_brute', abilities: ['e_ground_slam', 'cinderlands:spill'], school: 'fire', hide: 'stone', carries: 'slag' },
  salamander: { name: 'Salamander', kind: 'fighter', level: 43, body: 'salamander', abilities: ['e_fire_breath', 'e_lunge'], school: 'fire', hide: 'leather', carries: 'salamander' },
  hearth_fat: { name: 'Hearth-Fat Salamander', kind: 'brute', rank: 'elite', level: 44, body: 'salamander', scale: 1.55, tint: ['#c84a2a', 0.35], abilities: ['e_fire_breath', 'e_sweep_round', 'cinderlands:spill'], school: 'fire', hide: 'stone', carries: 'salamander' },
  // ── Glass and stone ──
  glassback: { name: 'Glassback', kind: 'fighter', level: 43, body: 'scorpion', tint: [GLASS, 0.6], abilities: ['e_venom_bite', 'cinderlands:splinters'], hide: 'stone', carries: 'glass' },
  pane_sister: { name: 'Pane Sister', kind: 'caster', level: 43, body: 'bone_mage', tint: [GLASS, 0.6], abilities: ['cinderlands:shard', 'e_wail'], school: 'arcane', hide: 'bare', carries: 'glass' },
  obsidian_walker: { name: 'Obsidian Walker', kind: 'brute', rank: 'elite', level: 44, body: 'stone_golem', scale: 0.7, tint: ['#3a3540', 0.6], abilities: ['e_ground_slam', 'e_hurl_rock', 'cinderlands:splinters'], hide: 'stone', carries: 'glass' },
  // ── Yellow ground, grey air, and the shore ──
  vent_ooze: { name: 'Vent Ooze', kind: 'brute', level: 42, body: 'ooze', tint: [SULPHUR, 0.6], abilities: ['e_rot_breath', 'cinderlands:scald'], school: 'nature', hide: 'bare', carries: 'sulphur' },
  sulphur_moth: { name: 'Sulphur Moth', kind: 'caster', level: 42, body: 'moth_giant', tint: [SULPHUR, 0.55], abilities: ['cinderlands:yellow_dust', 'e_venom_spray'], school: 'nature', hide: 'bare', carries: 'sulphur' },
  ash_devil: { name: 'Ash Devil', kind: 'caster', level: 44, body: 'storm_elemental', tint: [ASH, 0.75], abilities: ['cinderlands:grit', 'e_thunderclap'], hide: 'bare', carries: 'sweepings' },
  ash_kite: { name: 'Ash Kite', kind: 'swift', level: 40, body: 'carrion_bird', tint: [ASH, 0.5], abilities: ['e_dive', 'e_rend'], hide: 'bare', carries: 'kite' },
  stone_crab: { name: 'Stone Crab', kind: 'brute', level: 44, body: 'crab_giant', scale: 0.95, tint: ['#443c46', 0.55], abilities: ['e_sweep_round', 'e_heavy_blow'], hide: 'stone', carries: 'crab' },
  // ── Gone out ──
  shivering_drakeling: { name: 'Shivering Drakeling', kind: 'swift', level: 43, body: 'drakeling', tint: [COLD, 0.6], abilities: ['e_leap_at', 'e_rend'], hide: 'leather', carries: 'drake' },
  gutter_drake: { name: 'Gutter Drake', kind: 'brute', rank: 'elite', level: 44, body: 'drake', tint: [COLD, 0.6], abilities: ['cinderlands:cold_smoke', 'e_sweep_round', 'e_maul_swipe'], hide: 'mail', carries: 'drake' },
  // ── The Bastion: ash took the shape of people, and later something hot ran into it ──
  casting: { name: 'Casting', kind: 'fighter', level: 41, body: 'frost_dead', tint: [RUST, 0.55], abilities: ['e_heavy_blow', 'e_lunge'], hide: 'stone', carries: 'bastion', speed: 3.2, chase: 7 },
  wall_casting: { name: 'Casting of the Wall', kind: 'brute', rank: 'elite', level: 42, body: 'revenant', tint: [RUST, 0.6], abilities: ['e_bone_cleave', 'e_sweep_round'], hide: 'stone', carries: 'bastion' },
  // ── People ──
  slagjack: { name: 'Slagjack', kind: 'fighter', level: 40, body: 'pirate_cutlass', tint: [RUST, 0.45], abilities: ['e_hook', 'e_dirty_cut'], hide: 'leather', carries: 'slagjack' },
  slagjack_slinger: { name: 'Slagjack Slinger', kind: 'archer', level: 40, body: 'poacher', tint: [RUST, 0.45], abilities: ['e_rock_toss', 'e_net'], hide: 'leather', carries: 'slagjack' },
  bowl_bearer: { name: 'Bowl-Bearer', kind: 'caster', level: 41, body: 'umbral_cultist', tint: ['#b8aa94', 0.6], abilities: ['e_ash_bolt', 'e_mend'], school: 'shadow', hide: 'bare', carries: 'expectant' },
  barefoot: { name: 'Barefoot', kind: 'fighter', level: 41, body: 'cult_thrall', tint: ['#b8aa94', 0.5], abilities: ['e_lunge', 'e_rally'], hide: 'bare', carries: 'expectant' },
  sluiceman: { name: 'Sluiceman', kind: 'fighter', level: 43, body: 'cutthroat', tint: [SLATE, 0.6], abilities: ['e_sweeping_blade', 'e_dirty_cut'], hide: 'mail', carries: 'sluiceman' },
  sluice_archer: { name: 'Sluice Archer', kind: 'archer', level: 43, body: 'poacher', tint: [SLATE, 0.6], abilities: ['e_loose', 'e_volley_fire'], hide: 'leather', carries: 'sluiceman' },
  night_stoker: { name: 'Night Stoker', kind: 'brute', level: 44, body: 'brute', tint: ['#b06a3a', 0.5], abilities: ['e_heavy_blow', 'cinderlands:spill'], school: 'fire', hide: 'stone', carries: 'stoker' },

  // ── Those with a name ──
  old_harrow: { name: 'Old Harrow', title: 'Who Ploughs at Night', kind: 'brute', rank: 'champion', level: 42, body: 'sand_worm', scale: 1.15, tint: ['#5a4a3e', 0.5], abilities: ['cinderlands:heave', 'e_rockfall', 'e_sweep_round', 'e_trample'], hide: 'leather', carries: 'chief' },
  jonas_brim: { name: 'Jonas Brim', title: 'The Full Bowl', kind: 'caster', rank: 'champion', level: 42, body: 'cult_voice', scale: 1.1, tint: ['#d8d4cc', 0.45], abilities: ['e_ash_bolt', 'e_cinderfall', 'e_mend', 'cinderlands:call_faithful'], hide: 'leather', carries: 'chief' },
  prioress_lucent: { name: 'Prioress Lucent', title: 'Keeps the Fire In', kind: 'caster', rank: 'champion', level: 44, body: 'bone_mage', scale: 1.45, tint: [GLASS, 0.75], abilities: ['cinderlands:shard', 'cinderlands:falling_window', 'e_kings_ring', 'e_wail'], school: 'arcane', hide: 'leather', carries: 'chief' },
  cass_tongs: { name: 'Cass Tongs', title: 'Left Luggage', kind: 'fighter', rank: 'champion', level: 43, body: 'pirate_captain', scale: 1.1, tint: [RUST, 0.4], abilities: ['e_sabre_rush', 'e_sweeping_blade', 'e_hook', 'cinderlands:call_porters'], hide: 'mail', carries: 'chief' },
  captain_dray: { name: 'Captain Dray', title: 'Still on the Wall', kind: 'brute', rank: 'champion', level: 42, body: 'revenant', scale: 1.3, tint: [RUST, 0.7], abilities: ['e_bone_cleave', 'e_sweep_round', 'e_piercing_shot', 'cinderlands:call_watch'], hide: 'stone', carries: 'chief' },
  granny_flue: { name: 'Granny Flue', title: 'Mother of Wicks', kind: 'caster', rank: 'champion', level: 44, body: 'cinderwick', scale: 2.1, tint: ['#a03030', 0.5], abilities: ['e_firebolt', 'e_cinderfall', 'cinderlands:ring_of_hearth', 'cinderlands:call_wicks'], school: 'fire', hide: 'leather', carries: 'chief' },
  yardmaster_brandle: { name: 'Yardmaster Brandle', title: 'Shut the Door', kind: 'fighter', rank: 'champion', level: 45, body: 'rusk', scale: 1.2, tint: [SLATE, 0.6], abilities: ['e_sabre_rush', 'e_sweeping_blade', 'e_volley_fire', 'cinderlands:call_sluicemen'], hide: 'mail', carries: 'chief' },
  smutch: { name: 'Smutch', title: 'Gone Out', kind: 'brute', rank: 'champion', level: 44, body: 'drake_spined', scale: 1.35, tint: [COLD, 0.55], abilities: ['cinderlands:cold_smoke', 'e_sweep_round', 'e_dive', 'cinderlands:call_shiverers'], hide: 'mail', carries: 'chief' },
  roof_taker: { name: 'The Roof-Taker', title: 'Four Hundred Years of Sweepings', kind: 'caster', rank: 'champion', level: 45, body: 'storm_elemental', scale: 1.7, tint: [ASH, 0.8], abilities: ['cinderlands:grit', 'e_thunderclap', 'e_volley_fire', 'cinderlands:tile_ring'], hide: 'leather', carries: 'chief' },
  his_warmth: { name: 'His Warmth', title: 'Is Not to Be Disturbed', kind: 'brute', rank: 'champion', level: 45, body: 'salamander', scale: 2.2, tint: ['#e05a2a', 0.4], abilities: ['e_fire_breath', 'e_sweep_round', 'e_eruption', 'cinderlands:call_court'], school: 'fire', hide: 'stone', carries: 'chief' },
  emmet_quarrel: { name: 'Emmet Quarrel', title: 'Both Hands on the Gate', kind: 'caster', rank: 'champion', level: 46, body: 'mage', scale: 1.3, tint: [GLASS, 0.5], abilities: ['cinderlands:shard', 'cinderlands:falling_window', 'e_kings_ring', 'e_eruption', 'cinderlands:call_shift'], school: 'arcane', hide: 'stone', carries: 'chief', tough: 1.15 },
  // Rare ones. Nobody is sent after them.
  aunt_clinker: { name: 'Aunt Clinker', title: 'Wearing the Chandelier', kind: 'brute', rank: 'elite', level: 41, body: 'ooze', scale: 1.7, tint: ['#5a5560', 0.6], abilities: ['cinderlands:scald', 'e_sweep_round'], hide: 'stone', carries: 'chief', tough: 1.2 },
  toasting_fork: { name: 'Toasting Fork', title: 'Somebody\'s Salamander, Once', kind: 'fighter', rank: 'elite', level: 44, body: 'salamander', scale: 1.3, tint: ['#ffd06a', 0.45], abilities: ['e_fire_breath', 'e_leap_at'], school: 'fire', hide: 'leather', carries: 'chief', tough: 1.2 },
  the_paperweight: { name: 'The Paperweight', title: 'Keeps Things Where They Are', kind: 'brute', rank: 'elite', level: 45, body: 'stone_golem', scale: 0.85, tint: ['#3a3540', 0.6], abilities: ['e_ground_slam', 'cinderlands:splinters', 'e_kings_ring'], hide: 'stone', carries: 'chief', tough: 1.2 },

  // ── Below: in the dungeons only. Their fights are built there, from NOTES.md ──
  evan_amory: { name: 'Evan Amory', title: 'First Stoker', kind: 'brute', rank: 'boss', level: 45, body: 'magma_brute', scale: 1.1, tint: [GLASS, 0.4], abilities: ['e_heavy_blow', 'cinderlands:spill', 'e_fire_breath'], school: 'fire', hide: 'stone', carries: 'chief' },
  overseer_gault: { name: 'Overseer Gault', title: 'Shuts the Door Behind You', kind: 'fighter', rank: 'boss', level: 45, body: 'champion', scale: 1.3, tint: [SLATE, 0.5], abilities: ['e_sweeping_blade', 'e_fire_breath', 'e_eruption'], school: 'fire', hide: 'mail', carries: 'chief' },
  eleven_years: { name: 'Eleven Years', title: 'All at Once', kind: 'caster', rank: 'boss', level: 46, body: 'fire_elemental', scale: 2.2, tint: [ASH, 0.5], abilities: ['e_eruption', 'cinderlands:ring_of_hearth', 'e_cinderfall'], school: 'fire', hide: 'stone', carries: 'chief' },
};

const call = (name: string, enemy: string, count: number, belowHp = 0.55): AbilityDraft => ({
  name, school: 'physical', target: 'none', area: { k: 'single' }, range: 30, castMs: 1300, cooldownMs: 60_000, gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false,
  effects: [{ t: 'summon', enemy: `cinderlands:${enemy}`, count }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp, oncePerFight: true },
});
const base = { gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false } as const;

export const ABILITIES: Readonly<Record<string, AbilityDraft>> = {
  // Glass: a quick bolt to break, a burst round the back of the thing, and windows that come down.
  shard: { ...base, name: 'Shard', school: 'arcane', target: 'enemy', area: { k: 'single' }, range: 20, castMs: 1800, cooldownMs: 0, projectileSpeed: 26, interruptible: true, effects: [{ t: 'damage', base: 4, coeff: 1.05 }, { t: 'aura', aura: 'bleeding', on: 'target' }], fx: { cast: 'channel', tier: 'medium' }, ai: { minRange: 0, maxRange: 20, weight: 4 } },
  splinters: { ...base, name: 'Splinters', school: 'physical', target: 'none', area: { k: 'aroundSelf', r: 5, maxTargets: 20 }, range: 5, castMs: 1400, cooldownMs: 11_000, effects: [{ t: 'damage', base: 5, coeff: 1.3 }, { t: 'aura', aura: 'bleeding', on: 'target' }], fx: { cast: 'nova', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 5 }, at: 'self' }, ai: { minRange: 0, maxRange: 4.8, weight: 4 } },
  falling_window: { ...base, name: 'Falling Window', school: 'arcane', target: 'none', area: { k: 'aroundTarget', r: 3, maxTargets: 20 }, range: 24, castMs: 1700, cooldownMs: 13_000, effects: [{ t: 'damage', base: 5, coeff: 1.5 }], fx: { cast: 'channel', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 3 }, at: 'scatter', count: 4, staggerMs: 260 }, ai: { minRange: 0, maxRange: 24, weight: 4 } },
  // Fire that was a house: a beam comes down where one stands; and it is safe right by the hearth.
  falling_beam: { ...base, name: 'Falling Beam', school: 'fire', target: 'enemy', area: { k: 'aroundTarget', r: 2.8, maxTargets: 20 }, range: 18, castMs: 1500, cooldownMs: 12_000, effects: [{ t: 'damage', base: 5, coeff: 1.5 }], fx: { cast: 'slam', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.8 }, at: 'target' }, ai: { minRange: 0, maxRange: 18, weight: 3 } },
  ring_of_hearth: { ...base, name: 'Draw the Fire', school: 'fire', target: 'none', area: { k: 'aroundSelf', r: 8.5, maxTargets: 20 }, range: 8.5, castMs: 1800, cooldownMs: 14_000, effects: [{ t: 'damage', base: 6, coeff: 1.6 }, { t: 'aura', aura: 'searing', on: 'target' }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'ring', inner: 3.2, r: 8.5 }, at: 'self' }, ai: { minRange: 0, maxRange: 8, weight: 4 } },
  spill: { ...base, name: 'Spill', school: 'fire', target: 'none', area: { k: 'frontCone', r: 7.5, angle: 1.3, maxTargets: 20 }, range: 7, castMs: 1500, cooldownMs: 11_000, effects: [{ t: 'damage', base: 5, coeff: 1.45 }, { t: 'aura', aura: 'searing', on: 'target' }], fx: { cast: 'slam', tier: 'medium' }, telegraph: { shape: { k: 'cone', r: 7.5, angle: 1.3 }, at: 'self' }, ai: { minRange: 0, maxRange: 7, weight: 4 } },
  scald: { ...base, name: 'Scald', school: 'nature', target: 'enemy', area: { k: 'aroundTarget', r: 2.8, maxTargets: 20 }, range: 16, castMs: 1500, cooldownMs: 12_000, effects: [{ t: 'damage', base: 4, coeff: 1.4 }], fx: { cast: 'slam', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.8 }, at: 'target' }, ai: { minRange: 0, maxRange: 16, weight: 4 } },
  // What gets in the eyes.
  yellow_dust: { ...base, name: 'Yellow Dust', school: 'nature', target: 'enemy', area: { k: 'single' }, range: 19, castMs: 1900, cooldownMs: 0, projectileSpeed: 17, interruptible: true, effects: [{ t: 'damage', base: 3, coeff: 1 }, { t: 'aura', aura: 'festering', on: 'target' }], fx: { cast: 'channel', tier: 'medium' }, ai: { minRange: 0, maxRange: 19, weight: 4 } },
  grit: { ...base, name: 'Grit', school: 'physical', target: 'enemy', area: { k: 'single' }, range: 20, castMs: 1800, cooldownMs: 0, projectileSpeed: 24, interruptible: true, effects: [{ t: 'damage', base: 4, coeff: 1.05 }, { t: 'aura', aura: 'shaken', on: 'target' }], fx: { cast: 'channel', tier: 'medium' }, ai: { minRange: 0, maxRange: 20, weight: 4 } },
  tile_ring: { ...base, name: 'Off With the Roof', school: 'physical', target: 'none', area: { k: 'aroundSelf', r: 9.5, maxTargets: 20 }, range: 9.5, castMs: 2000, cooldownMs: 15_000, effects: [{ t: 'damage', base: 7, coeff: 1.7 }], fx: { cast: 'nova', tier: 'large' }, telegraph: { shape: { k: 'ring', inner: 3.6, r: 9.5 }, at: 'self' }, ai: { minRange: 0, maxRange: 9, weight: 5 } },
  /** A drake that has gone out still breathes. It is only smoke, and it is as cold as a grate in the morning. */
  cold_smoke: { ...base, name: 'Cold Smoke', school: 'shadow', target: 'none', area: { k: 'frontCone', r: 9, angle: 1.1, maxTargets: 20 }, range: 9, castMs: 1500, cooldownMs: 10_000, effects: [{ t: 'damage', base: 4, coeff: 1.2 }, { t: 'aura', aura: 'chilled', on: 'target' }], fx: { cast: 'shout', tier: 'large' }, telegraph: { shape: { k: 'cone', r: 9, angle: 1.1 }, at: 'self' }, ai: { minRange: 0, maxRange: 8.5, weight: 4 } },
  /** Old Harrow comes up where one is standing. */
  heave: { ...base, name: 'Heave', school: 'physical', target: 'enemy', area: { k: 'aroundTarget', r: 4, maxTargets: 20 }, range: 22, castMs: 1900, cooldownMs: 12_000, effects: [{ t: 'damage', base: 7, coeff: 1.9 }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 4 }, at: 'target' }, ai: { minRange: 0, maxRange: 22, weight: 5 } },
  call_faithful: call('Wait With Me', 'barefoot', 1), call_shift: call('All Hands', 'night_stoker', 1), call_porters: call('Porters', 'slagjack', 1), call_watch: call('Man the Wall', 'casting', 1), call_wicks: call('Light the Little Ones', 'cinderwick', 3), call_sluicemen: call('Shut the Door', 'sluiceman', 1), call_shiverers: call('Close Together', 'shivering_drakeling', 1), call_court: call('Audience', 'salamander', 1),
};
