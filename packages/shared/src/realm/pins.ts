import type { RegionId } from '../continent/api.ts';

/**
 * What stays where it is when the land changes. Written by scripts/settle.ts, and to be read by people: a line that differs is a place that has moved.
 * `sites`: the stand-ins for camps, ruins and landmarks the land does not have (ground.ts). They are sought as far as possible from all others,
 * so that one landmark that moves would send all of them across the country, and with them every place that lies by one.
 * `places`: areas whose own rule would put them where nobody gets to on foot; this is the nearest spot where one does.
 */
export interface Pins { readonly sites?: Readonly<Record<string, readonly [x: number, z: number]>>; readonly places?: Readonly<Record<string, readonly [x: number, z: number]>> }
/** Where the walk over the land says yes and real feet do not get to, or only by a long way round (scripts/reach.ts): nobody and nothing is laid down within SHUN_M of it. */
export const SHUNNED: Readonly<Partial<Record<RegionId, readonly (readonly [x: number, z: number])[]>>> = {
  amberveldt: [[2323, -246], [3702, 873]],
  cinderlands: [[2766, -3073]],
  gloamwood: [[-2051, -2360], [-2599, -2990]],
  stormcrown: [[722, -1586]],
};
/** Countries whose land has its new shape (`STAGES` in scripts/worldgen/sculpt.py): there the rule for walls holds for everything that is laid out. */
export const SHAPED: readonly RegionId[] = ['hollowdown', 'skerrow', 'highmarch', 'amberveldt', 'jadewater', 'sunscar', 'frostmere', 'gloamwood', 'palewaste', 'cinderlands', 'stormcrown', 'wyrmspine', 'riven'];
export const PINS: Readonly<Partial<Record<RegionId, Pins>>> = {
  hollowdown: {
    sites: { hollowdown_harbour_1: [-2432, 2048], hollowdown_ruin_4: [-2688, 2048] },
  },
  sallowfen: {
    sites: { sallowfen_camp_4: [-3072, 4352], sallowfen_gate_1: [-3072, 4736], sallowfen_landmark_4: [-1884, 3526], sallowfen_ruin_4: [-2944, 3968] },
  },
  elderwood: {
    sites: { elderwood_camp_4: [-4107, 1025], elderwood_gate_1: [-4135, -270], elderwood_landmark_4: [-2863, 384], elderwood_ruin_4: [-4110, -663] },
  },
  skerrow: {
    sites: { skerrow_bridge_1: [-4340, -2957], skerrow_camp_4: [-3614, -2325], skerrow_gate_1: [-4013, -3144], skerrow_landmark_4: [-4501, -2455], skerrow_ruin_4: [-3200, -2176] },
    places: { blowhole: [-3209, -2186], bone_yard: [-3607, -1972], goat_rigs: [-3346, -2071] },
  },
  dawnreach: {
    sites: { dawnreach_camp_4: [-1174, -886], dawnreach_gate_1: [-2175, -672], dawnreach_harbour_1: [-896, -1152], dawnreach_landmark_4: [-1103, -1417], dawnreach_ruin_4: [-2473, -296] },
  },
  highmarch: {
    sites: { highmarch_camp_4: [260, 104], highmarch_gate_1: [-426, -1051], highmarch_harbour_1: [128, -1152], highmarch_landmark_4: [-123, 926], highmarch_ruin_4: [653, 561] },
    places: { cold_grazing: [100, -1103], north_gate: [-444, -1031] },
  },
  amberveldt: {
    sites: { amberveldt_bridge_1: [2552, 776], amberveldt_camp_4: [2688, 512], amberveldt_gate_1: [1920, 640], amberveldt_harbour_1: [2816, -256], amberveldt_landmark_4: [2293, 2112], amberveldt_ruin_4: [3072, 1024] },
  },
  jadewater: {
    sites: { jadewater_camp_4: [1173, 3269], jadewater_gate_1: [520, 2063], jadewater_landmark_4: [1792, 3712], jadewater_ruin_4: [-188, 2719] },
    places: { landing: [-59, 4454] },
  },
  sunscar: {
    sites: { sunscar_bridge_1: [3077, 2682], sunscar_camp_4: [4096, 3328], sunscar_gate_1: [3182, 3574], sunscar_harbour_1: [3968, 4474], sunscar_landmark_4: [4443, 2968], sunscar_ruin_4: [3072, 3200] },
    places: { dry_side: [1989, 3764] },
  },
  frostmere: {
    sites: { frostmere_camp_4: [-359, -1784], frostmere_gate_1: [-512, -3194], frostmere_harbour_1: [256, -3072], frostmere_landmark_4: [0, -3712], frostmere_ruin_4: [-621, -3489] },
  },
  gloamwood: {
    sites: { gloamwood_camp_4: [-2193, -3292], gloamwood_gate_1: [-2590, -2379], gloamwood_harbour_1: [-3200, -3712], gloamwood_landmark_4: [-2816, -3200], gloamwood_ruin_4: [-3211, -2624] },
  },
  palewaste: {
    sites: { palewaste_bridge_1: [-640, -4864], palewaste_camp_4: [-1929, -4766], palewaste_gate_1: [-923, -4374], palewaste_harbour_1: [-640, -4864], palewaste_landmark_4: [623, -4316], palewaste_ruin_4: [-1275, -4230] },
  },
  cinderlands: {
    sites: { cinderlands_bridge_1: [3135, -2519], cinderlands_camp_4: [3607, -4014], cinderlands_gate_1: [4000, -4453], cinderlands_landmark_4: [4515, -3680], cinderlands_ruin_4: [4121, -3320] },
    places: { looking_glass: [3263, -3781], old_mother: [2818, -3045], sweepings: [3639, -4279] },
  },
  stormcrown: {
    sites: { stormcrown_bridge_1: [896, -1536], stormcrown_camp_4: [930, -513], stormcrown_gate_1: [987, -486], stormcrown_harbour_1: [896, -1536], stormcrown_landmark_4: [1036, -1024], stormcrown_ruin_4: [1132, 309] },
    places: { dry_camp: [1083, 331], drying_ground: [813, -1754], folds: [1004, -993], iron_gate: [1093, -267], last_pitch: [1491, -1415], long_drive: [1216, -138], near_cloud: [1370, -183], rod_ridge: [870, -176], stone_choir: [797, -968], widow_tarn: [935, -1557] },
  },
  wyrmspine: {
    sites: { wyrmspine_bridge_1: [1920, -3072], wyrmspine_camp_4: [1280, -3584], wyrmspine_gate_1: [1792, -1920], wyrmspine_harbour_1: [1920, -3072], wyrmspine_landmark_4: [2155, -2759], wyrmspine_ruin_4: [1360, -2473] },
    places: { counterpane: [927, -3549], long_jaw: [2002, -2784], marrow_run: [1929, -3064], small_of_back: [1417, -2706], the_table: [1475, -3227], waiting_room: [1430, -4088] },
  },
  riven: {
    sites: { riven_bridge_1: [4737, 254], riven_camp_4: [4096, -256], riven_gate_1: [4229, 256], riven_harbour_1: [2944, -1024], riven_landmark_4: [4467, 108], riven_ruin_4: [3461, -92] },
  },
};
