import type { EnemyAbilityDef } from '../data/types.ts';
import type { EnemyDef, EnemyId } from '../data/enemies.ts';
import type { AbilityDraft, EnemyDraft } from '../realm/draft.ts';
import { enemyFrom } from '../realm/archetypes.ts';
import type { HoldId, HoldKind } from './types.ts';
import { HOST_ABILITY_DRAFTS, asAbility, cone, drop, line, rain, ring, round } from './hostAbilities.ts';

/**
 * Who stands in the Host's holds, from level 6 to 50. They wear fired clay over their faces and ash grey over
 * everything else, with a white hand on it that is always the same hand. Most of them were somebody's neighbours.
 * Numbers follow from the same rules as everywhere (realm/archetypes.ts); a spawn says its own level.
 */
export type HostId = `host:${string}`;
const ASH = '#8f8c86', CLAY = '#b0623c', SOOT = '#3c3836';

// ── The ranks ───────────────────────────────────────────────────────────────────
const RANKS: Readonly<Record<string, EnemyDraft>> = {
  levy: { name: 'Ash Levy', kind: 'fighter', level: 6, body: 'host_levy', abilities: ['h_shield_shove'], carries: 'raider' },
  pike: { name: 'Handprint Pike', kind: 'fighter', level: 6, body: 'host_pike', abilities: ['h_pike'], carries: 'raider' },
  potter_boy: { name: 'Fire-Pot Boy', kind: 'archer', level: 6, body: 'host_firepot', abilities: ['h_fire_pot'], carries: 'raider' },
  crossbow: { name: 'Host Crossbow', kind: 'archer', level: 8, body: 'poacher', tint: [ASH, 0.55], abilities: ['h_quarrel'], hide: 'mail', carries: 'raider' },
  hound: { name: 'Ash Hound', kind: 'swift', level: 6, body: 'snow_wolf', scale: 0.92, tint: ['#77716a', 0.7], abilities: ['e_hamstring'], carries: 'wolf' },
  stoker: { name: 'Stoker', kind: 'caster', level: 10, body: 'cultist', tint: [ASH, 0.6], abilities: ['h_ember'], school: 'fire', carries: 'raider' },
  spark: { name: 'Raked Spark', kind: 'swarm', level: 8, body: 'cinderling', scale: 0.7, abilities: [], school: 'fire', carries: 'none' },
  ganger: { name: 'Ganger', kind: 'brute', rank: 'elite', level: 6, body: 'host_ganger', abilities: ['h_whip', 'h_brand'], hide: 'mail', carries: 'raider' },
  sapper: { name: 'Sapper', kind: 'fighter', level: 12, body: 'fusetosser', scale: 1.15, tint: [ASH, 0.5], abilities: ['e_keg_rain'], carries: 'raider' },
  veteran: { name: 'Twice-Fired', kind: 'fighter', level: 18, body: 'host_levy', scale: 1.08, tint: [SOOT, 0.35], abilities: ['e_sweeping_blade', 'h_shield_shove'], hide: 'mail', carries: 'raider' },
  fired: { name: 'Fired Man', kind: 'brute', rank: 'elite', level: 16, body: 'stone_golem', scale: 0.62, tint: [CLAY, 0.75], abilities: ['e_ground_slam', 'e_heavy_blow'], hide: 'stone', carries: 'none', loot: 'elite' },
  fired_small: { name: 'Seconds', title: 'Cracked in the Firing', kind: 'fighter', level: 16, body: 'stone_golem', scale: 0.45, tint: [CLAY, 0.75], abilities: ['e_heavy_blow'], hide: 'stone', carries: 'none' },
  ogre: { name: 'Drafted Ogre', kind: 'brute', rank: 'elite', level: 14, body: 'ogre', scale: 0.95, tint: [ASH, 0.55], abilities: ['e_ground_slam', 'e_hurl_rock'], carries: 'raider' },
  glazier: { name: 'Glaze-Hand', kind: 'caster', level: 22, body: 'umbral_cultist', tint: ['#d8d2c4', 0.6], abilities: ['h_ember', 'h_wet_clay'], school: 'fire', carries: 'raider' },
  drake: { name: 'Bellows Drake', kind: 'brute', rank: 'elite', level: 30, body: 'drake', scale: 0.8, tint: [ASH, 0.5], abilities: ['e_fire_breath', 'e_trample'], school: 'fire', hide: 'leather', fierce: 0.72, carries: 'none', loot: 'elite' },
  slagger: { name: 'Slag-Walker', kind: 'brute', rank: 'elite', level: 36, body: 'magma_brute', scale: 0.8, abilities: ['h_slag_pour', 'e_ground_slam'], school: 'fire', hide: 'mail', fierce: 0.72, carries: 'none', loot: 'elite' },
  oathed: { name: 'Hand of the Kiln', kind: 'fighter', rank: 'elite', level: 38, body: 'wyrmkin', scale: 0.95, tint: [ASH, 0.55], abilities: ['e_sweeping_blade', 'h_press'], hide: 'mail', carries: 'raider' },
};

// ── Captains ────────────────────────────────────────────────────────────────────
/** One to a hold. Watches, tolls, camps and works have a serious fight in them; a fort has somebody one brings a friend for. */
const CAPTAINS: Readonly<Record<string, EnemyDraft>> = {
  keeper: { name: 'Beacon Keeper', title: 'Has Not Slept Since', kind: 'fighter', rank: 'elite', level: 6, body: 'host_pike', scale: 1.12, abilities: ['h_pike', 'h_brand'], hide: 'mail', carries: 'chief' },
  toller: { name: 'Toll Captain', title: 'It Is Not Personal', kind: 'fighter', rank: 'elite', level: 6, body: 'host_levy', scale: 1.15, abilities: ['h_shield_shove', 'e_sweeping_blade'], hide: 'mail', carries: 'chief' },
  camp_sergeant: { name: 'Camp Sergeant', title: 'Counts Heads, Morning and Night', kind: 'fighter', rank: 'elite', level: 6, body: 'host_levy', scale: 1.2, abilities: ['e_sweeping_blade', 'h_whip', 'e_rally'], hide: 'mail', carries: 'chief' },
  overseer: { name: 'Overseer', title: 'Paid by the Load', kind: 'brute', rank: 'elite', level: 6, body: 'host_ganger', scale: 1.15, abilities: ['h_whip', 'h_brand', 'e_rally'], hide: 'mail', carries: 'chief' },
  // Forts, by the levels of the country
  pell: { name: 'Captain Pell', title: 'Signs for Everything', kind: 'fighter', rank: 'champion', level: 8, body: 'host_levy', scale: 1.3, abilities: ['e_sweeping_blade', 'h_press', 'h_call_levies'], hide: 'mail', carries: 'chief' },
  mag_sour: { name: 'Sour Mag', title: 'Bailiff of the Host', kind: 'brute', rank: 'champion', level: 8, body: 'host_ganger', scale: 1.3, abilities: ['h_whip', 'h_brand', 'e_sweep_round', 'h_call_hounds'], hide: 'leather', carries: 'chief' },
  odger: { name: 'Potman Odger', title: 'Three Fingers, Good Aim', kind: 'archer', rank: 'champion', level: 14, body: 'host_firepot', scale: 1.3, abilities: ['h_fire_pot', 'h_pot_rain', 'h_shut_door', 'h_call_sparks'], school: 'fire', carries: 'chief' },
  tarn: { name: 'Captain Tarn', title: 'Used to Be on Your Side', kind: 'fighter', rank: 'champion', level: 16, body: 'host_pike', scale: 1.3, abilities: ['h_pike', 'e_sabre_rush', 'e_sweep_round', 'h_call_levies'], hide: 'mail', carries: 'chief' },
  brickbat: { name: 'Brickbat', title: 'Fired Four Times', kind: 'brute', rank: 'champion', level: 20, body: 'stone_golem', scale: 0.85, tint: [CLAY, 0.8], abilities: ['e_ground_slam', 'e_rockfall', 'e_kings_ring', 'h_call_fired'], hide: 'stone', carries: 'chief' },
  ilse_rake: { name: 'Ilse Rake', title: 'Keeps the Fires, All of Them', kind: 'caster', rank: 'champion', level: 22, body: 'cult_voice', scale: 1.25, tint: [ASH, 0.6], abilities: ['h_ember', 'h_open_door', 'h_shut_door', 'h_call_sparks'], school: 'fire', carries: 'chief' },
  gorm: { name: 'Old Gorm', title: 'Drafted Twice', kind: 'brute', rank: 'champion', level: 26, body: 'ogre', scale: 1.3, tint: [ASH, 0.6], abilities: ['e_ground_slam', 'e_hurl_rock', 'e_trample', 'h_call_levies'], hide: 'leather', carries: 'chief' },
  vantry: { name: 'Colonel Vantry', title: 'Bought the Commission', kind: 'fighter', rank: 'champion', level: 30, body: 'host_levy', scale: 1.4, tint: [SOOT, 0.4], abilities: ['e_sabre_rush', 'e_sweeping_blade', 'h_press', 'h_call_levies'], hide: 'mail', carries: 'chief' },
  smoulder: { name: 'Smoulder', title: 'Pulls the Big Bellows', kind: 'brute', rank: 'champion', level: 34, body: 'drake', scale: 1.15, tint: [SOOT, 0.5], abilities: ['e_fire_breath', 'e_trample', 'h_shut_door', 'h_call_sparks'], school: 'fire', hide: 'stone', carries: 'chief' },
  hask: { name: 'Hask', title: 'The Cold Hand', kind: 'fighter', rank: 'champion', level: 38, body: 'revenant', scale: 1.3, tint: [ASH, 0.35], abilities: ['e_sweeping_blade', 'h_press', 'e_dread_bolt', 'h_call_fired'], school: 'shadow', hide: 'mail', fierce: 0.82, carries: 'chief' },
  runnel: { name: 'Runnel', title: 'What Was Left in the Ladle', kind: 'brute', rank: 'champion', level: 42, body: 'magma_brute', scale: 1.2, abilities: ['h_slag_pour', 'h_pot_rain', 'e_ground_slam', 'h_call_sparks'], school: 'fire', hide: 'stone', carries: 'chief' },
  sessaly: { name: 'Sessaly', title: 'Sworn, Paid, and Scaled', kind: 'fighter', rank: 'champion', level: 45, body: 'wyrmkin', scale: 1.3, tint: [ASH, 0.5], abilities: ['e_sweeping_blade', 'e_sabre_rush', 'e_fire_breath', 'h_call_fired'], hide: 'mail', carries: 'chief' },
};

// ── Warlords ────────────────────────────────────────────────────────────────────
/** What only one of them does. */
const OWN: Readonly<Record<string, AbilityDraft>> = {
  // Hobb Carrow counts: a wide sweep of the measuring chain, then the levy.
  h_chain: cone('Measuring Chain', 'physical', 8.5, 1.9, 1700, 1.7, { aura: 'hamstrung' }), h_short_weight: rain('Short Weight', 'physical', 3, 4, 1500, 1.4),
  h_shears: line('Shears', 'physical', 13, 2.6, 1300, 1.7, { rush: 9, every: 9000 }), h_drive: cone('Drive Them In', 'physical', 9, 1.7, 1800, 1.7, { aura: 'shaken', cast: 'shout' }),
  h_lasso: drop('Loop', 'physical', 2.8, 1300, 0.6, { aura: 'netted', every: 13_000 }), h_stampede: line('Stampede', 'physical', 22, 5.5, 1900, 2, { cast: 'shout' }), h_dust: ring('Dust', 'nature', 4, 12, 2000, 1.7, { aura: 'shaken' }),
  h_snap: cone('Snap', 'physical', 6.5, 1.2, 1200, 1.8, { aura: 'bleeding' }), h_tail: round('Tail', 'physical', 7, 1600, 1.7), h_undertow: rain('Undertow', 'frost', 3, 5, 1500, 1.4),
  h_course: line('Next Course', 'physical', 18, 4.4, 1800, 2, { cast: 'slam' }), h_sandglass: ring('Sandglass', 'holy', 4.5, 12, 2100, 1.9),
  // The Reedmaster floods the floor and stands in the dry middle, or the other way round.
  h_low_water: ring('Low Water', 'frost', 4.5, 12, 2100, 1.8, { aura: 'soaked' }), h_high_water: round('High Water', 'frost', 7, 1900, 1.9, { aura: 'soaked', cast: 'nova' }), h_silt: drop('Silt', 'nature', 3.4, 1500, 0.7, { aura: 'netted', every: 14_000 }),
  // Jory Split drops trees.
  h_timber: line('Timber', 'physical', 18, 3.6, 1900, 2.1, { cast: 'slam' }), h_splinters: rain('Splinters', 'physical', 2.6, 6, 1400, 1.2),
  // Harbour dues.
  h_broadside: line('Broadside', 'fire', 20, 4, 1800, 1.9, { cast: 'shoot' }), h_boarding: drop('Boarding Party', 'physical', 3.6, 1300, 1.6, { cast: 'dash', min: 5 }),
  // The Provost reads the sentence; it can be interrupted, like all paperwork.
  h_sentence: { ...cone('The Sentence', 'holy', 12, 1.3, 2600, 2.6, { every: 17_000, cast: 'channel', breakable: true }) }, h_next: line('Next', 'physical', 11, 2.4, 1100, 1.6, { rush: 9 }),
  h_grind: round('Grind', 'physical', 8, 2000, 2, { aura: 'brute_daze' }), h_boulders: rain('Loose Stone', 'physical', 3.2, 5, 1700, 1.6),
  h_two_banners: line('Between Two Banners', 'physical', 16, 3, 1300, 1.8, { rush: 14, every: 9500 }), h_arrow_cloud: rain('A Dark Afternoon', 'physical', 2.8, 7, 1500, 1.15),
  h_glaze: drop('Wet Glaze', 'nature', 4, 1600, 1.2, { aura: 'festering' }), h_crackle: ring('Crackle', 'nature', 4, 11, 2000, 1.8), h_green_breath: cone('Copper Green', 'nature', 11, 1.1, 1700, 1.8, { aura: 'festering', cast: 'shout' }),
  h_noon: round('Noon', 'fire', 7.5, 2000, 2, { aura: 'searing', cast: 'nova' }), h_salt_line: line('A Line in the Salt', 'holy', 17, 2.8, 1500, 1.7, { cast: 'channel' }),
  h_long_winter: ring('The Long Way Round', 'frost', 5, 13, 2100, 1.9, { aura: 'chilled' }), h_axe_down: line('Axe, Down', 'physical', 12, 3.4, 1600, 2, { cast: 'slam' }),
  h_snuff: drop('Snuff', 'shadow', 4.6, 2000, 2.2, { every: 12_000 }), h_dark_breath: cone('Lights Out', 'shadow', 12, 1.2, 1800, 1.8, { aura: 'shaken', cast: 'shout' }),
  h_ration: { ...cone('Rations: None', 'shadow', 10, 1.4, 2300, 2.2, { every: 15_000, cast: 'channel', breakable: true }) }, h_requisition: rain('Requisition', 'shadow', 3, 5, 1600, 1.5),
  h_tap: line('Tap the Furnace', 'fire', 22, 4.2, 1900, 2.1, { aura: 'searing', cast: 'throw' }), h_bellows: cone('Bellows', 'fire', 13, 1.3, 1800, 1.9, { aura: 'searing', cast: 'shout' }), h_flue: rain('Down the Flue', 'fire', 3, 7, 1600, 1.5),
  h_strike: rain('It Finds the Tallest', 'arcane', 3, 6, 1300, 1.5), h_ground_wire: ring('Earthed', 'arcane', 4, 12, 1900, 1.9, { aura: 'shaken' }),
  h_appraise: drop('Appraisal', 'fire', 4.2, 1700, 2, { aura: 'searing' }), h_wing_shadow: line('Wing Shadow', 'fire', 20, 5, 1700, 1.9, { cast: 'shout' }),
  h_first_fire: round('First Firing', 'fire', 7, 1700, 1.8, { cast: 'nova' }), h_last_fire: ring('Fourth Firing', 'fire', 4.5, 14, 2000, 2.1, { aura: 'searing' }),
  // The Potter. Slow hands; all of it can be seen coming, and all of it has to be.
  h_wheel: ring('The Wheel', 'physical', 5, 14, 2200, 2.2), h_thumb: drop('Thumb', 'physical', 5.2, 1900, 2.6, { every: 9000, cast: 'slam', range: 28 }), h_wedge: line('Wedging', 'physical', 20, 4.6, 1700, 2.2, { aura: 'brute_daze', cast: 'slam' }), h_kiln_day: rain('Kiln Day', 'fire', 3.2, 9, 1700, 1.7, { every: 18_000 }), h_centre: round('Centring', 'fire', 8, 1900, 2.3, { aura: 'searing', cast: 'nova' }),
};
const lord = (name: string, title: string, level: number, body: string, scale: number, kind: EnemyDraft['kind'], abilities: readonly string[], more: Partial<EnemyDraft> = {}): EnemyDraft => ({ name, title, kind, rank: 'boss', level, body, scale, abilities, hide: 'mail', carries: 'chief', tough: 0.62, ...more });
/** Who holds a country's stronghold, first and (in the larger countries) second. All of them have a trade; war is what they do with it. */
const LORDS: Readonly<Record<string, EnemyDraft>> = {
  carrow: lord('Hobb Carrow', 'Assessor of the Downs', 14, 'host_ganger', 1.5, 'brute', ['h_chain', 'h_short_weight', 'h_press', 'h_call_levies']),
  cope: lord('Marrable Cope', 'Fleeces All Alike', 14, 'hedge_reeve', 1.5, 'fighter', ['h_shears', 'h_drive', 'e_sweep_round', 'h_call_hounds'], { tint: [ASH, 0.45] }),
  anzhe: lord('Drover Anzhe', 'Herds on Two Legs', 30, 'veldt_singer', 1.45, 'caster', ['h_lasso', 'h_stampede', 'h_dust', 'e_spark', 'h_call_hounds'], { tint: [ASH, 0.45] }),
  mirewater: lord('Old Mirewater', 'Three Inspectors So Far', 32, 'mirejaw', 1.7, 'brute', ['h_snap', 'h_tail', 'h_undertow', 'e_trample'], { tint: [ASH, 0.35], hide: 'stone' }),
  osh: lord('Kneader Osh', 'Bricks Without Straw', 36, 'tomb_guardian', 1.35, 'brute', ['h_press', 'h_course', 'h_sandglass', 'h_call_fired'], { tint: [CLAY, 0.4], hide: 'stone' }),
  reedmaster: lord('The Reedmaster', 'Every Channel, Every Boat', 18, 'fen_hag', 1.7, 'caster', ['h_low_water', 'h_high_water', 'h_silt', 'e_brine_bolt'], { tint: [ASH, 0.5], school: 'frost' }),
  jory: lord('Jory Split', 'Eleven Thousand Trunks', 20, 'ogre', 1.45, 'brute', ['h_timber', 'h_splinters', 'e_ground_slam', 'h_call_levies'], { tint: [ASH, 0.5] }),
  vane: lord('Orla Vane', 'Harbour Dues', 22, 'pirate_captain', 1.6, 'fighter', ['h_broadside', 'h_boarding', 'e_keg_rain', 'h_call_levies'], { tint: [ASH, 0.45] }),
  provost: lord('The Provost', 'Nothing Against You', 24, 'host_levy', 1.6, 'fighter', ['h_sentence', 'h_next', 'e_sweeping_blade', 'h_call_hounds'], { tint: [SOOT, 0.4] }),
  dame_tully: lord('Dame Ottoline Tull', 'Married the Garrison', 23, 'host_pike', 1.55, 'fighter', ['h_pike', 'h_next', 'h_open_door', 'h_call_levies']),
  grindstone: lord('Grindstone', 'Opened the Pass', 26, 'stone_golem', 1.25, 'brute', ['h_grind', 'h_boulders', 'e_kings_ring', 'h_call_fired'], { tint: [CLAY, 0.8], hide: 'stone' }),
  khesh: lord('Khesh Two-Banners', 'Sold His Own River', 30, 'veldt_lancer', 1.55, 'fighter', ['h_two_banners', 'h_arrow_cloud', 'e_sweep_round', 'h_call_hounds'], { tint: [ASH, 0.45] }),
  greenglaze: lord('Greenglaze', 'Copper Is Difficult', 32, 'lizard_shaman', 1.6, 'caster', ['h_glaze', 'h_crackle', 'h_green_breath', 'h_ember', 'h_call_fired'], { tint: [ASH, 0.35], school: 'nature', fierce: 0.85 }),
  vizier: lord('Vizier Tamun', 'Paid in Advance', 35, 'embalmed_priest', 1.6, 'caster', ['h_noon', 'h_salt_line', 'e_cinderfall', 'h_ember', 'h_call_fired'], { tint: [ASH, 0.35], school: 'holy', fierce: 0.8 }),
  hrold: lord('Hrold Ninefingers', 'Lent, Not Given', 36, 'frost_giant', 0.95, 'brute', ['h_axe_down', 'h_long_winter', 'e_hurl_rock', 'h_call_hounds'], { tint: [ASH, 0.4] }),
  wickless: lord('The Wickless', 'Reads Without a Light', 40, 'cult_voice', 1.7, 'caster', ['h_snuff', 'h_dark_breath', 'h_open_door', 'e_dread_bolt'], { tint: [SOOT, 0.4], school: 'shadow' }),
  purser: lord('The Pale Purser', 'Rations: None Required', 41, 'revenant', 1.65, 'fighter', ['h_ration', 'h_requisition', 'e_sweeping_blade', 'h_call_fired'], { tint: ['#d8dcd8', 0.45], school: 'shadow' }),
  asche: lord('Forewoman Asche', 'Two Shifts a Night', 44, 'host_ganger', 1.75, 'brute', ['h_tap', 'h_brand', 'h_flue', 'h_call_sparks'], { tint: [SOOT, 0.5], school: 'fire' }),
  bellows: lord('Bellows', 'Breathes In, Breathes Out', 45, 'drake_crested', 1.35, 'brute', ['h_bellows', 'h_shut_door', 'e_trample', 'h_call_sparks'], { tint: [SOOT, 0.55], school: 'fire', hide: 'stone' }),
  rodman: lord('The Rodman', 'Stands Where It Strikes', 46, 'storm_elemental', 1.4, 'caster', ['h_strike', 'h_ground_wire', 'e_thunderclap', 'e_spark'], { tint: [ASH, 0.35], school: 'arcane' }),
  vess: lord('Scale-Broker Vess', 'Buys by the Wing', 49, 'wyrmkin_seer', 1.6, 'caster', ['h_appraise', 'h_wing_shadow', 'h_flue', 'e_firebolt', 'h_call_fired'], { tint: [ASH, 0.4], school: 'fire' }),
  fourth: lord('The Fourth Firing', 'Nobody Asked for It Back', 50, 'magma_brute', 1.45, 'brute', ['h_first_fire', 'h_last_fire', 'h_slag_pour', 'h_pot_rain'], { tint: [CLAY, 0.4], school: 'fire', hide: 'stone' }),
  // Inside the Kiln
  left_hand: lord('The Left Hand', 'Marshal of Everything West', 48, 'host_pike', 1.85, 'fighter', ['h_next', 'h_press', 'e_sweeping_blade', 'h_call_fired'], { tint: [SOOT, 0.45], tough: 0.8 }),
  right_hand: lord('The Right Hand', 'Marshal of Everything Else', 49, 'host_levy', 1.9, 'fighter', ['h_press', 'h_open_door', 'h_shut_door', 'h_call_levies'], { tint: [SOOT, 0.45], tough: 0.8 }),
  potter: lord('The Potter', 'Whose Hand It Is', 50, 'the_potter', 1, 'brute', ['h_wheel', 'h_centre', 'h_thumb', 'h_wedge', 'h_kiln_day', 'h_call_fired'], { hide: 'stone', tough: 1.6, fierce: 1.1 }),
};
/** Which of them sits where: the place came with the post, or was named after whoever has it. */
export const WARLORDS: Readonly<Record<HoldId, HostId>> = {
  tallow_keep: 'host:carrow', cold_shears: 'host:cope', mudwall: 'host:reedmaster', hewn_hall: 'host:jory', saltjaw: 'host:vane', ashhand_keep: 'host:provost', taxmans_hill: 'host:dame_tully', iron_byre: 'host:grindstone', wheelwreck: 'host:khesh', bitter_kraal: 'host:anzhe',
  green_stockade: 'host:greenglaze', mouldering_keep: 'host:mirewater', sandlock: 'host:vizier', bleached_keep: 'host:osh', rimewall: 'host:hrold', blind_keep: 'host:wickless', court_of_shovels: 'host:purser', bellows: 'host:bellows', quench: 'host:asche', rodhouse: 'host:rodman', scalebreak: 'host:vess', splint: 'host:fourth',
};
export const KILN_LORDS: readonly HostId[] = ['host:left_hand', 'host:right_hand', 'host:potter'];

const drafts: Readonly<Record<string, EnemyDraft>> = { ...RANKS, ...CAPTAINS, ...LORDS };
/**
 * Nobody in the Host stands alone. Measured (tests/bots/hostBalance.ts): two ordinary fighters of one's own level are the end
 * of a mage who came by himself, and the Host posts its people in twos and threes. So each of them is two thirds of what
 * walks about elsewhere, and worth two thirds; whoever gives orders is what the rules say, a little less hard on the lonely.
 */
const SHARE: Readonly<Record<EnemyDef['rank'], { tough: number; fierce: number; xp: number }>> = { normal: { tough: 0.66, fierce: 0.62, xp: 0.7 }, elite: { tough: 0.85, fierce: 0.72, xp: 0.9 }, champion: { tough: 0.85, fierce: 0.72, xp: 1 }, boss: { tough: 0.92, fierce: 1, xp: 1 } };
/** Warlords: a careful player at the top of the country's levels, alone, with little to spare; three have it in hand. The higher, the more a blow is worth against what one wears. */
const wrath = (level: number, kind: EnemyDraft['kind']): number => (kind === 'caster' ? 0.84 : 0.6) - Math.max(0, level - 14) * (kind === 'caster' ? 0.007 : 0.0068);
const enlist = (id: HostId, d: EnemyDraft): EnemyDef => { const k = SHARE[d.rank ?? 'normal'], e = enemyFrom('cinderlands', id, { ...d, tough: (d.tough ?? 1) * k.tough, fierce: (d.fierce ?? 1) * k.fierce * (d.rank === 'boss' ? wrath(d.level, d.kind) : 1) }); return { ...e, xp: Math.max(1, Math.round(e.xp * k.xp)) }; };
/** All of them, as `ENEMIES` wants them. The region only matters for names without a colon. */
export const HOST_ENEMIES = Object.fromEntries(Object.entries(drafts).map(([k, d]) => [`host:${k}`, enlist(`host:${k}`, d)])) as Readonly<Record<HostId, EnemyDef>>;
export const HOST_ABILITIES: readonly EnemyAbilityDef[] = Object.entries({ ...HOST_ABILITY_DRAFTS, ...OWN }).map(([id, a]) => asAbility(id, a));

// ── Who goes where ──────────────────────────────────────────────────────────────
export type HostRole = 'foot' | 'shot' | 'fire' | 'hound' | 'heavy';
/** [enemy, from this level, up to that one, odds]. A country's own people turn up among them: see `LOCAL`. */
const ROLES: Readonly<Record<HostRole, readonly (readonly [string, number, number, number])[]>> = {
  foot: [['levy', 0, 26, 3], ['pike', 0, 34, 3], ['veteran', 18, 99, 4], ['sapper', 12, 40, 0.6]],
  shot: [['potter_boy', 0, 24, 3], ['crossbow', 8, 99, 3]],
  fire: [['potter_boy', 0, 9, 1], ['stoker', 10, 99, 3], ['glazier', 22, 99, 2]],
  hound: [['hound', 0, 99, 1]],
  heavy: [['ganger', 0, 30, 3], ['ogre', 14, 40, 2], ['fired', 16, 99, 2.5], ['drake', 30, 99, 1.2], ['slagger', 38, 99, 1.6], ['oathed', 38, 99, 2.4]],
};
export function hostFor(role: HostRole, level: number, rng: () => number): EnemyId {
  const list = ROLES[role].filter(([, from, to]) => level >= from && level <= to), sum = list.reduce((n, [, , , w]) => n + w, 0);
  let k = rng() * sum;
  for (const [id, , , w] of list) { k -= w; if (k <= 0) return `host:${id}` as EnemyId; }
  return `host:${list[0]![0]}` as EnemyId;
}
const FORT_CAPTAINS: readonly (readonly [string, number, number])[] = [['pell', 0, 18], ['mag_sour', 0, 20], ['odger', 13, 27], ['tarn', 14, 30], ['brickbat', 19, 36], ['ilse_rake', 20, 40], ['gorm', 24, 38], ['vantry', 28, 44], ['smoulder', 32, 47], ['hask', 36, 50], ['runnel', 40, 50], ['sessaly', 43, 50]];
/** Who has to be beaten there. `luck` is the hold's own, so that it is always the same one. */
export function captainFor(id: HoldId, kind: HoldKind, level: number, luck: number): EnemyId {
  const pick = <T>(l: readonly T[]): T => l[Math.floor(luck * 997) % l.length]!;
  switch (kind) {
    case 'watch': return 'host:keeper' as EnemyId; case 'toll': return 'host:toller' as EnemyId; case 'camp': return 'host:camp_sergeant' as EnemyId; case 'works': return 'host:overseer' as EnemyId;
    case 'fort': return `host:${pick(FORT_CAPTAINS.filter(([, a, b]) => level >= a && level <= b))[0]}` as EnemyId;
    case 'stronghold': return (WARLORDS[id] ?? pick(Object.values(WARLORDS).filter((w) => Math.abs(HOST_ENEMIES[w]!.level - level) < 7))) as EnemyId;
    case 'kiln': return 'host:potter' as EnemyId;
  }
}
