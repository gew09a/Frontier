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
/** `at`: where a bite or a spell begins, seen from the bone `from`, in metres of the model. */
const as = (model: string, height: number, from: string, at: readonly [number, number, number], more: Partial<Role> = {}): Role => ({ worn: [model], height, muzzle: { bone: from, at }, rim: WARM, rimStrength: 0.4, ...more });
/** In another coat: a hue and how much of it. Above 1 it is bleached besides, 1.5 times as light; below 0 it is darker, -0.6 is six tenths as light (materials/modelled.ts). */
const dyed = (r: Role, hex: string, k: number, more: Partial<Role> = {}): Role => ({ ...r, tint: [hex, k] satisfies Tint, ...more });
const tall = (r: Role, height: number, more: Partial<Role> = {}): Role => ({ ...r, height, ...more });

const wolf = as('grey_wolf', 1.32, 'head', [0, -0.04, 0.3]), bear = as('cave_bear', 1.75, 'head', [0, -0.1, 0.45]), boar = as('boar', 1.25, 'head', [0, -0.05, 0.35]), tusker = as('bristleback', 1.45, 'head', [0, -0.05, 0.45]), pig = as('pig', 1.05, 'head', [0, 0, 0.2]);
const stag = as('stag', 2.4, 'head', [0, 0, 0.25]), goat = as('goat', 1.3, 'head', [0, 0, 0.2]), rat = as('dire_rat', 1.1, 'head', [0, 0, 0.3]), bat = as('giant_bat', 1.5, 'head', [0, 0, 0.15], { lift: 0.7 }), hound = as('hound', 1.2, 'head', [0, 0, 0.15]);
const crab = as('shore_crab', 1.55, 'root', [0, 0.4, 0.5]), hulk = as('barrel_crab', 2, 'root', [0, 0.6, 0.7]), spider = as('cave_spider', 1.2, 'fangL', [0, 0, 0.1]), brood = as('broodmother', 1.5, 'head', [0, 0, 0.2]), beetle = as('horned_beetle', 1.35, 'head', [0, 0, 0.4]), scorpion = as('sand_scorpion', 1.75, 'root', [0, 0.5, 0.8]);
const slime = as('green_slime', 1.15, 'root', [0, 0.4, 0.6], { rim: GREEN }), king = as('king_slime', 1.45, 'head', [0, 0, 0.5], { rim: GREEN }), mud = as('mud_goo', 2, 'head', [0, 0, 0.3]), ember = as('ember_slime', 1.35, 'head', [0, 0, 0.4], { rim: EMBER }), frost = as('frost_slime', 1.5, 'head', [0, 0, 0.4], { rim: COLD });
const digger = as('kobold_digger', 1.55, 'handR', [0, 0, 0.3]), slinger = as('kobold_slinger', 1.5, 'handR', [0, 0, 0.2]), trapper = as('kobold_trapper', 1.7, 'handR', [0, 0, 0.4]), candle = as('kobold_candle_shaman', 2.2, 'gripR', [0, 0.9, 0], { rim: EMBER }), chief = as('kobold_chief', 2.2, 'handR', [0, 0, 0.3]);
const lizard = as('lizard_spearman', 2.05, 'handR', [0, 0, 0.6]), harpy = as('harpy', 1.95, 'head', [0, 0, 0.2]), griffin = as('griffin', 2.4, 'head', [0, 0, 0.3]), toad = as('toad_thief', 1.5, 'handR', [0, 0, 0.3], { rim: GREEN });
const wyvern = as('wyvern', 2.8, 'head', [0, 0, 0.45]), drake = as('elder_drake', 3.3, 'head', [0, 0, 0.6]);
const sprout = as('thornling', 2.1, 'handR', [0, 0, 0.2], { rim: GREEN }), stump = as('old_stump', 4, 'chest', [0, 0.3, 0.5], { rim: GREEN }), mole = as('tunnel_mole', 1.6, 'head', [0, 0, 0.3]);
/** Of the Empire's own beasts these belong to the wilds as well. */
const vulture = as('carrion_vulture', 1.6, 'head', [0, 0, 0.3]), tick = as('blood_tick', 0.95, 'head', [0, 0, 0.15]), gore = as('gore_stag', 2.75, 'head', [0, 0, 0.3], { rim: '#ff9a7a', rimStrength: 0.7 });
const crow = as('crow', 1.25, 'head', [0, 0, 0.06]), cock = as('rooster', 1.3, 'head', [0, 0, 0.08]), hen = as('chicken', 0.62, 'head', [0, 0, 0.08]), frog = as('frog', 1.15, 'head', [0, 0, 0.1], { rim: GREEN, tint: ['#565a3c', -0.72] });

const each = (ids: readonly string[], r: Role | null): Record<string, Role | null> => Object.fromEntries(ids.map((id) => [id, r]));

/** Bodies of the bestiary, by the name they have there (EnemyDef.body, or the enemy's own id). */
export const BODIES: Readonly<Record<string, Role>> = {
  wolf, snow_wolf: tall(wolf, 1.36), greymaw: tall(wolf, 1.42), bear, boar, stag, elder_stag: tall(stag, 2.6), goat, ram: tall(goat, 1.35), treant: stump, carrion_bird: vulture,
  bat_swarm: bat, beetle, crab_giant: crab, boat_crab: hulk, spinner: spider, spiderling: tall(spider, 0.95), silkmother: brood, scorpion, scorpion_giant: tall(scorpion, 3), ooze: slime,
  burrowkin: digger, fusetosser: slinger, tallowick: candle, bogling: toad, lizard_hunter: lizard, harpy, marchwing: griffin, frog_giant: frog,
  drake: wyvern, drakeling: tall(wyvern, 1.9), drake_crested: drake, drake_spined: drake, wyrm: tall(drake, 6.2), wyrm_horned: tall(drake, 6.2),
  // Peaceful, and drawn as somebody one can talk to or pick up.
  hound, hound_pale: dyed(hound, '#bfe4ee', 0.7, { rim: '#bfe4ee' }), lost_hen: hen,
};
/** Single creatures, by their id. Null: here the model of their body does not fit, the old one does. */
export const BY_NAME: Readonly<Record<string, Role | null>> = {
  // ── The front: every kind has a plain name there, and its coat says what the name says ──
  'front:wild_low_wolf': dyed(wolf, '#8a6238', 0.5), 'front:wild_trunk_wolf': dyed(wolf, '#4c4c3e', 0.55), 'front:wild_pass_wolf': dyed(wolf, '#c4c9d0', 1.5, { rim: COLD }), 'front:old_offbeat': dyed(tall(wolf, 1.42), '#94969a', 1.25), 'front:old_ninth_hound': dyed(tall(wolf, 1.42), '#3e2e2c', -0.75, { rim: '#ff8a5a', rimStrength: 0.8 }),
  // Dogs that were hyenas. Whoever hunts in a pack is a wolf in another coat; what belongs to somebody is a dog.
  'front:wild_slag_dog': dyed(wolf, '#2e2a2c', -0.6), ...each(['front:wild_wrack_hound', 'front:wild_sump_hound', 'front:wild_wall_dog', 'front:cave_grass', 'cinderlands:cinder_hound'], tall(wolf, 1.36)), ...each(['front:dog', 'front:drove_dog', 'dawnreach:kennel_hound'], hound),
  'front:wild_bark_bear': dyed(bear, '#6e4a2e', 0.55), 'front:wild_grey_uncle': dyed(tall(bear, 2.4), '#8a8a8c', 1.3), 'front:old_nobodys_bear': dyed(bear, '#2e2a2c', -0.5),
  // Old ones have tusks as long as an arm, and spears in their backs that did not help.
  'front:wild_soot_hog': dyed(boar, '#2e2a2c', -0.7), 'front:wild_thatchback': tall(tusker, 1.6), 'front:old_slagtooth': dyed(tusker, '#322a2a', -0.8), ...each(['front:old_fullstop', 'hollowdown:f_hedgefather'], tusker),
  'front:wild_ember_stag': dyed(stag, '#7d3a22', 0.65), 'front:wild_moss_hind': dyed(stag, '#6a4f34', 0.75), 'front:wild_crown_hind': dyed(tall(stag, 2.6), '#7a4a38', 0.65), 'front:wild_stubble_stag': dyed(stag, '#8f7044', 0.7), 'front:wild_spray_stag': dyed(stag, '#82909a', 0.8), 'front:wild_unhunted': dyed(tall(stag, 2.6), '#efe9dc', 1.45, { rim: '#ffffff', rimStrength: 0.7 }), 'front:old_red_crown': gore, 'front:old_wet_crown': dyed(tall(stag, 2.6), '#5f7a86', 0.85), 'front:old_last_sheaf': null,
  'front:wild_shawl': dyed(bat, '#6a5040', 0.4), 'front:wild_flue_bats': dyed(bat, '#3a3442', -0.7), 'front:wild_camp_follower': dyed(rat, '#5a4a40', 0.35),
  'front:wild_tar_beetle': dyed(beetle, '#2a282e', -0.6), 'front:wild_icicle': dyed(beetle, '#8a8c88', 1.25), 'front:wild_candle_beetle': dyed(beetle, '#8a3a20', 0.65, { rim: EMBER }), 'front:wild_nugget': dyed(tall(beetle, 2.1), '#d8a83c', 0.7, { rim: '#ffe9a0', rimStrength: 0.8 }), 'front:wild_tongs': dyed(scorpion, '#3a3238', -0.55),
  'front:wild_lodger': dyed(tall(spider, 2.6), '#4a5566', 0.25), 'front:wild_chaff_tick': tick, 'front:wild_salt_mite': dyed(tall(spider, 0.95), '#e8e4da', 1.6), 'front:wild_loom_spinner': dyed(brood, '#d8a83c', 0.75, { rim: '#ffe9a0', rimStrength: 0.8 }),
  'front:wild_churn': dyed(mud, '#5e4a36', 0.4), 'front:wild_leechling': tall(slime, 1.4), 'front:wild_withy': sprout, 'front:wild_toll_crow': dyed(crow, '#2c2c34', -0.8), 'front:wild_ash_crow': dyed(crow, '#77747a', 1), 'front:wild_oath_crow': dyed(crow, '#2e2428', -0.7, { rim: '#ff8a5a' }),
  ...each(['front:wild_tide_jelly', 'front:cave_fen_last1', 'front:cave_fen_last2', 'front:cave_fen_last3', 'front:great_ninth_guest', 'front:wild_scree_owl', 'front:wild_painted_owl'], null),
  // Too tall for a stump: these are oaks.
  ...each(['harold', 'elderwood:mother_of_rows', 'skerrow:figurehead', 'front:great_nine_oaks'], null), 'jadewater:strangler': sprout,

  // Not Empire yet, whatever they look like: gulls are white.
  'front:wild_gravel_gull': null,

  // ── The Aldermark ──
  ...each(['frostmere:shore_wolf', 'palewaste:table_wolf', 'stormcrown:summit_wolf', 'frostmere:f_white_silence'], dyed(tall(wolf, 1.36), '#dfe6ee', 1.9, { rim: COLD })), 'palewaste:f_kings_hound': dyed(tall(wolf, 1.36), '#a9c4d8', 1.6, { rim: COLD }),
  ...each(['frostmere:lake_bear', 'palewaste:shelf_bear', 'palewaste:mister_muff'], dyed(bear, '#ece8e0', 2.4, { rim: COLD })), 'frostmere:rime_hog': dyed(boar, '#dfe6ee', 1.8, { rim: COLD }),
  // Sheep and cattle that were made out of a ram.
  ...each(['hollowdown:prize_tup', 'hollowdown:tethera', 'hollowdown:pale_tup', 'amberveldt:clay_ram', 'palewaste:shawl_ram', 'highmarch:shaggy_bull', 'highmarch:ninth_cow', 'highmarch:f_tenth_cow'], null), 'frostmere:mouser': null,
  ...each(['sallowfen:slub', 'sallowfen:lost_property'], tall(mud, 1.7)), ...each(['cinderlands:vent_ooze', 'cinderlands:aunt_clinker'], dyed(ember, '#ffffff', 0)), 'sunscar:brine_heart': frost, ...each(['dawnreach:vat_nine', 'wyrmspine:tallow_alderman'], king), 'riven:mattress': null,
  'highmarch:gallery_kin': trapper, 'wyrmspine:night_borer': mole, 'wyrmspine:night_foreman': chief,
  ...each(['magistrate', 'dawnreach:letter_crow', 'highmarch:roof_crow', 'frostmere:gut_crow', 'gloamwood:undertaker', 'stormcrown:storm_crow'], dyed(crow, '#34343e', -0.85)), 'hollowdown:prize_cockerel': cock,
};
/** Everybody of these, whoever asks for them. */
export const BEASTS: Readonly<Record<string, Role>> = { ...BODIES, ...Object.fromEntries(Object.entries(BY_NAME).filter((e): e is [string, Role] => e[1] !== null)) };
/** `def`: who he is; `body`: whose body he has in the tables. His own name goes first. Null: nobody of ours, he looks as ever. */
export const beastFor = (def: string, body: string): Role | null => (Object.hasOwn(BY_NAME, def) ? BY_NAME[def]! : Object.hasOwn(BODIES, body) ? BODIES[body]! : null);
