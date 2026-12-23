import { between, by } from '../../author.ts';
import type { AreaDraft, CampDraft, HubDraft, NamedDraft, PatrolDraft, RegionDraft } from '../../draft.ts';

/**
 * The lie of the Cinderlands. One comes up from the south, to the farmers of Cinderwell, who have had no ash for
 * eleven years. The road goes on to Slagholm, which has had none either and is glad of it. East is the harbour and
 * the town that was buried. In between, wherever one stands, is Old Mother; the nearer to her, the worse.
 */
export const HUBS: Readonly<Record<string, HubDraft>> = {
  cinderwell: {
    name: "Cinderwell", blurb: "One storey high, and every roof as steep as a hat. They measure their years in fingers.", kind: "village", at: by("cinderwell"),
    build: ["well", "notice_board", "inn", "longhouse", "smithy", "storehouse", "cottage*7", "barn*2", "field*4", "haystack*2"], wall: "fence", guards: 2, villagers: 6,
  },
  slagholm: {
    name: "Slagholm", blurb: "The town with stairs. There is somebody's grandmother in every window, and the light comes through her.", kind: "town", at: by("cinderlands_town"),
    build: ["fountain", "notice_board", "market*3", "guildhall", "inn", "lava_forge", "store", "armory", "chapel", "storehouse", "mage_tower", "townhouse*9", "cottage*3", "longhouse", "round_tower"], wall: "stone_wall", guards: 6, villagers: 10,
  },
  ember_quay: {
    name: "Ember Quay", blurb: "Passages sold to anywhere it does not rain stones. Mind the luggage, not all of it has an owner.", kind: "village", at: by("ember_quay"),
    build: ["campfire", "notice_board", "inn", "store", "storehouse", "townhouse*2", "cottage*5", "watchtower", "dock", "rowboat*2", "fish_rack*2"], guards: 2, villagers: 6,
  },
  nine_brooms: {
    name: "Nine Brooms", blurb: "Forty ladders, nothing to lean them on, and the best view of her there is.", kind: "camp", at: by("cinderlands_camp_4"),
    build: ["campfire", "notice_board", "lodge", "tent*4", "cart", "barrels", "crates"], guards: 2, villagers: 2,
  },
};

export const AREAS: Readonly<Record<string, AreaDraft>> = {
  // ── South: the fields, and who has come to sit in them ──
  long_acres: {
    name: "The Long Acres", blurb: "The best soil on the continent, and none of it younger than eleven years.", levels: [40, 41], at: by("cinderwell", "n", 430), r: 205, every: 39,
    packs: [{ who: ["clinker_beetle", "clinker_beetle", "clinker_beetle"], share: 4 }, { who: ["soot_ram"], share: 2 }, { who: ["cinderwick", "cinderwick"], share: 3 }, { who: ["furrow_worm"], share: 1, levels: [41, 41] }],
  },
  clinker_halt: {
    name: "The Clinker Heaps", blurb: "What a foundry spits out. Some of it is still warm, and some of it has found its feet.", levels: [40, 41], at: by("cinderlands_camp_2"), r: 175, every: 38,
    packs: [{ who: ["cinder_hound", "cinder_hound"], share: 3 }, { who: ["slagjack"], share: 2 }, { who: ["slagjack", "slagjack_slinger"], share: 2 }, { who: ["clinker_beetle", "clinker_beetle", "clinker_beetle"], share: 2 }],
  },
  waiting_ground: {
    name: "The Waiting Ground", blurb: "Two hundred people with a bowl each, looking up. It has been very fine weather.", levels: [41, 42], at: by("cinderlands_camp_3"), r: 150, every: 37,
    packs: [{ who: ["bowl_bearer"], share: 3 }, { who: ["bowl_bearer", "barefoot"], share: 3 }, { who: ["barefoot", "barefoot"], share: 2 }],
  },
  glass_chapel: {
    name: "The Glass Chapel", blurb: "The sisters put their dead in the windows, one to a pane. All of it is broken but the rule.", levels: [41, 42], at: by("cinderlands_ruin_2"), r: 185, every: 40,
    packs: [{ who: ["pane_sister"], share: 3 }, { who: ["glassback"], share: 3 }, { who: ["pane_sister", "glassback"], share: 2 }],
  },
  hot_stones: {
    name: "The Hot Stones", blurb: "People lay down here to sleep, the first winter. It is where one loses one's luggage.", levels: [42, 43], at: by("cinderlands_camp_1"), r: 155, every: 38,
    packs: [{ who: ["slagjack", "slagjack_slinger"], share: 4 }, { who: ["slagjack", "slagjack"], share: 2 }, { who: ["cinder_hound", "cinder_hound"], share: 2 }],
  },
  // ── East: the harbour, and what was a town ──
  pumice_fields: {
    name: "The Pumice Fields", blurb: "Stones that float. The children race them, the crabs live in them, nobody has asked the crabs.", levels: [41, 42], at: by("cinderlands_landmark_3"), r: 195, every: 41,
    packs: [{ who: ["pumice_crab"], share: 3 }, { who: ["ash_kite", "ash_kite"], share: 3 }, { who: ["ash_kite"], share: 1 }],
  },
  buried_bastion: {
    name: "The Buried Bastion", blurb: "Three hundred and twelve, and a garrison. Only the top of the wall shows, and the man on it.", levels: [42, 43], at: by("cinderlands_ruin_3"), r: 160, every: 38,
    packs: [{ who: ["casting"], share: 4 }, { who: ["casting", "casting"], share: 2 }, { who: ["wall_casting"], share: 1, levels: [43, 43] }],
  },
  low_kilns: {
    name: "The Low Kilns", blurb: "Forty little ovens, all lit. Nobody has stoked them since the spring.", levels: [42, 43], at: by("cinderlands_gate_1"), r: 180, every: 38,
    packs: [{ who: ["cinderwick", "cinderwick", "cinderwick"], share: 4 }, { who: ["house_fire"], share: 3 }, { who: ["salamander"], share: 1, levels: [43, 43] }],
  },
  steaming_shore: {
    name: "The Steaming Shore", blurb: "Where the red meets the sea and neither gives way. Supper is done in a minute.", levels: [43, 44], at: by("cinderlands_harbour_1", { want: "shore" }), r: 165, every: 42,
    packs: [{ who: ["pumice_crab", "pumice_crab"], share: 2 }, { who: ["salamander"], share: 3 }, { who: ["vent_ooze"], share: 2 }],
  },
  // ── West: the town and what it lives on ──
  yellow_vents: {
    name: "The Yellow Vents", blurb: "Sulphur, by the sackful. One gets used to the smell, and then one ought to leave.", levels: [42, 43], at: by("cinderlands_landmark_4"), r: 175, every: 38,
    packs: [{ who: ["vent_ooze"], share: 3 }, { who: ["sulphur_moth"], share: 3 }, { who: ["sulphur_moth", "vent_ooze"], share: 2 }],
  },
  black_forge: {
    name: "The Black Forge", blurb: "The first attempt. They tried to hold her with iron, and she drank it.", levels: [42, 43], at: by("cinderlands_ruin_1"), r: 175, every: 39,
    packs: [{ who: ["house_fire"], share: 3 }, { who: ["slag_brute"], share: 2, levels: [43, 43] }, { who: ["cinderwick", "cinderwick"], share: 2 }],
  },
  cold_roosts: {
    name: "The Cold Roosts", blurb: "Drakes, sitting close together. They look at every chimney as if it owed them something.", levels: [43, 44], at: between("slagholm", "glass_chapel", 0.46, { aside: 210 }), r: 185, every: 43,
    packs: [{ who: ["shivering_drakeling", "shivering_drakeling"], share: 3 }, { who: ["shivering_drakeling"], share: 2 }, { who: ["gutter_drake"], share: 2, levels: [44, 44] }],
  },
  looking_glass: {
    name: "The Looking-Glass", blurb: "Forty years ago a flow ran over a beach of sand here. One can see what it ran over.", levels: [43, 44], at: between("glass_chapel", "yellow_vents", 0.6), r: 170, every: 42,
    packs: [{ who: ["glassback", "glassback"], share: 3 }, { who: ["obsidian_walker"], share: 1, levels: [44, 44] }, { who: ["ash_devil"], share: 2, levels: [44, 44] }, { who: ["glassback"], share: 2 }],
  },
  foundry_yard: {
    name: "The Foundry Yard", blurb: "One gate, two bells and a wall. It is very well guarded for a place nobody wants to go into.", levels: [43, 44], at: by("ash_foundry"), r: 200, every: 38,
    packs: [{ who: ["quietman", "quiet_bowman"], share: 4 }, { who: ["quietman", "quietman"], share: 2 }, { who: ["night_stoker"], share: 2, levels: [44, 44] }],
  },
  // ── North: herself ──
  sweepings: {
    name: "The Sweepings", blurb: "Everything that ever came off a roof in Slagholm, tipped in one place for four hundred years.", levels: [44, 45], at: by("cinderlands_ruin_4"), r: 190, every: 41,
    packs: [{ who: ["ash_devil"], share: 4 }, { who: ["ash_devil", "ash_devil"], share: 1 }, { who: ["slag_brute"], share: 2 }],
  },
  red_seam: {
    name: "The Red Seam", blurb: "She has a stitch in her side here, and it has never closed. The salamanders keep the edges.", levels: [44, 45], at: by("cinderlands_landmark_2"), r: 200, every: 40,
    packs: [{ who: ["salamander", "salamander"], share: 4 }, { who: ["hearth_fat"], share: 1 }, { who: ["slag_brute"], share: 2 }, { who: ["salamander"], share: 2 }],
  },
  old_mother: {
    name: "Old Mother", blurb: "Nobody here points at her. They tip their hat, or they look at the ground.", levels: [45, 46], at: by("cinderlands_landmark_1"), r: 205, every: 42,
    packs: [{ who: ["homeless_hearth"], share: 3 }, { who: ["homeless_hearth", "cinderwick", "cinderwick"], share: 2 }, { who: ["obsidian_walker"], share: 1 }, { who: ["gutter_drake"], share: 1 }],
  },
  throat_road: {
    name: "The Throat", blurb: "The sweepers cut a stair here, to go down and listen to her. There is a door on it now.", levels: [45, 46], at: by("old_mothers_throat"), r: 195, every: 40,
    packs: [{ who: ["homeless_hearth"], share: 3 }, { who: ["night_stoker", "quietman"], share: 3 }, { who: ["slag_brute", "homeless_hearth"], share: 2 }, { who: ["obsidian_walker"], share: 1 }],
  },
};

export const WILD: RegionDraft["wild"] = {
  packs: [{ who: ["soot_ram"], share: 3 }, { who: ["cinder_hound", "cinder_hound"], share: 3 }, { who: ["cinder_hound"], share: 2 }, { who: ["cinderwick", "cinderwick"], share: 2 }, { who: ["clinker_beetle", "clinker_beetle", "clinker_beetle"], share: 2 }, { who: ["furrow_worm"], share: 1 }],
  every: 57,
};

/** A dig of the Assessor's: a tent, a rope, and a hole one tries not to look into. */
const DIG = [["tent", -5, -3, 0.8], ["rubble", 2.4, -1.8], ["rubble", 4.6, 1.2], ["scaffold", 0, -5], ["crates", -2.6, 2.6], ["ruin_wall", 6.4, -4.2, 0.4]] as const;
/** The last of a street: chimneys stick out longest. */
const STREET = [["ruin_wall", -4, 0, 0.1], ["ruin_wall", 4, -0.6, -0.2], ["ruin_house", 0, -6, 0.1], ["rubble", -1, 2.6], ["rubble", 5.4, 3]] as const;
const KILN = [["burrow_hut", 0, 0], ["burrow_hut", 5.6, 1.2, 0.6], ["log_pile", -4.2, 1, 1.2], ["ember_brazier", 2.6, 4], ["crates", -3, -3.6]] as const;
const PIPES = [["scaffold", 0, -4], ["ore_cart", 3.6, 0.8, 0.5], ["ember_brazier", -3, 1.4], ["crates", -4.8, -2], ["barricade", 0, 6.4]] as const;
const BOWLS = [["candle_cluster", 0, 0], ["tent", -4.6, -2, 0.9], ["tent", 4.4, -2.6, -0.8], ["candle_cluster", 2, 2.6], ["bone_totem", 0, -5]] as const;

export const CAMPS: readonly CampDraft[] = [
  { area: "long_acres", look: "farm", n: 3, who: ["clinker_beetle", "clinker_beetle", "clinker_beetle"], things: { rye_sheaf: 1 }, apart: 100 },
  { area: "long_acres", look: [["haystack", 0, 0], ["haystack", 3.4, 1.4], ["cart", -3.6, 0.6, 0.4]], n: 4, who: ["cinderwick", "cinderwick"], things: { smoking_rick: 2 }, apart: 60 },
  { area: "clinker_halt", look: "bandits", n: 3, who: ["slagjack", "slagjack_slinger"], things: { old_iron: 2 } },
  { area: "clinker_halt", look: "dig", n: 1, who: ["cinder_hound", "cinder_hound"] },
  { area: "waiting_ground", look: BOWLS, n: 5, who: ["bowl_bearer", "barefoot"], things: { waiting_bowl: 2 }, apart: 48 },
  { area: "glass_chapel", look: "ruin", n: 4, who: ["pane_sister", "pane_sister"], things: { whole_pane: 2 }, apart: 60 },
  { area: "glass_chapel", look: "graves", n: 1 },
  { area: "hot_stones", look: "bandits", n: 4, who: ["slagjack", "slagjack", "slagjack_slinger"], things: { lost_trunk: 2 }, apart: 56 },
  { area: "pumice_fields", look: "wreck", n: 3, who: ["pumice_crab"], at: by("pumice_fields", { want: "shore" }) },
  { area: "pumice_fields", look: "nest", n: 3, who: ["ash_kite", "ash_kite"] },
  { area: "buried_bastion", look: STREET, n: 5, who: ["casting", "casting"], things: { hollow: 2 }, apart: 48 },
  { area: "low_kilns", look: KILN, n: 5, who: ["cinderwick", "cinderwick", "house_fire"], apart: 56 },
  { area: "steaming_shore", look: "wreck", n: 2, who: ["pumice_crab", "pumice_crab"], at: by("steaming_shore", { want: "shore" }) },
  { area: "yellow_vents", look: "dig", n: 3, who: ["vent_ooze", "sulphur_moth"], things: { vent_cap: 1 }, apart: 70 },
  { area: "black_forge", look: "ruin", n: 3, who: ["house_fire", "slag_brute"], things: { iron_ledger: 2 }, apart: 60 },
  { area: "cold_roosts", look: "nest", n: 4, who: ["shivering_drakeling", "shivering_drakeling"], apart: 56 },
  { area: "looking_glass", look: "stones", n: 1, who: ["obsidian_walker"], at: by("looking_glass") },
  { area: "foundry_yard", look: PIPES, n: 4, who: ["quietman", "quietman", "quiet_bowman"], things: { shift_tag_box: 1 }, apart: 56 },
  { area: "foundry_yard", look: "watch", n: 2, who: ["quiet_bowman", "quietman"] },
  { area: "sweepings", look: [["log_pile", 0, 0, 0.4], ["log_pile", 2, 2.2, 1.6], ["cart", -4, 0.6, 1], ["crates", 3.8, -2]], n: 4, who: ["ash_devil"], things: { good_ash: 2 }, apart: 56 },
  { area: "red_seam", look: "nest", n: 5, who: ["salamander", "salamander"], apart: 56 },
  { area: "old_mother", look: STREET, n: 3, who: ["homeless_hearth", "cinderwick", "cinderwick"], apart: 70 },
  { area: "throat_road", look: PIPES, n: 3, who: ["night_stoker", "quietman", "quiet_bowman"], apart: 60 },
];

export const NAMED: readonly NamedDraft[] = [
  { enemy: "old_harrow", level: 42, area: "long_acres", look: [["rubble", -4, 0], ["rubble", 4.4, 1.6], ["rubble", 0.6, -5]] },
  { enemy: "prioress_lucent", level: 42, area: "glass_chapel", look: "shrine", at: by("glass_chapel"), guards: ["pane_sister"] },
  { enemy: "ivo_brim", level: 42, area: "waiting_ground", look: "tents", at: by("waiting_ground"), guards: ["barefoot"] },
  { enemy: "cass_tongs", level: 43, area: "hot_stones", look: "bandits", guards: ["slagjack_slinger"] },
  { enemy: "captain_dray", level: 43, area: "buried_bastion", look: "ruin", at: by("buried_bastion") },
  { enemy: "the_snuffer", level: 43, area: "low_kilns", look: "warrens", guards: ["cinderwick", "cinderwick"] },
  { enemy: "yardmaster_brandle", level: 44, area: "foundry_yard", look: "watch", guards: ["quiet_bowman"] },
  { enemy: "smutch", level: 44, area: "cold_roosts", look: "nest", at: by("cold_roosts") },
  { enemy: "roof_taker", level: 45, area: "sweepings", look: "bare", at: by("sweepings", { want: "high" }) },
  { enemy: "his_warmth", level: 45, area: "red_seam", look: "horde", at: by("red_seam"), guards: ["hearth_fat"] },
  { enemy: "aunt_clinker", level: 41, area: "clinker_halt", places: 4 },
  { enemy: "toasting_fork", level: 43, area: "low_kilns", places: 3 },
  { enemy: "cold_bailiff", level: 44, area: "looking_glass", places: 4 },
];

export const PATROLS: readonly PatrolDraft[] = [
  { who: ["quietman", "quietman", "quiet_bowman"], level: 44, from: "foundry_yard", to: "yellow_vents" },
  { who: ["slagjack", "slagjack"], level: 42, from: "hot_stones", to: "clinker_halt" },
  { who: ["cinderwick", "cinderwick", "cinderwick"], level: 43, from: "low_kilns", to: "foundry_yard" },
  { who: ["gutter_drake"], level: 44, from: "cold_roosts", to: "looking_glass" },
  { who: ["quietman", "night_stoker"], level: 45, from: "throat_road", to: "hot_stones" },
];
