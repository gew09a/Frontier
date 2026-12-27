import { by } from '../../author.ts';
import type { AreaDraft, CampDraft, HubDraft, NamedDraft, PatrolDraft, RegionDraft } from '../../draft.ts';

/**
 * The lie of the Amberveldt. One comes over the pass in the west and sees all of it. Haysend in the middle by its lake, with the
 * oldest grass round it; Drywell and its cattle south-east, Windrest and its horses up in the north where the grass gets
 * thin and cold. In the east the ground has begun to crack.
 */
export const HUBS: Readonly<Record<string, HubDraft>> = {
  haysend: {
    name: 'Haysend', blurb: 'No smoking, no frying, no thunder if it can be helped. Admire the doors.', kind: 'town', at: by('amberveldt_town'),
    build: ['well', 'notice_board', 'market*3', 'guildhall', 'inn', 'store', 'armory', 'storehouse', 'mage_tower', 'longhouse*2', 'townhouse*6', 'cottage*12', 'barn*5', 'haystack*12', 'field*3', 'windmill'], wall: 'fence', guards: 4, villagers: 9,
  },
  drywell: {
    name: 'Drywell', blurb: 'One well, and a queue for it older than the houses. Good morning is "who\'s last".', kind: 'village', at: by('drywell'),
    build: ['well', 'notice_board', 'market', 'inn', 'smithy', 'store', 'longhouse', 'storehouse', 'cottage*8', 'horse_line*2', 'yurt*3', 'barn', 'haystack*2'], wall: 'fence', guards: 2, villagers: 8,
  },
  windrest: {
    name: 'Windrest', blurb: 'Forty tents and four hundred horses. The horses have the better side of the hill.', kind: 'village', at: by('windrest'),
    build: ['campfire', 'notice_board', 'spirit_poles*3', 'yurt*11', 'rider_tent*4', 'wagon_house*3', 'horse_line*3', 'storehouse', 'inn', 'smithy'], guards: 3, villagers: 7,
  },
  slow_camp: {
    name: 'The Slow Camp', blurb: 'Two hundred graves and eleven people, on forty wheels. It does three miles on a good day.', kind: 'camp', at: by('amberveldt_camp_1', { want: 'flat', within: 60 }),
    build: ['campfire', 'notice_board', 'wagon_house*4', 'yurt*2', 'rider_tent', 'horse_line', 'spirit_poles*2'], guards: 1, villagers: 2,
  },
  ninth_wind: {
    name: 'The Ninth Wind', blurb: 'Where the Saighe are standing today. There is nothing here to knock on.', kind: 'camp', roving: true, at: by('haysend', 'nw', 730, { want: 'flat', within: 80 }),
    build: ['campfire', 'spirit_poles*4', 'rider_tent*3', 'horse_line'], guards: 0, villagers: 0,
  },
};

export const AREAS: Readonly<Record<string, AreaDraft>> = {
  // ── Round Haysend ──
  the_lie: {
    name: 'The Lie', blurb: 'Thirty summers of grass, one lying on the other. It gives when one walks. It is quite dry underneath.', levels: [24, 25], at: by('haysend', 'w', 400, { want: 'flat', within: 70 }), r: 195, heart: 'thirty_summers',
    packs: [{ who: ['stray_spark', 'stray_spark', 'stray_spark'], share: 4 }, { who: ['rick_beetle'], share: 3 }, { who: ['laugher', 'laugher'], share: 2 }], every: 38,
    grounds: ['yurts*2', 'fields*2', 'burnt_farm', 'den', 'hedge_lane'],
  },
  the_ricks: {
    name: 'The Ricks', blurb: 'Haysend\'s bank. It is thatched, it is counted, and it has a man with a bucket.', levels: [24, 25], at: by('haysend', 'se', 390, { want: 'flat', within: 70 }), r: 200, heart: 'the_bank',
    packs: [{ who: ['saighe_rider'], share: 3 }, { who: ['saighe_rider', 'saighe_archer'], share: 3 }, { who: ['rick_beetle'], share: 2 }, { who: ['hay_thief', 'hay_thief'], share: 3 }], every: 38,
    grounds: ['fields*5', 'farm*2', 'hedge_lane', 'mill', 'burnt_hamlet'],
  },
  cold_forge: {
    name: 'The Cold Forge', blurb: 'A smithy up to its knees in a lake. The hammer goes at night, and every stroke hisses.', levels: [24, 25], at: by('haysend', 'n', 330, { want: ['shore', 'flat'], within: 110 }), r: 165, heart: 'every_stroke_hisses',
    packs: [{ who: ['lake_crane'], share: 3 }, { who: ['lake_crane', 'lake_crane'], share: 2 }, { who: ['rick_beetle'], share: 2 }, { who: ['stray_spark', 'stray_spark', 'stray_spark'], share: 1 }], every: 40,
    grounds: ['boats', 'wreck_line', 'diggings', 'burnt_hamlet', 'hurdles'],
  },
  kettles: {
    name: 'The Kettles', blurb: 'Round holes, straight down. Each of them was there in the morning.', levels: [25, 26], at: by('amberveldt_ruin_4', { want: 'flat', within: 70 }), r: 190, heart: 'there_this_morning',
    packs: [{ who: ['laugher', 'laugher'], share: 3 }, { who: ['laugher', 'laugher', 'laugher'], share: 2 }, { who: ['veldt_runner'], share: 2 }, { who: ['rick_beetle'], share: 2, levels: [25, 25] }], every: 41,
    grounds: ['tor*2', 'den*2', 'stone_row', 'yurts'],
  },
  // ── West ──
  grass_sea: {
    name: 'The Grass Sea', blurb: 'Over one\'s head, and it has a swell. The Saighe can see over it. They have mentioned that.', levels: [25, 26], at: by('amberveldt_landmark_3', 'nw', 310, { want: 'flat', within: 80 }), r: 205, heart: 'a_swell',
    packs: [{ who: ['veldt_runner'], share: 3 }, { who: ['veldt_runner', 'veldt_runner'], share: 2 }, { who: ['quillmane'], share: 2, levels: [26, 26] }, { who: ['laugher', 'laugher'], share: 2 }], every: 42,
    grounds: ['yurts*3', 'den*2', 'convoy', 'stone_row'],
  },
  lying_lion: {
    name: 'The Lying Lion', blurb: 'A hill with its chin on its paws. It has been asleep for as long as anybody has been careful.', levels: [26, 27], at: by('amberveldt_landmark_2', { want: 'flat', within: 90 }), r: 190, heart: 'between_the_paws',
    packs: [{ who: ['quillmane'], share: 4 }, { who: ['quillmane', 'quillmane'], share: 1 }, { who: ['dust_devil'], share: 2 }, { who: ['veldt_runner'], share: 2 }], every: 43,
    grounds: ['tor*3', 'cairns', 'den', 'yurts', 'beacon'],
  },
  last_turn: {
    name: 'Last Year\'s Turn', blurb: 'Black, with green coming through it, so green that it looks like a mistake.', levels: [26, 27], at: by('amberveldt_founding_2', 'e', 340, { want: 'flat', within: 80 }), r: 195, heart: 'so_green',
    packs: [{ who: ['brand_kite', 'brand_kite'], share: 4 }, { who: ['brand_kite'], share: 2 }, { who: ['grass_fire'], share: 3 }, { who: ['stray_spark', 'stray_spark', 'stray_spark'], share: 2 }], every: 41,
    grounds: ['burnt_farm*3', 'charcoal', 'battle', 'den'],
  },
  red_fence: {
    name: 'The Red Fence', blurb: 'Thorn and clay, in rings. Inside are nine families\' cattle, who are described as staying.', levels: [27, 28], at: by('red_kraal'), r: 200, heart: 'described_as_staying',
    packs: [{ who: ['saddle_guard', 'saddle_guard'], share: 3 }, { who: ['saddle_guard', 'saddle_archer'], share: 3 }, { who: ['saddle_captain'], share: 1 }], every: 40,
    grounds: ['sheepfold*5', 'yurts*2', 'clan_camp'],
  },
  thorn_ride: {
    name: 'The Thorn Ride', blurb: 'Where Ogan\'s captains exercise the horses. The horses would rather they walked.', levels: [27, 28], at: by('amberveldt_landmark_4', { want: 'flat', within: 90 }), r: 185, heart: 'the_way_down',
    packs: [{ who: ['saddle_guard', 'saddle_archer'], share: 3 }, { who: ['quillmane'], share: 2 }, { who: ['dust_devil'], share: 2 }], every: 43,
    grounds: ['parade*2', 'yurts*2', 'sheepfold*2', 'war_camp'],
  },
  // ── South-east: cattle, salt, and waiting ──
  long_wait: {
    name: 'The Long Wait', blurb: 'A line of stones, two miles of it, and each one is somebody.', levels: [25, 26], at: by('drywell', 'w', 370, { want: 'flat', within: 70 }), r: 190, heart: 'who_is_last',
    packs: [{ who: ['pusher', 'pusher'], share: 3 }, { who: ['pusher', 'pusher_sling'], share: 3 }, { who: ['laugher', 'laugher'], share: 2 }, { who: ['veldt_runner'], share: 1 }], every: 40,
    grounds: ['stone_row*4', 'cairns', 'posts', 'travellers'],
  },
  salt_licks: {
    name: 'The Licks', blurb: 'Cattle have been licking these stones into shapes for a thousand years. There are critics.', levels: [26, 27], at: by('amberveldt_camp_2'), r: 185, heart: 'there_are_critics',
    packs: [{ who: ['lick_scorpion'], share: 4 }, { who: ['lick_scorpion', 'lick_scorpion'], share: 2 }, { who: ['dust_devil'], share: 2 }], every: 41,
    grounds: ['tor*3', 'sheepfold*2', 'cairns', 'yurts'],
  },
  // ── East ──
  laughing_road: {
    name: 'The Laughing Road', blurb: 'They follow the wagon, forty paces behind, very well behaved. It is the waiting they find funny.', levels: [26, 27], at: by('slow_camp', 'nw', 370, { want: 'flat', within: 80 }), r: 190, heart: 'forty_paces',
    packs: [{ who: ['laugher', 'laugher', 'laugher'], share: 4 }, { who: ['laugher_dam', 'laugher'], share: 1 }, { who: ['brand_kite', 'brand_kite'], share: 2 }], every: 41,
    grounds: ['convoy*2', 'travellers', 'den*2', 'burnt_hamlet', 'paupers'],
  },
  clay_ground: {
    name: 'The Standing Ground', blurb: 'Horns out of the soil, in rows, all pointing one way. They ring if one taps them.', levels: [28, 29], at: by('buried_herd'), r: 200, heart: 'they_ring',
    packs: [{ who: ['clay_ram', 'clay_ram'], share: 3 }, { who: ['clay_drover', 'clay_ram'], share: 3 }, { who: ['clay_bull'], share: 1 }], every: 41,
    grounds: ['posts*4', 'bone_field*2', 'yurts', 'stone_row'],
  },
  east_break: {
    name: 'The Loose Edge', blurb: 'The veldt stops here. It stopped a little further on last year.', levels: [28, 29], at: by('amberveldt_ruin_3', { want: 'flat', within: 80 }), r: 180, heart: 'this_years_fence',
    packs: [{ who: ['loose_ground'], share: 3 }, { who: ['edge_light'], share: 3 }, { who: ['loose_ground', 'edge_light'], share: 1 }], every: 43,
    grounds: ['tor*2', 'burnt_farm', 'beacon', 'wall_run', 'yurts'],
  },
  // ── North: horses, wind, cold ──
  whistling_field: {
    name: 'The Whistling Field', blurb: 'Poles with holes in them, so that the wind knows where it is. One is out of tune.', levels: [26, 27], at: by('amberveldt_founding_3', 'w', 200, { want: 'flat', within: 80 }), r: 190, heart: 'the_one_that_is_out',
    packs: [{ who: ['dust_devil'], share: 4 }, { who: ['veldt_runner', 'veldt_runner'], share: 2 }, { who: ['brand_kite', 'brand_kite'], share: 2 }], every: 43,
    grounds: ['posts*3', 'stone_row', 'yurts', 'cairns'],
  },
  the_straight: {
    name: 'The Straight', blurb: 'Four miles without a bend. Everybody in Windrest has won here, by their own account.', levels: [27, 28], at: by('windrest', 'se', 420, { want: 'flat', within: 90 }), r: 200, heart: 'everybody_has_won',
    packs: [{ who: ['veldt_runner', 'veldt_runner'], share: 4 }, { who: ['quillmane'], share: 2 }, { who: ['cold_wolf', 'cold_wolf'], share: 2, levels: [28, 28] }], every: 43,
    grounds: ['parade', 'yurts*2', 'sheepfold*2', 'travellers', 'convoy'],
  },
  feather_steps: {
    name: 'The Feather Steps', blurb: 'Ledge over ledge, white with droppings. What falls off them has generally been a horse.', levels: [28, 29], at: by('windrest', 'nw', 450, { want: 'flat', within: 110 }), r: 185, heart: 'generally_a_horse',
    packs: [{ who: ['gale_roc'], share: 2 }, { who: ['brand_kite', 'brand_kite', 'brand_kite'], share: 2 }, { who: ['cold_wolf', 'cold_wolf'], share: 3 }], every: 44,
    grounds: ['tor*4', 'bone_field*2', 'den'],
  },
  cold_grass: {
    name: 'The Cold Grass', blurb: 'It snaps underfoot. Things live here that used to be led, and have got used to not being.', levels: [29, 30], at: by('amberveldt_ruin_2', 'n', 60, { want: 'flat', within: 90 }), r: 200, heart: 'used_to_be_led',
    packs: [{ who: ['cold_wolf', 'cold_wolf'], share: 4 }, { who: ['cold_wolf', 'cold_wolf', 'cold_wolf'], share: 2 }, { who: ['unled_mammoth'], share: 2 }], every: 44,
    grounds: ['den*2', 'bone_field', 'convoy', 'yurts', 'paupers', 'burnt_hamlet'],
  },
  far_end: {
    name: 'The Far End', blurb: 'Where the fire comes from, when nobody has sent for it. The snow is grey here.', levels: [29, 30], at: by('amberveldt_ruin_1', 'n', 400, { want: 'flat', within: 110 }), r: 195, heart: 'nobody_sent_for_it',
    packs: [{ who: ['front_runner'], share: 3 }, { who: ['front_runner', 'grass_fire'], share: 3 }, { who: ['grass_fire'], share: 2 }], every: 43,
    grounds: ['war_camp', 'battle*2', 'charcoal*2', 'burnt_hamlet', 'bone_field'],
  },
};

/** The way newcomers take. */
export const ENTRY: RegionDraft['entry'] = [{ from: 'highmarch', to: 'ninth_wind' }];

export const WILD: RegionDraft['wild'] = {
  packs: [{ who: ['veldt_runner'], share: 3 }, { who: ['laugher', 'laugher'], share: 3 }, { who: ['rick_beetle'], share: 2 }, { who: ['quillmane'], share: 1 }, { who: ['lake_crane'], share: 2, want: 'shore' }],
  every: 60,
  landmarks: ['beacon', 'mill', 'broch', 'beacon', 'broch', 'beacon', 'mill', 'broch'],
  grounds: ['yurts*7', 'sheepfold*4', 'convoy*3', 'travellers*2', 'burnt_farm*4', 'fields*3', 'stone_row*3', 'cairns*3', 'tor*4', 'battle*3', 'bone_field*3', 'posts*2', 'toll*2'],
};

export const CAMPS: readonly CampDraft[] = [
  { area: 'the_lie', look: [['haystack', 0, 0], ['haystack', 2.6, 1], ['haystack', -2, 2], ['cart', 4.4, -2, 0.7]], n: 4 },
  { area: 'the_ricks', look: [['haystack', -3, 0], ['haystack', 0, 0], ['haystack', 3, 0], ['haystack', -1.5, 2.8], ['haystack', 1.5, 2.8], ['barrels', 5, 2]], n: 6, apart: 48 },
  { area: 'the_ricks', look: 'tents', n: 3, who: ['hay_thief', 'hay_thief'], things: { hay_bundle: 3 } },
  { area: 'the_ricks', look: [['spirit_poles', 0, 0], ['campfire', 2.6, 1]], n: 3, who: ['saighe_rider', 'saighe_archer', 'saighe_rider'] },
  { area: 'cold_forge', look: 'jetty', n: 2, at: by('cold_forge', { want: 'shore' }) },
  { area: 'kettles', look: [['cart', 0, 0, 1.1], ['log_pile', 3, 1.4, 0.6], ['rubble', -3, 0.4]], n: 3, things: { grave_box: 1 } },
  { area: 'grass_sea', look: 'stones', n: 1 },
  { area: 'lying_lion', look: 'nest', n: 3, who: ['quillmane'] },
  { area: 'last_turn', look: 'ruin', n: 2, who: ['grass_fire'] },
  { area: 'red_fence', look: [['spike_wall', -6, 0, 1.57], ['spike_wall', 6, 0, 1.57], ['spike_wall', 0, -6], ['haystack', -2, -2], ['haystack', 2.4, -3], ['banner', 3.6, 4]], n: 6, apart: 50, who: ['saddle_guard', 'saddle_archer'], things: { herd_gate: 1 } },
  { area: 'thorn_ride', look: 'horde', n: 2, who: ['saddle_guard', 'saddle_archer', 'saddle_guard'] },
  { area: 'long_wait', look: 'bandits', n: 3, who: ['pusher', 'pusher', 'pusher_sling'] },
  { area: 'salt_licks', look: [['rubble', 0, 0], ['rubble', 3, 1.6], ['rubble', -2.4, 2.6], ['bone_pile', 1, -3]], n: 4, who: ['lick_scorpion'], things: { salt_block: 1 } },
  { area: 'laughing_road', look: 'nest', n: 3, who: ['laugher', 'laugher', 'laugher'] },
  { area: 'clay_ground', look: 'barrow', n: 2, who: ['clay_drover', 'clay_drover'] },
  { area: 'east_break', look: 'ruin', n: 2, who: ['loose_ground'] },
  { area: 'whistling_field', look: [['spirit_poles', -4, 0], ['spirit_poles', 0, 0], ['spirit_poles', 4, 0], ['spirit_poles', -2, 4], ['spirit_poles', 2, 4]], n: 4, apart: 50, things: { wind_pole: 1 } },
  { area: 'the_straight', look: [['banner', -4, 0], ['banner', 4, 0], ['horse_line', 0, -5]], n: 2 },
  { area: 'feather_steps', look: 'nest', n: 5, who: ['gale_roc'], things: { foal_bell: 1 }, apart: 48 },
  { area: 'cold_grass', look: [['wagon_house', 0, 0, 0.5], ['crates', 3.4, 1], ['bone_pile', -3, 2]], n: 4, things: { lost_tack: 1 } },
  { area: 'far_end', look: 'ruin', n: 2, who: ['front_runner'] },
];

export const NAMED: readonly NamedDraft[] = [
  { enemy: 'got_away', level: 25, area: 'the_lie', look: [['haystack', -4, -2], ['haystack', 4, -2], ['rubble', 0, -4]] },
  { enemy: 'shove', level: 26, area: 'long_wait', look: 'bandits', guards: ['pusher', 'pusher'] },
  { enemy: 'merry', level: 27, area: 'laughing_road', look: 'nest', guards: ['laugher', 'laugher'] },
  { enemy: 'saltcellar', level: 27, area: 'salt_licks', look: 'stones' },
  { enemy: 'the_reason', level: 27, area: 'lying_lion', look: 'nest' },
  { enemy: 'girth', level: 28, area: 'thorn_ride', look: 'horde', guards: ['saddle_guard', 'saddle_archer'] },
  { enemy: 'favourite', level: 28, area: 'the_straight', look: [['banner', -5, 0], ['banner', 5, 0]] },
  { enemy: 'eldest', level: 29, area: 'feather_steps', look: 'nest', at: by('feather_steps', { want: 'flat', within: 150 }) },
  { enemy: 'nobody_on', level: 30, area: 'cold_grass', look: 'bare' },
  { enemy: 'the_front', level: 30, area: 'far_end', look: [['rubble', -5, 0], ['rubble', 5, 0], ['rubble', 0, -5]] },
  { enemy: 'tuesday', level: 26, area: 'kettles', places: 4 },
  { enemy: 'somebodys_hat', level: 26, area: 'whistling_field', places: 3 },
  { enemy: 'unpaid_cow', level: 29, area: 'clay_ground', places: 3 },
];

export const PATROLS: readonly PatrolDraft[] = [
  { who: ['saighe_rider', 'saighe_archer'], level: 25, from: 'the_ricks', to: 'the_lie' },
  { who: ['laugher', 'laugher', 'laugher'], level: 26, from: 'laughing_road', to: 'kettles' },
  { who: ['saddle_guard', 'saddle_guard', 'saddle_archer'], level: 27, from: 'red_fence', to: 'thorn_ride' },
  { who: ['cold_wolf', 'cold_wolf'], level: 28, from: 'the_straight', to: 'cold_grass' },
];
