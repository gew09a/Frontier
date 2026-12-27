import type { AbilityDraft, EnemyDraft } from '../../draft.ts';

/** Who one meets on the ice: a court with excellent manners, deliveries that were never cancelled, whoever deals in glue, and whatever lives from the scraps. */
const SNOW = '#e9f0f5', ICE = '#a5cfe6', COURT = '#5d6f9a', GLUE = '#8a7650', ASH = '#9a9a96', GOLD = '#b9a15c';

export const ENEMIES: Readonly<Record<string, EnemyDraft>> = {
  // ── What comes for the scraps ──
  table_wolf: { name: 'Table Wolf', kind: 'swift', level: 36, body: 'snow_wolf', scale: 1.1, tint: [SNOW, 0.5], abilities: ['e_hamstring', 'e_leap_at'], carries: 'cold_fur' },
  shawl_ram: { name: 'Shawl Ram', kind: 'brute', level: 36, body: 'ram', scale: 1.15, tint: [SNOW, 0.6], abilities: ['e_trample'], carries: 'cold_fur' },
  bald_skua: { name: 'Bald Skua', kind: 'swift', level: 36, body: 'carrion_bird', tint: [ICE, 0.35], abilities: ['e_dive', 'e_rend'], hide: 'bare', carries: 'cold_meat' },
  lamp_moth: { name: 'Chandelier Moth', kind: 'swarm', level: 37, body: 'moth_giant', scale: 0.7, tint: [GOLD, 0.45], abilities: ['e_lunge'], hide: 'bare', carries: 'moth' },
  shelf_bear: { name: 'Shelf Bear', kind: 'brute', rank: 'elite', level: 38, body: 'bear', scale: 1.45, tint: [SNOW, 0.85], abilities: ['e_maul_swipe', 'e_ground_slam'], carries: 'cold_fur' },
  edge_crab: { name: 'Edge Crab', kind: 'brute', level: 40, body: 'crab_giant', scale: 0.85, tint: [ICE, 0.5], abilities: ['e_sweep_round', 'e_drag_down'], hide: 'stone', carries: 'cold_meat' },
  // ── The court, standing ──
  footman: { name: 'Frozen Footman', kind: 'fighter', level: 37, body: 'frost_dead', tint: [COURT, 0.3], abilities: ['e_heavy_blow'], hide: 'mail', carries: 'court', speed: 3, chase: 6.8 },
  court_archer: { name: 'Court Archer', kind: 'archer', level: 37, body: 'bone_archer', tint: [COURT, 0.4], abilities: ['e_loose', 'e_piercing_shot'], carries: 'court' },
  lady_in_waiting: { name: 'Lady in Waiting', kind: 'caster', level: 38, body: 'shade', tint: [ICE, 0.55], abilities: ['e_shadow_bolt', 'e_dread'], hide: 'bare', carries: 'court' },
  gate_sentry: { name: 'Gate Sentry', kind: 'fighter', level: 37, body: 'revenant', scale: 0.92, tint: [COURT, 0.4], abilities: ['e_sweeping_blade', 'e_heavy_blow'], hide: 'mail', carries: 'court' },
  court_fiddle: { name: 'Court Fiddle', kind: 'caster', level: 39, body: 'bone_mage', tint: [COURT, 0.5], abilities: ['e_frost_shard', 'e_wail'], school: 'frost', hide: 'bare', carries: 'court' },
  unseated: { name: 'Unseated Guest', kind: 'fighter', level: 37, body: 'frost_dead', tint: [GOLD, 0.35], abilities: ['e_heavy_blow', 'e_sweep_round'], hide: 'mail', carries: 'court' },
  // ── Deliveries ──
  small_delivery: { name: 'Small Delivery', kind: 'swarm', level: 38, body: 'frost_elemental', scale: 0.5, abilities: ['e_lunge'], school: 'frost', hide: 'bare', carries: 'snow' },
  late_delivery: { name: 'Late Delivery', kind: 'caster', level: 39, body: 'frost_elemental', scale: 0.95, tint: [SNOW, 0.35], abilities: ['e_frost_shard', 'e_frost_ring'], school: 'frost', hide: 'stone', carries: 'snow' },
  heavy_delivery: { name: 'Heavy Delivery', kind: 'brute', level: 40, body: 'stone_elemental', scale: 0.9, tint: [ICE, 0.75], abilities: ['e_ground_slam', 'e_hurl_rock'], school: 'frost', hide: 'stone', carries: 'snow' },
  snow_bearer: { name: 'Snow Bearer', kind: 'fighter', level: 39, body: 'rime_hunter', abilities: ['e_hook', 'e_heavy_blow'], hide: 'leather', carries: 'floe' },
  snow_caller: { name: 'Snow Caller', kind: 'caster', level: 40, body: 'rime_caller', abilities: ['e_frost_shard', 'e_frost_ring'], school: 'frost', hide: 'leather', carries: 'floe' },
  // ── In the trade ──
  bone_buyer: { name: 'Bone Buyer', kind: 'fighter', level: 37, body: 'cutthroat', tint: [GLUE, 0.4], abilities: ['e_dirty_cut', 'e_heavy_blow'], hide: 'leather', carries: 'glue' },
  bone_slinger: { name: 'Bone Buyer\'s Boy', kind: 'archer', level: 37, body: 'poacher', tint: [GLUE, 0.4], abilities: ['e_rock_toss', 'e_net'], hide: 'leather', carries: 'glue' },
  no_rations: { name: 'Digger, Off Rations', kind: 'fighter', level: 40, body: 'frost_dead', tint: [ASH, 0.45], abilities: ['e_heavy_blow', 'e_sweep_round'], hide: 'mail', carries: 'digger' },

  // ── Those with a name ──
  officer_of_watch: { name: 'The Officer of the Watch', title: 'Nobody Has Relieved Him', kind: 'fighter', rank: 'champion', level: 38, body: 'revenant', scale: 1.2, tint: [COURT, 0.5], abilities: ['e_sweeping_blade', 'e_sabre_rush', 'e_kings_ring', 'palewaste:call_guard'], hide: 'mail', carries: 'chief', loot: 'palewaste_door' },
  below_the_salt: { name: 'Lord Below-the-Salt', title: 'There Has Been Some Mistake', kind: 'fighter', rank: 'champion', level: 38, body: 'frost_dead', scale: 1.35, tint: [GOLD, 0.5], abilities: ['e_heavy_blow', 'e_sweep_round', 'e_kings_ring', 'palewaste:call_unseated'], hide: 'mail', carries: 'chief', loot: 'palewaste_door' },
  rendle: { name: 'Rendle, Glue', title: 'It Holds Chairs Together', kind: 'fighter', rank: 'champion', level: 39, body: 'pirate_captain', scale: 1.1, tint: [GLUE, 0.5], abilities: ['e_net', 'e_sweeping_blade', 'palewaste:hot_glue', 'palewaste:call_buyers'], hide: 'leather', carries: 'chief', loot: 'palewaste_trade' },
  consignment: { name: 'Consignment Four Thousand', title: 'Please Sign Here', kind: 'brute', rank: 'champion', level: 40, body: 'stone_elemental', scale: 1.45, tint: [SNOW, 0.8], abilities: ['e_ground_slam', 'palewaste:more_of_it', 'e_frost_ring', 'palewaste:call_small'], school: 'frost', hide: 'stone', carries: 'chief', loot: 'palewaste_trade' },
  interest: { name: 'Nine Hundred Years\' Interest', title: 'It Adds Up', kind: 'caster', rank: 'champion', level: 41, body: 'rime_caller', scale: 1.45, tint: [ICE, 0.4], abilities: ['e_frost_shard', 'palewaste:more_of_it', 'e_frost_ring', 'palewaste:call_bearers'], school: 'frost', hide: 'leather', carries: 'chief', loot: 'palewaste_roof' },
  toastmaster: { name: 'The Toastmaster', title: 'Pray Silence', kind: 'caster', rank: 'champion', level: 42, body: 'bone_mage', scale: 1.5, tint: [GOLD, 0.55], abilities: ['e_frost_shard', 'palewaste:pray_silence', 'e_wail', 'palewaste:call_table'], school: 'frost', carries: 'chief', loot: 'palewaste_roof' },
  // Rare ones. Nobody is sent after them.
  mister_muff: { name: 'Mister Muff', title: 'Has Been Fed', kind: 'brute', rank: 'elite', level: 39, body: 'bear', scale: 1.7, tint: ['#ffffff', 0.9], abilities: ['e_maul_swipe', 'e_ground_slam'], carries: 'chief', tough: 1.3, loot: 'palewaste_trade_seldom' },
  cushion: { name: 'Cushion', title: 'The Queen\'s Cat', kind: 'swift', rank: 'elite', level: 41, body: 'quillmane', scale: 1.1, tint: [SNOW, 0.7], abilities: ['e_pounce', 'e_rend'], carries: 'chief', tough: 1.3, loot: 'palewaste_roof_seldom' },
  late_coach: { name: 'The Late Coach', title: 'All But One Got Out', kind: 'brute', rank: 'elite', level: 38, body: 'mammoth', scale: 0.8, tint: [ICE, 0.5], abilities: ['e_trample', 'e_ground_slam'], hide: 'stone', carries: 'chief', tough: 1.2, loot: 'palewaste_door_seldom' },
  // In the dungeons: NOTES.md.
  carver: { name: 'The Carver', title: 'It Is Getting Cold', kind: 'fighter', rank: 'boss', level: 41, body: 'revenant', scale: 1.4, tint: [COURT, 0.5], abilities: ['e_sweeping_blade', 'e_sabre_rush', 'e_kings_ring', 'e_heavy_blow'], hide: 'mail', carries: 'chief' },
  dowager: { name: 'The Dowager', title: 'Was Not Asked', kind: 'caster', rank: 'boss', level: 38, body: 'shade', scale: 1.6, tint: [ICE, 0.6], abilities: ['e_shadow_bolt', 'e_dread', 'palewaste:pray_silence', 'e_wail'], school: 'frost', hide: 'bare', carries: 'chief' },
};

const base = { gcd: true, cost: 0, projectileSpeed: 0, impactDelayMs: 0, interruptible: false } as const;
const call = (name: string, enemy: string, count: number, belowHp = 0.55): AbilityDraft => ({
  ...base, name, school: 'physical', target: 'none', area: { k: 'single' }, range: 30, castMs: 1300, cooldownMs: 60_000,
  effects: [{ t: 'summon', enemy: `palewaste:${enemy}`, count }], fx: { cast: 'shout', tier: 'large' }, ai: { minRange: 0, maxRange: 30, weight: 100, belowHp, oncePerFight: true },
});
export const ABILITIES: Readonly<Record<string, AbilityDraft>> = {
  /** Another load, and another. Nobody has told it to stop. */
  more_of_it: { ...base, name: 'More of It', school: 'frost', target: 'none', area: { k: 'aroundTarget', r: 2.8, maxTargets: 20 }, range: 24, castMs: 1600, cooldownMs: 11_500,
    effects: [{ t: 'damage', base: 4, coeff: 1.35 }, { t: 'aura', aura: 'chilled', on: 'target' }], fx: { cast: 'slam', tier: 'large' }, telegraph: { shape: { k: 'circle', r: 2.8 }, at: 'scatter', count: 5, staggerMs: 320 }, ai: { minRange: 0, maxRange: 24, weight: 4 } },
  /** Hot, and it does not let go. */
  hot_glue: { ...base, name: 'Hot Glue', school: 'fire', target: 'enemy', area: { k: 'aroundTarget', r: 2.8, maxTargets: 20 }, range: 16, castMs: 1400, cooldownMs: 12_000,
    effects: [{ t: 'damage', base: 4, coeff: 1.25 }, { t: 'aura', aura: 'netted', on: 'target' }], fx: { cast: 'throw', tier: 'medium' }, telegraph: { shape: { k: 'circle', r: 2.8 }, at: 'target' }, ai: { minRange: 0, maxRange: 16, weight: 4 } },
  /** He draws breath for a long one. Interrupt him. */
  pray_silence: { ...base, name: 'Pray Silence', school: 'frost', target: 'enemy', area: { k: 'single' }, range: 22, castMs: 2800, cooldownMs: 17_000, projectileSpeed: 18, interruptible: true,
    effects: [{ t: 'damage', base: 10, coeff: 2.6 }, { t: 'aura', aura: 'frost_nova', on: 'target' }], fx: { cast: 'channel', tier: 'large' }, ai: { minRange: 0, maxRange: 22, weight: 5 } },
  call_guard: call('Turn Out the Guard', 'gate_sentry', 1), call_unseated: call('We Were Invited', 'unseated', 1), call_buyers: call('Bring the Sacks', 'bone_buyer', 1),
  call_small: call('In Several Parcels', 'small_delivery', 3), call_bearers: call('Another Load', 'snow_bearer', 1), call_table: call('Be Upstanding', 'footman', 1),
};
