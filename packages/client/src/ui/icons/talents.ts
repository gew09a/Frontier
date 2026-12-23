import { ALL_TREES, type TreeId } from '@frontier/shared';
import { ABILITY_ICONS } from './abilities.ts';
import { at, ground } from './draw.ts';
import { MARKS, MOTIFS } from './motifs.ts';

/** The colour of each tree: base, lit, shaded. Also the ground of its crest and its panel. */
export const TREE_GROUNDS: Readonly<Record<TreeId, readonly [string, string, string]>> = {
  bulwark: ['#47617c', '#6d8ba8', '#2b3f55'], red_harvest: ['#7a1f2b', '#a83a3e', '#4a101c'], stormblood: ['#b0631c', '#d98f35', '#73390f'],
  cinderwright: ['#8e2f17', '#c4521f', '#581810'], starless: ['#3d3a86', '#6563bd', '#232056'], hearthkeeper: ['#a87a24', '#d6a748', '#6e4c14'],
  deadeye: ['#6a5a34', '#93814d', '#433819'], briarfoot: ['#39692f', '#5d9345', '#20421c'], packbond: ['#6f4a34', '#9a6c4d', '#452b1e'],
};
const CRESTS: Readonly<Record<TreeId, string>> = { bulwark: 'shield', red_harvest: 'scythe', stormblood: 'storm', cinderwright: 'flame', starless: 'door_star', hearthkeeper: 'lantern', deadeye: 'target', briarfoot: 'thorns', packbond: 'hound' };
export const TREE_CRESTS: Readonly<Record<string, string>> = Object.fromEntries(ALL_TREES.map((t) => [t.id, MOTIFS[CRESTS[t.id]]!]));

/** Motif, and the mark in the corner if there is one. What teaches an ability wears that ability's own picture. */
const PICTURES: Readonly<Record<string, readonly [motif: string, mark?: string]>> = {
  thick_skin: ['oak', 'up'], shield_arm: ['shield', 'plus'], loud_mouth: ['mouth'], iron_ribs: ['heart', 'up'], heavy_rim: ['shield', 'up'], short_answer: ['shield', 'clock'], settled_feet: ['boot', 'less'], long_memory: ['anger', 'plus'], give_it_back: ['shield', 'again'], rough_edges: ['cog'],
  stubborn: ['skull', 'less'], elbow_room: ['shoulders'], cracked_molars: ['teeth', 'clock'], hard_lesson: ['book', 'up'], what_does_not_break: ['heart', 'plus'], unbowed: ['orb', 'less'], thicker_door: ['door', 'up'], ringing_ears: ['bell'],
  butchers_eye: ['eye', 'crit'], deep_cuts: ['wound', 'up'], follow_through: ['sword', 'plus'], whetstone: ['whetstone'], wet_work: ['drops', 'up'], long_strides: ['boot', 'clock'], the_smell_of_it: ['drop', 'up'], practised_hand: ['hand', 'less'], open_vein: ['drops', 'crit'], no_kindness: ['skull', 'crit'],
  last_breath: ['skull', 'up'], no_hurry: ['hourglass'], red_mist: ['drops', 'again'], waste_nothing: ['scythe', 'clock'], heavy_hand: ['fist', 'crit'], nowhere_to_go: ['chain'], butchers_bill: ['heart', 'again'], bad_blood: ['wound', 'clock'],
  quick_hands: ['hand', 'clock'], broad_shoulders: ['shoulders', 'up'], foul_temper: ['anger', 'plus'], farmhands_arms: ['fist', 'up'], too_angry_to_die: ['heart', 'again'], contagious: ['horn'], in_the_rhythm: ['wheel', 'again'], red_fist: ['fist', 'crit'], weight_behind_it: ['sword', 'up'], crowd_work: ['swords', 'wide'],
  one_more: ['swords', 'plus'], keep_turning: ['wheel', 'clock'], thunder_in_the_arms: ['storm', 'crit'], never_tired: ['lungs', 'plus'], on_to_the_next: ['boot', 'up'], storm_inside: ['storm', 'clock'], ox: ['ox'], every_blow_counts: ['swords', 'up'],
  hot_hands: ['hand', 'clock'], dry_tinder: ['match', 'crit'], thrift: ['coin', 'less'], flint_and_steel: ['match', 'up'], long_burn: ['coal', 'up'], far_throw: ['flame', 'wide'], smouldering: ['embers'], heap_it_on: ['coal', 'plus'], cauterise: ['bandage'], bigger_rock: ['rock', 'wide'], it_spreads: ['embers', 'wide'], kindling: ['match', 'again'],
  white_heat: ['sun', 'crit'], chimney: ['rock', 'clock'], sooty_glass: ['glass', 'up'], backdraft: ['wind', 'again'], burn_bright: ['flame', 'up'], all_of_it_is_fuel: ['skull', 'plus'],
  cold_nerves: ['snow', 'crit'], sharp_ice: ['icicle', 'up'], quick_step: ['wind', 'clock'], studied: ['book', 'up'], to_the_bone: ['bone'], deep_well: ['well', 'plus'], brittle: ['ice_shards', 'up'], slipped_away: ['door_star', 'again'], fault_line: ['orb', 'clock'], cold_snap: ['snow', 'clock'], loose_threads: ['thread', 'again'], thick_glass: ['glass', 'up'],
  shatterpoint: ['shards', 'crit'], borrowed_time: ['hourglass', 'clock'], resonance: ['bell', 'plus'], long_night: ['moon', 'wide'], more_of_them: ['shards', 'plus'], hollow_places: ['door_star', 'up'],
  warm_light: ['sun', 'up'], kindly_fire: ['flame', 'plus'], steady_flame: ['match', 'clock'], calm_breath: ['lungs', 'plus'], bedside_manner: ['cross', 'up'], slow_coals: ['coal', 'up'], singed_fingers: ['hand', 'up'], thrifty_hands: ['coin', 'less'], wool_blanket: ['quilt'], second_helping: ['pan'], thick_walls: ['wall', 'up'],
  small_mercies: ['cross', 'crit'], quiet_house: ['house'], kettles_on: ['cup', 'clock'], keeper: ['lantern', 'up'], open_door: ['door', 'clock'], nothing_wasted: ['coin', 'again'],
  good_eye: ['hawk_eye', 'crit'], dry_string: ['bow', 'up'], long_arm: ['arrow', 'wide'], bodkin_points: ['arrow', 'up'], quick_nock: ['bow', 'clock'], patience: ['hourglass', 'plus'], easy_prey: ['target', 'up'], mark_it_well: ['target', 'clock'], heavy_draw: ['bow', 'crit'], aim_small: ['hawk_eye', 'again'], out_of_reach: ['boot', 'clock'], full_quiver: ['quiver', 'plus'],
  windage: ['wind', 'wide'], through_the_gap: ['wound', 'crit'], one_arrow_one_grave: ['skull', 'again'], cull_the_herd: ['skull', 'up'], slow_heart: ['heart', 'clock'], calm_hands: ['hand', 'up'],
  bad_berries: ['berries', 'up'], nettle_skin: ['leaves', 'less'], close_work: ['knife', 'up'], trapper: ['jaws', 'clock'], light_feet: ['feather'], sickly: ['mushroom', 'up'], slip_away: ['leash', 'clock'], festering: ['berries', 'plus'], barbs: ['jaws', 'up'], wiry: ['heart', 'up'], between_the_ribs: ['knife', 'crit'], bitter_sap: ['leaf', 'plus'],
  rot: ['mushroom', 'again'], spare_bandage: ['bandage', 'up'], ambush: ['knives', 'crit'], both_hands: ['knives', 'up'], overgrown: ['thorns', 'wide'], never_there: ['smoke', 'plus'],
  good_dog: ['hound', 'up'], shared_meals: ['bone', 'plus'], trail_legs: ['boot', 'up'], eager: ['paw', 'clock'], sharp_teeth: ['teeth', 'crit'], one_scent: ['target', 'up'], whistling_arrows: ['arrows', 'up'], in_step: ['paw', 'plus'], old_tricks: ['hound', 'clock'], off_the_leash: ['leash', 'again'], hold_on: ['teeth', 'up'], warm_fur: ['heart', 'plus'],
  ringleader: ['horn', 'up'], long_teeth: ['teeth', 'less'], answering_howl: ['moon', 'clock'], half_wild: ['hound', 'crit'], one_mind: ['paw', 'up'],
};

export const TALENT_ICONS: Readonly<Record<string, string>> = Object.fromEntries(ALL_TREES.flatMap((tree) => tree.talents.map((d) => {
  const gift = d.mods(1).find((m) => m.t === 'grant');
  if (gift?.t === 'grant') return [d.id, ABILITY_ICONS[gift.abil] ?? ''];
  const [motif, mark] = PICTURES[d.id] ?? ['cog'];
  return [d.id, ground(...TREE_GROUNDS[tree.id]) + at('translate(8 6) scale(.78)', MOTIFS[motif]!) + (mark ? MARKS[mark]! : '')];
})));
/** For the test that no two talents of a tree look the same. */
export const pictureOf = (id: string): string | null => PICTURES[id]?.join('+') ?? null;
