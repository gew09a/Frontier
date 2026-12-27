import { between, by } from '../../author.ts';
import { PLACE_LOOKS } from '../../../continent/places.ts';
import type { AreaDraft, CampDraft, HubDraft, NamedDraft, PatrolDraft, RegionDraft } from '../../draft.ts';

/**
 * The lie of Jadewater. Hills in the north and east, where the rain comes down; a lake with courts under it;
 * the river to Verdance and the sea. West is the coast of people who were wrecked there, north the steps with the
 * lamps, east the road to where the rain stops. The nearer to the temple, the harder it rains.
 */
export const HUBS: Readonly<Record<string, HubDraft>> = {
  verdance: {
    name: 'Verdance', blurb: 'Every house is a floor higher than last year. The ground floor is let to fish.', kind: 'town', at: by('jadewater_town'),
    build: ['well', 'notice_board', 'market*3', 'guildhall', 'inn', 'store', 'storehouse', 'smithy', 'armory', 'mage_tower', 'townhouse*2', 'stilt_house*9', 'longhouse', 'stilt_hut*4', 'net_rack*2', 'barrels*2', 'crates*3'], wall: 'palisade', guards: 6, villagers: 9,
  },
  steps: {
    name: 'Lantern Steps', blurb: 'Nine hundred steps, a lamp on each, and one young man who is late for all of them.', kind: 'village', at: by('lantern_steps'),
    build: ['campfire', 'waystone', 'notice_board', 'altar_stone', 'longhouse', 'inn', 'store', 'round_tower', 'lodge', 'serpent_pillar*4', 'reed_hut*8', 'temple_face*2', 'storehouse'], wall: 'stone_wall', guards: 4, villagers: 6,
  },
  palms: {
    name: 'Low Palms', blurb: 'Everybody\'s grandmother was only waiting for the next ship.', kind: 'village', at: by('low_palms'),
    build: ['well', 'campfire', 'notice_board', 'inn', 'store', 'cottage*3', 'stilt_house*3', 'reed_hut*4', 'lodge', 'storehouse', 'net_rack*2', 'barrels*3'], wall: 'fence', guards: 3, villagers: 6,
  },
  breath: {
    name: 'Held Breath', blurb: 'The divers\' camp. Nobody talks before noon. Words cost air.', kind: 'camp', at: between('serpent_stair', 'verdance', 0.42, { want: ['shore', 'flat'], within: 220 }),
    build: ['campfire', 'tent*3', 'lodge', 'crates', 'barrels'], guards: 1,
  },
  fever: {
    name: 'The Fever House', blurb: 'Eleven beds, eleven sleepers, and one doctor who does not.', kind: 'camp', at: by('verdance', 'e', 860, { want: ['road', 'flat'], within: 160 }),
    build: ['campfire', 'notice_board', 'longhouse', 'lodge', 'tent*2', 'cart'], guards: 2,
  },
};

export const AREAS: Readonly<Record<string, AreaDraft>> = {
  gardens: {
    name: 'The Drowned Gardens', blurb: 'Beans, melons and a small bandstand, all under two feet of water.', levels: [26, 27], at: by('verdance', 'w', 400, { want: ['low', 'flat'] }), r: 190, heart: 'small_bandstand',
    packs: [{ who: ['barker'], share: 3 }, { who: ['midges', 'midges', 'midges'], share: 2 }, { who: ['plank_spider', 'plank_spider'], share: 2 }, { who: ['mirejaw'], share: 1 }], every: 39,
    grounds: ['fields*3', 'stilts', 'hurdles*2', 'temple_ruin', 'withies'],
  },
  landing: {
    name: 'The Old Landing', blurb: 'Nine steps down to the boats. Watch where you put your luggage.', levels: [26, 27], at: by('verdance', 's', 330, { want: 'shore', within: 130 }), r: 175, heart: 'nine_steps', long: 1.5, turn: 'e',
    packs: [{ who: ['landing_crab'], share: 3 }, { who: ['mirejaw'], share: 3 }, { who: ['landing_crab', 'landing_crab'], share: 1 }, { who: ['midges', 'midges', 'midges'], share: 1 }], every: 39,
    grounds: ['boats*3', 'stilts*2', 'wreck_line'],
  },
  stilt_roots: {
    name: 'The Stilt Roots', blurb: 'The trees stand on tiptoe here, so as not to touch what lives underneath.', levels: [26, 28], at: by('palms', 's', 440, { want: 'shore', within: 110 }), r: 180, heart: 'on_tiptoe', long: 1.4, turn: 's',
    packs: [{ who: ['stilt_crab'], share: 3 }, { who: ['leech', 'leech', 'leech'], share: 2 }, { who: ['barker'], share: 2, levels: [26, 27] }, { who: ['mirejaw'], share: 1 }], every: 40,
    grounds: ['stilts*2', 'dead_wood*2', 'boats', 'den'],
  },
  punctual_shore: {
    name: 'The Punctual Shore', blurb: 'One mast, one bell, and a good many crates with the same name on.', levels: [27, 28], at: by('palms', 'nw', 420, { want: 'shore', within: 200 }), r: 175, heart: 'one_ship_for_everybody',
    packs: [{ who: ['salvor'], share: 3 }, { who: ['salvor', 'salvor_gun'], share: 3 }, { who: ['stilt_crab'], share: 2 }, { who: ['salvor_gun'], share: 1 }], every: 39,
    grounds: ['wreck_line*3', 'boats*2', 'robbers'],
  },
  courts: {
    name: 'The Sunken Courts', blurb: 'The builders\' summer house. On a still day one can see that the table is laid.', levels: [27, 29], at: by('serpent_stair', 'e', 470, { want: 'shore', within: 200 }), r: 185, heart: 'place_cards',
    packs: [{ who: ['court_ward'], share: 3 }, { who: ['stayer'], share: 2 }, { who: ['stayer', 'stayer_novice'], share: 3 }, { who: ['court_warden'], share: 1, levels: [28, 29] }], every: 40,
    grounds: ['temple_ruin*3', 'stilts', 'grove', 'waiting_rows'],
  },
  knuckles: {
    name: 'The Knuckles', blurb: 'Rock standing up out of the trees like a fist. Something keeps time on it.', levels: [28, 29], at: between('palms', 'serpent_stair', 0.56, { aside: -60, want: 'flat' }), r: 200, heart: 'keeps_time',
    packs: [{ who: ['knuckle_ape'], share: 3 }, { who: ['knuckle_ape', 'ape_thrower'], share: 3 }, { who: ['ape_thrower'], share: 1 }, { who: ['ape_uncle'], share: 1, levels: [29, 29] }], every: 42,
    grounds: ['tor*3', 'temple_ruin', 'den', 'clan_camp'],
  },
  drowsing_wood: {
    name: 'The Drowsing Wood', blurb: 'Warm, quiet, and very comfortable to sit down in. Please do not.', levels: [28, 29], at: by('fever', 's', 400, { want: 'flat', within: 160 }), r: 190, heart: 'please_do_not',
    packs: [{ who: ['fever_moth'], share: 3 }, { who: ['fever_moth', 'fever_moth'], share: 2 }, { who: ['strangler'], share: 3 }, { who: ['old_strangler'], share: 1, levels: [29, 29] }], every: 41,
    grounds: ['grove*2', 'den*2', 'windfall', 'paupers', 'stilts'],
  },
  gutters: {
    name: 'The Nine Gutters', blurb: 'Stone channels as wide as a street, for more rain than anybody had seen. It was not enough.', levels: [29, 30], at: between('verdance', 'temple_of_rain', 0.52, { aside: -170, want: 'flat' }), r: 175, heart: 'it_was_not_enough',
    packs: [{ who: ['loose_water'], share: 3 }, { who: ['strangler'], share: 2 }, { who: ['loose_water', 'loose_water'], share: 1 }, { who: ['hooded', 'hooded'], share: 2 }], every: 40,
    grounds: ['temple_ruin*2', 'hurdles*3', 'stilts', 'peat_cut'],
  },
  stair_mouth: {
    name: 'The Stair Mouth', blurb: 'A round hole with steps in it. Somebody has swept them.', levels: [29, 30], at: by('serpent_stair', 'w', 40), r: 180, heart: 'somebody_has_swept',
    packs: [{ who: ['hooded', 'hooded'], share: 3 }, { who: ['spitter'], share: 2 }, { who: ['hooded', 'spitter'], share: 2 }, { who: ['stair_coil'], share: 1 }], every: 40,
    grounds: ['temple_ruin*2', 'robbers', 'stone_row', 'travellers'],
  },
  terraces: {
    name: 'The Upper Terraces', blurb: 'Rice, once. The lamps up here have been out since the last feast of oil.', levels: [28, 30], at: by('steps', 'nw', 420, { want: 'flat', within: 180 }), r: 185, heart: 'feast_of_oil',
    packs: [{ who: ['lamp_beetle', 'lamp_beetle', 'lamp_beetle'], share: 2 }, { who: ['strangler'], share: 2 }, { who: ['hooded', 'hooded'], share: 2 }, { who: ['old_strangler'], share: 1, levels: [29, 30] }, { who: ['plank_spider', 'plank_spider'], share: 2 }], every: 40,
    grounds: ['fields*4', 'wall_run*2', 'stilts', 'burnt_hamlet'],
  },
  sluices: {
    name: 'The Sluices', blurb: 'Company ground. A river taken to pieces, and every piece put through a sieve.', levels: [29, 30], at: by('fever', 'ne', 430, { want: ['shore', 'flat'], within: 180 }), r: 185, heart: 'river_miscellaneous',
    packs: [{ who: ['season_man'], share: 3 }, { who: ['season_man', 'season_shot'], share: 3 }, { who: ['season_shot'], share: 1 }, { who: ['season_man', 'season_man'], share: 1 }], every: 39,
    grounds: ['hurdles*3', 'diggings*2', 'wood_yard', 'robbers'],
  },
  leaning_house: {
    name: 'The Leaning House', blurb: 'Seven storeys, all of them at an angle. The money is on the spring.', levels: [27, 28], at: by('jadewater_ruin_1'), r: 170, heart: 'money_on_the_spring',
    packs: [{ who: ['stayer'], share: 3 }, { who: ['stilt_crab'], share: 2 }, { who: ['plank_spider', 'plank_spider'], share: 2 }, { who: ['midges', 'midges', 'midges'], share: 1 }], every: 41,
    grounds: ['broch', 'temple_ruin', 'stilts*2', 'burial'],
  },
  falls: {
    name: 'Hest Falls', blurb: 'She comes in here, and drops everything she is carrying.', levels: [30, 31], at: by('jadewater_landmark_2'), r: 175, heart: 'lost_in_the_rain',
    packs: [{ who: ['loose_water'], share: 3 }, { who: ['knuckle_ape', 'ape_thrower'], share: 2, levels: [30, 31] }, { who: ['spitter'], share: 2 }, { who: ['stair_coil'], share: 1 }], every: 42,
    grounds: ['tor*2', 'temple_ruin', 'boats', 'windfall'],
  },
  loud_house: {
    name: 'The Loud House', blurb: 'Where the tenth bell was cast. They are still pleased about it.', levels: [30, 31], at: by('temple_of_rain', 'n', 430, { want: 'flat', within: 160 }), r: 180, heart: 'still_pleased',
    packs: [{ who: ['bell_spear'], share: 3 }, { who: ['bell_spear', 'bell_singer'], share: 3 }, { who: ['bell_singer'], share: 1 }, { who: ['bell_hauler'], share: 1 }], every: 40,
    grounds: ['temple_ruin*2', 'foundry', 'waiting_rows', 'hamlet'],
  },
  temple_yard: {
    name: 'The Temple Yard', blurb: 'One sees the roof. The other eight floors are under it, waiting for the water to go down.', levels: [31, 32], at: by('temple_of_rain'), r: 190, heart: 'ninth_floor',
    packs: [{ who: ['bell_spear', 'bell_singer'], share: 3 }, { who: ['loose_water'], share: 2 }, { who: ['bell_hauler'], share: 1 }, { who: ['court_warden'], share: 1 }, { who: ['bell_spear', 'bell_spear'], share: 2 }], every: 40,
    grounds: ['temple_ruin*4', 'stone_row', 'boats'],
  },
  last_wet_stone: {
    name: 'The Last Wet Stone', blurb: 'It rains up to here. One can stand with one boot on either side.', levels: [30, 32], at: between('fever', 'last_shade', 0.5, { want: ['road', 'flat'], within: 160 }), r: 185, heart: 'one_boot_on_either_side',
    packs: [{ who: ['loose_water'], share: 3 }, { who: ['loose_water', 'loose_water'], share: 2 }, { who: ['stair_coil'], share: 1 }, { who: ['spitter', 'hooded'], share: 2 }], every: 43,
    grounds: ['stone_row*2', 'convoy', 'travellers', 'temple_ruin', 'burnt_hamlet'],
  },
};

/** The way newcomers take. */
export const ENTRY: RegionDraft['entry'] = [{ from: 'hollowdown', to: 'palms' }];

export const WILD: RegionDraft['wild'] = {
  packs: [{ who: ['barker'], share: 3 }, { who: ['plank_spider', 'plank_spider'], share: 3 }, { who: ['midges', 'midges', 'midges'], share: 2 }, { who: ['mirejaw'], share: 2, want: 'shore' }, { who: ['strangler'], share: 2, levels: [28, 31] }, { who: ['hooded'], share: 2, levels: [28, 32] }, { who: ['knuckle_ape'], share: 1, want: 'high', levels: [28, 31] }],
  every: 58,
  landmarks: ['temple_ruin', 'broch', 'temple_ruin', 'beacon', 'broch', 'temple_ruin'],
  grounds: ['stilts*5', 'temple_ruin*6', 'fields*3', 'boats*4', 'hurdles*3', 'withies*3', 'den*3', 'windfall*3', 'burnt_hamlet*3', 'battle*2', 'grove*2', 'toll*2'],
};

export const CAMPS: readonly CampDraft[] = [
  { area: 'gardens', look: [['ruin_house', -3.4, -2.6, 0.4], ['fence', 3.6, 1, 1.4], ['fence', 0, 4.4], ['scarecrow', 3, -3]], n: 5, who: ['plank_spider', 'plank_spider'], things: { ironwood: 1 } },
  { area: 'landing', look: 'wreck', n: 4, who: ['landing_crab'], things: { stray_trunk: 2 }, at: by('landing', { want: 'shore' }) },
  { area: 'stilt_roots', look: 'jetty', n: 3, who: ['leech', 'leech', 'leech'], things: { rain_jar: 1 } },
  { area: 'punctual_shore', look: 'wreck', n: 5, who: ['salvor', 'salvor_gun'], things: { mail_sack: 1, company_bale: 1 }, at: by('punctual_shore', { want: 'shore' }) },
  { area: 'punctual_shore', look: 'tents', n: 2, who: ['salvor', 'salvor'], things: { company_bale: 2 } },
  { area: 'courts', look: [['temple_wall', -4.6, -3, 0.2], ['temple_face', 5, -2.6, -0.8], ['serpent_pillar', 0, -4.6], ['rubble', 3, 3]], n: 5, who: ['court_ward'], things: { dive_line: 1 }, at: by('courts', { want: 'shore' }) },
  { area: 'knuckles', look: 'nest', n: 5, who: ['knuckle_ape', 'ape_thrower'], things: { instrument: 1 } },
  { area: 'drowsing_wood', look: [['log_pile', -2.4, 1, 0.5], ['cocoon', 2, -1.4], ['cocoon', -1, -3], ['cocoon', 3.4, 2]], n: 5, who: ['fever_moth'], things: { bitterbark: 1 } },
  { area: 'gutters', look: [['ruin_wall', -5, 0, 1.57], ['ruin_wall', 5, 0, 1.57], ['rubble', 0, -4]], n: 4, who: ['loose_water'] },
  { area: 'stair_mouth', look: 'ruin', n: 4, who: ['hooded', 'spitter'], things: { supper_basket: 1 } },
  { area: 'terraces', look: [['lamp_post', 0, -2], ['ruin_wall', -4, 1, 0.3], ['crates', 3, 1]], n: 5, who: ['lamp_beetle', 'lamp_beetle', 'lamp_beetle'], things: { dark_lamp: 1 } },
  { area: 'sluices', look: 'dig', n: 4, who: ['season_man', 'season_shot'], things: { sluice_board: 2 } },
  { area: 'sluices', look: 'watch', n: 2, who: ['season_man', 'season_shot'] },
  { area: 'loud_house', look: 'horde', n: 4, who: ['bell_spear', 'bell_singer'], things: { night_bell: 1 } },
  { area: 'temple_yard', look: PLACE_LOOKS.sunken_temple, n: 4, who: ['bell_spear', 'bell_singer'], things: { water_stone: 1 } },
  { area: 'last_wet_stone', look: 'stones', n: 2, who: ['loose_water'] },
  { area: 'leaning_house', look: [['broken_tower', 0, -5], ['rubble', 5, -1], ['log_pile', -5, 0, 1.2], ['log_pile', 5.4, 2.4, 0.3], ['temple_wall', -7.6, -5, 0.3]], n: 1, at: by('leaning_house') },
  { area: 'leaning_house', look: 'ruin', n: 2, who: ['stayer', 'stayer'] },
  { area: 'falls', look: [['altar_stone', 0, 0], ['serpent_pillar', -3.4, -2.2], ['serpent_pillar', 3.4, -2.2]], n: 3, who: ['loose_water'] },
];

export const NAMED: readonly NamedDraft[] = [
  { enemy: 'third_step', level: 27, area: 'landing', look: 'jetty', at: by('landing', { want: 'shore', within: 150 }) },
  { enemy: 'peg', level: 28, area: 'punctual_shore', look: 'tents', guards: ['salvor_gun'], at: by('punctual_shore', 'e', 60, { want: 'flat', within: 120 }) },
  { enemy: 'leech_wife', level: 28, area: 'stilt_roots', look: 'warrens' },
  { enemy: 'hostess', level: 29, area: 'courts', look: [['temple_wall', -5, -4, 0.3], ['temple_wall', 5, -4, -0.3], ['altar_stone', 0, -5], ['candle_cluster', -2, -1], ['candle_cluster', 2, -1], ['candle_cluster', 0, 1.6]], at: by('courts', { want: 'shore', within: 150 }) },
  { enemy: 'out_of_time', level: 30, area: 'knuckles', look: 'stones' },
  { enemy: 'grey_lullaby', level: 30, area: 'drowsing_wood', look: [['cocoon', -3, -2], ['cocoon', 3, -2], ['cocoon', 0, -4], ['cocoon', -4, 2], ['log_pile', 4, 2, 1]] },
  { enemy: 'early_supper', level: 30, area: 'stair_mouth', look: 'nest' },
  { enemy: 'stobbs', level: 31, area: 'sluices', look: 'watch', guards: ['season_shot'] },
  { enemy: 'tenth_of_bells', level: 31, area: 'loud_house', look: 'shrine', guards: ['bell_singer'] },
  { enemy: 'umbrella', level: 29, area: 'drowsing_wood', places: 4 },
  { enemy: 'uncle_barnacle', level: 28, area: 'stilt_roots', places: 4 },
  { enemy: 'first_of_bells', level: 32, area: 'temple_yard', look: [['fallen_bell', 0, -4.4], ['serpent_pillar', -4.4, -4], ['serpent_pillar', 4.4, -4], ['ember_brazier', -2.6, 1], ['ember_brazier', 2.6, 1]], guards: ['bell_hauler'], every: 6 },
  { enemy: 'two_lamps', level: 31, area: 'falls', places: 3 },
];

export const PATROLS: readonly PatrolDraft[] = [
  { who: ['season_man', 'season_shot'], level: 29, from: 'sluices', to: 'last_wet_stone' },
  { who: ['bell_spear', 'bell_singer'], level: 31, from: 'loud_house', to: 'temple_yard' },
  { who: ['bell_spear', 'bell_spear'], level: 30, from: 'gutters', to: 'temple_yard' },
  { who: ['salvor', 'salvor'], level: 27, from: 'punctual_shore', to: 'stilt_roots' },
  { who: ['court_ward'], level: 28, from: 'courts', to: 'stair_mouth' },
];
