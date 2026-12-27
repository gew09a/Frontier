import { based } from './base.ts';
import { plankBridge, springHead, stoneBridge } from './vale/bridges.ts';
import { barrowDoor, boardwalk, broadStep, logStep, carpetRoof, doorWall, dryingSail, graveLight, lakeGate, menhir, outlook, sashMast, shieldRail, warTable, watchKettle } from './vale/borders.ts';
import { cageWagon, chestStack, clamp, coalSacks, cordWood, drawnClamp, nameWall, payWagon, sodHut, waitingSail, windHurdle } from './vale/burners.ts';
import { candleBoats, cribWall, cutFace, driftwood, ferryPost, hullHouse, pitGate, redThread, silkShroud, stoneSled, webVeil } from './vale/diggings.ts';
import { auntStone, barge, basketHeap, grandStand, greatTor, harvestWagon, hayCover, hedgeArch, highHedge, hornArch, millWheel, ogreTable, osierRack, pennyHand, quayWall, rosettePost, strawEwe, topiary, treadCrane, tripleTree, wheelPost } from './downs.ts';
import { blindLight, drownedWheel, facePost, greatBell, lanternTree, openShelf, peatBank, reedBittern, reedStand, rootPlate, saltArch, shearLegs, sluice, stoppedWhirl, stringHouse, sunkCoach, sunkHouse, wreckProw } from './fens.ts';
import { barrelStack, charRing, earStone, goldTree, greatSpoon, greatStump, heartOak, lastLamp, leafDrift, mossGate, mothTree, namedTree, oakTower, resinStill, ringedTrunk, rootThrone, silkBale, spoonTable, tallFern } from './woods.ts';
import { appleHeap, appleLadder, beeBole, ciderPress, hiveGate, husbandPost, lavender, longTable, motherHive, skep } from './vale/folkways.ts';
import { bramble, duckboard, dugPit, fallenOak, foldWall, hungFlock, queueRail, skullGate, sowNest, stoneShepherd, titheDesk, titheHeap, titheScale, wallow } from './vale/leftovers.ts';
import { boarded, handMark } from './marks.ts';
import { FOOTPRINTS, GROWTH_KINDS, growthDef, isGrowth, mulberry32, type ScatterKind, type Structure, type StructureKind, type ValeStructureKind } from '@frontier/shared';
import { PAL } from './palette.ts';
import { finely, rock, shard, warp, xf, type Paint, type V3 } from '../../materials/geo/index.ts';
import type { Detail } from './carpentry.ts';
import { campfire, campTent, chapel, cottage, field, guildhall, longhouse, market, smithy, statue, storehouse, townhouse, waystone, well, windmill } from './settlement.ts';
import { grandSpire, keep, palisade, palisadeGate, roundTower, stoneGate, stoneWall, townBanner, watchtower } from './fortress.ts';
import { ashTower, boneTotem, cage, cinderCitadel, darkKeep, emberBrazier, lavaForge, obsidianGate, obsidianTower, obsidianWall, spikeGate, spikeWall, warBannerPole, warTent } from './horde.ts';
import { gild, metroGate, metroHouse, metroTower, metroWall } from './metropolis.ts';
import { ruinHouse, ruinWall, rubble } from './ruins.ts';
import { shards } from './ashen.ts';
import { fieldstone } from './biomes/rocks.ts';
import { AUTUMN, BEECH, HEMLOCK, RUSSET, SICKLY, birch, bush, deadTree, beech, fir, oak, snag, pine, earth, tree, webtree, willow, type Leaves } from './trees.ts';
import { part, type Prop } from './prop.ts';
import { BUILDS } from '../../materials/way.ts';
import { GROWS } from '../../materials/way.ts';
import { LEAN } from './ways/craft.ts';
import * as things from './ways/things.ts';
import { barn, dock, fishRack, haystack, lodge, logPile, peltRack, railFence, rowboat, scarecrow } from './vale/country.ts';
import { bones, burrowHut, candleCluster, cliff, cocoon, mineEntrance, oreCart, scaffold, webWall } from './vale/hollows.ts';
import { angelStatue, banditTent, barricade, brokenTower, castleGate, castleTower, castleWall, crypt, freshGrave, gibbet, gravestone, ironFence, lootPile, throneRuin, thornWall } from './vale/ruin.ts';
import { drownedNave, drownedSpire, facelessLord, shields, strawKing, thornArch, watchBeacon } from './vale/wonders.ts';
import { archeryButt, barrels, cart, crates, flowerBed, hedge, lampPost, noticeBoard, signpost, trainingDummy, weaponRack } from './vale/street.ts';
import { laneBridge } from './places/water.ts';
import { bunting, crookLight, ivy, planter, rosette, shopSign, tavernTable, treeLights, treeRing, washing } from './vale/festive.ts';
import { cropRow, grain, stook, thornHall, thornHallIn } from './vale/hall.ts';
import { cutStones, galleryFrame, galleryVault, oakStair, rails, stairTower } from './vale/works.ts';
import { burntFrame, chimneyStack, silkTree } from './vale/remains.ts';
import { mill, millRoom } from './vale/mill.ts';
import { armouryRoom, forgeRoom, guildRoom, harbourRoom, mageRoom, shopRoom, stableRoom, storeRoom, townRoom, watchRoom } from './vale/shops.ts';
import { fineHouse, harbourHouse, stables, warehouse, watchHouse } from './city/houses.ts';
import { barnRoom, chapelRoom, cottageRoom, cryptRoom, innRoom, lodgeRoom, longRoom } from './vale/rooms.ts';
import { armory, fountain, inn, mageTower, store } from './vale/town.ts';
import { cityKit, type CityKitId } from './city/index.ts';
import type { Harm } from './wreck.ts';
import { DRESS_KIT, GROWTH_KIT, WARM_KIT } from './biomes/kinds.ts';
import type { DressKind, WarmKind } from './biomes/types.ts';
import { FIND_KIT } from '../continent/finds/models/index.ts';
import { PLACE_KIT } from './places/index.ts';
import { WONDER_KIT, WONDER_PACKS, type WonderPackId } from './wonders/index.ts';
import { HOST_KIT } from './host/index.ts';
import { eyes, hasEyes } from './eyes.ts';
import { highHouse, highOf, laneArch, merchantHouse, merchantOf } from './town/high.ts';
import { cornerFront, outerStair } from './town/corners.ts';
import { byre, gableHouse, titheBarn, tolbooth } from './town/houses.ts';
import { greatGate, greatTower, minster, townHall } from './town/landmarks.ts';
import { BITS, BIT_LOOKS, bitKind, townBit, type BitKind } from './town/bits.ts';

/** Column of smoke or steam a structure gives off: local position, puff size, how dark. */
export interface Plume { at: V3; size: number; soot: number; /** Column height factor; siege fires are seen across the map. */ tall?: number; /** Not smoke but spray: white, with a little of the sky in it. */ wet?: true }

export interface KitEntry {
  /** How many looks the seed picks from. */
  variants: number;
  build(variant: number, detail: Detail, /** Plain shapes even close by: for what is going to be cut to pieces. */ plain?: boolean): Prop;
  plume?: (variant: number) => Plume | null;
}

/** Things only the client distinguishes: a watchtower held by the enemy is not the same tower. */
<<<<<<< HEAD
export type KitId = StructureKind | 'fresh_grave' | /** On doors and walls, laid flat against them. */ 'boarded' | 'hand_mark' | 'shields' | 'drowned_nave' | /** Houses one can walk into, and what is in them (vale/rooms.ts). */ OpenKitId | PackId | WonderPackId | 'ash_tower' | 'bush' | ScatterKind | DressKind | WarmKind | 'metro_wall' | 'metro_gate' | 'metro_tower' | 'metro_house' | 'metro_keep' | 'metro_guildhall' | 'metro_chapel' | 'metro_town_hall' | 'metro_minster' | 'metro_great_tower' | 'metro_great_gate' | CityKitId | /** Everything small in a town, in one box (town/bits.ts). */ 'town_bits';
export type OpenKitId = /** Over a brook, in a lane or a track. */ 'lane_bridge' | /** Hung up, never in anybody's way. */ 'bunting' | 'crook_light' | 'washing' | 'tree_lights' | 'shop_sign' | 'ivy' | 'planter' | 'rosette' | 'thorn_hall' | 'red_tower' | 'thorn_hall_in' | 'stook' | 'crop_row' | 'grain' | 'gallery_frame' | 'rails' | 'gallery_vault' | 'cottage_open' | 'cottage_room' | 'inn_open' | 'inn_room' | 'barn_open' | 'barn_room' | 'mill' | 'mill_room' | 'lodge_open' | 'lodge_room' | 'crypt_open' | 'crypt_room' | 'chapel_open' | 'chapel_room' | 'longhouse_open' | 'longhouse_room' | 'mage_base' | 'mage_top' | 'mage_room' | `${Shut}_open` | `${Shut}_room`;
=======
export type KitId = StructureKind | 'fresh_grave' | /** On doors and walls, laid flat against them. */ 'boarded' | 'hand_mark' | 'shields' | 'drowned_nave' | /** Houses one can walk into, and what is in them (vale/rooms.ts). */ OpenKitId | PackId | 'ash_tower' | 'bush' | ScatterKind | DressKind | WarmKind | 'metro_wall' | 'metro_gate' | 'metro_tower' | 'metro_house' | 'metro_keep' | 'metro_guildhall' | 'metro_chapel' | 'metro_town_hall' | 'metro_minster' | 'metro_great_tower' | 'metro_great_gate' | CityKitId | /** Everything small in a town, in one box (town/bits.ts). */ 'town_bits';
export type OpenKitId = /** Over a brook, in a lane or a track. */ 'lane_bridge' | /** Hung up, never in anybody's way. */ 'bunting' | 'crook_light' | 'washing' | 'tree_lights' | 'shop_sign' | 'ivy' | 'planter' | 'rosette' | 'thorn_hall' | 'red_tower' | 'thorn_hall_in' | 'stook' | 'crop_row' | 'grain' | 'gallery_frame' | 'rails' | 'gallery_vault' | 'cottage_open' | 'cottage_room' | 'inn_open' | 'inn_room' | 'barn_open' | 'barn_room' | 'mill' | 'mill_room' | 'lodge_open' | 'lodge_room' | 'crypt_open' | 'crypt_room' | 'chapel_open' | 'chapel_room' | 'longhouse_open' | 'longhouse_room' | 'mage_base' | 'mage_top' | 'mage_room' | `${Shut}_open` | `${Shut}_room` | /** A storehouse with loom and workbench: beyond Briarvale. */ 'storehouse_work';
>>>>>>> 2179de51c
/** Houses of a town, which one can walk into wherever they stand. */
type Shut = 'townhouse' | 'fine_house' | 'smithy' | 'store' | 'armory' | 'guildhall' | 'storehouse' | 'warehouse' | 'stables' | 'watch_house' | 'harbour_house';
/** What is drawn for a house with a room, and what is in it. */
export const OPENED: Readonly<Partial<Record<StructureKind, readonly [shell: KitId, room?: OpenKitId]>>> = {
  burnt_frame: ['burnt_frame'],
  broken_tower: ['red_tower'], cottage: ['cottage_open', 'cottage_room'], inn: ['inn_open', 'inn_room'], barn: ['barn_open', 'barn_room'], windmill: ['mill', 'mill_room'], keep: ['thorn_hall', 'thorn_hall_in'], lodge: ['lodge_open', 'lodge_room'], crypt: ['crypt_open', 'crypt_room'], chapel: ['chapel_open', 'chapel_room'], longhouse: ['longhouse_open', 'longhouse_room'],
  mage_tower: ['mage_top', 'mage_room'], ...(Object.fromEntries((['townhouse', 'fine_house', 'smithy', 'store', 'armory', 'guildhall', 'storehouse', 'warehouse', 'stables', 'watch_house', 'harbour_house'] as const).map((k) => [k, [`${k}_open`, `${k}_room`]])) as unknown as Record<Shut, readonly [OpenKitId, OpenKitId]>),
};
/** What a Metropolis builds where a City would build something plainer. Same footprints. */
const METRO: Readonly<Partial<Record<StructureKind, KitId>>> = { stone_wall: 'metro_wall', stone_gate: 'metro_gate', round_tower: 'metro_tower', townhouse: 'metro_house', keep: 'metro_keep', guildhall: 'metro_guildhall', chapel: 'metro_chapel' };

const one = (build: (v: number, d: Detail) => Prop, plume?: Plume): KitEntry => ({ variants: 1, build, ...(plume ? { plume: () => plume } : {}) });
const many = (variants: number, build: (v: number, d: Detail) => Prop, plume?: KitEntry['plume']): KitEntry => ({ variants, build, ...(plume ? { plume } : {}) });
const smoke = (x: number, y: number, z: number, size = 0.62, soot = 0.12): Plume => ({ at: [x, y, z], size, soot });

const VALE_KIT: Readonly<Record<ValeStructureKind, KitEntry>> = {
  skep: many(3, skep), bee_bole: many(2, beeBole), mother_hive: one(motherHive), lavender: many(2, lavender), hive_gate: one(hiveGate), apple_ladder: many(2, appleLadder), long_table: one(longTable), cider_press: one(ciderPress), husband_post: many(5, husbandPost), apple_heap: many(2, appleHeap),
  wallow: many(3, wallow), bramble: many(3, bramble), sow_nest: one(sowNest), dug_pit: one(dugPit), fallen_oak: one(fallenOak), fold_wall: many(3, foldWall), stone_shepherd: many(3, stoneShepherd), hung_flock: many(2, hungFlock), tithe_scale: one(titheScale), tithe_heap: many(4, titheHeap), tithe_desk: one(titheDesk), queue_rail: one(queueRail), duckboard: many(2, duckboard),
  clamp: many(3, clamp, (v) => (v === 2 ? null : { at: v ? [1.4, 1.6, 1.4] : [0, 2.5, 0], size: v ? 1.15 : 0.95, soot: v ? 0.4 : 0.12, tall: 0.3 })), drawn_clamp: one(drawnClamp, { at: [-0.5, 0.6, 0.2], size: 0.5, soot: 0.1, tall: 0.3 }), sod_hut: many(2, sodHut, (v) => (v ? null : smoke(0, 3.6, 0, 0.4, 0.2))), coal_sacks: many(3, coalSacks), cord_wood: many(2, cordWood), wind_hurdle: many(2, windHurdle), pay_wagon: one(payWagon), chest_stack: many(2, chestStack), cage_wagon: many(2, cageWagon), name_wall: one(nameWall), waiting_sail: one(waitingSail),
  cut_face: many(3, cutFace), crib_wall: many(3, cribWall), pit_gate: one(pitGate), stone_sled: many(2, stoneSled), web_veil: many(2, (v, d) => webVeil(v + 1, d)), web_gate: one((_v, d) => webVeil(0, d)), silk_shroud: many(3, silkShroud), red_thread: many(2, redThread), ferry_post: one(ferryPost), hull_house: one(hullHouse, smoke(0.72, 3.5, -0.9, 0.45, 0.2)), candle_boats: one(candleBoats), driftwood: many(3, driftwood),
  high_hedge: many(3, highHedge), hedge_arch: one(hedgeArch), topiary: many(3, topiary), barge: many(3, barge), mill_wheel: one(millWheel), grand_stand: one(grandStand), rosette_post: many(3, rosettePost), basket_heap: many(3, basketHeap), osier_rack: many(2, osierRack), horn_arch: one(hornArch), straw_ewe: many(2, strawEwe), tor_stack: many(2, greatTor), ogre_table: one(ogreTable),
  quay_wall: many(3, quayWall), aunt_stone: many(6, auntStone), triple_tree: one(tripleTree), wheel_post: many(2, wheelPost), penny_hand: one(pennyHand), hay_cover: many(2, hayCover), harvest_wagon: one(harvestWagon), tread_crane: one(treadCrane),
  ringed_trunk: many(3, ringedTrunk), named_tree: many(3, namedTree), gold_tree: many(3, goldTree), leaf_drift: many(3, leafDrift), tall_fern: many(3, tallFern), moss_gate: one(mossGate), root_throne: one(rootThrone), oak_tower: one(oakTower), heart_oak: one(heartOak), barrel_stack: many(2, barrelStack), resin_still: one(resinStill, smoke(-1.2, 3.9, 0, 0.5, 0.2)),
  spoon_table: one(spoonTable), great_spoon: many(2, greatSpoon), ear_stone: many(4, earStone), silk_bale: many(3, silkBale), moth_tree: many(2, mothTree), great_stump: many(3, greatStump), last_lamp: many(2, lastLamp), char_ring: many(2, charRing),
  wreck_prow: many(2, wreckProw), reed_stand: many(3, reedStand), reed_bittern: one(reedBittern), lantern_tree: one(lanternTree), peat_bank: many(3, peatBank), blind_light: one(blindLight), great_bell: one(greatBell), shear_legs: one(shearLegs), sunk_coach: one(sunkCoach), face_post: many(6, facePost), salt_arch: many(3, saltArch), root_plate: one(rootPlate), string_house: many(3, stringHouse), sunk_house: many(2, sunkHouse), open_shelf: many(4, openShelf), drowned_wheel: one(drownedWheel), sluice: many(2, sluice), stopped_whirl: one(stoppedWhirl),
  outlook: one(outlook), sash_mast: one(sashMast), door_wall: many(3, doorWall), carpet_roof: one(carpetRoof), old_stone: many(4, menhir), barrow_door: one(barrowDoor), grave_light: many(2, graveLight), shield_rail: many(3, shieldRail), war_table: one(warTable), watch_kettle: one(watchKettle, smoke(0, 1.5, 0, 0.2, 0.05)), boardwalk: many(2, boardwalk), lake_gate: one(lakeGate), drying_sail: many(3, dryingSail), stone_bridge: one(stoneBridge), plank_bridge: many(2, plankBridge), spring_head: one(springHead), broad_step: many(3, broadStep), log_step: many(2, logStep), skull_gate: one(skullGate),
  straw_king: one(strawKing), drowned_spire: one(drownedSpire), faceless_lord: one(facelessLord), watch_beacon: one(watchBeacon, smoke(0, 14.2, 0, 1.5, 0.5)), thorn_arch: many(2, thornArch),
  tavern_table: many(2, tavernTable), tree_ring: one(treeRing), stair_tower: one(stairTower), oak_stair: one(oakStair), cut_stones: many(3, cutStones), burnt_frame: many(3, burntFrame), chimney_stack: many(3, chimneyStack), silk_tree: one(silkTree), inn: one(inn, smoke(4.6, 10.2, -2.05, 0.6, 0.3)), store: one(store, smoke(-3.1, 8.2, -1.3, 0.5, 0.25)), armory: one(armory, smoke(-2.6, 7.3, -1.4, 0.6, 0.7)), mage_tower: one(mageTower), fountain: one(fountain),
  training_dummy: one(trainingDummy), gibbet: one(gibbet), archery_butt: one(archeryButt), weapon_rack: one(weaponRack), notice_board: one(noticeBoard), lamp_post: one(lampPost), signpost: many(3, signpost),
  cart: many(2, cart), barrels: many(2, barrels), crates: many(2, crates), flower_bed: many(3, flowerBed), hedge: many(2, hedge),
  barn: one(barn), haystack: many(2, haystack), fence: many(3, railFence), scarecrow: one(scarecrow), lodge: one(lodge, smoke(2.4, 6.7, -1.5, 0.6, 0.3)), pelt_rack: many(2, peltRack), log_pile: one(logPile), dock: one(dock), rowboat: many(2, rowboat), fish_rack: one(fishRack),
  mine_entrance: one(mineEntrance), cliff: many(4, cliff), scaffold: many(2, scaffold), ore_cart: many(2, oreCart), candle_cluster: many(3, candleCluster), burrow_hut: many(3, burrowHut, () => smoke(0, 2.6, 0.1, 0.16, 0.5)),
  web_wall: many(4, webWall), cocoon: many(3, cocoon), bone_pile: many(2, bones),
  bandit_tent: many(3, banditTent), barricade: many(2, barricade), broken_tower: one(brokenTower), loot_pile: many(2, lootPile),
  crypt: one(crypt), gravestone: many(4, gravestone), iron_fence: many(2, ironFence), angel_statue: many(2, angelStatue), castle_wall: many(3, castleWall), castle_tower: many(3, castleTower), castle_gate: one(castleGate), throne_ruin: one(throneRuin), thorn_wall: many(3, thornWall),
};
/** Rooms have their origin a metre to the left of their house's: what opens a house is not to open its room (seeThrough.ts goes by the origin). */
export const ASIDE = 1, BASE_ASIDE = 0.28;
const aside = (p: Prop): Prop => p.map((q) => part(xf(q.poly, { p: [ASIDE, 0, 0] }), q.paint));
const OPEN_KIT: Readonly<Record<OpenKitId, KitEntry>> = {
  cottage_open: many(3, (v, d) => cottage(v, d, true), (v) => smoke(v === 1 ? -2.1 : 2.1, 5.6, -0.9)), cottage_room: many(3, (v, d) => aside(cottageRoom(v, d))), inn_open: one((v, d) => inn(v, d, true), smoke(4.6, 10.2, -2.05, 0.6, 0.3)), inn_room: one((v, d) => aside(innRoom(v, d))),
  lane_bridge: many(2, laneBridge), bunting: many(2, bunting), washing: many(2, washing), tree_lights: one(treeLights), shop_sign: many(11, shopSign), ivy: many(2, ivy), planter: many(3, planter), crook_light: many(2, crookLight), rosette: one(rosette), thorn_hall: one(thornHall), red_tower: one((v, d) => brokenTower(v, d, true)), thorn_hall_in: one((v, d) => aside(thornHallIn(v, d))), stook: many(3, stook), crop_row: many(3, cropRow), grain: many(2, grain), gallery_frame: many(3, galleryFrame), rails: many(3, rails), gallery_vault: one(galleryVault),
  chapel_open: one((v, d) => chapel(v, d, true).map((q) => part(xf(q.poly, { p: [1.55, 0, 0.8] }), q.paint))), chapel_room: one((v, d) => aside(chapelRoom(v, d))), longhouse_open: many(2, (v, d) => longhouse(v, d, true), () => smoke(2.2, 7.3, 0, 0.6)), longhouse_room: many(2, (v, d) => aside(longRoom(v, d))),
  lodge_open: one((v, d) => lodge(v, d, true), smoke(2.4, 6.7, -1.5, 0.6, 0.3)), lodge_room: one((v, d) => aside(lodgeRoom(v, d))), crypt_open: one((v, d) => crypt(v, d, true)), crypt_room: one((v, d) => aside(cryptRoom(v, d))),
  townhouse_open: many(3, (v, d) => townhouse(v, d, true), (v) => smoke(v === 1 ? -1.6 : 1.7, v === 2 ? 9.6 : 8.7, -1.4)), townhouse_room: many(3, (v, d) => aside(townRoom(v, d))), fine_house_open: many(3, (v, d) => fineHouse(v, d, true), (v) => smoke(v === 1 ? -1.7 : 1.75, [11.1, 12, 10.7][v]!, -1.3)), fine_house_room: many(3, (v, d) => aside(townRoom(v, d, true))),
  smithy_open: one((v, d) => smithy(v, d, true), smoke(1.7, 6.9, -0.9, 0.75, 0.75)), smithy_room: one((v, d) => aside(forgeRoom(v, d))), store_open: one((v, d) => store(v, d, true), smoke(-3.1, 8.2, -1.3, 0.5, 0.25)), store_room: one((v, d) => aside(shopRoom(v, d))), armory_open: one((v, d) => armory(v, d, true), smoke(-2.6, 7.3, -1.4, 0.6, 0.7)), armory_room: one((v, d) => aside(armouryRoom(v, d))),
  guildhall_open: many(2, (v, d) => guildhall(v, d, true), () => smoke(-3.6, 10.4, -1.6, 0.55)), guildhall_room: many(2, (v, d) => aside(guildRoom(v, d))), storehouse_open: one((v, d) => storehouse(v, d, true)), storehouse_room: one((_v, d) => aside(storeRoom(false, d))), storehouse_work: one((_v, d) => aside(storeRoom(false, d, true))), warehouse_open: one((v, d) => warehouse(v, d, true)), warehouse_room: one((_v, d) => aside(storeRoom(true, d))),
  stables_open: one((v, d) => stables(v, d, true)), stables_room: one((v, d) => aside(stableRoom(v, d))), watch_house_open: one((v, d) => watchHouse(v, d, true)), watch_house_room: one((v, d) => aside(watchRoom(v, d))), harbour_house_open: one((v, d) => harbourHouse(v, d, true), smoke(3.3, 8.8, -1.4, 0.55, 0.25)), harbour_house_room: one((v, d) => aside(harbourRoom(v, d))),
  // Its foot stands a hand's breadth beside its head, or both would go when somebody comes in at the top.
  mage_base: one((v, d) => mageTower(v, d, 'low').map((q) => part(xf(q.poly, { p: [-BASE_ASIDE, 0, 0] }), q.paint))), mage_top: one((v, d) => mageTower(v, d, 'high')), mage_room: one((v, d) => aside(mageRoom(v, d))),
  barn_open: one((v, d) => barn(v, d, true)), barn_room: one((v, d) => aside(barnRoom(v, d))), mill: one(mill), mill_room: one((v, d) => aside(millRoom(v, d))),
};
/**
 * The same models under one name, for the continent, where every name is a draw call of its own: a street with a dozen
 * trades in it would otherwise cost a dozen for its rooms and half a dozen for its flower tubs.
 */
export type PackId = 'home_rooms' | 'home_trim';
const PACKED: Readonly<Record<PackId, readonly OpenKitId[]>> = {
  home_rooms: ['cottage_room', 'longhouse_room', 'lodge_room', 'inn_room', 'barn_room', 'chapel_room', 'townhouse_room', 'fine_house_room', 'smithy_room', 'store_room', 'armory_room', 'guildhall_room', 'storehouse_work', 'warehouse_room', 'stables_room', 'watch_house_room', 'harbour_house_room'],
  home_trim: ['planter', 'ivy', 'bunting', 'washing', 'shop_sign', 'crook_light'],
};
/** Which look of the pack a model has become, or -1. */
export function inPack(pack: PackId, id: OpenKitId, look: number): number { let n = 0; for (const k of PACKED[pack]) { if (k === id) return n + (look % OPEN_KIT[k].variants); n += OPEN_KIT[k].variants; } return -1; }
const pack = (ids: readonly OpenKitId[]): KitEntry => { const all = ids.flatMap((k) => Array.from({ length: OPEN_KIT[k].variants }, (_, v) => [OPEN_KIT[k], v] as const)); return many(all.length, (v, d) => all[v]![0].build(all[v]![1], d)); };
const PACK_KIT: Readonly<Record<PackId, KitEntry>> = { home_rooms: pack(PACKED.home_rooms), home_trim: pack(PACKED.home_trim) };
/** Undergrowth: hazel, dogwood in autumn, juniper, heather, and thorns that have seen better years. */
const BUSHES: readonly Leaves[] = [BEECH, RUSSET, HEMLOCK, ['#4c3a47', '#725868', '#93788a'], SICKLY];

const BASE: Readonly<Record<Exclude<KitId, CityKitId>, KitEntry>> = {
  // What grows on the continent, and the small things that lie about there.
  ...GROWTH_KIT, ...DRESS_KIT, ...WARM_KIT, ...PLACE_KIT, ...WONDER_KIT, ...WONDER_PACKS, ...HOST_KIT, ...FIND_KIT,
  ...(Object.fromEntries((Object.keys(BITS) as BitKind[]).map((k) => [k, many(BITS[k][0], BITS[k][1])])) as Record<BitKind, KitEntry>), town_bits: many(BIT_LOOKS, (i, d) => based(bitKind(i), townBit(i, d), d === 1)),
  gable_house: many(8, gableHouse, (v) => smoke(v % 2 ? -1.5 : 1.5, (v % 3 === 1 ? 7.1 : 4.7) + 3.7, -2.2, 0.5, 0.25)), byre: many(3, byre), tithe_barn: one(titheBarn), tolbooth: one(tolbooth), town_hall: one(townHall), minster: one(minster), great_tower: one(greatTower), great_gate: one(greatGate), merchant_house: many(4, merchantHouse, (v) => smoke(v % 2 ? -1.55 : 1.55, merchantOf(v) + 4.7 + (v % 3) * 0.3, -1.9, 0.5, 0.3)), high_house: many(8, highHouse, (v) => smoke(v % 2 ? -1.55 : 1.55, highOf(v) + 4.7 + (v % 3) * 0.3, -1.9, 0.5, 0.3)), corner_front: many(6, cornerFront), outer_stair: many(4, outerStair), lane_arch: many(3, laneArch),
  ...VALE_KIT, ...OPEN_KIT, ...PACK_KIT, fresh_grave: many(3, freshGrave), boarded: many(2, boarded), hand_mark: many(3, handMark), shields: many(3, shields), drowned_nave: one(drownedNave),
  waystone: one(waystone), campfire: one(campfire, smoke(0, 1.5, 0, 0.13, 0.2)), tent: many(3, campTent),
  cottage: many(3, cottage, (v) => smoke(v === 1 ? -2.1 : 2.1, 5.6, -0.9)), longhouse: many(2, longhouse, () => smoke(2.2, 7.3, 0, 0.6)), storehouse: one(storehouse),
  well: one(well), field: many(2, field), windmill: one(windmill), smithy: one(smithy, smoke(1.7, 6.9, -0.9, 0.75, 0.75)), market: many(3, market), chapel: one(chapel),
  townhouse: many(3, townhouse, (v) => smoke(v === 1 ? -1.6 : 1.7, v === 2 ? 9.6 : 8.7, -1.4)), guildhall: many(2, guildhall, () => smoke(-3.6, 10.4, -1.6, 0.55)),
  palisade: many(3, palisade), palisade_gate: one(palisadeGate), stone_wall: many(3, stoneWall), stone_gate: one(stoneGate), watchtower: one(watchtower), round_tower: many(3, roundTower),
  keep: many(2, keep), grand_spire: one(grandSpire), statue: many(2, statue), banner: many(2, townBanner),
  metro_wall: many(3, metroWall), metro_gate: one(metroGate), metro_tower: many(3, metroTower), metro_house: many(3, metroHouse, (v) => smoke(v === 1 ? -1.6 : 1.7, [13.2, 14.4, 12.2][v]!, -1.4)),
  metro_keep: many(2, (v, d) => gild(keep(v, d))), metro_guildhall: many(2, (v, d) => gild(guildhall(v, d)), () => smoke(-3.6, 10.4, -1.6, 0.55)), metro_chapel: one((v, d) => gild(chapel(v, d))), metro_town_hall: one((v, d) => gild(townHall(v, d))), metro_minster: one((v, d) => gild(minster(v, d))), metro_great_tower: one((v, d) => gild(greatTower(v, d))), metro_great_gate: one((v, d) => gild(greatGate(v, d))),
  ruin_wall: many(3, ruinWall), ruin_house: many(3, ruinHouse), rubble: many(3, rubble),
  war_tent: many(3, warTent), spike_wall: many(3, spikeWall), spike_gate: one(spikeGate), ember_brazier: one(emberBrazier, smoke(0, 2.9, 0, 0.17, 0.85)), war_banner: many(2, warBannerPole), bone_totem: many(3, boneTotem),
  obsidian_wall: many(3, obsidianWall), obsidian_gate: one(obsidianGate), obsidian_tower: many(2, obsidianTower), dark_keep: many(2, darkKeep, () => smoke(0, 24, 0, 1.6, 0.95)),
  // Variant 2 is reserved for the Heartland.
  cinder_citadel: many(3, cinderCitadel, (v) => smoke(0, v === 2 ? 66 : 47, 0, v === 2 ? 4 : 2.8, 1)), lava_forge: one(lavaForge, smoke(-1.7, 8.3, -0.9, 0.95, 0.95)), cage: many(2, cage),
  ash_tower: one(ashTower, smoke(0, 14.6, 0, 0.9, 0.95)),
  // Wild scatter, modelled at scale 1 with the collider sizes from worldScatter() and valeScatter().
  tree: many(3, (v, d) => tree(6.4, 40 + v * 7, v === 1 ? AUTUMN : undefined, 0.36, d)), pine: many(3, (v, d) => pine(7.6, 60 + v * 5, v === 2 ? SICKLY : undefined, d, v === 2 ? 0.35 : 0.12)),
  deadtree: many(3, (v, d) => deadTree(5, 80 + v * 3, 0.34, d)), boulder: many(3, (v, d) => fieldstone(v, d ? 1 : 0)),
  bush: many(5, (v, d) => bush(v === 3 ? 0.7 : 1.05, 300 + v * 11, BUSHES[v]!, d)), oak: many(3, oak), beech: many(3, beech), fir: many(3, fir), snag: many(3, snag), birch: many(3, birch), willow: many(3, willow), webtree: many(3, webtree),
  obsidian: many(3, (v, d) => (d ? [part(shard(mulberry32(v + 5), 3.3, 0.6, 4, 0.12), { c: PAL.obsidian, v: 0.1, top: 0.3 })] : shards(3.2, 70 + v * 9, 5, v !== 1))),
};

/** Built by eye, settled since: what has a frame of timber leans a little, and its walls belly. All of a house goes along, so nothing comes apart. Centimetres to the metre. */
const SETTLED: Readonly<Partial<Record<string, number>>> = { cottage: 1.7, townhouse: 1.5, fine_house: 1.0, inn: 1.1, store: 1.4, longhouse: 1.2, lodge: 1.3, barn: 0.8, storehouse: 1.1, smithy: 0.9, stables: 1.3, warehouse: 0.9, harbour_house: 1.2, watch_house: 0.8 };
function settled(id: string, v: number, p: Prop): Prop {
  const k = ((SETTLED[id.replace(/_open$/, '')] ?? 0) / 100) * (BUILDS ? LEAN : 1);
  if (!k) return p;
  const a = v * 2.4 + id.length, x1 = Math.sin(a) * k, z1 = Math.cos(a) * k * 0.7;
  return p.map((q) => part(warp(q.poly, (x, y, z) => { const h = Math.max(0, y); return [x + x1 * h + (BUILDS ? 0 : 0.022) * Math.sin(h * 1.1), y, z + z1 * h + (BUILDS ? 0 : 0.016) * Math.sin(h * 0.9 + a)]; }), q.paint));
}
/**
 * What grows tall stands in the slope with its foot alone: round the trunk everything goes along with the ground, the more it lies
 * out from it the higher up, and at the height of a man the trunk is upright. `r` is half its thickness.
 */
const rooted = (r: number): NonNullable<Paint['foot']> => (x, y, z) => { const h = Math.max(0, y) / r, out = Math.min(1.3, Math.max(0, Math.hypot(x, z) / r - 1)), t = Math.min(1, Math.max(0, (h - 0.2 - 0.9 * out) / 2.7)); return 1 - t * t * (3 - 2 * t) * 0.35 - t * 0.65; };
const UPRIGHT = new Map<string, number>([...(['tree', 'pine', 'deadtree', 'obsidian', 'oak', 'beech', 'fir', 'snag', 'birch', 'willow', 'webtree'] as const), ...GROWTH_KINDS].flatMap((k): [string, number][] => { const { r, h } = growthDef(k); return h > 3.2 ? [[k, r * 0.72]] : []; }));
/** Trees of the continent whose foot stands in earth and grass, not in sand, snow or water; true: under needles. */
const EARTHY: Readonly<Partial<Record<string, boolean>>> = { redwood: true, mossoak: false, chestnut: false, fieldelm: false, poplar: false, hawthorn: false, appletree: false, rowan: false, seapine: true, spruce: true, larch: true, stormpine: true, gloamtree: false, blighttree: false, burnttree: false };
function planted(id: string, v: number, p: Prop, near: boolean): Prop {
  const r = UPRIGHT.get(id); if (!r) return p;
  const foot = rooted(r), up = p.map((q) => part(q.poly, { ...q.paint, foot: q.paint.foot ?? foot })), needles = EARTHY[id];
  return near && needles !== undefined ? [...up, ...earth(r * 1.05, Array.from({ length: 6 }, (_, i): [number, number] => [i * 1.05 + ((v * 7 + i * 5) % 6) * 0.08, 1]), needles, 0.6)] : up;
}
const seeing = (id: string, p: Prop, d: Detail): Prop => (hasEyes(id) ? [...p, ...eyes(id, p, d)] : p);
/** What is seen close by is built finely; its silhouette is not. */
const twice = (kit: Readonly<Record<KitId, KitEntry>>): Readonly<Record<KitId, KitEntry>> => Object.fromEntries(Object.entries(kit).map(([id, e]) => [id, { ...e, build: (v: number, d: Detail, plain = false) => based(id, planted(id, v, d === 0 && !plain ? settled(id, v, finely('near', () => seeing(id, e.build(v, d), d))) : seeing(id, e.build(v, d), d), d === 0 && !plain), d === 1) }])) as unknown as Record<KitId, KitEntry>;
/** What another way (materials/way.ts) builds by hand; everything else comes over through carpentry.ts, surfaces and palette. */
const other = (kit: Readonly<Record<KitId, KitEntry>>): Readonly<Record<KitId, KitEntry>> => {
  const now = { ...kit } as Record<string, KitEntry>, put = (id: KitId, build: (v: number, d: Detail) => Prop): void => { now[id] = { ...kit[id], build }; };
  if (GROWS) { put('boulder', things.boulder); put('stones', things.stones); put('mossstones', things.stones); put('mushrooms', (v, d) => kit.mushrooms.build(v, d).map((q) => part(xf(q.poly, { s: 0.42 }), q.paint))); }
  if (!BUILDS) return now as Record<KitId, KitEntry>;
  const { handy } = things;
  put('barrels', handy(things.barrels, 1.1)); put('cart', handy(things.cart, 1.05, 1.06)); put('crates', handy(things.crates, 1.02, 1.18)); put('fence', things.railFence); put('well', handy(things.well, 1.12)); put('market', handy(things.market, 1.03, 1.06, 0.92)); put('signpost', handy(things.signpost, 1.17, 1.1)); put('lamp_post', things.lampPost); put('shop_sign', (v, d) => handy((n, e) => things.shopSign(n, e).map((q) => part(xf(q.poly, { p: [0, -3, 0] }), q.paint)), 1.32)(v, d).map((q) => part(xf(q.poly, { p: [0, 3, 0] }), q.paint))); put('bunting', things.bunting);
  put('rosette', (v, d) => kit.rosette.build(v, d).map((q, i) => part(q.poly, { ...q.paint, c: i ? '#5d5a52' : '#7f7868' })));
  put('planter', handy((v, d) => things.pot(v, d, kit.planter.build), 1.2)); put('campfire', handy(things.campfire, 1.04, 1.2)); put('bandit_tent', things.camp); put('tent', things.camp); put('stone_gate', things.stoneGate); put('round_tower', things.drumTower); put('watchtower', things.lookout);
  put('palisade', things.palisade); put('palisade_gate', things.palisadeGate); put('spike_wall', things.abatis); put('spike_gate', things.abatisGate); put('ember_brazier', handy(things.basketFire, 1.2)); put('war_tent', things.hideTent); put('war_banner', handy(things.rag, 1.25));
  return now as Record<KitId, KitEntry>;
};
export const KIT: Readonly<Record<KitId, KitEntry>> = twice(other({ ...BASE, ...cityKit(BASE) }));

/** Kinds that never stand on the old frontier. */
const VALE_ONLY: ReadonlySet<string> = new Set<KitId>([...(Object.keys(VALE_KIT) as KitId[]), ...(Object.keys(OPEN_KIT) as KitId[]), ...(Object.keys(PACK_KIT) as KitId[]), 'fresh_grave', 'shields', 'drowned_nave', 'gibbet', 'bush', 'oak', 'beech', 'fir', 'snag', 'birch', 'willow', 'webtree', ...(Object.keys(DRESS_KIT) as KitId[]), ...(Object.keys(PLACE_KIT) as KitId[]), ...(Object.keys(HOST_KIT) as KitId[]), ...(Object.keys(FIND_KIT) as KitId[]), ...(Object.keys(BITS) as KitId[]), 'town_bits', 'gable_house', 'high_house', 'byre', 'tithe_barn', 'tolbooth', 'corner_front', 'outer_stair', 'lane_arch']);
/** Everything the frontier may need, wrecks aside. Briarvale names its own kinds. */
export const FRONTIER_KINDS: readonly KitId[] = (Object.keys(BASE) as KitId[]).filter((k) => !VALE_ONLY.has(k) && !isGrowth(k) && !(k in WONDER_KIT) && !(k in WONDER_PACKS));

/** Kinds a siege can visibly hurt. Waystone and storehouse always stand: respawn and quests depend on them. */
const HURT: ReadonlySet<StructureKind> = new Set(['cottage', 'longhouse', 'smithy', 'market', 'chapel', 'townhouse', 'guildhall', 'windmill', 'field', 'well', 'palisade', 'palisade_gate', 'stone_wall', 'stone_gate', 'watchtower', 'round_tower', 'keep', 'grand_spire', 'statue', 'banner']);
const SKYLINE: ReadonlySet<StructureKind> = new Set(['keep', 'grand_spire', 'palisade_gate', 'stone_gate', 'great_gate', 'minster', 'great_tower', 'town_hall', 'merchant_house']);
/** Share of buildings at levels 1, 2 and 3 for each stage of town damage. */
const SPREAD = [[0, 0, 0], [0.45, 0, 0], [0.42, 0.46, 0], [0.1, 0.36, 0.54]] as const;

/** How badly this one building is hit. Steady per slot, so a town decays building by building instead of reshuffling. */
export function harmOf(s: Structure, damage: 0 | 1 | 2 | 3): Harm {
  if (damage === 0 || !HURT.has(s.kind)) return 0;
  if (SKYLINE.has(s.kind)) return damage;
  const [a, b, c] = SPREAD[damage], r = ((s.seed >> 5) % 1000) / 1000;
  return r < c ? 3 : r < c + b ? 2 : r < c + b + a ? 1 : 0;
}

/** Which model stands for a structure. */
export function kitFor(s: Structure, ai: boolean, throne: boolean, tier: number): { id: KitId; variant: number } {
  const id: KitId = s.kind === 'watchtower' && ai ? 'ash_tower' : (!ai && tier >= 4 && METRO[s.kind]) || s.kind, e = KIT[id];
  if (id === 'cinder_citadel') return { id, variant: throne ? 2 : s.seed % 2 };
  return { id, variant: s.seed % e.variants };
}

/** Instance scale: exactly how structureColliders() applies `s`, so nothing is wider than what blocks you. */
export function structureScale(s: Structure, out: { x: number; y: number; z: number }): void {
  // What grows has no footprint of its own and is as large as it is.
  const k = FOOTPRINTS[s.kind]?.k;
  if (k === 'box') { out.x = s.s; out.y = 1; out.z = 1; } else if (k === 'gate') { out.x = out.y = out.z = 1; } else { out.x = out.y = out.z = s.s; }
}
