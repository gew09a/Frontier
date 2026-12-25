import { by } from '../../author.ts';
import type { AreaDraft, CampDraft, HubDraft, NamedDraft, PatrolDraft, RegionDraft } from '../../draft.ts';

/**
 * The lie of the Elderwood. The road comes up from Hollowdown through the Windfalls to Thornglade and on to
 * Rootholm in the middle, where it crosses the water; south-west along the river lie Mossmouth and its quay. The
 * west has been bled. The road north goes up past the lake and the silk, and at the last house the light ends.
 */
export const HUBS: Readonly<Record<string, HubDraft>> = {
  thornglade: {
    name: 'Thornglade', blurb: 'Eleven roofs and a hedge. The hedge was here first, and lets them stay.', kind: 'village', at: by('thornglade'), wall: 'hedge', guards: 3, villagers: 5,
    build: ['well', 'notice_board', 'inn', 'store', 'smithy', 'lodge', 'cottage*4', 'root_house*4', 'storehouse', 'log_pile*3'],
  },
  five_nights: { name: 'Five Nights', blurb: 'That is how long a clamp burns. Somebody has to sit up with it.', kind: 'camp', at: by('thornglade', 'w', 410, { want: 'flat', within: 70 }), build: ['campfire', 'notice_board', 'burrow_hut*3', 'tent*2', 'log_pile*4', 'cart'], guards: 1 },
  rootholm: {
    name: 'Rootholm', blurb: 'A town grown, not built. Knock before you lean on anything.', kind: 'town', at: by('town'), guards: 6, villagers: 9,
    build: ['well', 'notice_board', 'market*2', 'longhouse', 'inn', 'store', 'smithy', 'armory', 'storehouse', 'tree_house*7', 'root_house*7', 'mage_tower', 'lodge*3', 'glow_post*6', 'flower_bed*3', 'log_pile*2'],
  },
  mossmouth: {
    name: 'Mossmouth', blurb: 'Tan pits, tar, and low tide. One gets used to it, and then one cannot smell anything else.', kind: 'village', at: by('mossmouth'), guards: 3, villagers: 6,
    build: ['campfire', 'notice_board', 'inn', 'storehouse', 'store', 'longhouse', 'cottage*7', 'pelt_rack*3', 'barrels*3', 'dock', 'rowboat*2'],
  },
  last_sill: { name: 'The Last Sill', blurb: 'One house, one window, one lamp. North of it nobody has bothered to name anything.', kind: 'camp', at: by('waystone#2', { want: ['road', 'flat'], within: 90 }), build: ['campfire', 'notice_board', 'lodge', 'cottage', 'tent', 'lamp_post*3', 'log_pile'], guards: 2 },
};

/**
 * Up to level sixteen whoever is about here is about alone, in the open and in the camps: one comes here at fourteen, and two of
 * one's own level at once are more than a mage or a ranger can do. A boar, a beetle or a stripper costs a mage two thirds of her life
 * even alone, a windfall a sixth: so the first are few, and where one is sent to them they are of the lowest level. The small ones come in threes. From the Rows on there are pairs, and by then one knows it.
 */
export const AREAS: Readonly<Record<string, AreaDraft>> = {
  windfalls: {
    name: 'The Windfalls', blurb: 'One storm did this, in one night. Some of them have got up since.', levels: [14, 15], at: by('waystone#4', 'nw', 90), r: 195, every: 38,
    heart: 'storm_heap',
    packs: [{ who: ['fern_wolf'], share: 4 }, { who: ['mast_boar'], share: 1, levels: [14, 14] }, { who: ['windfall'], share: 4 }],
    grounds: ['windfall*4', 'giants_bole', 'saw_pit', 'den', 'burnt_hamlet', 'timber_haul'],
  },
  moss_gate: {
    name: 'Moss Gate', blurb: 'A gate with no wall to it. Nobody can tell you which side is in.', levels: [16, 17], at: by('ruin#3'), r: 165, every: 40,
    heart: 'wall_less',
    packs: [{ who: ['bark_stripper'], share: 2 }, { who: ['fern_wolf'], share: 2 }, { who: ['windfall'], share: 2 }, { who: ['moss_bear'], share: 2 }],
    grounds: ['ivy_hall*2', 'grove', 'robbers', 'giants_bole', 'mushroom_logs'],
  },
  burning_ground: {
    name: 'The Burning Ground', blurb: 'Black circles, one beside the other, back to the time of somebody\'s grandfather. All cold but two.', levels: [14, 15], at: by('five_nights', 'sw', 300, { want: 'flat', within: 60 }), r: 185, every: 38,
    heart: 'black_rings',
    packs: [{ who: ['deathwatch'], share: 5, levels: [14, 14] }, { who: ['windfall'], share: 2 }, { who: ['small_change', 'small_change', 'small_change'], share: 1 }, { who: ['mast_boar'], share: 1, levels: [14, 14] }],
    grounds: ['charcoal*5', 'coppice*2', 'root_cellars', 'timber_haul'],
  },
  ringed_acre: {
    name: 'The Ringed Acre', blurb: 'Every trunk has a pale belt, all the way round. They are still green at the top. They do not know yet.', levels: [15, 16], at: by('landmark#4'), r: 190, every: 38,
    heart: 'pale_belts',
    packs: [{ who: ['ringer'], share: 4 }, { who: ['bark_stripper'], share: 2, levels: [15, 15] }, { who: ['windfall'], share: 2 }, { who: ['deathwatch'], share: 1, levels: [15, 15] }],
    grounds: ['wood_yard*2', 'saw_pit*2', 'timber_haul', 'robbers', 'tan_yard', 'coppice'],
  },
  deep_fern: {
    name: 'The Deep Fern', blurb: 'Over a tall man\'s head, and dripping. Things pass by one at arm\'s length and are polite about it.', levels: [15, 16], at: by('camp#2'), r: 200, every: 39,
    heart: 'fern_room',
    packs: [{ who: ['rain_toad'], share: 3 }, { who: ['moss_bear'], share: 3 }, { who: ['crowned_stag'], share: 2, levels: [16, 16] }, { who: ['fern_wolf'], share: 1 }],
    grounds: ['den*3', 'mushroom_logs*2', 'giants_bole', 'pannage', 'cairns'],
  },
  greenfall: {
    name: 'The Leaffall', blurb: 'The leaves come down all year here, like water off a roof. Nobody has found the tree.', levels: [16, 17], at: by('founding#3', 'w', 190, { want: 'flat', within: 60 }), r: 185, every: 39,
    heart: 'gold_ring',
    packs: [{ who: ['lamp_moth'], share: 6 }, { who: ['crowned_stag'], share: 2 }, { who: ['small_change', 'small_change', 'small_change'], share: 1 }],
    grounds: ['grove*3', 'moot_ring', 'honey_trees', 'root_cellars', 'chapel_ruin'],
  },
  spill: {
    name: 'The Spill', blurb: 'The river\'s last bend before the sea, and a great many barrels for such a small beach.', levels: [16, 17], at: by('harbour#1', 'ne', 90, { want: 'flat', within: 60 }), r: 170, every: 37,
    heart: 'barrel_beach',
    packs: [{ who: ['tapper'], share: 4 }, { who: ['company_shot'], share: 2 }, { who: ['cooper'], share: 2, levels: [17, 17] }, { who: ['rain_toad'], share: 1 }],
    grounds: ['boats*2', 'wreck_line', 'robbers', 'tan_yard', 'tapped_rows', 'burnt_hamlet'],
  },
  named_wood: {
    name: 'The Named Wood', blurb: 'One tree for each of them, with a disc of tin and a name. The oldest names have been swallowed by the bark.', levels: [16, 17], at: by('landmark#1', { want: 'flat', within: 60 }), r: 200, every: 40,
    heart: 'name_walk',
    packs: [{ who: ['tapper'], share: 3 }, { who: ['small_change', 'small_change', 'small_change'], share: 2 }, { who: ['crowned_stag'], share: 2 }, { who: ['rain_toad'], share: 1 }],
    grounds: ['posts*3', 'moot_ring', 'honey_trees', 'burial', 'windfall', 'hamlet'],
  },
  rent_table: {
    name: 'The Rent Table', blurb: 'A flat stone, swept every morning. Three hundred spoons, in order of size.', levels: [16, 17], at: by('gate#1'), r: 150, every: 37,
    heart: 'spoon_court',
    packs: [{ who: ['landlord'], share: 5 }, { who: ['small_change', 'small_change', 'small_change'], share: 1 }, { who: ['distrainer'], share: 2, levels: [17, 17] }],
    grounds: ['small_court*2', 'stone_row', 'den', 'mushroom_logs'],
  },
  ivy_court: {
    name: 'Ivy Court', blurb: 'A lord once took the forest to law here, for trespass. The forest came to the hearing.', levels: [17, 18], at: by('ruin#1'), r: 155, every: 38,
    heart: 'forest_assize',
    packs: [{ who: ['distrainer'], share: 3 }, { who: ['landlord', 'distrainer'], share: 3 }, { who: ['small_change', 'small_change', 'small_change', 'small_change'], share: 1 }],
    grounds: ['ivy_hall*2', 'broch', 'grove', 'small_court', 'burial'],
  },
  weeping_rows: {
    name: 'The Weeping Rows', blurb: 'Forty trees by forty, a tap in each. Somebody has drawn the lines with a string.', levels: [17, 18], at: by('camp#1'), r: 195, every: 37,
    heart: 'forty_by_forty',
    packs: [{ who: ['tapper', 'company_shot'], share: 3 }, { who: ['tapper', 'lampman'], share: 3 }, { who: ['cooper'], share: 2 }, { who: ['quick_resin'], share: 3 }],
    grounds: ['tapped_rows*4', 'wood_yard', 'root_cellars', 'timber_haul', 'robbers'],
  },
  speaking_stones: {
    name: 'The Listening Stones', blurb: 'Lay your ear to one and it is the sea. Lay your ear to the next, and it is somebody listening.', levels: [17, 18], at: by('ivy_court', 's', 410, { want: 'flat', within: 70 }), r: 165, every: 42,
    heart: 'nine_ears',
    packs: [{ who: ['crowned_stag', 'crowned_stag'], share: 2 }, { who: ['landlord', 'landlord'], share: 2 }, { who: ['hollow_bats'], share: 2, levels: [18, 18] }, { who: ['moss_bear'], share: 2 }],
    grounds: ['stone_row*3', 'moot_ring', 'cairns', 'small_court'],
  },
  silk_water: {
    name: 'The Silk Water', blurb: 'White along the whole shore, and folded at the corners.', levels: [17, 18], at: by('silkfall'), r: 190, every: 37,
    heart: 'silk_market',
    packs: [{ who: ['swaddler', 'bobbin', 'bobbin'], share: 3 }, { who: ['stitcher'], share: 3 }, { who: ['bobbin', 'bobbin', 'bobbin', 'bobbin'], share: 2 }, { who: ['stitcher', 'swaddler'], share: 2, levels: [18, 18] }],
    grounds: ['silk_sheets*3', 'boats', 'dead_wood*2', 'burnt_hamlet', 'withies'],
  },
  moth_lofts: {
    name: 'The Moth Lofts', blurb: 'Seven storeys of branches. On the upper ones the moths hang folded, like washing.', levels: [18, 19], at: by('silkfall', 'w', 430, { want: 'high', within: 90 }), r: 205, every: 42,
    heart: 'folded_wings',
    packs: [{ who: ['hollow_bats'], share: 3 }, { who: ['lamp_moth', 'lamp_moth'], share: 3 }, { who: ['moss_bear'], share: 1 }, { who: ['crowned_stag', 'crowned_stag'], share: 2 }],
    grounds: ['silk_sheets', 'grove*2', 'honey_trees', 'hamlet', 'giants_bole', 'mushroom_logs'],
  },
  stumps: {
    name: 'The Stumps', blurb: 'There is a great deal of sky here. Nobody from Rootholm will walk under it.', levels: [18, 19], at: by('ruin#4', { want: 'flat', within: 60 }), r: 200, every: 38,
    heart: 'open_sky',
    packs: [{ who: ['stump_light'], share: 3 }, { who: ['stump_light', 'stump_light'], share: 1 }, { who: ['emptied'], share: 2 }, { who: ['lampman', 'tapper'], share: 2 }],
    grounds: ['wood_yard*3', 'windfall*2', 'charcoal*2', 'saw_pit', 'burnt_hamlet'],
  },
  sea_stones: {
    name: 'The Speaking Stones', blurb: 'Lay your ear to one and it is the sea. It is the sea, though. It is just over there.', levels: [18, 19], at: by('landmark#2', { want: 'flat', within: 60 }), r: 175, every: 42,
    heart: 'sea_mouths',
    packs: [{ who: ['hollow_bats'], share: 3 }, { who: ['crowned_stag', 'crowned_stag'], share: 3 }, { who: ['stump_light'], share: 2 }, { who: ['landlord', 'landlord', 'distrainer'], share: 1 }],
    grounds: ['stone_row*3', 'cairns*2', 'wreck_line', 'pannage'],
  },
  swallowed_tower: {
    name: 'The Swallowed Tower', blurb: 'An oak has it to the third floor. One window is still lit, and it is up inside the oak.', levels: [18, 19], at: by('ruin#2'), r: 185, every: 40,
    heart: 'not_at_home',
    packs: [{ who: ['hollow_bats'], share: 3 }, { who: ['emptied'], share: 2 }, { who: ['stump_light'], share: 2 }, { who: ['deathwatch', 'deathwatch', 'deathwatch'], share: 2 }],
    grounds: ['broch', 'ivy_hall*2', 'giants_bole', 'burnt_hamlet', 'windfall'],
  },
  heart_ground: {
    name: 'The Heart\'s Ground', blurb: 'The oldest tree there is. A road goes in at the root of it, with ruts.', levels: [19, 20], at: by('hollow_heart'), r: 195, every: 38,
    heart: 'root_mouth',
    packs: [{ who: ['company_shot', 'lampman'], share: 3 }, { who: ['cooper', 'tapper'], share: 3 }, { who: ['quick_resin'], share: 2 }, { who: ['emptied'], share: 1 }],
    grounds: ['grove*3', 'moot_ring', 'giants_bole', 'small_court', 'stone_row', 'den'],
  },
  dim_edge: {
    name: 'The Dim Edge', blurb: 'The trees go on. The daylight has stopped about here, as if somebody had called it back.', levels: [19, 20], at: by('last_sill', 'nw', 270, { want: 'flat', within: 80 }), r: 210, every: 40,
    heart: 'lamp_row',
    packs: [{ who: ['thin_shade'], share: 4 }, { who: ['dusk_stalker'], share: 3 }, { who: ['thin_shade', 'dusk_stalker'], share: 2 }, { who: ['emptied'], share: 1 }],
    grounds: ['dead_wood*3', 'silk_sheets', 'burnt_hamlet*2', 'windfall', 'battle'],
  },
};

/** The way newcomers take. */
export const ENTRY: RegionDraft['entry'] = [{ from: 'hollowdown', to: 'thornglade' }];

export const WILD: RegionDraft['wild'] = {
  packs: [
    { who: ['fern_wolf'], share: 3, levels: [14, 16] }, { who: ['mast_boar'], share: 1, levels: [14, 16] }, { who: ['moss_bear'], share: 4 }, { who: ['crowned_stag'], share: 2, want: 'open' }, { who: ['crowned_stag'], share: 1 },
    { who: ['rain_toad'], share: 2, want: 'shore' }, { who: ['deathwatch'], share: 1 }, { who: ['small_change', 'small_change', 'small_change'], share: 1 },
  ],
  every: 58,
  landmarks: ['broch', 'beacon', 'chapel_ruin', 'broch', 'beacon', 'broch', 'chapel_ruin', 'beacon', 'broch', 'beacon'],
  grounds: ['wood_yard*2', 'saw_pit*2', 'coppice*3', 'timber_haul*3', 'windfall*4', 'giants_bole*2', 'mushroom_logs*2', 'pannage*2', 'honey_trees', 'root_cellars*2', 'hamlet*2', 'burnt_hamlet*3', 'charcoal*3', 'grove*2', 'den*3', 'robbers*2', 'battle*2', 'burnt_farm*2', 'ivy_hall', 'toll*2'],
};

export const CAMPS: readonly CampDraft[] = [
  { area: 'windfalls', look: [['log_pile', 0, 0], ['log_pile', 2.6, 1.8, 0.8], ['log_pile', -2.2, 2.4, 2.2], ['cart', 4.8, -2.6, 0.4]], n: 4, who: ['windfall'], things: { fallen_bough: 1 }, at: by('windfalls', { want: 'road' }) },
  { area: 'moss_gate', look: [['castle_gate', 0, 0], ['ruin_wall', 9.5, 0.4], ['rubble', -7.6, 1.2]], n: 1, at: by('ruin#3', { want: 'flat' }) },
  { area: 'moss_gate', look: 'bandits', n: 2, who: ['bark_stripper', 'ringer'] },
  { area: 'burning_ground', look: [['log_pile', -3, 0], ['log_pile', 3, 0.6, 1.2], ['candle_cluster', 0, 0], ['cart', 0.6, 4.4, 1.4]], n: 5, who: ['deathwatch'], levels: [14, 14], things: { cord_wood: 2 }, apart: 60 },
  { area: 'ringed_acre', look: 'bandits', n: 4, who: ['ringer'], things: { ringed_tree: 1 } },
  { area: 'ringed_acre', look: [['pelt_rack', 0, 0], ['pelt_rack', 2.8, 1.4, 0.5], ['log_pile', -2.4, 1.8]], n: 3, who: ['bark_stripper'], things: { ringed_tree: 1 } },
  { area: 'deep_fern', look: 'nest', n: 3, who: ['moss_bear'] },
  { area: 'deep_fern', look: 'stones', n: 1 },
  { area: 'greenfall', look: 'shrine', n: 1 },
  { area: 'greenfall', look: [['crates', 0, 0], ['barrels', 2.2, 1], ['candle_cluster', -1.6, 1.4]], n: 4, who: ['lamp_moth'] },
  { area: 'spill', look: [['barrels', 0, 0], ['barrels', 2, 0.6], ['barrels', 0.8, 2.2], ['crates', -2.4, 1.2], ['cart', -4.6, -1.8, 0.9]], n: 6, who: ['tapper', 'cooper'], levels: [17, 17], things: { oil_barrel: 1 }, at: by('spill', { want: 'shore' }) },
  { area: 'spill', look: 'tents', n: 2, who: ['tapper', 'company_shot'], things: { strongbox: 2 } },
  { area: 'named_wood', look: [['gravestone', 0, 0, 0, 0.7], ['flower_bed', 1.6, 0.8], ['gravestone', 3.4, -0.4, 0.3, 0.6], ['gravestone', -3, 0.6, -0.2, 0.7]], n: 5, who: ['tapper', 'tapper'], things: { family_tap: 1 } },
  { area: 'rent_table', look: [['statue', 0, 0, 0, 0.6], ['crates', 3.4, 1.2], ['barrels', -3.2, 1.8], ['weapon_rack', 0.4, -3.6]], n: 3, who: ['landlord', 'distrainer'], levels: [17, 17], things: { laid_out: 2 } },
  { area: 'ivy_court', look: 'ruin', n: 3, who: ['distrainer', 'landlord'], things: { clause: 1 } },
  { area: 'weeping_rows', look: [['barrels', 0, 0], ['barrels', 2.4, 0.4], ['scaffold', -3.4, -1.4], ['ore_cart', 1, 3.2, 1.1]], n: 6, who: ['tapper', 'lampman'], things: { tap_hole: 1 } },
  { area: 'weeping_rows', look: 'watch', n: 1, who: ['company_shot', 'cooper'] },
  { area: 'speaking_stones', look: 'stones', n: 2 },
  { area: 'sea_stones', look: 'stones', n: 3 },
  { area: 'silk_water', look: [['cocoon', 0, 0], ['cocoon', 2, 0.6], ['web_wall', -2.6, -1.4, 0.5], ['web_wall', 3.6, -2.2, -0.4], ['cocoon', -1.8, 1.8]], n: 6, who: ['stitcher', 'bobbin', 'bobbin'], things: { bundle: 1 } },
  { area: 'moth_lofts', look: [['web_wall', 0, -2], ['cocoon', 2.4, 0.4], ['cocoon', -2, 0.8], ['log_pile', 0.4, 3]], n: 3, who: ['lamp_moth', 'hollow_bats'] },
  { area: 'stumps', look: [['log_pile', 0, 0], ['log_pile', 3, 0.4, 0.2], ['cart', -3.8, 0.8, 0.6], ['weapon_rack', 1.2, 3.4]], n: 4, who: ['tapper', 'lampman'] },
  { area: 'swallowed_tower', look: [['broken_tower', 0, 0], ['rubble', 6.4, 1.6], ['ruin_wall', -6.8, 3, 0.7]], n: 1, at: by('ruin#2', { want: 'flat' }) },
  { area: 'swallowed_tower', look: 'ruin', n: 3, who: ['stump_light', 'hollow_bats'] },
  { area: 'heart_ground', look: [['mine_entrance', 0, -7], ['barrels', 3.4, -1], ['barrels', 4.6, 1.2], ['scaffold', -5.4, -3.4, 0.6], ['ore_cart', -2.4, 1.8, 0.8]], n: 1, who: ['cooper', 'tapper', 'lampman'], at: by('heart_ground', { want: 'flat' }) },
  { area: 'heart_ground', look: 'tents', n: 4, who: ['company_shot', 'tapper', 'lampman'] },
  { area: 'dim_edge', look: [['ruin_house', 0, 0], ['lamp_post', 4, 2], ['fence', -3, 4, 0.1], ['log_pile', 3.6, -2.6]], n: 4, who: ['thin_shade', 'thin_shade'] },
];

export const NAMED: readonly NamedDraft[] = [
  { enemy: 'old_stagger', level: 15, area: 'windfalls', look: [['log_pile', 5, 0], ['log_pile', -4.6, 1.4, 1.3]], at: by('windfalls', { want: 'road' }) },
  { enemy: 'tobit_crane', level: 16, area: 'burning_ground', look: 'tents' },
  { enemy: 'rafe_coyle', level: 16, area: 'ringed_acre', look: 'bandits' },
  { enemy: 'factor_prewett', level: 18, area: 'spill', look: [['war_tent', 0, -4], ['crates', 3, -1], ['banner', -3, -1.4], ['campfire', 0.4, 2]], guards: ['cooper'] },
  { enemy: 'sister_bodkin', level: 18, area: 'silk_water', look: [['web_wall', -3, -3, 0.5], ['web_wall', 3, -3, -0.5], ['cocoon', 0, -4], ['cocoon', 2.2, -4.4], ['cocoon', -2.2, -4.2]] },
  { enemy: 'bailiff', level: 18, area: 'ivy_court', look: 'stones', at: by('ivy_court', { want: 'flat' }) },
  { enemy: 'mother_of_rows', level: 19, area: 'stumps', look: [['barrels', 4.4, 1], ['scaffold', -5, 0.4, 0.9], ['ore_cart', 3, -3.8]], at: by('stumps') },
  { enemy: 'edric', level: 20, area: 'dim_edge', look: [['castle_gate', 0, 0], ['rubble', 6.4, 1]], at: by('dim_edge', 'n', 70, { want: 'flat', within: 110 }) },
  { enemy: 'gardener', level: 16, area: 'deep_fern', places: 4 },
  { enemy: 'spoons', level: 17, area: 'greenfall', places: 4 },
  { enemy: 'long_tick', level: 19, area: 'swallowed_tower', places: 3 },
];

export const PATROLS: readonly PatrolDraft[] = [
  { who: ['bark_stripper'], level: 15, from: 'ringed_acre', to: 'greenfall' },
  { who: ['tapper', 'company_shot'], level: 17, from: 'spill', to: 'moss_gate' },
  { who: ['cooper', 'lampman'], level: 18, from: 'weeping_rows', to: 'stumps' },
  { who: ['distrainer', 'landlord'], level: 17, from: 'rent_table', to: 'named_wood' },
  { who: ['tapper', 'lampman', 'cooper'], level: 19, from: 'heart_ground', to: 'stumps' },
];
