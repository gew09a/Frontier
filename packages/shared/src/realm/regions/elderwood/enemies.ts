import type { AbilityDraft, EnemyDraft } from '../../draft.ts';

/**
 * Who one meets under the old trees. The beasts are only wet and in a bad mood. The Company has contracts.
 * The landlords and the spiders are in the right, more or less, and that makes them no easier to get past.
 */
const FERN = '#5f7f45', BARK = '#6e5238', AMBER = '#d99a34', LINEN = '#e2dccb', COAT = '#3f6a6e', DUSK = '#5a5470';

export const ENEMIES: Readonly<Record<string, EnemyDraft>> = {
  // ── Beasts ──
  fern_wolf: { name: 'Fern Wolf', kind: 'swift', level: 14, body: 'wolf', scale: 1.05, tint: [FERN, 0.35], abilities: ['e_hamstring', 'e_leap_at'], carries: 'wolf' },
  mast_boar: { name: 'Mast Boar', kind: 'brute', level: 14, body: 'boar', scale: 1.15, tint: [BARK, 0.3], abilities: ['e_boar_charge', 'e_rend'], carries: 'boar' },
  moss_bear: { name: 'Moss Bear', kind: 'brute', level: 15, body: 'bear', scale: 1.05, tint: [FERN, 0.45], abilities: ['e_maul_swipe', 'e_rend'], carries: 'bear' },
  rain_toad: { name: 'Rain Toad', kind: 'brute', level: 15, body: 'frog_giant', scale: 0.8, tint: [FERN, 0.3], abilities: ['e_bog_leap', 'e_geyser'], hide: 'bare', carries: 'pond' },
  crowned_stag: { name: 'Crowned Stag', kind: 'swift', level: 16, body: 'stag', scale: 1.1, abilities: ['e_trample', 'e_lunge'], carries: 'deer' },
  lamp_moth: { name: 'Lamp Moth', kind: 'swift', level: 16, body: 'moth_giant', tint: [AMBER, 0.4], abilities: ['e_dive', 'e_rot_breath'], hide: 'bare', carries: 'moth' },
  hollow_bats: { name: 'Hollow-Tree Bats', kind: 'swift', level: 18, body: 'bat_swarm', tint: [BARK, 0.4], abilities: ['e_screech', 'e_rend'], hide: 'bare', carries: 'none' },
  deathwatch: { name: 'Deathwatch Beetle', kind: 'fighter', level: 14, body: 'beetle', scale: 0.85, tint: [BARK, 0.4], abilities: ['e_lunge', 'e_rend'], hide: 'stone', carries: 'beetle', tough: 0.85 },
  // ── The infirmary ──
  bobbin: { name: 'Bobbin', kind: 'swarm', level: 17, body: 'spiderling', scale: 1.15, tint: [LINEN, 0.5], abilities: ['e_leap_at'], carries: 'spider' },
  swaddler: { name: 'Swaddler', kind: 'caster', level: 17, body: 'spinner', scale: 1.05, tint: [LINEN, 0.45], abilities: ['e_web_shot', 'e_net'], school: 'nature', carries: 'spider' },
  stitcher: { name: 'Stitcher', kind: 'fighter', level: 17, body: 'spinner', scale: 1.2, tint: ['#b9a7a0', 0.5], abilities: ['e_venom_bite', 'e_mend'], school: 'nature', carries: 'spider' },
  // ── Wood ──
  windfall: { name: 'Walking Windfall', kind: 'brute', level: 14, body: 'treant', scale: 0.6, tint: ['#8d8a7c', 0.4], abilities: ['e_heavy_blow'], hide: 'stone', carries: 'timber', tough: 0.9 },
  emptied: { name: 'Emptied Oak', kind: 'brute', rank: 'elite', level: 18, body: 'treant', scale: 0.95, tint: ['#6a625c', 0.4], abilities: ['e_ground_slam', 'e_sweep_round'], hide: 'stone', carries: 'timber' },
  quick_resin: { name: 'Quick Resin', kind: 'brute', level: 17, body: 'ooze', scale: 0.9, tint: [AMBER, 0.75], abilities: ['e_sweep_round', 'e_net'], school: 'nature', hide: 'bare', carries: 'resin' },
  stump_light: { name: 'Stump Light', kind: 'caster', level: 18, body: 'bog_wraith', scale: 0.9, tint: [AMBER, 0.3], abilities: ['e_spark', 'e_grave_grasp'], school: 'arcane', hide: 'bare', carries: 'resin' },
  // ── Those to whom rent is due ──
  small_change: { name: 'Small Change', kind: 'swarm', level: 14, body: 'sprite_swarm', scale: 0.6, abilities: ['e_candle_flick'], school: 'arcane', hide: 'bare', carries: 'none' },
  landlord: { name: 'Landlord', kind: 'caster', level: 16, body: 'osier', scale: 0.6, abilities: ['e_spark', 'e_mend'], school: 'arcane', hide: 'bare', carries: 'arrears' },
  distrainer: { name: 'Distrainer', kind: 'fighter', level: 17, body: 'osier', scale: 0.85, tint: [BARK, 0.35], abilities: ['e_hook', 'e_thunderclap'], hide: 'leather', carries: 'arrears' },
  // ── Those who do not pay it ──
  bark_stripper: { name: 'Bark Stripper', kind: 'fighter', level: 15, body: 'cutthroat', tint: [BARK, 0.4], abilities: ['e_dirty_cut', 'e_lunge'], carries: 'stripper' },
  ringer: { name: 'Ringer', kind: 'archer', level: 15, body: 'poacher', tint: [BARK, 0.4], abilities: ['e_loose', 'e_net'], carries: 'stripper' },
  tapper: { name: 'Fairlight Tapper', kind: 'fighter', level: 16, body: 'cutthroat', tint: [COAT, 0.5], abilities: ['e_dirty_cut', 'e_heavy_blow'], carries: 'company' },
  company_shot: { name: 'Fairlight Marksman', kind: 'archer', level: 16, body: 'poacher', tint: [COAT, 0.5], abilities: ['e_loose', 'e_piercing_shot'], carries: 'company' },
  cooper: { name: 'Fairlight Cooper', kind: 'brute', level: 17, body: 'brute', scale: 0.85, tint: [COAT, 0.45], abilities: ['e_hurl_rock', 'e_heavy_blow'], carries: 'company' },
  lampman: { name: 'Fairlight Lampman', kind: 'caster', level: 17, body: 'cultist', tint: [COAT, 0.55], abilities: ['e_firebolt', 'e_cinderfall'], school: 'fire', hide: 'bare', carries: 'company' },
  // ── The far side of the last window ──
  thin_shade: { name: 'Thin Shade', kind: 'caster', level: 19, body: 'shade', scale: 0.95, abilities: ['e_shadow_bolt', 'e_dread'], school: 'shadow', hide: 'bare', carries: 'dusk' },
  dusk_stalker: { name: 'Dusk Stalker', kind: 'swift', level: 19, body: 'gloam_stalker', scale: 0.9, abilities: ['e_pounce', 'e_rend'], school: 'shadow', carries: 'dusk' },

  // ── Those with a name ──
  old_stagger: { name: 'Old Stagger', title: 'Across the Road Again', kind: 'brute', rank: 'champion', level: 15, body: 'treant', scale: 1.15, tint: ['#8d8a7c', 0.45], abilities: ['e_ground_slam', 'e_sweep_round', 'e_hurl_rock', 'elderwood:call_brushwood'], hide: 'stone', carries: 'chief' },
  tobit_crane: { name: 'Tobit Crane', title: 'Dresser of Stumps', kind: 'fighter', rank: 'champion', level: 16, body: 'rusk', scale: 1.15, tint: [FERN, 0.45], abilities: ['e_sweeping_blade', 'e_heavy_blow', 'e_dirty_cut', 'elderwood:call_sawyers'], hide: 'leather', carries: 'chief' },
  rafe_coyle: { name: 'Rafe Coyle', title: 'Who Takes It All Round', kind: 'fighter', rank: 'champion', level: 16, body: 'rusk', scale: 1.2, tint: [BARK, 0.5], abilities: ['e_sabre_rush', 'e_sweeping_blade', 'e_net', 'elderwood:call_strippers'], hide: 'leather', carries: 'chief' },
  factor_prewett: { name: 'Factor Prewett', title: 'Yours Faithfully', kind: 'caster', rank: 'champion', level: 18, body: 'cultist', scale: 1.25, tint: [COAT, 0.6], abilities: ['e_firebolt', 'e_cinderfall', 'e_fire_breath', 'elderwood:call_staff'], school: 'fire', hide: 'mail', carries: 'chief' },
  sister_bodkin: { name: 'Sister Bodkin', title: 'Who Has Run Out of Wounds', kind: 'swift', rank: 'champion', level: 18, body: 'silkmother', scale: 0.85, tint: ['#b9a7a0', 0.45], abilities: ['e_pounce', 'e_venom_spray', 'e_web_shot', 'elderwood:call_orderlies'], school: 'nature', carries: 'chief' },
  bailiff: { name: 'The Bailiff', title: 'With Reluctance', kind: 'fighter', rank: 'champion', level: 18, body: 'osier', scale: 1.7, tint: [BARK, 0.45], abilities: ['e_thunderclap', 'e_hook', 'e_kings_ring', 'elderwood:call_witnesses'], hide: 'stone', carries: 'chief' },
  mother_of_rows: { name: 'The Mother of the Rows', title: 'Sixteen Hundred Taps', kind: 'brute', rank: 'champion', level: 19, body: 'treant', scale: 1.5, tint: [AMBER, 0.35], abilities: ['e_ground_slam', 'e_sweep_round', 'e_grave_grasp', 'elderwood:call_drippings'], hide: 'stone', carries: 'chief' },
  edric: { name: 'Edric', title: 'Who Went to Look', kind: 'caster', rank: 'champion', level: 20, body: 'shade', scale: 1.4, abilities: ['e_shadow_bolt', 'e_dread', 'e_wail', 'elderwood:call_company'], school: 'shadow', hide: 'leather', carries: 'chief' },
  // Rare ones. Nobody is sent after them.
  gardener: { name: 'The Gardener', title: 'Mind the Primroses', kind: 'brute', rank: 'elite', level: 16, body: 'bear', scale: 1.55, tint: ['#4f8a3f', 0.6], abilities: ['e_maul_swipe', 'e_ground_slam'], carries: 'chief', tough: 1.2 },
  spoons: { name: 'Spoons', title: 'Has Rather Overdone It', kind: 'fighter', rank: 'elite', level: 17, body: 'osier', scale: 1.1, tint: ['#c9ccd2', 0.5], abilities: ['e_sweep_round', 'e_hook'], hide: 'mail', carries: 'cutlery', tough: 1.2 },
  long_tick: { name: 'Long Tick', title: 'Nearly Midnight', kind: 'fighter', rank: 'elite', level: 19, body: 'beetle', scale: 1.7, tint: ['#2f2a33', 0.5], abilities: ['e_heavy_blow', 'e_thunderclap'], hide: 'stone', carries: 'chief', tough: 1.2 },

  // ── In Silkfall and in the Hollow Heart. Whoever builds the dungeons gives them their real fights: NOTES.md ──
  night_sister: { name: 'The Night Sister', title: 'On Her Rounds', kind: 'fighter', rank: 'boss', level: 18, body: 'spinner', scale: 1.8, tint: [DUSK, 0.6], abilities: ['e_venom_spray', 'e_web_shot', 'e_pounce'], school: 'nature', carries: 'chief' },
  surgeon: { name: 'The Surgeon', title: 'Two Inches to the Left', kind: 'fighter', rank: 'boss', level: 18, body: 'silkmother', scale: 1, tint: ['#e8e4dc', 0.6], abilities: ['e_bone_cleave', 'e_sabre_rush', 'e_venom_bite'], school: 'nature', carries: 'chief' },
  matron: { name: 'The Matron', title: 'Nobody Leaves Before They\'re Well', kind: 'brute', rank: 'boss', level: 19, body: 'silkmother', scale: 1.5, tint: [LINEN, 0.6], abilities: ['e_venom_spray', 'e_net', 'e_ground_slam', 'e_mend'], school: 'nature', carries: 'chief' },
  ames: { name: 'Head Tapper Ames', title: 'Health and Safety', kind: 'fighter', rank: 'boss', level: 19, body: 'champion', tint: [COAT, 0.5], abilities: ['e_fire_breath', 'e_sweeping_blade', 'e_keg_rain'], hide: 'mail', carries: 'chief' },
  subtenant: { name: 'The Subtenant', title: 'What Moved In', kind: 'brute', rank: 'boss', level: 20, body: 'lantern_eater', scale: 1.5, tint: ['#2b2836', 0.5], abilities: ['e_ground_slam', 'e_dread', 'e_kings_ring', 'e_shadow_bolt'], school: 'shadow', hide: 'stone', carries: 'chief' },
};

const call = (name: string, enemy: string, count: number, belowHp = 0.55, minFoes = 1): AbilityDraft => ({
  name, school: 'physical', target: 'none', area: { k: 'single' }, range: 30, castMs: 1300, cooldownMs: 60_000, gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false,
  effects: [{ t: 'summon', enemy: `elderwood:${enemy}`, count }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp, oncePerFight: true, minFoes },
});
export const ABILITIES: Readonly<Record<string, AbilityDraft>> = {
  // Those of the first strand call only when there are two against them: they are asked for at fifteen and sixteen, and one mostly comes alone.
  call_brushwood: call('Get Up', 'windfall', 1, 0.55, 2), call_sawyers: call('Lads!', 'bark_stripper', 1, 0.55, 2), call_strippers: call('All Round Him', 'bark_stripper', 2, 0.55, 2),
  call_staff: call('Kindly Attend', 'tapper', 1), call_orderlies: call('Orderlies', 'bobbin', 4),
  call_witnesses: call('Before Witnesses', 'small_change', 4), call_drippings: call('Weep', 'quick_resin', 1), call_company: call('Not Alone', 'thin_shade', 1),
};
