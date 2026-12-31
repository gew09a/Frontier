import type { EnemyDef } from './enemies.ts';

/**
 * What somebody does while nobody disturbs them. The server picks (sim/ai/pastime.ts) and says which in
 * `meta.doing`; the client shows it (render/characters/clips/pastimes.ts). It never changes how anybody fights:
 * whoever notices a player drops everything.
 */
export const DOINGS = ['graze', 'drink', 'dig', 'sleep', 'howl', 'feed', 'watch', 'sit', 'warm', 'chop', 'drill', 'fish', 'squabble', 'weave', 'sway', 'buried', 'sweep', 'hammer', 'talk', 'play', 'preen', 'bask', 'seated', 'saw', 'haul', 'beckon'] as const;
export type Doing = (typeof DOINGS)[number];
export const isDoing = (v: unknown): v is Doing => typeof v === 'string' && (DOINGS as readonly string[]).includes(v);

/**
 * `toward`: which way they turn for it. To the others of their pack, to the water (and without water near it is
 * not done at all), or together with their pack into one direction. Left out: as they stand.
 */
export interface Pastime { doing: Doing; /** How often compared with the others. */ often: number; /** Seconds. */ from: number; to: number; toward?: 'pack' | 'water' | 'drill' }

export type LifeKind = 'grazer' | 'rooter' | 'pack' | 'loner' | 'camp' | 'mire' | 'digger' | 'spinner' | 'dead' | 'claws' | 'coils' | 'worm' | 'bird' | 'drake' | 'lurker' | 'lost' | 'aunts' | 'ape';
export const PASTIMES: Readonly<Record<LifeKind, readonly Pastime[]>> = {
  grazer: [{ doing: 'graze', often: 6, from: 7, to: 16 }, { doing: 'watch', often: 2, from: 3, to: 6 }, { doing: 'sleep', often: 1.5, from: 16, to: 34 }, { doing: 'drink', often: 5, from: 6, to: 11, toward: 'water' }],
  rooter: [{ doing: 'graze', often: 5, from: 6, to: 13 }, { doing: 'dig', often: 4, from: 4, to: 9 }, { doing: 'sleep', often: 1.5, from: 16, to: 30 }, { doing: 'drink', often: 5, from: 6, to: 11, toward: 'water' }],
  pack: [{ doing: 'watch', often: 3, from: 3, to: 7 }, { doing: 'sleep', often: 3, from: 14, to: 30 }, { doing: 'howl', often: 2, from: 5.2, to: 5.4 }, { doing: 'dig', often: 1.5, from: 3, to: 6 }, { doing: 'drink', often: 5, from: 6, to: 11, toward: 'water' }],
  loner: [{ doing: 'graze', often: 3, from: 6, to: 12 }, { doing: 'dig', often: 3, from: 4, to: 9 }, { doing: 'sleep', often: 3, from: 18, to: 40 }, { doing: 'drink', often: 5, from: 6, to: 11, toward: 'water' }],
  camp: [{ doing: 'sit', often: 4, from: 14, to: 30, toward: 'pack' }, { doing: 'warm', often: 2.5, from: 7, to: 15, toward: 'pack' }, { doing: 'drill', often: 2.5, from: 8, to: 16, toward: 'drill' }, { doing: 'chop', often: 2, from: 8, to: 15 }, { doing: 'talk', often: 2, from: 6, to: 12, toward: 'pack' }],
  mire: [{ doing: 'fish', often: 8, from: 10, to: 22, toward: 'water' }, { doing: 'squabble', often: 3, from: 5, to: 9, toward: 'pack' }, { doing: 'sit', often: 2, from: 10, to: 20, toward: 'pack' }, { doing: 'dig', often: 2, from: 5, to: 9 }],
  digger: [{ doing: 'chop', often: 6, from: 8, to: 18 }, { doing: 'squabble', often: 2, from: 5, to: 9, toward: 'pack' }, { doing: 'sit', often: 2, from: 10, to: 20, toward: 'pack' }],
  spinner: [{ doing: 'weave', often: 5, from: 8, to: 18 }, { doing: 'sleep', often: 3, from: 12, to: 28 }],
  dead: [{ doing: 'sway', often: 4, from: 7, to: 15 }, { doing: 'buried', often: 3, from: 600, to: 900 }],
  // Crabs, beetles, scorpions: they eat, they dig, and they show each other what they have got.
  claws: [{ doing: 'graze', often: 5, from: 6, to: 13 }, { doing: 'dig', often: 3, from: 5, to: 10 }, { doing: 'squabble', often: 3, from: 5, to: 9, toward: 'pack' }, { doing: 'sleep', often: 2, from: 12, to: 26 }, { doing: 'drink', often: 4, from: 5, to: 9, toward: 'water' }],
  coils: [{ doing: 'bask', often: 5, from: 12, to: 26 }, { doing: 'watch', often: 3, from: 5, to: 10 }, { doing: 'sleep', often: 2, from: 14, to: 28 }, { doing: 'drink', often: 4, from: 6, to: 11, toward: 'water' }],
  worm: [{ doing: 'watch', often: 3, from: 5, to: 10 }, { doing: 'buried', often: 5, from: 600, to: 900 }],
  bird: [{ doing: 'graze', often: 5, from: 6, to: 13 }, { doing: 'preen', often: 3, from: 7, to: 14 }, { doing: 'watch', often: 2, from: 4, to: 8 }, { doing: 'sleep', often: 1.5, from: 14, to: 28 }, { doing: 'drink', often: 4, from: 5, to: 9, toward: 'water' }],
  drake: [{ doing: 'bask', often: 4, from: 12, to: 24 }, { doing: 'preen', often: 3, from: 8, to: 14 }, { doing: 'sleep', often: 3, from: 18, to: 36 }, { doing: 'watch', often: 3, from: 5, to: 10 }, { doing: 'drink', often: 3, from: 6, to: 11, toward: 'water' }],
  lurker: [{ doing: 'bask', often: 5, from: 12, to: 26 }, { doing: 'watch', often: 2, from: 5, to: 9 }, { doing: 'sleep', often: 2, from: 14, to: 28 }, { doing: 'drink', often: 4, from: 6, to: 11, toward: 'water' }],
  // Shades, lights on the marsh, things of wood: they were on their way somewhere.
  lost: [{ doing: 'sway', often: 5, from: 7, to: 15 }, { doing: 'watch', often: 2, from: 4, to: 8 }],
  ape: [{ doing: 'sit', often: 4, from: 10, to: 22 }, { doing: 'squabble', often: 3, from: 5, to: 9, toward: 'pack' }, { doing: 'watch', often: 3, from: 4, to: 8 }],
  aunts: [{ doing: 'squabble', often: 4, from: 5, to: 10, toward: 'pack' }, { doing: 'talk', often: 3, from: 6, to: 12, toward: 'pack' }, { doing: 'watch', often: 3, from: 4, to: 8 }],
};
/** After dark: how much more (or less) often than by day. What is not named stays as it is. */
export const BY_NIGHT: Readonly<Record<LifeKind, Readonly<Partial<Record<Doing, number>>>>> = {
  grazer: { sleep: 8, graze: 0.3 }, rooter: { sleep: 7, graze: 0.3, dig: 0.5 }, pack: { howl: 3, sleep: 0.2 }, loner: { sleep: 6, graze: 0.3 }, camp: { sit: 2, warm: 2.5, drill: 0.1, chop: 0.3 },
  mire: { fish: 0.4, squabble: 1.5 }, digger: {}, spinner: { sleep: 0.2, weave: 2 }, dead: { buried: 0 },
  claws: {}, coils: { bask: 0.2, sleep: 3 }, worm: {}, bird: { sleep: 9, graze: 0.2 }, drake: { sleep: 3, bask: 0.3 }, lurker: { bask: 0.3 }, lost: {}, aunts: {}, ape: {},
};
/** By body: a wolf is a wolf in every country, whatever it is called there. Only what the body can show (client/test/pastime-clips.test.ts). Whoever is not listed only stands and looks about, as elementals do. */
const KINDS: Readonly<Record<LifeKind, readonly string[]>> = {
  grazer: ['goat', 'ram', 'stag', 'elder_stag', 'mammoth', 'march_cow'],
  rooter: ['boar'],
  ape: ['giant_ape'],
  pack: ['wolf', 'greymaw', 'snow_wolf', 'hyena', 'gloam_stalker', 'quillmane'],
  loner: ['bear'],
  camp: ['cutthroat', 'poacher', 'rusk', 'skirmisher', 'brute', 'cultist', 'host_levy', 'host_pike', 'host_ganger', 'host_firepot', 'host_crossbow', 'pirate_cutlass', 'pirate_gunner', 'pirate_captain', 'clan_raider', 'clan_seer', 'nomad_blade', 'nomad_archer', 'nomad_seer',
    'hedge_strawman', 'hedge_slinger', 'lizard_hunter', 'lizard_shaman', 'rime_hunter', 'rime_caller', 'guard', 'cult_voice', 'cult_thrall', 'cult_blade', 'umbral_cultist', 'wyrmkin', 'wyrmkin_seer', 'ogre', 'ogre_shaman', 'hill_giant', 'frost_giant'],
  mire: ['bogling', 'bogling_caller', 'fen_hag'],
  digger: ['burrowkin', 'fusetosser'],
  spinner: ['spinner', 'spiderling', 'silkmother'],
  dead: ['skeleton', 'wight', 'drowned', 'drowned_monk', 'frost_dead', 'ghoul', 'revenant', 'bone_archer', 'bone_mage', 'embalmed', 'embalmed_priest'],
  claws: ['crab_giant', 'boat_crab', 'beetle', 'scorpion', 'scorpion_giant'],
  coils: ['serpent_giant'],
  worm: ['sand_worm'],
  bird: ['carrion_bird', 'roc'],
  drake: ['drake', 'drake_crested', 'drake_spined', 'drakeling', 'marchwing', 'wyrm', 'wyrm_horned'],
  lurker: ['frog_giant', 'mirejaw', 'salamander'],
  lost: ['shade', 'bog_wraith', 'osier', 'treant'],
  aunts: ['harpy'],
};
const kindOf = new Map<string, LifeKind>((Object.keys(KINDS) as LifeKind[]).flatMap((k) => KINDS[k].map((b): [string, LifeKind] => [b, k])));
/** What sort of creature it is, by its body; undefined for whoever has no life of its own. */
export const kindOfBody = (d: Pick<EnemyDef, 'id' | 'body'>): LifeKind | undefined => kindOf.get(d.body ?? d.id);
/** On wings: they go over a cliff as over a meadow. Everybody else goes where feet go. */
const WINGED: ReadonlySet<LifeKind> = new Set(['bird', 'aunts', 'drake']);
export const hasWings = (d: Pick<EnemyDef, 'id' | 'body'>): boolean => { const k = kindOfBody(d); return k !== undefined && WINGED.has(k); };
const NONE: readonly Pastime[] = [];
/** The great ones do not dig themselves in, and nobody finds a king asleep. */
export function pastimesOf(d: Pick<EnemyDef, 'id' | 'body' | 'rank'>): readonly Pastime[] {
  const k = kindOfBody(d);
  if (!k) return NONE;
  return d.rank === 'normal' ? PASTIMES[k] : PASTIMES[k].filter((p) => p.doing !== 'buried' && p.doing !== 'sleep');
}
