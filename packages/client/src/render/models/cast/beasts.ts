import type { Role } from './role.ts';

/**
 * Which animal, monster or plant of the game is played by which model (docs/art-cast.md has the same as a table, with reasons, and with what is
 * still missing). `height`: metres at scale 1, horns and ears included; the numbers of a fight, reach and speed stay what the server says.
 *
 * A body of the old bestiary often plays creatures it was never made for: a bear that is an ape, a bat that is a harpy. Those are named one by one
 * in `BY_NAME`, and it goes first. Whoever is not in here keeps his old body: a model that does not fit is worse than none.
 */
type Tint = NonNullable<Role['tint']>;
const WARM = '#ffe2c0', COLD = '#dfe6ee', GREEN = '#d6f0b8', EMBER = '#ffc48a';
/** From this lightness on (linear) a dark body is horn, tooth or claw. A light one, a goat, a stag, only keeps its white. */
const HORN = 0.11, WHITE = 0.45;
/** `at`: where a bite or a spell begins, seen from the bone `from`, in metres of the model. */
const as = (model: string, height: number, from: string, at: readonly [number, number, number], more: Partial<Role> = {}): Role => ({ worn: [model], height, muzzle: { bone: from, at }, rim: WARM, rimStrength: 0.4, keeps: HORN, ...more });
/** In another coat: a hue, how much of it (a third to a half: the painting has to stay a painting), and how light it is. */
const dyed = (r: Role, hex: string, k: number, shade = 1, more: Partial<Role> = {}): Role => ({ ...r, tint: [hex, k] satisfies Tint, shade, ...more });
const tall = (r: Role, height: number, more: Partial<Role> = {}): Role => ({ ...r, height, ...more });
/** The tints of the tables were made for bodies of one colour. On painted ones less of it says the same. */
export const coat = (tint: Role['tint']): Role['tint'] => tint && [tint[0], Math.min(0.42, tint[1] * 0.8)];

const wolf = as('grey_wolf', 1.32, 'head', [0, -0.04, 0.3]), bear = as('cave_bear', 1.75, 'head', [0, -0.1, 0.45]), boar = as('boar', 1.25, 'head', [0, -0.05, 0.35]), tusker = as('bristleback', 1.45, 'head', [0, -0.05, 0.45]), cur = as('grey_wolf', 1.25, 'head', [0, -0.04, 0.3]);
const stag = as('stag', 2.4, 'head', [0, 0, 0.25], { keeps: WHITE, tint: ['#70553f', 0.45], shade: 1.15 }), goat = as('goat', 1.3, 'head', [0, 0, 0.2], { keeps: WHITE }), rat = as('dire_rat', 1.1, 'head', [0, 0, 0.3]), bat = as('giant_bat', 1.5, 'head', [0, 0, 0.15], { lift: 0.7 }), hound = as('hound', 1.2, 'head', [0, 0, 0.15], { keeps: WHITE });
const crab = as('shore_crab', 1.55, 'root', [0, 0.4, 0.5]), hulk = as('barrel_crab', 2, 'root', [0, 0.6, 0.7]), spider = as('cave_spider', 1.2, 'fangL', [0, 0, 0.1]), brood = as('broodmother', 1.5, 'head', [0, 0, 0.2]), beetle = as('horned_beetle', 1.35, 'head', [0, 0, 0.4]), scorpion = as('sand_scorpion', 1.75, 'root', [0, 0.5, 0.8]);
const slime = as('green_slime', 1.15, 'root', [0, 0.4, 0.6], { rim: GREEN }), king = as('king_slime', 1.45, 'head', [0, 0, 0.5], { rim: GREEN }), mud = as('mud_goo', 2, 'head', [0, 0, 0.3]), ember = as('ember_slime', 1.35, 'head', [0, 0, 0.4], { rim: EMBER }), frost = as('frost_slime', 1.5, 'head', [0, 0, 0.4], { rim: COLD });
const digger = as('kobold_digger', 1.55, 'handR', [0, 0, 0.3]), slinger = as('kobold_slinger', 1.5, 'handR', [0, 0, 0.2]), trapper = as('kobold_trapper', 1.7, 'handR', [0, 0, 0.4]), candle = as('kobold_candle_shaman', 2.2, 'gripR', [0, 0.4, 0], { rim: EMBER }), chief = as('kobold_chief', 2.2, 'handR', [0, 0, 0.3]);
const lizard = as('lizard_spearman', 2.05, 'handR', [0, 0, 0.6]), harpy = as('harpy', 1.95, 'head', [0, 0, 0.2]), griffin = as('griffin', 2.4, 'head', [0, 0, 0.3]), toad = as('toad_thief', 1.5, 'handR', [0, 0, 0.3], { rim: GREEN });
const wyvern = as('wyvern', 2.8, 'head', [0, 0, 0.45]), drake = as('elder_drake', 3.3, 'head', [0, 0, 0.6]);
const sprout = as('thornling', 2.1, 'handR', [0, 0, 0.2], { rim: GREEN }), stump = as('old_stump', 4, 'chest', [0, 0.3, 0.5], { rim: GREEN }), mole = as('tunnel_mole', 1.6, 'head', [0, 0, 0.3]);
/** Of the Empire's own beasts these belong to the wilds as well. */
const vulture = as('carrion_vulture', 1.6, 'head', [0, 0.05, 0.2]), tick = as('blood_tick', 0.95, 'head', [0, 0, 0.15]), gore = as('gore_stag', 2.75, 'head', [0, 0, 0.3], { rim: '#ff9a7a', rimStrength: 0.7 });
const crow = as('crow', 1.25, 'head', [0, 0, 0.06], { keeps: 0.2 }), cock = as('rooster', 1.3, 'head', [0, 0, 0.08]), hen = as('chicken', 0.62, 'head', [0, 0, 0.08]), frog = as('frog', 1.15, 'head', [0, 0, 0.1], { rim: GREEN, tint: ['#5c5a40', 0.6], shade: 0.6, keeps: 0 });

const each = (ids: readonly string[], r: Role | null): Record<string, Role | null> => Object.fromEntries(ids.map((id) => [id, r]));

/** Bodies of the bestiary, by the name they have there (EnemyDef.body, or the enemy's own id). */
export const BODIES: Readonly<Record<string, Role>> = {
  wolf, snow_wolf: tall(wolf, 1.36), greymaw: tall(wolf, 1.42), bear, boar, stag, elder_stag: tall(stag, 2.6), goat, ram: tall(goat, 1.35), treant: stump, carrion_bird: vulture,
  bat_swarm: bat, beetle, crab_giant: crab, boat_crab: hulk, spinner: spider, spiderling: tall(spider, 0.95), silkmother: brood, scorpion, scorpion_giant: tall(scorpion, 3), ooze: slime,
  burrowkin: digger, fusetosser: slinger, tallowick: candle, bogling: toad, lizard_hunter: lizard, harpy, marchwing: griffin, frog_giant: frog,
  drake: wyvern, drakeling: tall(wyvern, 1.9), drake_crested: drake, drake_spined: drake, wyrm: tall(drake, 6.2), wyrm_horned: tall(drake, 6.2),
  // Peaceful, and drawn as somebody one can talk to or pick up.
  hound, hound_pale: dyed(hound, '#bfe4ee', 0.7, 1.2, { rim: '#bfe4ee' }), lost_hen: hen,
};
/** Single creatures, by their id. Null: here the model of their body does not fit, the old one does. */
export const BY_NAME: Readonly<Record<string, Role | null>> = {
  // ── The front: every kind has a plain name there, and its coat says what the name says. Ordinary beasts have the colours of beasts. ──
  'front:wild_low_wolf': dyed(wolf, '#8a6a48', 0.45, 1.15), 'front:wild_trunk_wolf': dyed(wolf, '#54493c', 0.4, 0.85), 'front:wild_pass_wolf': dyed(wolf, '#b4b8bc', 0.55, 1.7, { rim: COLD }), 'front:wild_table_wolf': dyed(tall(wolf, 1.36), '#6e4a3a', 0.4, 0.9), 'front:wild_dyke_wolf': dyed(wolf, '#6a6a5c', 0.4), 'front:wild_weir_wolf': dyed(wolf, '#66717a', 0.4, 1.1),
  'front:old_offbeat': dyed(tall(wolf, 1.42), '#9a9c9e', 0.5, 1.5), 'front:old_ninth_hound': dyed(tall(wolf, 1.42), '#4a3430', 0.5, 0.65, { rim: '#ff8a5a', rimStrength: 0.8 }),
  // Dogs that were hyenas. Whoever is against us is a wolf in another coat, and a small one if he belongs to somebody; the dog with the collar lives with us.
  'front:wild_slag_dog': dyed(wolf, '#3a3436', 0.5, 0.55), 'front:wild_wrack_hound': dyed(cur, '#7a7264', 0.4, 1.15), 'front:wild_sump_hound': dyed(tall(wolf, 1.36), '#5c5844', 0.4, 0.9), 'front:wild_wall_dog': dyed(tall(wolf, 1.36), '#7e5a3c', 0.45), 'front:cave_grass': dyed(tall(wolf, 1.36), '#6a5240', 0.4, 0.9), 'front:dog': dyed(cur, '#8a6444', 0.5, 1.25), 'front:drove_dog': dyed(cur, '#6e5c42', 0.45, 1.1), 'dawnreach:kennel_hound': dyed(cur, '#8a6a48', 0.45, 1.2), 'cinderlands:cinder_hound': tall(wolf, 1.36),
  'front:wild_bark_bear': dyed(bear, '#6e4c32', 0.4), 'front:wild_grey_uncle': dyed(tall(bear, 2.4), '#85827e', 0.5, 1.35), 'front:old_nobodys_bear': dyed(bear, '#38332f', 0.5, 0.5), 'front:old_sunk_cost': dyed(bear, '#5e573e', 0.4, 0.85),
  // Old ones have tusks as long as an arm, and spears in their backs that did not help.
  'front:wild_mast_hog': dyed(boar, '#6a4e36', 0.35), 'front:wild_soot_hog': dyed(boar, '#38322f', 0.5, 0.6), 'front:wild_orchard_hog': dyed(boar, '#7e5240', 0.4, 1.1), 'front:old_mother_of_hams': dyed(boar, '#a87a68', 0.5, 1.6), 'front:wild_thatchback': dyed(tall(tusker, 1.6), '#8f7444', 0.35, 1.1), 'front:old_slagtooth': dyed(tusker, '#3a3230', 0.5, 0.6), 'front:old_fullstop': dyed(tusker, '#a09a90', 0.5, 1.5), 'hollowdown:f_hedgefather': tusker,
  'front:wild_ember_stag': dyed(stag, '#66412f', 0.6, 0.95), 'front:wild_moss_hind': dyed(stag, '#635238', 0.6, 1.05), 'front:wild_crown_hind': dyed(tall(stag, 2.6), '#5f4d41', 0.7, 0.95), 'front:wild_stubble_stag': dyed(stag, '#7d6a48', 0.65, 1.25), 'front:wild_spray_stag': dyed(stag, '#7d7a72', 0.65, 1.3), 'front:old_red_crown': gore, 'front:old_last_sheaf': null,
  // Nobody has hunted this one: rare, and white from head to hoof.
  'front:wild_unhunted': dyed(tall(stag, 2.6), '#efe9dc', 0.85, 2.3, { rim: '#ffffff', rimStrength: 0.7 }), 'front:old_wet_crown': dyed(tall(stag, 2.6), '#5f7a86', 0.7, 1.15, { rim: '#a9e0ea', rimStrength: 0.6 }),
  'front:wild_shawl': dyed(bat, '#6a5040', 0.3), 'front:wild_flue_bats': dyed(bat, '#403a44', 0.45, 0.7), 'front:wild_camp_follower': dyed(rat, '#5a4a40', 0.3),
  'front:wild_tar_beetle': dyed(beetle, '#302e33', 0.5, 0.6), 'front:wild_icicle': dyed(beetle, '#8a8c88', 0.5, 1.4), 'front:wild_candle_beetle': dyed(beetle, '#8e3f22', 0.5, 1.1, { rim: EMBER, rimStrength: 0.7 }), 'front:wild_bark_beetle': dyed(beetle, '#6a5538', 0.45), 'front:wild_tongs': dyed(scorpion, '#403a3e', 0.45, 0.7),
  'front:wild_nugget': dyed(tall(beetle, 2.1), '#d8a83c', 0.7, 1.3, { rim: '#ffe9a0', rimStrength: 0.8 }), 'front:wild_loom_spinner': dyed(brood, '#d8a83c', 0.65, 1.2, { rim: '#ffe9a0', rimStrength: 0.8 }),
  'front:wild_lodger': dyed(tall(spider, 2.6), '#4a5566', 0.25), 'front:wild_chaff_tick': tick, 'front:wild_salt_mite': dyed(tall(spider, 0.95), '#cfcac0', 0.6, 2.2),
  'front:wild_churn': dyed(mud, '#5e4a36', 0.3), 'front:wild_leechling': dyed(tall(slime, 1.4), '#6a2f34', 0.55), 'front:wild_paddy_drake': dyed(tall(wyvern, 1.9), '#4f7a3a', 0.5), 'front:wild_hearth_drake': dyed(tall(wyvern, 1.9), '#8f3222', 0.5), 'front:wild_table_drake': dyed(wyvern, '#5e3428', 0.5, 0.8), 'front:wild_withy': dyed(sprout, '#5a5a38', 0.3), 'front:wild_toll_crow': dyed(crow, '#34343c', 0.7, 0.7), 'front:wild_ash_crow': dyed(crow, '#7b787c', 0.75, 1.3), 'front:wild_oath_crow': dyed(crow, '#3a2c30', 0.75, 0.65, { rim: '#ff8a5a' }),
  ...each(['front:wild_tide_jelly', 'front:cave_fen_last1', 'front:cave_fen_last2', 'front:cave_fen_last3', 'front:great_ninth_guest', 'front:wild_scree_owl', 'front:wild_painted_owl'], null),
  // Too tall for a stump: these are oaks.
  ...each(['harold', 'elderwood:mother_of_rows', 'skerrow:figurehead', 'front:great_nine_oaks'], null), 'jadewater:strangler': sprout,

  // Not Empire yet, whatever they look like: gulls are white.
  'front:wild_gravel_gull': null,

  // ── The Aldermark ──
  ...each(['frostmere:shore_wolf', 'palewaste:table_wolf', 'stormcrown:summit_wolf', 'frostmere:f_white_silence'], dyed(tall(wolf, 1.36), '#d6dce2', 0.65, 2.4, { rim: COLD })), 'palewaste:f_kings_hound': dyed(tall(wolf, 1.36), '#a9c4d8', 0.6, 1.9, { rim: COLD }),
  ...each(['frostmere:lake_bear', 'palewaste:shelf_bear', 'palewaste:mister_muff'], dyed(bear, '#e4e0d6', 0.7, 3.2, { rim: COLD })), 'frostmere:rime_hog': dyed(boar, '#d6dce2', 0.55, 2, { rim: COLD }),
  // Sheep and cattle that were made out of a ram.
  ...each(['hollowdown:prize_tup', 'hollowdown:tethera', 'hollowdown:pale_tup', 'amberveldt:clay_ram', 'palewaste:shawl_ram', 'highmarch:shaggy_bull', 'highmarch:ninth_cow', 'highmarch:f_tenth_cow'], null), 'frostmere:mouser': null,
  ...each(['sallowfen:slub', 'sallowfen:lost_property'], tall(mud, 1.7)), ...each(['cinderlands:vent_ooze', 'cinderlands:aunt_clinker'], dyed(ember, '#ffffff', 0)), 'sunscar:brine_heart': frost, ...each(['dawnreach:vat_nine', 'wyrmspine:tallow_alderman'], king), 'riven:mattress': null,
  'highmarch:gallery_kin': trapper, 'wyrmspine:night_borer': mole, 'wyrmspine:night_foreman': chief,
  ...each(['magistrate', 'dawnreach:letter_crow', 'highmarch:roof_crow', 'frostmere:gut_crow', 'gloamwood:undertaker', 'stormcrown:storm_crow'], dyed(crow, '#34343c', 0.7, 0.75)), 'hollowdown:prize_cockerel': cock,
};
/**
 * Small animals here for the eye only (env/vale/herd.ts), by the names they have there. `usual`: how large ours are drawn, so that a small one
 * stays a small one. Larger than life, as ours are: a squirrel as big as a squirrel is two pixels in the grass.
 */
export interface Small { readonly role: Role; readonly usual: number }
const small = (role: Role, usual: number, ...names: readonly string[]): Record<string, Small> => { const s = { role, usual }; return Object.fromEntries(names.map((n) => [n, s])); };
const farm = (model: string, height: number, more: Partial<Role> = {}): Role => as(model, height, 'head', [0, 0, 0.08], { keeps: WHITE, ...more });
const bird = farm('songbird', 0.32, { flaps: true }), black = dyed(as('crow', 0.46, 'head', [0, 0, 0.05], { flaps: true }), '#34343c', 0.7, 0.75), cat = dyed(farm('cat', 0.56), '#86694e', 0.6, 0.85), /** Bay and dun: the chestnut they come in is orange in every light of ours. */ horse = dyed(farm('horse', 2.15), '#544439', 0.82, 0.72), duck = farm('duck', 0.52), hens = farm('chicken', 0.56);
export const SMALL: Readonly<Record<string, Small>> = {
  ...small(dyed(farm('rabbit', 0.55), '#86725a', 0.65, 0.85), 1.7, 'rabbit', 'rabbitRun'), ...small(dyed(farm('squirrel', 0.5), '#75523c', 0.65, 0.8), 2.6, 'squirrel', 'squirrelEat', 'squirrelRun'), ...small(farm('frog', 0.34), 2.4, 'frog', 'frogLeap'), ...small(dyed(farm('fox', 0.75), '#7c5640', 0.5), 1, 'fox'),
  ...small(dyed(tall(stag, 1.95), '#6b5745', 0.65, 1.05), 1.05, 'deer', 'deerRun', 'stag', 'stagRun'),
  ...small(bird, 1.9, 'jay', 'jayFly'), ...small(dyed(bird, '#8a7050', 0.8), 1.9, 'sparrow', 'sparrowFly'), ...small(dyed(tall(bird, 0.36), '#7f848e', 0.8, 0.7), 1.4, 'pigeon', 'pigeonFly'), ...small(black, 1.4, 'crow', 'crowFly'),
  ...small(hens, 1.2, 'hen', 'henPeck'), ...small(dyed(hens, '#8a4a2c', 0.7, 0.6, { keeps: 0 }), 1.2, 'henRed', 'henRedPeck'), ...small(duck, 1.4, 'drake'), ...small(dyed(duck, '#8a6a48', 0.75), 1.4, 'duck'),
  ...small(dyed(farm('cow', 1.5), '#6f5645', 0.7, 0.8), 1, 'cow', 'cowGraze'), ...small(farm('sheep', 1), 1, 'sheep'), ...small(goat, 1.1, 'goat'), ...small(farm('pig', 0.85), 1, 'pig'),
  ...small(tall(rat, 0.42), 1, 'rat'), ...small(tall(vulture, 0.95), 1, 'vulture'),
  ...small(farm('hound', 0.95), 1.05, 'dog', 'dogRun'), ...small(cat, 1.25, 'catSit', 'catWalk', 'catLoaf'), ...small(dyed(cat, '#8d9096', 0.9), 1.25, 'greySit', 'greyWalk', 'greyLoaf'), ...small(horse, 0.98, 'horse', 'horseLow'), ...small(dyed(farm('horse', 2.15), '#a39e94', 0.8, 0.9), 0.98, 'greyHorse', 'greyHorseLow'),
};

/** Everybody of these, whoever asks for them. */
export const BEASTS: Readonly<Record<string, Role>> = { ...BODIES, ...Object.fromEntries(Object.entries(BY_NAME).filter((e): e is [string, Role] => e[1] !== null)), ...Object.fromEntries(Object.entries(SMALL).map(([n, s]) => [`small_${n}`, s.role])) };
/** `def`: who he is; `body`: whose body he has in the tables. His own name goes first. Null: nobody of ours, he looks as ever. */
export const beastFor = (def: string, body: string): Role | null => (Object.hasOwn(BY_NAME, def) ? BY_NAME[def]! : Object.hasOwn(BODIES, body) ? BODIES[body]! : null);
