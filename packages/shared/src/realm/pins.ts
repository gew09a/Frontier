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
  cinderlands: [[2766, -3073]],
  skerrow: [[-3423, -3576], [-3420, -3576], [-3627, -3421], [-3621, -3417], [-3468, -3448], [-3475, -3443], [-3660, -3584], [-3666, -3588], [-3599, -3495], [-3575, -3496], [-3519, -3541], [-3720, -3640], [-3545, -3606], [-3483, -3498], [-4598, -3303], [-3541, -3530], [-3549, -3547], [-3425, -3556], [-3619, -3420], [-3629, -3405], [-3473, -3443], [-3453, -3445], [-3665, -3593], [-3680, -3583], [-4653, -3371], [-4611, -3362], [-3717, -3644], [-3707, -3628], [-3736, -3633], [-3577, -3401], [-3592, -3388], [-3515, -3443], [-3375, -3456], [-3755, -3566], [-3604, -3574], [-3472, -3355], [-4638, -3330], [-4592, -3530], [-3592, -3510], [-3589, -3507], [-3466, -3462], [-3458, -3453], [-3639, -3475], [-3626, -3484], [-3495, -3425], [-3491, -3427], [-3544, -3488], [-3411, -3459], [-3445, -3400], [-3729, -3645], [-3566, -3402], [-3494, -3509], [-4595, -3312], [-3542, -3517], [-3550, -3534], [-3596, -3513], [-3617, -3515], [-3457, -3459], [-3441, -3465], [-3635, -3482], [-3647, -3468], [-3498, -3426], [-3478, -3422], [-4653, -3315], [-3720, -3658], [-3735, -3643], [-3703, -3652], [-3626, -3436], [-3641, -3423], [-3567, -3434], [-3422, -3492], [-3678, -3631], [-3662, -3620], [-3473, -3546], [-3759, -3607], [-4540, -3519], [-4688, -3323], [-4618, -3499], [-4586, -3389], [-4575, -3407], [-3420, -3407], [-3416, -3406], [-3447, -3604], [-3446, -3598], [-3481, -3578], [-3475, -3575], [-3580, -3619], [-3588, -3611], [-3480, -3375], [-3401, -3452], [-3394, -3409], [-3716, -3630], [-3492, -3330], [-3494, -3497], [-4608, -3302], [-3560, -3543], [-3562, -3525], [-3416, -3407], [-3422, -3386], [-3444, -3596], [-3426, -3604], [-3481, -3574], [-3459, -3575], [-3575, -3616], [-3593, -3607], [-4598, -3409], [-3726, -3630], [-3715, -3613], [-3744, -3619], [-3377, -3495], [-3518, -3359], [-3584, -3458], [-3633, -3587], [-4667, -3378], [-4680, -3395], [-4556, -3465], [-3463, -3408], [-3460, -3407], [-3606, -3425], [-3614, -3431], [-3389, -3521], [-3381, -3517], [-3354, -3432], [-3365, -3420], [-3352, -3485], [-3557, -3610], [-3608, -3454], [-3704, -3641], [-3504, -3523], [-3481, -3488], [-4588, -3296], [-3527, -3513], [-3529, -3496], [-3456, -3402], [-3441, -3415], [-3612, -3434], [-3595, -3437], [-3382, -3522], [-3398, -3509], [-3364, -3430], [-3372, -3447], [-4559, -3347], [-3694, -3636], [-3683, -3620], [-3699, -3612], [-3437, -3517], [-3402, -3384], [-3413, -3397], [-3720, -3583], [-4615, -3381], [-4609, -3402]],
  stormcrown: [[722, -1586]],
};
/** Countries whose land has its new shape (`STAGES` in scripts/worldgen/sculpt.py): there the rule for walls holds for everything that is laid out. */
export const SHAPED: readonly RegionId[] = ['skerrow', 'highmarch', 'cinderlands', 'stormcrown', 'wyrmspine', 'riven'];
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
    places: { blowhole: [-3209, -2186], bone_yard: [-3607, -1972], cape: [-3720, -3340], goat_rigs: [-3346, -2071] },
  },
  dawnreach: {
    sites: { dawnreach_camp_4: [-1174, -886], dawnreach_gate_1: [-2175, -672], dawnreach_harbour_1: [-896, -1152], dawnreach_landmark_4: [-1103, -1417], dawnreach_ruin_4: [-2473, -296] },
  },
  highmarch: {
    sites: { highmarch_camp_4: [260, 104], highmarch_gate_1: [-426, -1051], highmarch_harbour_1: [128, -1152], highmarch_landmark_4: [-123, 926], highmarch_ruin_4: [653, 561] },
    places: { cold_grazing: [100, -1103], north_gate: [-444, -1031] },
  },
  amberveldt: {
    sites: { amberveldt_bridge_1: [2560, 768], amberveldt_camp_4: [2688, 512], amberveldt_gate_1: [1920, 640], amberveldt_harbour_1: [2816, -256], amberveldt_landmark_4: [2293, 2112], amberveldt_ruin_4: [3072, 1024] },
  },
  jadewater: {
    sites: { jadewater_camp_4: [1173, 3269], jadewater_gate_1: [520, 2069], jadewater_landmark_4: [1792, 3712], jadewater_ruin_4: [-194, 2719] },
  },
  sunscar: {
    sites: { sunscar_bridge_1: [3077, 2682], sunscar_camp_4: [4096, 3328], sunscar_gate_1: [3182, 3574], sunscar_harbour_1: [3968, 4480], sunscar_landmark_4: [4443, 2968], sunscar_ruin_4: [3072, 3200] },
  },
  frostmere: {
    sites: { frostmere_camp_4: [-359, -1784], frostmere_gate_1: [-512, -3200], frostmere_harbour_1: [256, -3072], frostmere_landmark_4: [0, -3712], frostmere_ruin_4: [-629, -3497] },
  },
  gloamwood: {
    sites: { gloamwood_camp_4: [-2193, -3292], gloamwood_gate_1: [-2590, -2379], gloamwood_harbour_1: [-3200, -3712], gloamwood_landmark_4: [-2816, -3200], gloamwood_ruin_4: [-3211, -2624] },
  },
  palewaste: {
    sites: { palewaste_bridge_1: [-640, -4864], palewaste_camp_4: [-1792, -4992], palewaste_gate_1: [-923, -4374], palewaste_harbour_1: [-640, -4864], palewaste_landmark_4: [623, -4316], palewaste_ruin_4: [-1275, -4230] },
  },
  cinderlands: {
    sites: { cinderlands_bridge_1: [3135, -2519], cinderlands_camp_4: [3607, -4014], cinderlands_gate_1: [4000, -4453], cinderlands_landmark_4: [4515, -3680], cinderlands_ruin_4: [4121, -3320] },
    places: { looking_glass: [3263, -3781], old_mother: [2818, -3045], sweepings: [3639, -4279] },
  },
  stormcrown: {
    sites: { stormcrown_bridge_1: [896, -1536], stormcrown_camp_4: [930, -513], stormcrown_gate_1: [987, -486], stormcrown_harbour_1: [896, -1536], stormcrown_landmark_4: [1036, -1024], stormcrown_ruin_4: [1132, 309] },
    places: { dry_camp: [1083, 331], drying_ground: [813, -1754], folds: [1004, -993], iron_gate: [1093, -267], last_pitch: [1491, -1415], ledges: [1347, -1485], long_drive: [1216, -138], near_cloud: [1370, -183], rod_ridge: [870, -176], widow_tarn: [935, -1557] },
  },
  wyrmspine: {
    sites: { wyrmspine_bridge_1: [1920, -3072], wyrmspine_camp_4: [1280, -3584], wyrmspine_gate_1: [1792, -1920], wyrmspine_harbour_1: [1920, -3072], wyrmspine_landmark_4: [2155, -2759], wyrmspine_ruin_4: [1360, -2473] },
    places: { counterpane: [927, -3549], long_jaw: [2002, -2784], marrow_run: [1929, -3064], small_of_back: [1417, -2706], the_table: [1475, -3227], waiting_room: [1430, -4088] },
  },
  riven: {
    sites: { riven_bridge_1: [4737, 254], riven_camp_4: [4096, -256], riven_gate_1: [4229, 256], riven_harbour_1: [2944, -1024], riven_landmark_4: [4467, 108], riven_ruin_4: [3461, -92] },
    places: { catch: [3934, -932] },
  },
};
