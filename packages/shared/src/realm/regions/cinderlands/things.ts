import { by } from "../../author.ts";
import type { GoodDraft, SpoilsDraft, ThingDraft, VendorDraft } from "../../draft.ts";

export const THINGS: Readonly<Record<string, ThingDraft>> = {
  // ── The fields ──
  depth_stick: { name: "Depth Stick", verb: "Read the depth", doing: "Wiping it clean", look: "tally_post", area: "long_acres", n: 10, apart: 40 },
  rye_sheaf: { name: "Black Rye", verb: "Cut the ears", doing: "Cutting", look: "seed_sack", area: "long_acres", n: 8, want: "open", apart: 24 },
  smoking_rick: { name: "Smoking Rick", verb: "Beat it out", doing: "Beating it out", look: "powder_keg", area: "long_acres", ms: 2200 },
  field_well: { name: "Field Well", verb: "Draw some and feel it", doing: "Letting down the bucket", look: "supply_crate", area: "long_acres", n: 7, apart: 44, ms: 2400 },
  bait_spot: { name: "Open Furrow", verb: "Lay down a squash", doing: "Laying it gently", look: "wolf_snare", area: "long_acres", n: 5, apart: 40 },
  old_iron: { name: "Old Iron", verb: "Knock the slag off", doing: "Knocking it loose", look: "supply_crate", area: "clinker_halt", n: 4 },
  waiting_bowl: { name: "Bowl", verb: "Look into the bowl", doing: "Looking", look: "seed_sack", area: "waiting_ground" },
  whole_pane: { name: "Whole Pane", verb: "Lift it out", doing: "Easing the lead", look: "stolen_crate", area: "glass_chapel", n: 2, ms: 2600 },
  lost_trunk: { name: "Somebody's Trunk", verb: "Carry it off", doing: "Finding the handle", look: "storehouse_chest", area: "hot_stones", ms: 2000 },
  // ── The east ──
  pumice_boat: { name: "Runaway Racer", verb: "Fish it out", doing: "Reaching for it", look: "lost_hen", area: "pumice_fields", n: 9, want: "shore", apart: 22 },
  hollow: { name: "Hollow in the Ash", verb: "Pour the plaster", doing: "Pouring slowly", look: "restless_grave", area: "buried_bastion", ms: 3000 },
  dig_pump: { name: "The Assessor's Pump", verb: "Work the pump", doing: "Pumping", look: "supply_crate", area: "buried_bastion", n: 1, at: by("buried_bastion", "w", 60), back: 90 },
  kiln_door: { name: "Kiln Door", verb: "Shut it", doing: "Pushing it to", look: "supply_crate", area: "low_kilns", n: 9, apart: 26 },
  steam_pot: { name: "Pot on a Rope", verb: "Haul it up", doing: "Hauling", look: "fishing_net", area: "steaming_shore", n: 8, want: "shore", apart: 20 },
  // ── The west ──
  sulphur_bloom: { name: "Sulphur Bloom", verb: "Scrape it off", doing: "Scraping", look: "moonpetal", area: "yellow_vents", n: 11, apart: 20 },
  vent_cap: { name: "Capped Vent", verb: "Lay a hand on it", doing: "Counting to ten", look: "powder_keg", area: "yellow_vents", n: 4, apart: 40, ms: 2600 },
  clear_sand: { name: "Clear Sand", verb: "Sieve a handful", doing: "Sieving", look: "seed_sack", area: "black_forge", n: 9, apart: 24 },
  iron_ledger: { name: "Scorched Ledger", verb: "Take the readable page", doing: "Turning black pages", look: "stolen_crate", area: "black_forge", n: 1 },
  fall_bell: { name: "The Fall Bell", verb: "Ring it", doing: "Putting your back into it", look: "tally_post", area: "black_forge", n: 1, at: by("black_forge", "s", 90, { want: "high" }), back: 120 },
  shift_box: { name: "Tally Box", verb: "Take the tags", doing: "Emptying the box", look: "storehouse_chest", area: "foundry_yard", n: 5, apart: 40 },
  shift_whistle: { name: "The Shift Whistle", verb: "Sound knocking-off time", doing: "Hanging on the chain", look: "tally_post", area: "foundry_yard", n: 1, back: 120 },
  roof_prop: { name: "Bare Rafter", verb: "Set a prop", doing: "Knocking in the wedge", look: "supply_crate", area: "slagholm", n: 9, at: by("slagholm", { within: 58 }), apart: 13, ms: 2200 },
  // ── The north, and the way down ──
  good_ash: { name: "Good Old Ash", verb: "Fill the sack", doing: "Shovelling", look: "seed_sack", area: "sweepings", n: 4, ms: 2200 },
  cast_skin: { name: "Cast Skin", verb: "Peel it off the rock", doing: "Peeling", look: "wolf_snare", area: "red_seam", n: 9, apart: 26 },
  stair_name: { name: "Name on the Stair", verb: "Read it", doing: "Brushing out the letters", look: "tally_post", area: "throat_road", n: 9, apart: 24, ms: 2200 },
};

export const GOODS: Readonly<Record<string, GoodDraft>> = {
  black_crust: { name: "Black Rye Crust", kind: "food", desc: "Restores 65% of your health over 10 sec. Only out of combat.", price: 170, worth: 34, minLevel: 38, effect: { t: "eat", share: 0.65 } },
  acre_squash: { name: "Squash and Dripping", kind: "food", desc: "Restores 80% of your health over 10 sec. Only out of combat.", price: 280, worth: 56, minLevel: 38, effect: { t: "eat", share: 0.8 } },
  black_shell: { name: "Glazed Shell", kind: "junk", desc: "It has eaten coal all its life, and this is what came of it.", worth: 118 },
  soot_horn: { name: "Sooty Horn", kind: "junk", desc: "Wipe it, and it is a sooty horn.", worth: 128 },
  hound_tag: { name: "Hound's Tag", kind: "junk", desc: "Good boy, it says. On the back is an address, under forty feet of ash.", worth: 134 },
  worm_ring: { name: "Ring of Worm", kind: "junk", desc: "One of many. Coopers buy them for barrels.", worth: 176 },
  live_ember: { name: "Ember in a Tin", kind: "junk", desc: "It has been trying to get out. Knock before opening.", worth: 150 },
  slag_pearl: { name: "Slag Pearl", kind: "junk", desc: "Slagholm brides wear three. Two would be mean.", worth: 158 },
  forked_tooth: { name: "Forked Tooth", kind: "junk", desc: "For picking up coals, and for asking after more.", worth: 152 },
  green_splinter: { name: "Green Splinter", kind: "junk", desc: "Hold it to the light. No, best not.", worth: 148 },
  yellow_crust: { name: "Yellow Crust", kind: "junk", desc: "Good for matches, vines and sheep. Bad for company.", worth: 146 },
  roof_tile: { name: "Roof Tile, Flying", kind: "junk", desc: "It has come a long way from its house.", worth: 160 },
  kite_quill: { name: "Grey Quill", kind: "junk", desc: "Writes by itself, a little. Mostly grudges.", worth: 138 },
  stone_claw: { name: "Claw that Floats", kind: "junk", desc: "The only honest thing to be said for it.", worth: 140 },
  grey_scale: { name: "Grey Scale", kind: "junk", desc: "It should be warm. That is the whole trouble.", worth: 166 },
  watch_button: { name: "Button of the Watch", kind: "junk", desc: "Polished on the last morning. One can tell.", worth: 150 },
  left_shoe: { name: "Good Left Shoe", kind: "junk", desc: "The right one is in another trunk, on another ship.", worth: 132 },
  barley_token: { name: "Glass Token", kind: "junk", desc: "Good for one sack of barley in Slagholm. Nobody here has been to Slagholm.", worth: 142 },
  quiet_badge: { name: "Finger-to-the-Lips Badge", kind: "junk", desc: "The badge of the Quiet. It says please on the older ones.", worth: 156 },
  stoker_bead: { name: "Stoker's Bead", kind: "junk", desc: "They sweat these.", worth: 162 },
};
export const SPOILS: Readonly<Record<string, SpoilsDraft>> = {
  beetle: { coins: "none", goods: [["black_shell", 0.35]] }, ram: { coins: "none", goods: [["soot_horn", 0.6]] }, hound: { coins: "none", goods: [["hound_tag", 0.45], ["fang", 0.3]] }, worm: { coins: "none", goods: [["worm_ring", 0.9]] },
  embers: { coins: "none", goods: [["live_ember", 0.55]] }, slag: { coins: "none", goods: [["slag_pearl", 0.5]] }, salamander: { coins: "none", goods: [["forked_tooth", 0.55]] }, glass: { coins: "none", goods: [["green_splinter", 0.55]] },
  sulphur: { coins: "none", goods: [["yellow_crust", 0.6]] }, sweepings: { coins: "some", goods: [["roof_tile", 0.5], ["trinket", 0.06]] }, kite: { coins: "none", goods: [["kite_quill", 0.6]] }, crab: { coins: "none", goods: [["stone_claw", 0.6]] },
  drake: { coins: "none", goods: [["grey_scale", 0.7]] }, bastion: { coins: "some", goods: [["watch_button", 0.45], ["coinage", 0.2]] },
  slagjack: { coins: "more", goods: [["left_shoe", 0.35], ["trinket", 0.12], ["potion", 0.05]] }, expectant: { coins: "some", goods: [["barley_token", 0.4], ["black_crust", 0.08]] },
  quietman: { coins: "more", goods: [["quiet_badge", 0.45], ["dice", 0.12], ["potion", 0.06]] }, stoker: { coins: "some", goods: [["stoker_bead", 0.6]] },
};

const BODY = ["head", "shoulders", "chest", "wrists", "hands", "waist", "legs", "feet"] as const;
export const VENDORS: Readonly<Record<string, VendorDraft>> = {
  spurr: { title: "Spurr, Hoes and Otherwise", goods: ["potion", "bark"], racks: [{ slots: ["weapon", "offhand"], ilvl: 40, rarity: "common" }, { slots: ["chest", "legs", "feet"], ilvl: 40, rarity: "common" }, { slots: ["weapon"], ilvl: 41, rarity: "uncommon" }] },
  upturned_bowl: { title: "The Upturned Bowl", goods: ["black_crust", "acre_squash", "potion"] },
  second_storey: { title: "The Second Storey", goods: ["bread", "black_crust", "acre_squash"] },
  holm: { title: "Holm's Forge", goods: [], racks: [{ slots: ["weapon", "offhand"], ilvl: 43, rarity: "common" }, { slots: ["weapon", "offhand"], ilvl: 43, rarity: "uncommon" }, { slots: ["weapon"], ilvl: 45, rarity: "uncommon" }] },
  marchbank: { title: "Marchbank, Fireproofed", goods: [], racks: [{ slots: BODY, ilvl: 43, rarity: "common" }, { slots: ["chest", "legs", "head", "shoulders"], ilvl: 43, rarity: "uncommon" }, { slots: ["hands", "feet", "waist", "wrists"], ilvl: 45, rarity: "uncommon" }] },
  dace: { title: "Dace, Sundries by Weight", goods: ["bread", "potion", "swift", "bark", "might"], racks: [{ slots: ["back", "neck"], ilvl: 42, rarity: "uncommon" }] },
  beads: { title: "Amity Bede, Beads", goods: [], racks: [{ slots: ["ring", "trinket", "neck"], ilvl: 43, rarity: "uncommon" }, { slots: ["ring", "trinket"], ilvl: 45, rarity: "rare" }] },
  last_bed: { title: "The Last Cheap Bed", goods: ["trout", "black_crust", "acre_squash", "potion"] },
  unclaimed: { title: "Unclaimed Luggage", goods: ["potion", "swift", "might"], racks: [{ slots: ["back", "feet", "hands"], ilvl: 42, rarity: "uncommon" }, { slots: ["chest", "legs"], ilvl: 44, rarity: "uncommon" }] },
  ladders: { title: "Brooms, Ladders, Rope", goods: ["black_crust", "potion", "bark", "swift"], racks: [{ slots: ["feet", "hands", "back"], ilvl: 45, rarity: "uncommon" }, { slots: ["weapon"], ilvl: 46, rarity: "uncommon" }] },
};
