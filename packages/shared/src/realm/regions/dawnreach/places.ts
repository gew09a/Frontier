import { between, by } from '../../author.ts';
import type { AreaDraft, CampDraft, HubDraft, NamedDraft, PatrolDraft, RegionDraft } from '../../draft.ts';

/**
 * The lie of Dawnreach. The Orrin comes from the north, the Penny from the east, and they meet under the walls of Dawnhold
 * and go south together as the Wend. South and west is corn and hops; north of the city it is hill and heath and then the edge
 * of the Gloam. One comes in by Long Quern, over the southern bridge.
 * Nothing here wishes for a biome: only for water, roads, height and level ground.
 */
export const HUBS: Readonly<Record<string, HubDraft>> = {
  dawnhold: {
    name: 'Dawnhold', blurb: 'Capital of everything on the map. The bell says the line holds. It says so at noon, every noon.', kind: 'city', at: by('dawnhold'),
    build: ['statue', 'fountain', 'notice_board', 'market*6', 'guildhall*2', 'inn', 'storehouse', 'chapel', 'smithy', 'armory', 'store*2', 'mage_tower', 'keep', 'townhouse*8', 'longhouse*2', 'training_dummy*3', 'archery_butt*2', 'weapon_rack*2', 'storehouse', 'well*3', 'banner*3', 'smithy', 'inn', 'cart*2', 'townhouse*52', 'cottage*18'], wall: 'stone_wall', guards: 10, villagers: 28,
  },
  the_drip: {
    name: 'The Drip', blurb: 'Below the walls, where the city\'s gutters end. Everybody owns a bucket. Nobody owns a deed.', kind: 'village', at: by('dawnhold', 'sw', 235, { want: ['shore', 'flat'], within: 60 }),
    build: ['notice_board', 'well', 'campfire', 'market*3', 'inn', 'store', 'longhouse', 'storehouse', 'cottage*14', 'tent*5', 'dock*2', 'rowboat*3', 'fish_rack*3'], guards: 1, villagers: 10,
  },
  fairlode: {
    name: 'Fairlode', blurb: 'Where the west road stops. It has a garrison one can see from the coach, and only from the coach.', kind: 'town', at: by('dawnreach_town'),
    build: ['well', 'notice_board', 'market*2', 'inn', 'store', 'guildhall', 'smithy', 'chapel', 'storehouse', 'townhouse*3', 'cottage*10', 'barn*2', 'windmill', 'field*4', 'haystack*4', 'scarecrow*3'], wall: 'palisade', guards: 2, villagers: 7,
  },
  long_quern: {
    name: 'Long Quern', blurb: 'Six mills and one street. The noise stopped in autumn, and people still shout.', kind: 'village', at: by('millrace'),
    build: ['well', 'notice_board', 'inn', 'smithy', 'store', 'cottage*8', 'storehouse', 'windmill*3', 'barn*2', 'field*4', 'haystack*3'], wall: 'fence', guards: 2, villagers: 6,
  },
  aldercote: {
    name: 'Aldercote', blurb: 'The last lamps on the north road. They are lit early here, and nobody says why early.', kind: 'village', at: by('aldercote'),
    build: ['notice_board', 'well', 'inn', 'armory', 'chapel', 'lodge', 'cottage*8', 'storehouse', 'barn', 'field*2', 'haystack*2', 'gravestone*5'], wall: 'palisade', guards: 5, villagers: 4,
  },
};

export const AREAS: Readonly<Record<string, AreaDraft>> = {
  // ── West: corn, and what stands in it ──
  muster_fields: {
    name: 'The Muster Fields', blurb: 'Four thousand men in good order. They have not eaten since they were put up.', levels: [19, 20], at: by('fairlode', 'e', 300, { want: 'flat', within: 70 }), r: 190, heart: 'four_thousand_men',
    packs: [{ who: ['straw_recruit', 'straw_recruit'], share: 3 }, { who: ['straw_recruit', 'straw_slinger'], share: 3 }, { who: ['straw_recruit'], share: 2 }, { who: ['straw_corporal'], share: 1, levels: [19, 19] }], every: 37,
    grounds: ['parade*3', 'travellers*2', 'battle', 'fields*2', 'toll'],
  },
  burnt_farms: {
    name: 'The Burnt Farms', blurb: 'Five chimneys and no houses. It was a very orderly fire.', levels: [19, 20], at: by('fairlode', 's', 440, { want: 'flat', within: 90 }), r: 185, heart: 'orderly_fire',
    packs: [{ who: ['forager'], share: 2 }, { who: ['forager', 'forager_bow'], share: 2 }, { who: ['hop_boar'], share: 2 }, { who: ['letter_crow', 'letter_crow'], share: 2 }], every: 40,
    grounds: ['burnt_farm*5', 'fields*2', 'hedge_lane', 'battle'],
  },
  letter_elm: {
    name: 'The Letter Elm', blurb: 'Where one nails a letter if one cannot pay the post. Something reads them.', levels: [19, 20], at: by('fairlode', 'nw', 430, { want: ['high', 'offroad'], within: 90 }), r: 180, heart: 'letters_for_the_ninth',
    packs: [{ who: ['letter_crow', 'letter_crow'], share: 4 }, { who: ['letter_crow'], share: 2 }, { who: ['kennel_hound'], share: 2 }, { who: ['hop_boar'], share: 1 }], every: 40,
    grounds: ['letter_tree', 'hamlet', 'hedge_lane', 'fields*2', 'travellers', 'pinfold'],
  },
  crown_hill: {
    name: 'Crown Hill', blurb: 'Every king was crowned up here, in the rain, by tradition. The last one had a cold.', levels: [20, 21], at: by('dawnreach_landmark_3'), r: 170, heart: 'rain_by_tradition',
    packs: [{ who: ['kennel_hound', 'kennel_hound'], share: 3 }, { who: ['hop_boar'], share: 2 }, { who: ['chase_stag'], share: 2, levels: [21, 21] }], every: 44,
    grounds: ['stone_row*2', 'mason_yard', 'chapel_ruin', 'cairns', 'wall_run'],
  },
  promised_acres: {
    name: 'The Promised Acres', blurb: 'One acre for every man of the Ninth, on his return. All staked, all named, all thistles.', levels: [20, 21], at: by('fairlode', 'n', 540, { want: 'flat', within: 90 }), r: 195, heart: 'one_has_been_dug',
    packs: [{ who: ['straw_settler'], share: 4 }, { who: ['straw_settler', 'straw_settler'], share: 2 }, { who: ['hop_boar'], share: 1, levels: [20, 20] }, { who: ['letter_crow', 'letter_crow'], share: 2 }], every: 41,
    grounds: ['fields*4', 'farm', 'allotments*2', 'lynchets', 'burnt_farm'],
  },
  // ── South: hops, mills, and men who went home ──
  hop_gardens: {
    name: 'The Hop Gardens', blurb: 'Poles and wire, and green rooms between them. Pick what you like, somebody has already.', levels: [20, 21], at: between('long_quern', 'dawnhold', 0.45, { aside: 130, want: 'flat', within: 80 }), r: 200, heart: 'breakfast_is_laid',
    packs: [{ who: ['forager', 'forager_bow'], share: 3 }, { who: ['forager'], share: 3 }, { who: ['hop_boar'], share: 3 }], every: 38,
    grounds: ['hop_garden*4', 'farm', 'rick_yard', 'fields', 'bee_garth'],
  },
  long_leave: {
    name: 'The Long Leave', blurb: 'Forty men and one kettle, in the willows by the river. They get up when a stick breaks.', levels: [20, 21], at: by('dawnreach_camp_2'), r: 145, heart: 'one_kettle',
    packs: [{ who: ['provost_man'], share: 3 }, { who: ['provost_man', 'forager_bow'], share: 2 }, { who: ['meadow_toad'], share: 2, want: 'shore', levels: [20, 20] }], every: 42,
    grounds: ['robbers', 'boats', 'drovers_halt', 'withies', 'burnt_farm'],
  },
  keep_fields: {
    name: 'The Glacis', blurb: 'Cut flat for a clear shot, by the book. The stones along the path are whitewashed weekly.', levels: [21, 23], at: by('deserters_keep'), r: 215, heart: 'every_stone_but_one',
    packs: [{ who: ['ninth_foot', 'ninth_foot'], share: 3 }, { who: ['ninth_foot', 'ninth_bow'], share: 3 }, { who: ['ninth_provost'], share: 1 }], every: 40,
    grounds: ['parade*3', 'battle*2', 'wall_run*2', 'travellers*2', 'fields'],
  },
  // ── Round the city ──
  customs_house: {
    name: 'The Old Customs House', blurb: 'Every barge and cart for the war was weighed here. The scales have rusted at nothing.', levels: [21, 22], at: by('dawnreach_landmark_2', 'w', 140, { want: 'flat', within: 60 }), r: 160, heart: 'one_side_is_down',
    packs: [{ who: ['paper_runner', 'paper_runner'], share: 3 }, { who: ['paper_runner'], share: 2 }, { who: ['press_hand'], share: 2 }], every: 38,
    grounds: ['boats', 'convoy', 'meal_yard', 'robbers', 'breakers'],
  },
  slow_meadows: {
    name: 'The Slow Meadows', blurb: 'Under water since they shut the sluices. The cows were told in writing.', levels: [21, 22], at: by('dawnhold', 'se', 560, { want: ['low', 'flat'], within: 140 }), r: 205, heart: 'told_in_writing',
    packs: [{ who: ['meadow_toad'], share: 3 }, { who: ['meadow_toad', 'meadow_toad'], share: 2 }, { who: ['standing_water'], share: 2 }, { who: ['sluice_jaw'], share: 2 }], every: 41,
    grounds: ['drowned_meadow*3', 'burnt_farm', 'hamlet', 'grange', 'mill'],
  },
  terraces: {
    name: 'The Long Terraces', blurb: 'Where money goes for the air. The hedges are cut to look like swans, and the men like men.', levels: [21, 22], at: by('dawnhold', 'ne', 560, { want: 'flat', within: 90 }), r: 190, heart: 'eight_of_them_box',
    packs: [{ who: ['footman'], share: 3 }, { who: ['footman', 'footman'], share: 2 }, { who: ['kennel_hound', 'kennel_hound'], share: 2 }, { who: ['footman', 'kennel_hound'], share: 2 }], every: 41,
    grounds: ['clipped_garden*3', 'hedge_lane', 'physic_garden', 'fields'],
  },
  bleachfields: {
    name: 'The Bleachfields', blurb: 'Acres of wet cloth, pegged out in rows. Mostly shirts. Nobody has asked for them back.', levels: [21, 22], at: by('dawnhold', 'nw', 400, { want: ['shore', 'flat'], within: 110 }), r: 175, heart: 'the_one_stain',
    packs: [{ who: ['vat_slough'], share: 3 }, { who: ['tenter_spider', 'tenter_spider'], share: 3 }, { who: ['tenter_spider'], share: 1 }, { who: ['paper_runner'], share: 1, levels: [20, 20] }], every: 39,
    grounds: ['bleaching*4', 'mill', 'hamlet', 'ropewalk'],
  },
  cloister: {
    name: 'The Evening Cloister', blurb: 'A ruin by day. Three nights a week there are carriages, and no lamps on them.', levels: [21, 22], at: by('undercroft'), r: 185, heart: 'no_lamps_on_them',
    packs: [{ who: ['lamp_bearer', 'lamp_bearer', 'lamp_bearer'], share: 3 }, { who: ['lamp_bearer', 'lamp_bearer', 'usher'], share: 3 }, { who: ['usher', 'reader'], share: 3 }], every: 41,
    grounds: ['chapel_ruin*2', 'physic_garden', 'clipped_garden', 'burial', 'fields'],
  },
  // ── North ──
  landings: {
    name: 'The Night Landings', blurb: 'No name on the boats, no lamp at the stern, and the very best manners if one asks.', levels: [21, 22], at: by('dawnhold', 'n', 530, { want: ['shore', 'flat'], within: 110 }), r: 165, heart: 'very_best_manners',
    packs: [{ who: ['night_bargee'], share: 3 }, { who: ['night_bargee', 'barge_gunner'], share: 3 }, { who: ['kennel_hound', 'kennel_hound'], share: 1 }], every: 40,
    grounds: ['boats*2', 'wreck_line', 'breakers', 'ropewalk', 'robbers'],
  },
  the_chase: {
    name: 'The Crown Chase', blurb: 'The King\'s own deer. He has not come for four years, and they have begun to take it personally.', levels: [21, 22], at: by('dawnreach_camp_4', 'e', 230), r: 200, heart: 'the_appointment',
    packs: [{ who: ['chase_stag'], share: 3 }, { who: ['kennel_hound', 'kennel_hound', 'kennel_hound'], share: 3 }, { who: ['chase_bear'], share: 1 }, { who: ['kennel_hound', 'kennel_hound'], share: 2 }], every: 43,
    grounds: ['deer_park*3', 'windfall', 'den', 'wood_yard', 'pannage'],
  },
  beacon: {
    name: 'Beacon Hill', blurb: 'To be lit if the line breaks. One can see it from the whole city, or could, before the poplars.', levels: [22, 23], at: by('dawnreach_landmark_4', 's', 190, { want: 'high', within: 90 }), r: 170, heart: 'before_the_poplars',
    packs: [{ who: ['usher', 'reader'], share: 2 }, { who: ['chase_bear'], share: 1 }, { who: ['chase_stag'], share: 2 }, { who: ['usher', 'lamp_bearer', 'lamp_bearer'], share: 2 }], every: 43,
    grounds: ['beacon*2', 'dew_pond', 'sheepfold', 'battle', 'wall_run', 'lynchets'],
  },
  lampwater: {
    name: 'Lampwater', blurb: 'They throw them in when they are done with them. On a still night the lake gives a little light back.', levels: [22, 23], at: by('dawnreach_gate_1', 'ne', 170, { want: ['shore', 'flat'], within: 130 }), r: 190, heart: 'a_little_light_back',
    packs: [{ who: ['put_out'], share: 3 }, { who: ['wick_wraith'], share: 3, want: 'shore' }, { who: ['put_out', 'put_out'], share: 1 }, { who: ['lamp_bearer', 'lamp_bearer', 'usher'], share: 1, levels: [22, 22] }], every: 41,
    grounds: ['lamp_shore*2', 'boats', 'paupers', 'chapel_ruin', 'dead_wood'],
  },
  saint_orrins: {
    name: 'Saint Orrin\'s', blurb: 'A priory hospital. The beds are gone, the patients keep coming, and all of them ask the way south.', levels: [23, 24], at: by('dawnreach_ruin_3'), r: 195, heart: 'the_way_south',
    packs: [{ who: ['footsore', 'footsore'], share: 4 }, { who: ['footsore', 'still_aiming'], share: 3 }, { who: ['dead_captain'], share: 1 }], every: 39,
    grounds: ['field_hospital*2', 'chapel_ruin', 'burial*2', 'physic_garden', 'paupers'],
  },
  last_mile: {
    name: 'The Last Mile', blurb: 'After this the road goes in under the dark. People have been known to stop here and count their fingers.', levels: [23, 24], at: by('dawnreach_ruin_3', 'w', 390, { want: 'flat', within: 80 }), r: 180, heart: 'count_your_fingers',
    packs: [{ who: ['man_in_the_road'], share: 3 }, { who: ['dusk_cat', 'dusk_cat'], share: 3 }, { who: ['footsore', 'footsore'], share: 3 }], every: 42,
    grounds: ['travellers*2', 'burnt_hamlet', 'gallows_row', 'paupers', 'battle', 'dead_wood'],
  },
  // Nobody is sent here. The last forty carts, where they were told to wait.
  last_convoy: {
    name: 'The Last Convoy', blurb: 'Forty carts in a row, brakes on. Somebody has kept the axles greased.', levels: [23, 24], at: by('dawnreach_founding_2', 's', 330, { want: 'flat', within: 110 }), r: 180, heart: 'sign_here',
    packs: [{ who: ['footsore', 'footsore'], share: 3 }, { who: ['still_aiming', 'footsore'], share: 2 }, { who: ['chase_bear'], share: 1, levels: [23, 23] }], every: 43,
    grounds: ['convoy*3', 'battle*2', 'paupers', 'burnt_farm'],
  },
};

/** The way newcomers take. */
export const ENTRY: RegionDraft['entry'] = [{ from: 'hollowdown', to: 'long_quern' }];

export const WILD: RegionDraft['wild'] = {
  packs: [{ who: ['hop_boar'], share: 3 }, { who: ['kennel_hound', 'kennel_hound'], share: 3 }, { who: ['letter_crow'], share: 2 }, { who: ['meadow_toad'], share: 2, want: 'shore' }, { who: ['chase_stag'], share: 2, want: 'high' }],
  every: 58,
  landmarks: ['mill', 'beacon', 'chapel_ruin', 'broch', 'mill', 'beacon', 'broch', 'mill'],
  grounds: ['farm*4', 'burnt_farm*5', 'fields*6', 'rick_yard*2', 'grange*2', 'deer_park*2', 'bee_garth', 'hedge_lane*4', 'hamlet*3', 'burnt_hamlet*3', 'wall_run*3', 'mill*3', 'travellers*3', 'convoy*2', 'battle*4', 'parade*2', 'chapel_ruin', 'burial', 'sheepfold*2', 'toll*2', 'beacon'],
};

export const CAMPS: readonly CampDraft[] = [
  // The first rank stands along the road, where the coach goes by.
  { area: 'muster_fields', look: [['scarecrow', -6, 0], ['scarecrow', -3, 0], ['scarecrow', 0, 0], ['scarecrow', 3, 0], ['scarecrow', 6, 0], ['scarecrow', -6, -3], ['scarecrow', -3, -3], ['scarecrow', 0, -3], ['scarecrow', 3, -3], ['scarecrow', 6, -3], ['banner', 8.5, 1]], n: 5, apart: 48, things: { empty_post: 1 } },
  { area: 'muster_fields', look: 'tents', n: 3, who: ['straw_recruit', 'straw_recruit', 'straw_slinger'], things: { empty_post: 1 } },
  { area: 'burnt_farms', look: 'ruin', n: 5, things: { cellar_trap: 1 }, apart: 62 },
  { area: 'burnt_farms', look: 'cart', n: 2, who: ['forager', 'forager_bow'] },
  { area: 'letter_elm', look: 'nest', n: 3, who: ['letter_crow', 'letter_crow'], things: { nailed_letter: 1 } },
  { area: 'crown_hill', look: [['throne_ruin', 0, -2], ['gravestone', -4, 1, 0.3, 1.6], ['gravestone', 4, 1, -0.3, 1.6], ['banner', 2.8, -3]], n: 1, at: by('crown_hill', { want: 'high' }) },
  { area: 'promised_acres', look: [['field', 0, 0, 0, 1.2], ['fence', -6, 5.6], ['fence', 6, 5.6], ['scarecrow', 2.4, 1], ['signpost', 0, 6.4]], n: 5, apart: 46, who: ['straw_settler'], things: { name_board: 1 } },
  { area: 'hop_gardens', look: [['scaffold', -4, -3], ['scaffold', 0, -3], ['scaffold', 4, -3], ['scaffold', -4, 2], ['scaffold', 4, 2], ['cart', 0.4, 5, 0.4]], n: 4, who: ['forager', 'forager_bow'], things: { flour_sack: 2 }, apart: 50 },
  { area: 'long_leave', look: 'gallows', n: 2, who: ['provost_man', 'provost_man'] },
  { area: 'keep_fields', look: 'watch', n: 4, who: ['ninth_foot', 'ninth_bow', 'ninth_foot'], things: { order_board: 1 }, apart: 60 },
  { area: 'keep_fields', look: 'gallows', n: 2, who: ['ninth_provost'], things: { order_board: 1 } },
  { area: 'customs_house', look: 'ruin', n: 3, who: ['paper_runner', 'press_hand'], things: { duty_ledger: 2 } },
  { area: 'customs_house', look: [['cart', 0, 0, 0.7], ['cart', 4, 2, 1.9], ['loot_pile', -2.6, 1.2], ['crates', 1, -3]], n: 2, who: ['paper_runner', 'paper_runner'], things: { duty_ledger: 1 } },
  { area: 'slow_meadows', look: [['fence', -4, 0, 0.1], ['fence', 4, 0.6, -0.2], ['haystack', 1, -3], ['rowboat', -1, 3.4, 0.8]], n: 3 },
  { area: 'terraces', look: [['hedge', -5, 0], ['hedge', 5, 0], ['hedge', -5, 6], ['hedge', 5, 6], ['townhouse', 0, -5], ['flower_bed', -2.4, 1], ['flower_bed', 2.4, 1], ['lamp_post', 3, 3]], n: 6, apart: 52, who: ['footman'], things: { front_door: 1 } },
  { area: 'bleachfields', look: [['scaffold', -3.6, 0], ['scaffold', 0, 0], ['scaffold', 3.6, 0], ['barrels', -2, 3.4], ['barrels', 2.4, 3.2], ['cart', 0, -4, 1.2]], n: 5, who: ['vat_slough'], things: { rag_bale: 1 }, apart: 46 },
  { area: 'cloister', look: 'ruin', n: 3, who: ['usher', 'reader'], things: { dead_lamp: 2 } },
  { area: 'cloister', look: [['candle_cluster', 0, 0], ['angel_statue', 0, -4], ['iron_fence', -4.4, 0, 1.57], ['iron_fence', 4.4, 0, 1.57], ['candle_cluster', 2, 2]], n: 3, who: ['lamp_bearer', 'lamp_bearer', 'usher'], things: { dead_lamp: 1 } },
  { area: 'landings', look: 'jetty', n: 3, who: ['night_bargee', 'barge_gunner'], things: { boot_crate: 2 }, at: by('landings', { want: 'shore' }) },
  { area: 'landings', look: 'cart', n: 2, who: ['night_bargee', 'night_bargee'], things: { boot_crate: 1 } },
  { area: 'the_chase', look: [['log_pile', 0, 0], ['pelt_rack', 3, 1, 0.4], ['cage', -3, 0.6]], n: 3 },
  { area: 'beacon', look: [['round_tower', 0, -5], ['log_pile', 3.4, 0, 0.4], ['log_pile', -3.6, 0.6, 1.2], ['barricade', 0, 7]], n: 1, at: by('beacon', { want: 'high' }) },
  { area: 'beacon', look: 'fire', n: 2, who: ['usher', 'reader'] },
  { area: 'lampwater', look: [['candle_cluster', 0, 0], ['rowboat', 3, 1, 0.7], ['candle_cluster', -2, 1.6]], n: 3, who: ['put_out'], at: by('lampwater', { want: 'shore' }) },
  { area: 'saint_orrins', look: 'ruin', n: 4, who: ['footsore', 'footsore', 'still_aiming'], things: { name_wall: 2 }, apart: 50 },
  { area: 'saint_orrins', look: 'graves', n: 2, who: ['dead_captain'] },
  { area: 'last_mile', look: 'gallows', n: 1, who: ['man_in_the_road'] },
  { area: 'last_convoy', look: [['cart', 0, 0], ['cart', 0, 5.4], ['cart', 0, 10.8], ['cart', 0, -5.4], ['cart', 0, -10.8], ['crates', 2.6, 2], ['barrels', -2.4, -4]], n: 6, apart: 44 },
  { area: 'last_mile', look: 'cart', n: 3, who: ['footsore', 'footsore'] },
];

export const NAMED: readonly NamedDraft[] = [
  { enemy: 'stook', level: 19, area: 'muster_fields', look: 'watch', guards: ['straw_recruit', 'straw_recruit'] },
  { enemy: 'larder', level: 20, area: 'hop_gardens', look: 'bandits', guards: ['forager'] },
  { enemy: 'postmistress', level: 20, area: 'letter_elm', look: 'nest', at: by('letter_elm', { want: 'high', within: 70 }) },
  { enemy: 'farthing', level: 20, area: 'customs_house', look: 'tents', guards: ['press_hand'] },
  { enemy: 'lockkeeper', level: 21, area: 'slow_meadows', look: [['mine_entrance', 0, -4], ['barricade', 4.6, 0, 0.8], ['log_pile', -4, 1]], at: by('slow_meadows', { want: ['shore', 'flat'], within: 150 }) },
  { enemy: 'vat_nine', level: 21, area: 'bleachfields', look: [['barrels', -4, -2], ['barrels', 4, -2], ['scaffold', 0, -5], ['cart', 5, 3, 0.9]] },
  { enemy: 'perquisite', level: 22, area: 'the_chase', look: 'bare' },
  { enemy: 'vail', level: 22, area: 'cloister', look: 'shrine', guards: ['usher', 'reader'] },
  { enemy: 'marl', level: 22, area: 'keep_fields', look: 'gallows', guards: ['provost_man', 'provost_man'] },
  { enemy: 'gate_man', level: 23, area: 'lampwater', look: [['ruin_wall', -3.4, -2], ['ruin_wall', 3.4, -2], ['candle_cluster', 2, 2], ['candle_cluster', -2.4, 1.6]], at: by('lampwater', { want: ['shore', 'flat'], within: 150 }) },
  { enemy: 'toll', level: 24, area: 'saint_orrins', look: 'barrow', guards: ['footsore', 'footsore'], at: by('saint_orrins', { want: 'flat' }) },
  { enemy: 'sir_barley', level: 21, area: 'promised_acres', places: 4 },
  { enemy: 'threepenny', level: 22, area: 'the_chase', places: 4 },
  { enemy: 'absent_friend', level: 24, area: 'last_mile', places: 3 },
];

export const PATROLS: readonly PatrolDraft[] = [
  { who: ['straw_recruit', 'straw_recruit', 'straw_recruit'], level: 19, from: 'muster_fields', to: 'burnt_farms' },
  { who: ['provost_man', 'provost_man'], level: 20, from: 'long_leave', to: 'hop_gardens' },
  { who: ['ninth_foot', 'ninth_foot', 'ninth_bow'], level: 22, from: 'keep_fields', to: 'hop_gardens' },
  { who: ['usher', 'lamp_bearer', 'lamp_bearer'], level: 21, from: 'cloister', to: 'bleachfields' },
  { who: ['footsore', 'footsore', 'footsore'], level: 23, from: 'last_mile', to: 'saint_orrins' },
];
