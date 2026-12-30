import type { Nature, WildRow } from './types.ts';

/**
 * Everything that lives over here and belongs to nobody. Bodies are those of the old world's bestiary (docs/monsters.md, docs/beasts.md) in other
 * colours and sizes, with other names. How strong one of a group is follows from how many there are (beasts.ts); here stands only what is said of it.
 * Ids stand in saved games: never use one again for something else. A new kind is a line here and nothing else.
 */
const ALL: readonly Nature[] = ['strand', 'salt', 'grass', 'fen', 'fire', 'wood', 'falls', 'steps', 'high', 'drums', 'seat', 'field'];
const row = (id: string, where: readonly Nature[], way: WildRow['way'], n: WildRow['n'], draft: WildRow['draft'], more: Partial<Pick<WildRow, 'when' | 'from' | 'to' | 'often'>> = {}): WildRow => ({ id, in: where, way, n, draft, ...more });
const night = { when: 'night' } as const;

export const WILD_ROWS: readonly WildRow[] = [
  // ── Herds: what everybody else lives on ──
  row('tide_goat', ['strand', 'grass', 'salt'], 'herd', [6, 11], { name: 'Shore Goat', kind: 'swift', body: 'goat', tint: ['#8a8f8c', 0.3], abilities: ['e_trample'] }),
  row('ember_stag', ['grass', 'wood'], 'herd', [5, 9], { name: 'Ember Stag', kind: 'swift', body: 'stag', scale: 1.05, tint: ['#b5502e', 0.4], abilities: ['e_trample', 'e_lunge'] }),
  row('thatchback', ['grass'], 'herd', [4, 7], { name: 'Grass Boar', kind: 'brute', body: 'march_cow', scale: 1.2, tint: ['#b08a48', 0.45], abilities: ['e_trample'] }, { from: 104 }),
  row('soot_hog', ['fire'], 'herd', [5, 8], { name: 'Soot Boar', kind: 'brute', body: 'boar', scale: 1.1, tint: ['#2e2a2a', 0.55], abilities: ['e_boar_charge'] }),
  row('clinkerhorn', ['fire', 'strand'], 'herd', [5, 9], { name: 'Emberhorn Ram', kind: 'brute', body: 'ram', scale: 0.95, tint: ['#3a3438', 0.6], abilities: ['e_trample'] }, { from: 102 }),
  row('moss_hind', ['wood', 'fen', 'falls'], 'herd', [6, 10], { name: 'Forest Deer', kind: 'swift', body: 'stag', scale: 0.88, tint: ['#5a6a3c', 0.42], abilities: ['e_trample'] }),
  row('mast_hog', ['wood'], 'herd', [5, 8], { name: 'Forest Boar', kind: 'brute', body: 'boar', scale: 0.95, tint: ['#6a4a30', 0.35], abilities: ['e_boar_charge'] }, { often: 0.7 }),
  row('ledge_ram', ['high', 'seat', 'falls'], 'herd', [6, 11], { name: 'Mountain Ram', kind: 'brute', body: 'ram', scale: 1.1, tint: ['#7d8796', 0.35], abilities: ['e_trample'] }),
  row('pass_ox', ['high'], 'herd', [4, 7], { name: 'Highland Ox', kind: 'brute', body: 'march_cow', scale: 1.3, tint: ['#cfc8bc', 0.4], abilities: ['e_trample', 'e_ground_slam'] }),
  row('crown_hind', ['seat', 'drums'], 'herd', [5, 8], { name: 'Highland Deer', kind: 'swift', body: 'elder_stag', scale: 0.92, tint: ['#8c4a3a', 0.4], abilities: ['e_trample', 'e_lunge'] }),
  row('table_ox', ['seat'], 'herd', [4, 7], { name: 'Plateau Ox', title: 'Its Rider Fell Off. Nobody Has Told It', kind: 'brute', body: 'mammoth', scale: 0.7, tint: ['#4a3430', 0.5], abilities: ['e_trample', 'e_ground_slam'] }),
  row('butter_ram', ['field'], 'herd', [6, 11], { name: 'Meadow Ram', kind: 'brute', body: 'ram', scale: 1.05, tint: ['#e8d9a8', 0.5], abilities: ['e_trample'] }),
  row('stubble_stag', ['field', 'steps'], 'herd', [5, 9], { name: 'Field Stag', kind: 'swift', body: 'stag', tint: ['#c9a55a', 0.45], abilities: ['e_trample', 'e_lunge'] }),
  row('orchard_hog', ['field', 'steps'], 'herd', [5, 8], { name: 'Orchard Boar', kind: 'brute', body: 'boar', scale: 1.15, tint: ['#8a4a3a', 0.45], abilities: ['e_boar_charge'] }),

  // ── What hunts them ──
  row('gull_cat', ['strand'], 'pack', [1, 2], { name: 'Coast Lynx', kind: 'swift', body: 'gloam_stalker', scale: 0.8, tint: ['#b7b09c', 0.45], abilities: ['e_pounce'] }),
  row('wrack_hound', ['strand', 'salt'], 'pack', [3, 5], { name: 'Wild Dog', kind: 'swift', body: 'hyena', scale: 0.9, tint: ['#6f7a70', 0.45], abilities: ['e_hamstring'] }, { from: 100 }),
  row('low_wolf', ['grass'], 'pack', [3, 5], { name: 'Prairie Wolf', kind: 'swift', body: 'wolf', tint: ['#a8703c', 0.4], abilities: ['e_hamstring'] }),
  row('rattlemane', ['grass'], 'pack', [1, 2], { name: 'Prairie Lion', kind: 'swift', body: 'quillmane', scale: 0.95, tint: ['#a8562e', 0.4], abilities: ['e_pounce', 'e_rend'] }, { from: 108, often: 0.7 }),
  row('slag_dog', ['fire'], 'pack', [3, 5], { name: 'Cinder Hound', kind: 'swift', body: 'hyena', tint: ['#5a3a30', 0.45], abilities: ['e_hamstring', 'e_rend'] }),
  row('bark_bear', ['wood'], 'pack', [1, 2], { name: 'Brown Bear', kind: 'brute', body: 'bear', tint: ['#5d6a44', 0.4], abilities: ['e_maul_swipe'] }),
  row('trunk_wolf', ['wood'], 'pack', [3, 5], { name: 'Forest Wolf', kind: 'swift', body: 'wolf', scale: 1.08, tint: ['#39422f', 0.5], abilities: ['e_hamstring', 'e_leap_at'] }),
  row('stair_cat', ['high', 'falls', 'steps'], 'pack', [1, 2], { name: 'Rock Lynx', kind: 'swift', body: 'gloam_stalker', tint: ['#8f98a6', 0.5], abilities: ['e_pounce', 'e_rend'] }),
  row('pass_wolf', ['high'], 'pack', [4, 5], { name: 'Mountain Wolf', kind: 'swift', body: 'snow_wolf', scale: 1.05, tint: ['#8a94a0', 0.3], abilities: ['e_hamstring', 'e_leap_at'] }),
  row('table_wolf', ['seat'], 'pack', [4, 6], { name: 'Plateau Wolf', kind: 'swift', body: 'snow_wolf', scale: 1.1, tint: ['#6e2f2a', 0.35], abilities: ['e_hamstring', 'e_leap_at'] }),
  row('spine_cat', ['seat', 'drums'], 'pack', [1, 2], { name: 'Ridge Lynx', kind: 'swift', body: 'quillmane', scale: 1.1, tint: ['#33304a', 0.55], abilities: ['e_pounce', 'e_volley_fire'] }, { often: 0.7 }),
  row('dyke_wolf', ['field'], 'pack', [3, 5], { name: 'Marsh Wolf', kind: 'swift', body: 'wolf', scale: 1.05, tint: ['#5f7466', 0.4], abilities: ['e_hamstring', 'e_leap_at'] }),
  row('reed_cat', ['field', 'fen', 'steps'], 'pack', [1, 2], { name: 'Marsh Lynx', kind: 'swift', body: 'gloam_stalker', scale: 0.9, tint: ['#9aa06a', 0.5], abilities: ['e_pounce'] }),

  // ── Small and many ──
  row('slipper_crab', ['strand', 'salt'], 'swarm', [5, 8], { name: 'Small Crab', kind: 'swarm', body: 'crab_giant', scale: 0.42, tint: ['#443c46', 0.55], abilities: [] }),
  row('tar_beetle', ['strand', 'fire'], 'swarm', [4, 6], { name: 'Black Beetle', kind: 'swarm', body: 'beetle', scale: 0.62, tint: ['#23202a', 0.6], abilities: ['e_lunge'] }, { often: 0.7 }),
  row('chaff_tick', ['grass', 'field', 'steps'], 'swarm', [6, 9], { name: 'Giant Tick', kind: 'swarm', body: 'spiderling', scale: 0.72, tint: ['#c0a050', 0.55], abilities: ['e_leap_at'] }),
  row('clinker', ['fire'], 'swarm', [6, 9], { name: 'Cinder Imp', title: 'Fell Off Something Larger', kind: 'swarm', body: 'cinderling', scale: 0.66, abilities: [], school: 'fire' }),
  row('thimble_spinner', ['wood'], 'swarm', [4, 6], { name: 'Forest Spider', kind: 'swarm', body: 'spinner', scale: 0.62, tint: ['#6a7a4a', 0.4], abilities: ['e_venom_bite'] }),
  row('withy', ['wood'], 'swarm', [3, 5], { name: 'Thorn Sapling', title: 'Grew This Way on Purpose', kind: 'swarm', body: 'osier', scale: 0.66, tint: ['#5a6a34', 0.35], abilities: ['e_hook'], school: 'nature' }, { often: 0.8 }),
  row('icicle', ['high'], 'swarm', [5, 7], { name: 'Ice Sprite', kind: 'swarm', body: 'frost_elemental', scale: 0.46, tint: ['#e8f4ff', 0.4], abilities: ['e_lunge'], school: 'frost' }),
  row('shawl', ['high', 'falls', 'salt'], 'swarm', [3, 5], { name: 'Cave Bat', title: 'Somebody Was Wearing That', kind: 'swarm', body: 'harpy', scale: 0.85, tint: ['#7a5a4a', 0.5], abilities: ['e_dive', 'e_screech'] }, { often: 0.7 }),
  row('hearth_drake', ['seat', 'drums'], 'swarm', [4, 6], { name: 'Ember Drake', kind: 'swarm', body: 'drakeling', scale: 0.78, tint: ['#7a2f2a', 0.6], abilities: ['e_leap_at'], school: 'fire' }),
  row('candle_beetle', ['seat', 'drums'], 'swarm', [5, 7], { name: 'Fire Beetle', kind: 'swarm', body: 'beetle', scale: 0.72, tint: ['#a8643a', 0.5], abilities: ['e_lunge'] }),
  row('eel_thief', ['field', 'fen', 'steps'], 'swarm', [4, 7], { name: 'Sea Eagle', kind: 'swarm', body: 'bogling', scale: 0.85, tint: ['#6f7a58', 0.35], abilities: ['e_bog_leap'] }),

  // ── Sits about and picks at things ──
  row('gravel_gull', ['strand', 'salt'], 'flock', [5, 8], { name: 'Great Gull', kind: 'swift', body: 'carrion_bird', scale: 0.62, tint: ['#d8d8d0', 0.65], abilities: ['e_dive'] }),
  row('toll_crow', ['grass', 'field', 'wood', 'fen', 'steps', 'falls'], 'flock', [4, 7], { name: 'Carrion Crow', kind: 'swift', body: 'carrion_bird', scale: 0.62, tint: ['#22222a', 0.6], abilities: ['e_dive'] }),
  row('ash_crow', ['fire'], 'flock', [4, 7], { name: 'Ash Crow', kind: 'swift', body: 'carrion_bird', scale: 0.72, tint: ['#6a6468', 0.6], abilities: ['e_dive', 'e_screech'] }),
  row('bark_beetle', ['wood'], 'flock', [4, 7], { name: 'Bark Beetle', kind: 'brute', body: 'beetle', scale: 0.85, tint: ['#6a5a3a', 0.5], abilities: ['e_trample'] }, { often: 0.8 }),
  row('oath_crow', ['seat', 'high', 'drums'], 'flock', [4, 6], { name: 'Black Crow', kind: 'swift', body: 'carrion_bird', scale: 0.9, tint: ['#5a1f1c', 0.55], abilities: ['e_dive', 'e_rend'] }),

  // ── Has its ground for itself ──
  row('hull_crab', ['strand'], 'lone', [1, 1], { name: 'Giant Crab', title: 'It Came with the Boat', kind: 'brute', body: 'boat_crab', scale: 0.95, abilities: ['e_sweep_round', 'e_trample'], hide: 'mail' }, { from: 98 }),
  row('rick', ['grass', 'field', 'steps'], 'lone', [1, 1], { name: 'Straw Golem', title: 'Nobody Stacked It', kind: 'caster', body: 'osier', scale: 1.15, tint: ['#c8a040', 0.55], abilities: ['e_hook', 'e_grave_grasp'], school: 'nature' }),
  row('draught', ['fire'], 'lone', [1, 1], { name: 'Air Wisp', title: 'Leave the Door Open and See', kind: 'caster', body: 'fire_elemental', scale: 0.85, abilities: ['e_firebolt', 'e_eruption'], school: 'fire' }),
  row('vent_newt', ['fire'], 'lone', [1, 2], { name: 'Vent Newt', kind: 'swift', body: 'salamander', scale: 0.85, abilities: ['e_fire_breath'], school: 'fire' }),
  row('old_stump', ['wood'], 'lone', [1, 1], { name: 'Treant', title: 'Was Here for the Quiet', kind: 'brute', body: 'treant', scale: 0.58, tint: ['#5a5a3c', 0.3], abilities: ['e_grave_grasp', 'e_ground_slam'], hide: 'stone' }),
  row('grey_uncle', ['wood'], 'lone', [2, 3], { name: 'Gray Bear', kind: 'brute', body: 'giant_ape', scale: 0.72, tint: ['#7a7a70', 0.35], abilities: ['e_rock_toss', 'e_ground_slam'] }),
  row('scree_owl', ['high'], 'lone', [1, 1], { name: 'Mountain Owl', title: 'Does Not Ask Who', kind: 'swift', body: 'marchwing', scale: 0.85, abilities: ['e_dive', 'e_maul_swipe'] }),
  row('door_wind', ['high', 'seat', 'falls'], 'lone', [1, 2], { name: 'Wind Elemental', kind: 'caster', body: 'storm_elemental', scale: 0.78, tint: ['#dfeaf4', 0.4], abilities: ['e_spark', 'e_thunderclap'], school: 'arcane' }),
  row('table_drake', ['seat', 'drums'], 'lone', [1, 2], { name: 'Plateau Drake', kind: 'brute', body: 'drake', scale: 0.72, tint: ['#5a2a22', 0.65], abilities: ['e_fire_breath', 'e_sweep_round'], school: 'fire' }),
  row('churn', ['field', 'steps'], 'lone', [1, 1], { name: 'Mud Elemental', title: 'It Was Milk Once', kind: 'brute', body: 'ooze', scale: 1, tint: ['#e8dcb0', 0.6], abilities: ['e_mudwave', 'e_rot_breath'], school: 'nature', hide: 'bare' }),

  // ── Lies in the ground until somebody walks over it ──
  row('sand_eel', ['strand'], 'ambush', [1, 2], { name: 'Sand Serpent', kind: 'swift', body: 'sand_worm', scale: 0.42, tint: ['#4a4a4c', 0.5], abilities: ['e_rend', 'e_pounce'] }, { from: 97 }),
  row('switch_adder', ['grass', 'field', 'steps'], 'ambush', [2, 3], { name: 'Grass Viper', kind: 'swift', body: 'serpent_giant', scale: 0.42, tint: ['#9a7a3a', 0.6], abilities: ['e_venom_bite'], school: 'nature' }),
  row('tongs', ['fire', 'drums'], 'ambush', [2, 3], { name: 'Cave Scorpion', kind: 'swift', body: 'scorpion', scale: 0.85, tint: ['#2a2630', 0.6], abilities: ['e_venom_bite'] }),
  row('furrow', ['fire', 'seat', 'field', 'drums', 'steps'], 'ambush', [1, 2], { name: 'Burrowing Worm', title: 'The Ground Is Not Finished', kind: 'brute', body: 'sand_worm', scale: 0.6, tint: ['#5a3028', 0.5], abilities: ['e_maul_swipe', 'e_pounce'] }, { from: 125, often: 0.8 }),
  row('root_adder', ['wood', 'falls', 'fen'], 'ambush', [2, 3], { name: 'Root Adder', kind: 'swift', body: 'serpent_giant', scale: 0.45, tint: ['#4a4a2a', 0.6], abilities: ['e_venom_bite', 'e_leap_at'], school: 'nature' }),
  row('old_miner', ['high', 'seat'], 'ambush', [2, 3], { name: 'Undead Miner', title: 'They Said It Was a Short Cut', kind: 'fighter', body: 'frost_dead', scale: 0.98, abilities: ['e_heavy_blow'], hide: 'bare', school: 'frost' }),

  // ── Where it is wet ──
  row('backwash', ['strand', 'grass', 'high', 'wood', 'falls', 'fen', 'salt'], 'water', [1, 2], { name: 'Water Elemental', kind: 'caster', body: 'water_elemental', scale: 0.72, abilities: ['e_brine_bolt', 'e_geyser'], school: 'frost' }),
  row('ford_log', ['grass', 'wood', 'field', 'seat', 'fire', 'fen', 'falls', 'steps', 'drums'], 'water', [1, 2], { name: 'River Crocodile', title: 'Not a Log', kind: 'brute', body: 'mirejaw', scale: 0.8, tint: ['#5a5a3a', 0.4], abilities: ['e_maul_swipe', 'e_drag_down'] }),
  row('well_toad', ALL, 'water', [2, 4], { name: 'Giant Toad', kind: 'brute', body: 'frog_giant', scale: 0.62, tint: ['#5a6a4a', 0.4], abilities: ['e_bog_leap'] }),
  row('weed_adder', ['strand', 'salt'], 'water', [2, 4], { name: 'Water Snake', kind: 'swift', body: 'serpent_giant', scale: 0.4, tint: ['#2f5a4a', 0.55], abilities: ['e_venom_bite'], school: 'nature' }),

  // ── Beside what is older than anybody ──
  row('lodger', ALL, 'stones', [1, 2], { name: 'Cave Spider', title: 'Does Not Own the Stones Either', kind: 'brute', body: 'stone_elemental', scale: 0.66, tint: ['#4a5566', 0.4], abilities: ['e_ground_slam', 'e_rockfall'], hide: 'stone' }),
  row('left_to_guard', ALL, 'stones', [1, 1], { name: 'Undead Guard', title: 'Nobody Said Until When', kind: 'fighter', body: 'tomb_guardian', scale: 0.8, tint: ['#8a8474', 0.4], abilities: ['e_bone_cleave', 'e_ground_slam'], hide: 'stone' }),
  row('first_folk', ALL, 'stones', [3, 5], { name: 'Ancient Dead', kind: 'fighter', body: 'skeleton', scale: 1.02, tint: ['#a89c84', 0.4], abilities: ['e_bone_cleave'], hide: 'bare' }, night),

  // ── One sees it from far off, and thinks about it ──
  row('beachcomber', ['strand'], 'giant', [1, 1], { name: 'Drowned Sailor', title: 'Keeps What He Finds', kind: 'brute', rank: 'elite', body: 'hill_giant', scale: 0.78, tint: ['#6d6a58', 0.35], abilities: ['e_sweep_round', 'e_hurl_rock'] }, { from: 104 }),
  row('cattle_ogre', ['grass', 'field', 'steps'], 'giant', [1, 1], { name: 'Ogre', title: 'And Comes Back for the Calf', kind: 'brute', rank: 'elite', body: 'ogre', scale: 1.25, tint: ['#9a5a3c', 0.4], abilities: ['e_heavy_blow', 'e_ground_slam', 'e_hurl_rock'] }, { from: 108 }),
  row('crust', ['fire'], 'giant', [1, 1], { name: 'Lava Elemental', title: 'Still Hot in the Middle', kind: 'brute', rank: 'elite', body: 'magma_brute', scale: 0.95, abilities: ['e_ground_slam', 'e_fire_breath', 'e_cinderfall'], school: 'fire', hide: 'stone' }),
  row('seamstress', ['wood'], 'giant', [1, 1], { name: 'Silk Spider', title: 'Has Your Measurements', kind: 'brute', rank: 'elite', body: 'silkmother', scale: 0.95, tint: ['#5a6a44', 0.4], abilities: ['e_venom_spray', 'e_web_shot', 'e_pounce'], school: 'nature' }),
  row('great_trunk', ['wood'], 'giant', [1, 1], { name: 'Ancient Treant', title: 'Moves When You Do Not Look', kind: 'brute', rank: 'elite', body: 'treant', scale: 1.05, tint: ['#5a5236', 0.3], abilities: ['e_ground_slam', 'e_grave_grasp', 'e_sweep_round'], hide: 'stone' }),
  row('shipless', ['high'], 'giant', [1, 1], { name: 'Drowned Pirate', title: 'Asks Everybody the Way to the Sea', kind: 'brute', rank: 'elite', body: 'frost_giant', scale: 0.85, tint: ['#cfe0ea', 0.3], abilities: ['e_sweep_round', 'e_hurl_rock', 'e_ground_slam'] }),
  row('footstool', ['seat'], 'giant', [1, 1], { name: 'Stone Golem', title: 'There Were Eight', kind: 'brute', rank: 'elite', body: 'stone_golem', scale: 0.72, tint: ['#3a3540', 0.55], abilities: ['e_ground_slam', 'e_rockfall', 'e_heavy_blow'], hide: 'stone' }),

  // ── By night ──
  row('drift_man', ['strand', 'field', 'fen'], 'pack', [3, 5], { name: 'Frozen Dead', title: 'Nobody Asked Him Ashore', kind: 'fighter', body: 'drowned', scale: 1, tint: ['#4f6a68', 0.4], abilities: ['e_heavy_blow'], hide: 'bare', school: 'frost' }, night),
  row('wet_light', ['strand', 'field', 'fen'], 'lone', [1, 2], { name: 'Marsh Wisp', title: 'Do Not Follow It', kind: 'caster', body: 'bog_wraith', scale: 0.85, tint: ['#4a5a6a', 0.5], abilities: ['e_shadow_bolt', 'e_grave_grasp'], school: 'shadow' }, night),
  row('tide_jelly', ['strand'], 'swarm', [3, 5], { name: 'Giant Jellyfish', kind: 'swarm', body: 'ooze', scale: 0.5, tint: ['#6fa0b8', 0.6], abilities: ['e_rot_breath'], school: 'nature', hide: 'bare' }, night),
  row('grass_widow', ['grass'], 'lone', [1, 2], { name: 'Plains Banshee', title: 'Is Still Waiting Up', kind: 'caster', body: 'shade', tint: ['#8f3a4a', 0.5], abilities: ['e_shadow_bolt', 'e_wail'], school: 'shadow' }, night),
  row('night_mower', ['grass', 'field', 'steps', 'drums'], 'pack', [2, 4], { name: 'Reaper', kind: 'swift', body: 'gloam_stalker', scale: 1.05, tint: ['#3a2a2e', 0.55], abilities: ['e_pounce', 'e_rend'], school: 'shadow' }, night),
  row('spark_midge', ['grass', 'wood', 'field', 'fen', 'steps'], 'swarm', [3, 5], { name: 'Spark Midges', kind: 'swarm', body: 'sprite_swarm', scale: 0.8, tint: ['#ff8a3c', 0.6], abilities: ['e_candle_flick'], school: 'fire' }, night),
  row('raker', ['fire', 'seat', 'drums'], 'pack', [3, 5], { name: 'Ash Ghoul', title: 'Looks for What Is Left', kind: 'swift', body: 'ghoul', tint: ['#b04a30', 0.6], abilities: ['e_leap_at', 'e_rend'], hide: 'bare' }, night),
  row('flue_bats', ['fire', 'high', 'strand', 'salt', 'falls'], 'swarm', [3, 5], { name: 'Fire Bats', kind: 'swarm', body: 'bat_swarm', scale: 0.9, tint: ['#4a3030', 0.5], abilities: ['e_screech'] }, night),
  row('banked_smith', ['fire'], 'lone', [1, 1], { name: 'Burnt Smith', title: 'The Fire Is Out. He Is Not', kind: 'fighter', body: 'revenant', scale: 1.1, tint: ['#8a2f2a', 0.6], abilities: ['e_heavy_blow', 'e_bone_cleave'], school: 'fire', hide: 'mail' }, night),
  row('lantern_moth', ['wood', 'field', 'fen', 'steps'], 'swarm', [3, 5], { name: 'Lantern Moth', kind: 'swarm', body: 'moth_giant', scale: 0.72, tint: ['#e0c070', 0.5], abilities: ['e_rot_breath'], school: 'nature' }, night),
  row('punk_light', ['wood', 'falls', 'fen'], 'lone', [1, 2], { name: 'Forest Wisp', title: 'Rotten Wood Does That', kind: 'caster', body: 'bog_wraith', scale: 0.95, tint: ['#5f8f5a', 0.5], abilities: ['e_shadow_bolt', 'e_rot_breath'], school: 'nature' }, night),
  row('under_cat', ['wood'], 'pack', [2, 3], { name: 'Shadow Lynx', kind: 'swift', body: 'gloam_stalker', scale: 1.05, tint: ['#24352a', 0.55], abilities: ['e_pounce', 'e_hamstring'], school: 'shadow' }, night),
  row('last_caravan', ['high'], 'pack', [4, 6], { name: 'Undead Trader', title: 'Nearly There', kind: 'fighter', body: 'frost_dead', abilities: ['e_heavy_blow', 'e_frost_ring'], hide: 'bare', school: 'frost' }, night),
  row('cold_hymn', ['high', 'seat', 'drums'], 'lone', [1, 1], { name: 'Frost Wraith', title: 'All of Them Sing. None of Them Breathes', kind: 'caster', body: 'hollow_choir', scale: 0.85, tint: ['#8fa0b8', 0.4], abilities: ['e_shadow_bolt', 'e_wail'], school: 'shadow' }, night),
  row('uninvited', ['seat', 'drums'], 'pack', [3, 4], { name: 'Wandering Ghost', title: 'There Were Never Enough Chairs', kind: 'fighter', body: 'revenant', scale: 0.98, tint: ['#7a7a5a', 0.4], abilities: ['e_sweeping_blade', 'e_bone_cleave'], hide: 'mail' }, night),

  // ── Of the countries that came to be known later: salt cliffs, fen, falls, terraces, the field of drums ──
  row('lick_goat', ['salt'], 'herd', [6, 11], { name: 'Salt Goat', kind: 'swift', body: 'goat', scale: 0.95, tint: ['#e6e2d2', 0.55], abilities: ['e_trample'] }),
  row('cleft_cat', ['salt'], 'pack', [1, 2], { name: 'Cliff Lynx', kind: 'swift', body: 'gloam_stalker', scale: 0.85, tint: ['#d8d4c8', 0.6], abilities: ['e_pounce'] }),
  row('salt_mite', ['salt'], 'swarm', [6, 9], { name: 'Salt Mite', kind: 'swarm', body: 'spiderling', scale: 0.85, tint: ['#e8e4da', 0.6], abilities: ['e_leap_at'] }),
  row('pillar', ['salt'], 'lone', [1, 1], { name: 'Salt Golem', title: 'Looked Back Once', kind: 'brute', body: 'stone_elemental', scale: 0.62, tint: ['#ece8dc', 0.65], abilities: ['e_ground_slam', 'e_rock_toss'], hide: 'stone' }),
  row('sheep_hawk', ['salt', 'steps', 'drums'], 'lone', [1, 1], { name: 'Giant Hawk', title: 'Has Looked at You, and at the Goat', kind: 'swift', body: 'roc', scale: 0.55, tint: ['#8a7a5a', 0.4], abilities: ['e_dive', 'e_screech'] }),
  row('crust_eel', ['salt'], 'ambush', [1, 2], { name: 'Salt Eel', kind: 'swift', body: 'sand_worm', scale: 0.42, tint: ['#e0d8c0', 0.55], abilities: ['e_rend', 'e_pounce'] }),
  row('block', ['salt'], 'giant', [1, 1], { name: 'Salt Elemental', title: 'They Stopped Cutting When It Moved', kind: 'brute', rank: 'elite', body: 'stone_golem', scale: 0.66, tint: ['#e6e2d2', 0.6], abilities: ['e_ground_slam', 'e_heavy_blow', 'e_rockfall'], hide: 'stone' }),
  row('cured', ['salt'], 'pack', [3, 5], { name: 'Preserved Dead', title: 'Kept Very Well', kind: 'fighter', body: 'embalmed', tint: ['#d8d0b8', 0.45], abilities: ['e_heavy_blow'], hide: 'bare' }, night),

  row('sedge_ox', ['fen'], 'herd', [4, 7], { name: 'Marsh Ox', kind: 'brute', body: 'march_cow', scale: 1.15, tint: ['#4a5236', 0.5], abilities: ['e_trample'] }),
  row('sump_hound', ['fen'], 'pack', [3, 5], { name: 'Marsh Hound', kind: 'swift', body: 'hyena', scale: 0.95, tint: ['#4f5a3a', 0.5], abilities: ['e_hamstring', 'e_leap_at'] }),
  row('leechling', ['fen'], 'swarm', [4, 6], { name: 'Leechling', kind: 'swarm', body: 'ooze', scale: 0.42, tint: ['#5a2a30', 0.6], abilities: [], school: 'nature', hide: 'bare' }),
  row('peat_aunt', ['fen'], 'lone', [1, 1], { name: 'Bog Witch', title: 'The Kettle Is On. It Has Been On for Years', kind: 'caster', body: 'fen_hag', scale: 1.05, tint: ['#77727a', 0.4], abilities: ['e_shadow_bolt', 'e_drag_down', 'e_mend'], school: 'shadow' }),
  row('peat_man', ['fen'], 'ambush', [2, 3], { name: 'Bog Zombie', title: 'Not a Day Older', kind: 'fighter', body: 'drowned', scale: 0.98, tint: ['#7a6a50', 0.55], abilities: ['e_heavy_blow'], hide: 'bare' }),
  row('old_sluice', ['fen', 'falls'], 'giant', [1, 1], { name: 'Old Crocodile', title: 'Opens, and Shuts', kind: 'brute', rank: 'elite', body: 'mirejaw', scale: 1.5, tint: ['#3a4a3a', 0.45], abilities: ['e_maul_swipe', 'e_drag_down', 'e_mudwave'], hide: 'mail' }),

  row('spray_stag', ['falls'], 'herd', [5, 9], { name: 'River Stag', kind: 'swift', body: 'stag', tint: ['#9ab0b8', 0.5], abilities: ['e_trample', 'e_lunge'] }),
  row('weir_wolf', ['falls'], 'pack', [3, 5], { name: 'River Wolf', kind: 'swift', body: 'wolf', scale: 1.08, tint: ['#5a6f7a', 0.45], abilities: ['e_hamstring', 'e_leap_at'] }),
  row('spatter', ['falls'], 'swarm', [4, 6], { name: 'Water Sprite', kind: 'swarm', body: 'water_elemental', scale: 0.4, abilities: ['e_lunge'], school: 'frost', hide: 'bare' }),
  row('cold_newt', ['falls'], 'lone', [1, 2], { name: 'Cold Newt', kind: 'swift', body: 'salamander', scale: 0.85, tint: ['#2f6fd0', 0.6], abilities: ['e_drag_down', 'e_sweep_round'], school: 'frost' }),
  row('weight_of_water', ['falls'], 'giant', [1, 1], { name: 'River Elemental', title: 'It Has Been Falling for a Long Time', kind: 'brute', rank: 'elite', body: 'water_elemental', scale: 1.45, abilities: ['e_ground_slam', 'e_geyser', 'e_frost_ring'], school: 'frost' }),
  row('went_over', ['falls'], 'pack', [3, 5], { name: 'Drowned Dead', title: 'It Had Looked Deeper', kind: 'fighter', body: 'drowned', scale: 1.04, tint: ['#8aa0a8', 0.45], abilities: ['e_heavy_blow', 'e_cold_hands'], hide: 'bare', school: 'frost' }, night),

  row('terrace_goat', ['steps'], 'herd', [6, 11], { name: 'Terrace Goat', kind: 'swift', body: 'goat', scale: 1.05, tint: ['#b0803c', 0.4], abilities: ['e_trample'] }),
  row('wall_dog', ['steps'], 'pack', [3, 5], { name: 'Terrace Hound', title: 'Nobody Told It the Wall Was Taken', kind: 'swift', body: 'hyena', scale: 1.05, tint: ['#8a5a34', 0.4], abilities: ['e_hamstring', 'e_rend'] }),
  row('paddy_drake', ['steps'], 'swarm', [4, 6], { name: 'Marsh Drake', kind: 'swarm', body: 'drakeling', scale: 0.74, tint: ['#5a7a3a', 0.6], abilities: ['e_leap_at'] }),
  row('stands_in', ['steps', 'field'], 'lone', [1, 2], { name: 'Scarecrow', title: 'For Whom, It Does Not Say', kind: 'fighter', body: 'hedge_strawman', scale: 1.08, tint: ['#8a4a2c', 0.35], abilities: ['e_lunge', 'e_sweep_round'], hide: 'bare' }),
  row('wall_builder', ['steps'], 'giant', [1, 1], { name: 'Stone Giant', title: 'Nobody Has Told Him to Stop', kind: 'brute', rank: 'elite', body: 'hill_giant', scale: 0.88, tint: ['#8a7a52', 0.4], abilities: ['e_sweep_round', 'e_hurl_rock', 'e_ground_slam'] }),

  row('drum_ox', ['drums'], 'herd', [4, 7], { name: 'Drum Ox', title: 'Knows What the Drums Are Made Of', kind: 'brute', body: 'mammoth', scale: 0.7, tint: ['#6a3428', 0.5], abilities: ['e_trample', 'e_ground_slam'] }),
  row('camp_follower', ['drums'], 'pack', [4, 6], { name: 'Camp Rat', kind: 'swift', body: 'hyena', scale: 1.15, tint: ['#5a2c24', 0.45], abilities: ['e_hamstring', 'e_rend'] }),
  row('dust_roll', ['drums'], 'lone', [1, 2], { name: 'Dust Devil', title: 'They Drummed It Up and It Stayed', kind: 'caster', body: 'storm_elemental', scale: 0.82, tint: ['#c09a58', 0.7], abilities: ['e_spark', 'e_thunderclap'], school: 'arcane' }),
  row('beats_time', ['drums'], 'giant', [1, 1], { name: 'Giant Woodpecker', title: 'It Hits Back', kind: 'brute', rank: 'elite', body: 'ogre_shaman', scale: 1.35, tint: ['#9a5a3c', 0.4], abilities: ['e_thunderclap', 'e_rockfall', 'e_ground_slam'] }),
  row('still_marching', ['drums'], 'pack', [4, 6], { name: 'Marching Dead', title: 'The Order to Halt Never Came', kind: 'fighter', body: 'skeleton', scale: 1.08, tint: ['#8a3a30', 0.4], abilities: ['e_bone_cleave', 'e_lunge'], hide: 'bare' }, night),

  // ── Had gone when the armies came. Seen again on ground that is ours, and worth going there for ──
  row('unhunted', ['grass', 'wood', 'fen', 'falls', 'steps', 'field'], 'back', [1, 2], { name: 'White Stag', title: 'Has Not Learned to Run Yet', kind: 'swift', body: 'elder_stag', scale: 1.1, tint: ['#e8e4da', 0.7], abilities: ['e_trample', 'e_lunge'] }),
  row('purse_crab', ['strand', 'salt'], 'back', [1, 1], { name: 'Gem Crab', title: 'It Has Been Shopping', kind: 'brute', body: 'boat_crab', scale: 0.8, tint: ['#c9a23a', 0.45], abilities: ['e_sweep_round', 'e_drag_down'], hide: 'mail' }),
  row('nugget', ['fire', 'high', 'seat', 'drums', 'salt'], 'back', [1, 1], { name: 'Gold Beetle', title: 'Would Rather Not Be Melted', kind: 'brute', body: 'stone_elemental', scale: 0.72, tint: ['#d8a83c', 0.65], abilities: ['e_ground_slam', 'e_rockfall'], hide: 'stone' }),
  row('good_wood', ['wood', 'falls', 'fen', 'grass', 'field'], 'back', [1, 1], { name: 'Ironwood Treant', title: 'And Knows It', kind: 'brute', body: 'treant', scale: 0.66, tint: ['#c98a3a', 0.5], abilities: ['e_grave_grasp', 'e_ground_slam'], hide: 'stone' }),
  row('loom_spinner', ['wood', 'high', 'steps', 'seat', 'drums', 'fire'], 'back', [1, 1], { name: 'Golden Spider', title: 'Works Nights', kind: 'brute', body: 'silkmother', scale: 0.62, tint: ['#c8d8e8', 0.6], abilities: ['e_web_shot', 'e_venom_bite'], school: 'nature' }),
  row('painted_owl', ['high', 'steps', 'falls', 'strand'], 'back', [1, 2], { name: 'Painted Owl', title: 'Came Back for the Quiet', kind: 'swift', body: 'marchwing', scale: 0.8, tint: ['#b08a5a', 0.5], abilities: ['e_dive', 'e_maul_swipe'] }),
];
