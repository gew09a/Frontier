import { cos, sin } from '../../../exact.ts';
import { between, by } from '../../author.ts';
import type { AreaDraft, CampDraft, HubDraft, NamedDraft, PatrolDraft, Piece, RegionDraft } from '../../draft.ts';

/**
 * The lie of the Sallowfen. The road from Hollowdown crosses one bridge and is in Reedwick; from there one lane
 * goes west to Mudhaven and one south-east to the Stilts. The river comes in from the north-east and falls apart into
 * arms. West is peat and mud, the east is where they lay their dead, and between the two middle arms lies what nobody
 * talks about. The nearer to the sea, the older what lies about, and the better it has been looked after.
 */
export const HUBS: Readonly<Record<string, HubDraft>> = {
  reedwick: {
    name: 'Reedwick', blurb: 'Every house is made of other houses. Ask before you admire a door.', kind: 'town', at: by('sallowfen_town'),
    build: ['well', 'notice_board', 'market*2', 'guildhall', 'inn', 'storehouse', 'store', 'smithy', 'armory', 'mage_tower', 'cottage*10', 'townhouse*2', 'watchtower', 'longhouse', 'barn', 'haystack*2', 'dock*2', 'rowboat*3', 'fish_rack*3'], wall: 'palisade', guards: 5, villagers: 8,
  },
  peat_landing: { name: 'Peat Landing', blurb: 'The Dry Land Company, by appointment. The carpet has been moved up a step twice.', kind: 'camp', at: by('sallowfen_camp_2'), build: ['campfire', 'notice_board', 'lodge', 'tent*3', 'crates', 'cart*2', 'log_pile*2', 'signpost'], guards: 2, villagers: 2 },
  mud: { name: 'Mudhaven', blurb: 'They left over a vote, ninety years ago, and they would like to go on about it.', kind: 'village', at: by('mudhaven'), build: ['campfire', 'notice_board', 'inn', 'store', 'longhouse', 'cottage*7', 'storehouse', 'barrels', 'log_pile'], wall: 'fence', guards: 2, villagers: 5 },
  ladders: { name: 'The Stilts', blurb: 'Eleven rungs up. They were nine when the children were small.', kind: 'village', at: by('stilts'), build: ['well', 'notice_board', 'inn', 'store', 'cottage*8', 'lodge', 'storehouse', 'log_pile*2', 'barrels'], guards: 2, villagers: 4 },
  waiting: { name: 'The Waiting', blurb: 'Tents, forty or so. Each has a chair outside it, and the chairs all face the river.', kind: 'camp', at: by('sallowfen_ruin_4'), build: ['campfire', 'notice_board', 'lodge', 'tent*5', 'crates', 'barrels', 'cart', 'signpost'], guards: 2, villagers: 3 },
};

export const AREAS: Readonly<Record<string, AreaDraft>> = {
  drift: {
    name: 'The Drift', blurb: 'The bend where it all comes ashore. By noon there is nothing left but the footprints.', levels: [12, 13], at: by('reedwick', 'e', 310, { want: ['shore', 'low'], within: 60 }), r: 140,
    packs: [{ who: ['elver', 'elver', 'elver'], share: 3, want: 'shore' }, { who: ['bittern'], share: 3 }, { who: ['driftjaw'], share: 2, levels: [13, 13] }, { who: ['hurrier'], share: 2, levels: [13, 13] }], every: 38,
    heart: 'sorted_beach',
    growth: { about: [['willow', 20, 'shore'], ['log', 14, 'shore']] },
    grounds: ['wreck_line', 'boats', 'sorted_goods', 'cockle_rows', 'paupers'],
  },
  longreed: {
    name: 'Longreed', blurb: 'Reed over your head as far as the sea. If you hear a bull in there, it is a bird.', levels: [12, 14], at: by('reedwick', 'w', 380), r: 185,
    packs: [{ who: ['bittern'], share: 3 }, { who: ['bittern', 'bittern'], share: 2 }, { who: ['elver', 'elver', 'elver', 'elver'], share: 2 }, { who: ['kettle_toad'], share: 2, levels: [13, 14] }], every: 42,
    heart: 'bull_ring',
    growth: { about: [['willow', 34, 'low'], ['bogcypress', 8, 'low']] },
    grounds: ['reed_harvest*3', 'withies', 'decoy', 'causeway', 'stilts'],
  },
  lantern_island: {
    name: 'Lantern Island', blurb: 'Moths by the thousand, and under them, in rows, the congregation.', levels: [12, 13], at: by('sallowfen_ruin_2'), r: 160,
    packs: [{ who: ['pew_bogling', 'pew_bogling'], share: 3 }, { who: ['pew_bogling', 'bogling_deacon'], share: 3 }, { who: ['lantern_moth'], share: 2 }], every: 38,
    heart: 'congregation',
    growth: { along: 'bogcypress', about: [['bogcypress', 26], ['willow', 10]] },
    grounds: ['drowned_pews*2', 'posts', 'chapel_ruin', 'burial', 'causeway'],
  },
  cuttings: {
    name: 'The Cuttings', blurb: 'Black steps going down. The deeper they cut, the better the faces have kept.', levels: [13, 14], at: by('peat_landing', 'e', 200), r: 160,
    packs: [{ who: ['peat_man'], share: 4 }, { who: ['peat_man', 'marsh_light'], share: 2, levels: [14, 14] }, { who: ['bittern'], share: 1 }], every: 38,
    heart: 'black_steps',
    growth: { about: [['stump', 26], ['deadtree', 14]] },
    grounds: ['peat_cut*3', 'peat_ricks*3', 'causeway', 'dead_wood'],
  },
  folly: {
    name: 'The Reeve\'s Folly', blurb: 'A lighthouse eleven hundred paces from the sea, with its window on the wrong side.', levels: [14, 15], at: by('sallowfen_ruin_3'), r: 115,
    packs: [{ who: ['marsh_light'], share: 4 }, { who: ['kettle_toad'], share: 2 }, { who: ['bittern'], share: 1 }], every: 36,
    heart: 'wrong_window',
    growth: { about: [['hawthorn', 14, 'high'], ['boulder', 10]] },
    grounds: ['beacon', 'dyke', 'burnt_farm', 'peat_ricks', 'wall_run'],
  },
  bellwater: {
    name: 'The Bellwater', blurb: 'Good eels, bad eels, and at dusk a sound that ought to be in a church.', levels: [13, 14], at: by('sallowfen_camp_1', 'n', 140), r: 155,
    packs: [{ who: ['long_eel'], share: 3 }, { who: ['pew_bogling', 'bogling_deacon'], share: 3 }, { who: ['elver', 'elver', 'elver'], share: 1 }, { who: ['kettle_toad'], share: 2 }], every: 39,
    heart: 'bell_pool',
    growth: { about: [['willow', 30, 'shore'], ['bogcypress', 14, 'low']] },
    grounds: ['eel_weir*2', 'smokehouses', 'burnt_hamlet', 'drowned_pews', 'boats'],
  },
  hurry_bend: {
    name: 'Hurry Bend', blurb: 'What comes to rest belongs to whoever finds it. Nobody ever said you had to wait.', levels: [13, 14], at: by('waystone_59', 'w', 170, { want: ['shore', 'flat'] }), r: 165,
    packs: [{ who: ['hurrier'], share: 3 }, { who: ['hurrier', 'grappler'], share: 3 }, { who: ['grappler'], share: 1 }, { who: ['driftjaw'], share: 1 }], every: 38,
    heart: 'rope_yard',
    growth: { about: [['willow', 22, 'shore'], ['deadtree', 12]] },
    grounds: ['hull_row*2', 'toll', 'robbers', 'tar_yard', 'wreck_line', 'burnt_hamlet'],
  },
  give: {
    name: 'The Give', blurb: 'Two miles of mud that looks like one. Walk as if you owed it money.', levels: [13, 15], at: by('sallowfen_landmark_2'), r: 175,
    packs: [{ who: ['cockle_crab'], share: 4 }, { who: ['slub'], share: 2, levels: [15, 15] }, { who: ['long_eel'], share: 2 }], every: 41,
    heart: 'long_bet',
    growth: { about: [['log', 24, 'low'], ['snag', 10]] },
    grounds: ['cockle_rows*2', 'wreck_line', 'causeway', 'boats', 'dead_wood', 'burnt_hamlet'],
  },
  posts: {
    name: 'The Posts', blurb: 'One for each who is laid to keep, with their face on it. They look well. They look very like.', levels: [14, 15], at: by('sallowfen_ruin_1', 'sw', 230), r: 190,
    packs: [{ who: ['peat_man'], share: 3 }, { who: ['marsh_light'], share: 2 }, { who: ['marsh_light', 'peat_man'], share: 2 }, { who: ['staked_man'], share: 2, levels: [15, 15] }], every: 42,
    heart: 'shell_of_faces',
    growth: { about: [['willow', 12], ['birch', 24]] },
    grounds: ['posts*4', 'burial', 'paupers*2', 'peat_cut', 'causeway'],
  },
  standing_wood: {
    name: 'The Standing Wood', blurb: 'It died upright, in salt, and it has not been told. The roots go for walks.', levels: [14, 16], at: by('stilts', 'e', 290, { want: ['shore', 'low'] }), r: 175,
    packs: [{ who: ['driftjaw'], share: 3 }, { who: ['driftjaw', 'driftjaw'], share: 1 }, { who: ['oak_root'], share: 3, levels: [15, 16] }, { who: ['lantern_moth'], share: 2 }], every: 43,
    heart: 'salt_nave',
    growth: { along: 'snag', about: [['snag', 60], ['saltpillar', 16]] },
    grounds: ['dead_wood*5', 'den*2', 'salt_pans', 'stilts'],
  },
  // Up where the river comes in. No tale leads there; one goes because it is on the map.
  oak: {
    name: 'The Drowned Oak', blurb: 'It came down whole, roots and all, stood up in the river, and stopped it for an afternoon.', levels: [14, 16], at: by('sallowfen_landmark_3'), r: 170,
    packs: [{ who: ['driftjaw'], share: 3 }, { who: ['lantern_moth', 'lantern_moth'], share: 2 }, { who: ['bittern'], share: 2 }, { who: ['oak_root'], share: 3, levels: [15, 16] }], every: 43,
    heart: 'one_afternoon',
    growth: { about: [['oak', 16], ['snag', 22, 'low'], ['log', 14, 'shore']] },
    grounds: ['dead_wood*2', 'decoy', 'eel_weir', 'den', 'dyke'],
  },
  stringtown: {
    name: 'Stringtown', blurb: 'Two streets, a square and a fountain, all of it in string. It is a beach.', levels: [14, 16], at: by('mudhaven_harbour', 'n', 200, { want: ['flat', 'open'], within: 90 }), r: 160,
    packs: [{ who: ['leveller'], share: 3, levels: [15, 16] }, { who: ['leveller', 'sapper'], share: 3, levels: [15, 16] }, { who: ['cockle_crab'], share: 2, want: 'shore' }], every: 39,
    heart: 'string_town',
    growth: { about: [['willow', 8]] },
    grounds: ['salt_pans*2', 'dyke', 'cockle_rows', 'boats', 'tar_yard'],
  },
  old_reedwick: {
    name: 'Old Reedwick', blurb: 'The first one. They left it a room at a time, going upstairs.', levels: [15, 17], at: by('sallowfen_camp_3'), r: 160,
    packs: [{ who: ['settled', 'settled'], share: 3 }, { who: ['settled', 'late_passenger'], share: 3 }, { who: ['late_passenger'], share: 1, levels: [16, 17] }, { who: ['cockle_crab'], share: 1 }], every: 40,
    heart: 'upstairs',
    growth: { about: [['willow', 20, 'shore'], ['snag', 20, 'low']] },
    grounds: ['patched_houses*3', 'stilts*2', 'ditch_gardens', 'paupers'],
  },
  keeping: {
    name: 'The Keeping', blurb: 'Shelves in the open, dusted. Forty chairs, a font, nine clocks, and everything has a label.', levels: [15, 17], at: by('hagmother_mound'), r: 205,
    packs: [{ who: ['fen_hag'], share: 3 }, { who: ['hurdle_man'], share: 3 }, { who: ['hurdle_man', 'fen_hag'], share: 2, levels: [16, 17] }, { who: ['settled'], share: 2 }], every: 42,
    heart: 'shelves',
    growth: { along: 'willow', about: [['bogcypress', 30, 'low'], ['willow', 16]] },
    grounds: ['sorted_goods*3', 'posts', 'stilts', 'withies*2', 'burial', 'ditch_gardens'],
  },
  millpool: {
    name: 'The Millpool', blurb: 'The wheel is forty feet down. If you stand quite still you can feel it in your teeth.', levels: [15, 17], at: by('sunken_mill'), r: 185,
    packs: [{ who: ['settled'], share: 2 }, { who: ['grist_man'], share: 3, levels: [16, 17] }, { who: ['settled', 'grist_man'], share: 2, levels: [16, 17] }, { who: ['slub'], share: 2 }], every: 41,
    heart: 'above_the_wheel',
    growth: { along: 'poplar', about: [['willow', 20, 'shore'], ['poplar', 12]] },
    grounds: ['mill*2', 'patched_houses', 'reed_harvest', 'burnt_farm', 'smokehouses', 'dyke'],
  },
  the_bar: {
    name: 'The Bar', blurb: 'A river ends here, and there is a beach, and on the beach there is nothing at all.', levels: [16, 17], at: by('sallowfen_landmark_1', 'nw', 200), r: 185,
    packs: [{ who: ['driftjaw'], share: 3 }, { who: ['late_passenger', 'settled'], share: 3 }, { who: ['settled', 'settled'], share: 1 }, { who: ['cockle_crab', 'cockle_crab'], share: 2, want: 'shore' }], every: 41,
    heart: 'ninety_stones',
    grounds: ['wreck_line*2', 'hull_row', 'boats', 'sorted_goods', 'dead_wood'],
  },
  hundred_mouths: {
    name: 'The Stopped Mouths', blurb: 'A hundred of them, and ninety-nine are full of hurdles. The water stands there and leans.', levels: [16, 18], at: by('sallowfen_founding_2', 'ne', 270), r: 195,
    packs: [{ who: ['hurdle_man', 'hurdle_man'], share: 3 }, { who: ['fen_hag', 'hurdle_man'], share: 3 }, { who: ['standing_water'], share: 3, levels: [17, 18] }, { who: ['elder_hand'], share: 1, levels: [17, 18] }], every: 41,
    heart: 'nineteen_hurdles',
    growth: { about: [['snag', 26, 'low'], ['mangrove', 18, 'shore']] },
    grounds: ['hurdles*4', 'dyke*2', 'eel_weir', 'withies', 'dead_wood'],
  },
  swallow: {
    name: 'The Swallow', blurb: 'It boils, and it is cold. The river has found somewhere to go, and it is down.', levels: [17, 18], at: by('sallowfen_gate_1', 'n', 150), r: 170,
    packs: [{ who: ['standing_water'], share: 3 }, { who: ['oak_root'], share: 2 }, { who: ['slub', 'slub'], share: 2 }], every: 41,
    heart: 'way_down',
    growth: { about: [['snag', 30, 'low'], ['deadtree', 16]] },
    grounds: ['dead_wood*3', 'hurdles*2', 'salt_pans', 'den'],
  },
};

/** The way newcomers take. */
export const ENTRY: RegionDraft['entry'] = [{ from: 'hollowdown', to: 'reedwick' }];
/** Two places people are sent to that no road of the land leads to. */
export const TRACKS: RegionDraft['lanes'] = [{ from: 'peat_landing', to: 'mud' }, { from: 'waiting', to: 'road' }];

export const WILD: RegionDraft['wild'] = {
  packs: [{ who: ['bittern'], share: 3 }, { who: ['elver', 'elver', 'elver'], share: 2, want: 'shore' }, { who: ['long_eel'], share: 2, want: 'low' }, { who: ['kettle_toad'], share: 2 }, { who: ['driftjaw'], share: 2, want: 'shore' }, { who: ['marsh_light'], share: 1 }],
  every: 64,
  landmarks: ['beacon', 'chapel_ruin', 'mill', 'beacon', 'broch', 'beacon'],
  grounds: ['stilts*3', 'burnt_hamlet*3', 'hurdles*2', 'withies*3', 'reed_harvest*3', 'ditch_gardens*2', 'causeway*3', 'dead_wood*4', 'peat_ricks*3', 'posts', 'wreck_line*2', 'boats*2', 'dyke*2', 'battle*2', 'toll*2', 'burnt_farm*2'],
};

const chairs = (n: number, d: number): Piece[] => Array.from({ length: n }, (_, i): Piece => { const a = (i / n) * Math.PI * 2; return ['crates', sin(a) * d, cos(a) * d, a, 0.5]; });
const doors: readonly Piece[] = Array.from({ length: 6 }, (_, i): Piece => ['ruin_wall', -10 + i * 4, i % 2, 0.05 * i, 0.5]);
export const CAMPS: readonly CampDraft[] = [
  { area: 'drift', look: 'wreck', n: 4, things: { driftwood: 2 }, at: by('drift', { want: 'shore' }) },
  { area: 'drift', look: 'jetty', n: 2, who: ['hurrier', 'hurrier'], levels: [13, 13] },
  // Somebody has set out what came down in a ring, and sat in it. Nobody tells.
  { area: 'drift', look: [...chairs(9, 5), ['campfire', 0, 0]] },
  { area: 'longreed', look: [['log_pile', 0, 0], ['log_pile', 2.8, 0.6, 0.3], ['haystack', -3, -1], ['haystack', -1, -3.4]], n: 4, things: { reed_bundle: 2 } },
  { area: 'longreed', look: 'shrine' },
  { area: 'lantern_island', look: [['lamp_post', 0, -5], ['log_pile', -3, 0], ['log_pile', 0, 0], ['log_pile', 3, 0], ['log_pile', -3, 2.6], ['log_pile', 0, 2.6], ['log_pile', 3, 2.6]], n: 5, who: ['pew_bogling', 'pew_bogling', 'bogling_deacon'], things: { empty_place: 1 } },
  { area: 'lantern_island', look: [['lamp_post', 0, 0], ['lamp_post', 4, 1], ['lamp_post', -3, 3], ['ember_brazier', 0, 3]], n: 2, who: ['lantern_moth', 'lantern_moth'] },
  { area: 'cuttings', look: [['log_pile', -5, -4, 0.4], ['log_pile', 5, -4, 0.2], ['ore_cart', 3, 1, 0.6], ['scaffold', -4, 2, 0.9], ['cart', 6, 3, 1.2]], n: 5, who: ['peat_man'], things: { peat_face: 2 } },
  { area: 'folly', look: [['broken_tower', 0, -5], ['rubble', 5, -1], ['rubble', -5, 1], ['ruin_wall', 6, 4, 0.8]], who: ['marsh_light', 'marsh_light'], levels: [14, 14], at: by('sallowfen_ruin_3') },
  { area: 'folly', look: 'ruin', n: 3, things: { folly_page: 2 } },
  { area: 'bellwater', look: 'jetty', n: 3, who: ['long_eel', 'long_eel'], at: by('bellwater', { want: 'shore' }) },
  { area: 'bellwater', look: [['log_pile', -3, 0], ['log_pile', 0, 0], ['log_pile', 3, 0], ['barrels', 0, -3.4]], n: 3, who: ['pew_bogling', 'bogling_beadle'], levels: [14, 14] },
  { area: 'hurry_bend', look: 'bandits', n: 4, who: ['hurrier', 'hurrier', 'grappler'], things: { hurry_chest: 1 } },
  { area: 'hurry_bend', look: [['scaffold', 0, 0], ['barrels', 2.4, 1], ['rowboat', -3, 1.6, 0.8]], n: 4, who: ['grappler'], things: { grapple: 2 }, at: by('hurry_bend', { want: 'shore' }) },
  { area: 'give', look: 'wreck', n: 4, who: ['cockle_crab', 'cockle_crab'] },
  { area: 'give', look: [['signpost', 0, 0, 0.3], ['barrels', 1.6, 0.6]], n: 3 },
  { area: 'posts', look: 'graves', n: 5, who: ['peat_man', 'marsh_light'], things: { face_post: 2 } },
  { area: 'posts', look: [['barricade', -2, 0, 0.1], ['barricade', 2, 0, -0.1], ['barricade', 0, 2.4, 0.1], ['bone_pile', 0, 1]], n: 4, who: ['staked_man'], levels: [15, 15] },
  { area: 'standing_wood', look: 'nest', n: 4, who: ['driftjaw', 'driftjaw'], apart: 60 },
  { area: 'standing_wood', look: [['log_pile', 0, 0, 0.3], ['log_pile', 3, 1, 1.2], ['bone_pile', -2, 2]], n: 3, who: ['oak_root'], levels: [15, 16], apart: 70 },
  { area: 'oak', look: 'gallows' },
  { area: 'oak', look: 'nest', n: 3, who: ['driftjaw', 'driftjaw'] },
  { area: 'posts', look: [['chapel', 0, -7, 0.1], ['angel_statue', -6, 1], ['gravestone', 5, 2, 0.3], ['gravestone', 6.6, 4, -0.3], ['scaffold', 5, -5, 1.4]], at: by('sallowfen_ruin_1') },
  { area: 'stringtown', look: [['fountain', 0, 0], ['signpost', 4, 4], ['signpost', -4, 4], ['signpost', 4, -4], ['signpost', -4, -4], ['scaffold', 7, 0, 1.4], ['log_pile', -7, 1, 0.2]], who: ['leveller', 'leveller', 'sapper'], levels: [16, 16], at: by('stringtown', { want: 'flat' }) },
  { area: 'stringtown', look: 'watch', n: 3, who: ['leveller', 'leveller', 'sapper'], levels: [15, 16], things: { line_stake: 2 } },
  { area: 'old_reedwick', look: 'ruin', n: 6, who: ['settled', 'settled'], things: { sunk_shelf: 1 } },
  { area: 'old_reedwick', look: [['ruin_house', -5, 0, 0.3], ['ruin_house', 5, -1, -0.3], ['well', 0, 3], ['ruin_wall', 0, -6]], n: 2, who: ['late_passenger', 'settled'], things: { sunk_shelf: 1 } },
  { area: 'keeping', look: [['barrels', -4, 0], ['barrels', -2, 0], ['crates', 0, 0], ['crates', 2, 0], ['cart', 5, 0, 1.5], ['lamp_post', 0, -3]], n: 5, who: ['fen_hag', 'hurdle_man'], things: { wicker_coop: 1 } },
  // Nine places laid, and a jug. Nobody has ever sat down at it.
  { area: 'keeping', look: [['market', 0, 0], ['market', 3.7, 0], ...chairs(9, 5.4), ['lamp_post', 0, 7]] },
  { area: 'millpool', look: [['windmill', 0, -5, 0, 0.8], ['crates', 4, 1], ['ore_cart', -4, 1, 0.7]], n: 3, who: ['grist_man', 'grist_man'], levels: [16, 17], things: { silt_sack: 1 }, apart: 70 },
  { area: 'millpool', look: 'wreck', n: 3, who: ['settled', 'settled'] },
  { area: 'the_bar', look: 'wreck', n: 3, who: ['late_passenger', 'settled', 'settled'] },
  { area: 'hundred_mouths', look: [['barricade', -4, 0, 0.1], ['barricade', 0, 0], ['barricade', 4, 0, -0.1], ['log_pile', 0, -3], ['lamp_post', 5.6, 2]], n: 7, who: ['hurdle_man', 'fen_hag'], things: { hurdle_rope: 1 }, at: by('hundred_mouths', { want: 'low' }) },
  { area: 'hundred_mouths', look: doors },
  { area: 'swallow', look: [['bone_pile', 0, 0], ['cart', 4, 2, 0.4], ['barrels', -3, 2]], n: 3, who: ['standing_water', 'standing_water'], levels: [17, 18] },
];

export const NAMED: readonly NamedDraft[] = [
  { enemy: 'pike_hurry', level: 14, area: 'hurry_bend', look: 'watch', guards: ['hurrier'], at: by('hurry_bend') },
  { enemy: 'item_forty', level: 14, area: 'drift', look: [['log_pile', -3, 0], ['log_pile', -3, 2.4], ['log_pile', 2, -3, 0.4]], at: by('drift', { want: 'shore', within: 150 }) },
  { enemy: 'old_compline', level: 14, area: 'bellwater', look: [['log_pile', -5, 4], ['log_pile', 0, 5.4], ['log_pile', 5, 4], ['crates', 3, -3], ['barrels', -3, -3]], at: by('bellwater', { want: 'low' }) },
  { enemy: 'first_nay', level: 15, area: 'posts', look: 'stones', at: by('posts') },
  { enemy: 'goody_lack', level: 16, area: 'keeping', look: [['cage', -4, -2], ['cage', 4, -2], ['cage', 0, -5], ['campfire', 0, 1], ['burrow_hut', -6, 3, 0.8]], guards: ['hurdle_man'] },
  { enemy: 'captain_flatt', level: 16, area: 'stringtown', look: 'tents', guards: ['sapper'] },
  { enemy: 'reeve_tobias', level: 17, area: 'old_reedwick', look: [['ruin_house', -5, -4, 0.5], ['guildhall', 7, -7, -0.6], ['lamp_post', 0, 3]], at: by('old_reedwick') },
  { enemy: 'nineteenth_hurdle', level: 17, area: 'hundred_mouths', look: [['barricade', -5, 0, 0.1, 1.4], ['barricade', 5, 0, -0.1, 1.4], ['log_pile', 0, -4]], at: by('hundred_mouths') },
  { enemy: 'undertow', level: 18, area: 'swallow', at: by('swallow', { want: 'low' }) },
  { enemy: 'lost_property', level: 15, area: 'give', places: 4 },
  { enemy: 'whitejaw', level: 16, area: 'oak', places: 4 },
  { enemy: 'good_intent', level: 17, area: 'the_bar', places: 3 },
];

export const PATROLS: readonly PatrolDraft[] = [
  { who: ['hurrier', 'grappler'], level: 13, from: 'hurry_bend', to: 'folly' },
  { who: ['pew_bogling', 'pew_bogling', 'bogling_deacon'], level: 13, from: 'lantern_island', to: 'bellwater' },
  { who: ['leveller', 'leveller'], level: 15, from: 'stringtown', to: 'give' },
  { who: ['settled', 'settled', 'late_passenger'], level: 16, from: 'old_reedwick', to: 'folly' },
  { who: ['fen_hag', 'hurdle_man'], level: 17, from: 'keeping', to: 'the_bar' },
];
