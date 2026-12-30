import * as THREE from 'three';
import { PAINTED } from '../../materials/look.ts';
import { WORLD, REGION_IDS, biomeAt, placeIn, planOf, regionAt, type BiomeId, type RegionId, type WeatherKind } from '@frontier/shared';
import { HEAVY } from '../showers.ts';
import { FRONT_MOODS } from '../../frontline/moods.ts';

/**
 * The light of every country, as it is at noon. What the hour does to it is worked out in day.ts.
 * One travels from one into the next: the countries around the player are weighed, and the mixture
 * follows him over a few seconds.
 */
export interface Mood {
  /** Haze and horizon, the middle of the sky, overhead; clouds where the sun reaches and where it does not. */
  haze: string; mid: string; high: string; cloud: string; under: string;
  sun: string; /** Light from above and from the ground. */ sky: string; soil: string;
  /** Strength of the sun and of the light from everywhere. */
  sunI: number; hemiI: number;
  /** Share of the sky under cloud. */
  cover: number;
  /** Metres until about two thirds of a thing are gone in the air; metres for what lies on the ground (0 none), and how high that reaches. */
  sight: number; mist: number; mistTop: number;
  /** Colours of the land: how much of its own each thing keeps, and a tint. */
  keep: number; tint: string;
  /** In the air, 0..1 each: rain, snow, embers and ash, blown sand, sparks of light among trees, beams of sunlight. */
  rain: number; snow: number; ember: number; sand: number; motes: number; beams: number;
  /** In the sky: lights of the north, a sky torn open, lightning; and air that shivers over hot ground. */
  aurora: number; wild: number; storm: number; heat: number;
  /** 1: it never gets lighter here than dusk. */
  dusk: number;
  /** How golden the evening is, 0..1. */
  gold: number;
  /** Strength of the wind. */
  wind: number;
}
const PLAIN: Mood = {
  haze: '#b6c3c4', mid: '#9dbacb', high: '#5788b4', cloud: '#ece7da', under: '#8d98a4', sun: '#ffe9c6', sky: '#b6cade', soil: '#7d7752', sunI: 3.0, hemiI: 2.5, cover: 0.42, sight: 4600, mist: 0, mistTop: 30, keep: 0.82, tint: '#e2e4e6',
  rain: 0, snow: 0, ember: 0, sand: 0, motes: 0.35, beams: 0, aurora: 0, wild: 0, storm: 0, heat: 0, dusk: 0, gold: 1, wind: 0.8,
};
const m = (over: Partial<Mood>): Mood => ({ ...PLAIN, ...over });

const PLAIN_MOODS: Readonly<Record<RegionId | 'sea', Mood>> = {
  sea: m({ haze: '#c0d2d8', mid: '#9cc0d4', high: '#4d82b4', sunI: 3.2, sight: 5200, motes: 0, wind: 1 }),
  // Late summer, a fair wind, and somewhere a sheep.
  hollowdown: m({ haze: '#c8d5d1', mid: '#a5c7db', high: '#4b86b8', cloud: '#fbf6ea', under: '#9aa6b2', sun: '#ffe6b4', sky: '#bcd4ea', soil: '#8d8a56', sunI: 3.85, cover: 0.42, sight: 5200, mist: 1900, mistTop: 26, keep: 0.96, tint: '#f3f0e4' }),
  sallowfen: m({ haze: '#c0c8a6', mid: '#adbfae', high: '#6b929c', cloud: '#e4e0c4', under: '#96a08e', sun: '#ffecb2', sky: '#c0d2b8', soil: '#7f7e4e', sunI: 3.6, hemiI: 3.0, cover: 0.6, sight: 1900, mist: 300, mistTop: 13, keep: 0.82, tint: '#e8ead4', motes: 0.7, wind: 0.5 }),
  elderwood: m({ haze: '#abc79d', mid: '#a7caaf', high: '#548c8a', cloud: '#eff4d8', under: '#9aaa94', sun: '#ffeca2', sky: '#bcdfb0', soil: '#8a9c50', sunI: 4.0, hemiI: 2.8, cover: 0.46, sight: 2300, mist: 560, mistTop: 34, keep: 0.92, tint: '#e8eee0', motes: 1, beams: 1, wind: 0.6 }),
  skerrow: m({ haze: '#bfcfd4', mid: '#9db8c8', high: '#5884a4', cloud: '#eceeec', under: '#8494a0', sun: '#fff2d8', sky: '#b6cddf', soil: '#7e8268', sunI: 3.5, hemiI: 2.8, cover: 0.62, sight: 3100, mist: 1000, mistTop: 40, keep: 0.82, tint: '#e4e9ea', rain: 0.25, motes: 0, gold: 0.8, wind: 1.5 }),
  dawnreach: m({ haze: '#d2d9cb', mid: '#abccdb', high: '#4a86bc', cloud: '#fdf6e6', under: '#9ca6b0', sun: '#ffe5b0', sky: '#bdd6ea', soil: '#968a56', sunI: 4.1, cover: 0.34, sight: 5000, mist: 1700, mistTop: 24, keep: 0.94, tint: '#f0ebde' }),
  highmarch: m({ haze: '#c4d7e4', mid: '#93bddb', high: '#3a78b8', cloud: '#fdfaf2', under: '#9fafbf', sun: '#ffefca', sky: '#bcd8f0', soil: '#8a9566', sunI: 4.3, hemiI: 3.0, cover: 0.38, sight: 7600, keep: 0.95, tint: '#ebeef0', motes: 0.2, wind: 1.3 }),
  amberveldt: m({ haze: '#dccfac', mid: '#b8cac8', high: '#568eb8', cloud: '#fbf0d8', under: '#a49c92', sun: '#ffdfa6', sky: '#c6d0d8', soil: '#9c8456', sunI: 3.5, cover: 0.26, sight: 5200, keep: 0.94, tint: '#f1e8d6', gold: 1.1, wind: 1.4, heat: 0.2 }),
  jadewater: m({ haze: '#b9d3bc', mid: '#98c8c6', high: '#4896ae', cloud: '#f8f8e8', under: '#98aa9e', sun: '#fff0b8', sky: '#b2dcc8', soil: '#7e9450', sunI: 3.7, hemiI: 3.0, cover: 0.5, sight: 2400, mist: 520, mistTop: 40, keep: 0.98, tint: '#e8f0e2', motes: 0.9, beams: 0.7, rain: 0.15, wind: 0.5 }),
  // Nothing between here and the sun.
  sunscar: m({ haze: '#ecdab6', mid: '#bcd3da', high: '#4f97cc', cloud: '#fff6e2', sun: '#fff0d0', sky: '#c6dcee', soil: '#bd9c72', sunI: 3.5, hemiI: 2.6, cover: 0.08, sight: 3700, keep: 0.94, tint: '#f4ebdc', sand: 0.5, motes: 0, heat: 1, wind: 1 }),
  frostmere: m({ haze: '#c6d5e2', mid: '#9dbcd4', high: '#5386b4', cloud: '#f8fafa', under: '#93a3b4', sun: '#fff0da', sky: '#b8d0ea', soil: '#8f9ba6', sunI: 2.9, hemiI: 2.6, cover: 0.5, sight: 3500, keep: 0.82, tint: '#e2eaf0', snow: 0.5, motes: 0, aurora: 0.8, gold: 0.9, wind: 1 }),
  // Somebody put out the light.
  gloamwood: m({ haze: '#46567a', mid: '#46547c', high: '#20294a', cloud: '#61709c', under: '#2b3350', sun: '#bccaea', sky: '#a4b4d4', soil: '#6a687c', sunI: 2.1, hemiI: 3.5, cover: 0.66, sight: 1050, mist: 230, mistTop: 16, keep: 0.86, tint: '#d8e0f4', motes: 1, dusk: 1, gold: 0, wind: 0.35 }),
  palewaste: m({ haze: '#ccdce9', mid: '#a4c4de', high: '#5f92c4', cloud: '#fbfdff', under: '#97a9bc', sun: '#fff0e0', sky: '#b4cfee', soil: '#93a8bd', sunI: 2.1, hemiI: 1.75, cover: 0.45, sight: 2900, mist: 800, mistTop: 18, keep: 0.8, tint: '#e2eaf4', snow: 0.9, motes: 0, aurora: 1, gold: 0.9, wind: 1.6 }),
  cinderlands: m({ haze: '#a07460', mid: '#86605a', high: '#483c48', cloud: '#b87a60', under: '#44383a', sun: '#ffbe90', sky: '#c4a29c', soil: '#a86248', sunI: 3.1, hemiI: 2.9, cover: 0.88, sight: 2100, mist: 1000, mistTop: 60, keep: 0.9, tint: '#f0e2d8', ember: 1, motes: 0, heat: 0.8, gold: 0.5, wind: 0.9 }),
  stormcrown: m({ haze: '#8a9ab2', mid: '#6f829e', high: '#3a4a66', cloud: '#a8b6ca', under: '#4a5664', sun: '#dbe4f4', sky: '#a6bad8', soil: '#727a86', sunI: 2.8, hemiI: 3.1, cover: 0.9, sight: 3200, keep: 0.82, tint: '#e2e8f0', rain: 0.6, motes: 0, storm: 1, gold: 0.4, wind: 2 }),
  wyrmspine: m({ haze: '#cdb49c', mid: '#b2aaaa', high: '#5e7296', cloud: '#f2dabe', under: '#86787a', sun: '#ffd8a4', sky: '#c0bec8', soil: '#a28264', sunI: 3.7, hemiI: 2.6, cover: 0.48, sight: 4200, keep: 0.9, tint: '#f0e7dc', ember: 0.2, motes: 0, wind: 1.3 }),
  riven: m({ haze: '#9a8ab0', mid: '#8276aa', high: '#40387a', cloud: '#d4aace', under: '#544a78', sun: '#ffded2', sky: '#b6b0ca', soil: '#80707a', sunI: 3.2, hemiI: 2.6, cover: 0.56, sight: 3000, keep: 0.95, tint: '#ebe3f0', ember: 0.3, motes: 0.6, wild: 1, storm: 0.35, gold: 0.7, wind: 1.6 }),
};

/** What the present look changes in it: every country leans further towards the colour that leads in it, and keeps all of its own. */
const BOLD_MOODS: Readonly<Partial<Record<RegionId, Partial<Mood>>>> = {
  hollowdown: { keep: 0.86, tint: '#fbf5e6', sunI: 4.0 },
  sallowfen: { keep: 0.8, tint: '#f4f1da', haze: '#c4c79e', mid: '#aebc9a', sun: '#ffe698', sunI: 3.8 },
  elderwood: { keep: 0.88, tint: '#eaf4e2', haze: '#a0c292', mid: '#9cc6a8', sky: '#b0d8ae' },
  skerrow: { keep: 0.82, tint: '#e4eef2', haze: '#b6cad3', high: '#4c7ea5', soil: '#788270' },
  dawnreach: { keep: 0.88, tint: '#fcf4e0', haze: '#dadac2', sun: '#ffdf9e', sunI: 4.3 },
  highmarch: { keep: 0.86, tint: '#ecf4f7', high: '#2f72b8', haze: '#bcd3e4' },
  amberveldt: { keep: 0.8, tint: '#f6efdf', haze: '#d8d2b6', mid: '#aac8d2', high: '#4886b6', sun: '#ffe0aa', sunI: 3.8 },
  jadewater: { keep: 0.8, tint: '#eef2e8', haze: '#aecfc0', mid: '#8ec2c0', high: '#3a90a8', sky: '#b4d6cc', soil: '#7c8a58' },
  sunscar: { keep: 0.78, tint: '#f8eee0', haze: '#ecd6ae', high: '#3f90cc', sunI: 3.8 },
  frostmere: { keep: 0.84, tint: '#e6eff8', haze: '#bacee0', mid: '#94b6d2', sunI: 3.1 },
  gloamwood: { keep: 0.74, tint: '#e2e8ec', haze: '#48626e', mid: '#42596e', high: '#1a2640', sun: '#d2dae4', sky: '#a8b8c0', soil: '#6e6c70', sunI: 2.6, hemiI: 3.9 },
  palewaste: { keep: 0.86, tint: '#e6eefa', haze: '#c2d8ea', high: '#4c86c0', sunI: 2.3 },
  cinderlands: { keep: 0.88, tint: '#f8e4d6', haze: '#9a6048', mid: '#7c5450', high: '#40343f' },
  stormcrown: { keep: 0.84, sunI: 2.3, tint: '#e4ecf6', haze: '#8092ae', mid: '#64789a', high: '#2e4060' },
  wyrmspine: { keep: 0.84, tint: '#f4ede6', haze: '#cdb29c', mid: '#aeb0b8', sun: '#ffdcb2', sunI: 3.9 },
  riven: { keep: 0.92, tint: '#f0e6f7', haze: '#9680b6', mid: '#7a6cac' },
};
const OURS: Readonly<Record<RegionId | 'sea', Mood>> = PAINTED ? Object.fromEntries(Object.entries(PLAIN_MOODS).map(([id, v]) => [id, { ...v, ...BOLD_MOODS[id as RegionId] }])) as unknown as typeof PLAIN_MOODS : PLAIN_MOODS;
/** With those of the other world, where that is played. */
export const MOODS: typeof OURS = WORLD.countries ? { ...OURS, ...Object.fromEntries(WORLD.countries.map(({ id }) => [id, m(FRONT_MOODS[id] ?? {})])) } : OURS;

/** A place that has a light of its own within its country: `region:area`. The rest it has from the country. */
const down = (over: Partial<Mood>): Mood => ({ ...MOODS.hollowdown, ...over }), fen = (over: Partial<Mood>): Mood => ({ ...MOODS.sallowfen, ...over });
export const PLACE_MOODS: Readonly<Record<string, Mood>> = {
  // No wind comes in between the hedges.
  'hollowdown:long_hedges': down({ haze: '#bccfae', mid: '#a4c8c4', sky: '#bcd8c4', cover: 0.36, sight: 3400, motes: 0.85, wind: 0.35, tint: '#eef2de' }),
  'hollowdown:sheepwalks': down({ mid: '#98c2de', high: '#3f7fba', cover: 0.3, sight: 6400, mist: 2600, motes: 0.15, wind: 1.3 }),
  'hollowdown:white_ewe': down({ haze: '#d2dfdf', mid: '#a2c6dc', cover: 0.34, sight: 6400, motes: 0.1, wind: 1.5 }),
  'hollowdown:nine_aunts': down({ haze: '#c3c6d2', mid: '#9fb2d2', high: '#4d73ac', under: '#8b90ac', cover: 0.56, sunI: 3.6, sight: 3800, keep: 0.94, tint: '#eeeaf2', wind: 1.4 }),
  'hollowdown:wether_tor': down({ haze: '#b4c2ca', mid: '#93afc4', high: '#476f9a', under: '#7c8898', sun: '#fff0d4', cover: 0.66, sunI: 3.6, sight: 3600, mist: 1100, mistTop: 60, keep: 0.86, tint: '#e6e9ea', wind: 1.7 }),
  'hollowdown:millrace': down({ cover: 0.5, wind: 1.6 }),
  'hollowdown:osiers': down({ haze: '#cfd3ac', mid: '#b2cbbc', high: '#5c92ac', sun: '#ffe7a6', sky: '#c6d8bc', sight: 2800, mist: 480, mistTop: 9, motes: 0.75, wind: 0.6, tint: '#f2efd8' }),
  // It was never a sunny business.
  'hollowdown:gallows_rise': down({ haze: '#b0b2ac', mid: '#929ca4', high: '#5b7086', cloud: '#d6d2c6', under: '#747a80', sun: '#f6e2c2', sky: '#b2bcc4', cover: 0.78, sunI: 3.3, hemiI: 2.9, sight: 2300, mist: 900, mistTop: 40, keep: 0.72, tint: '#dcdcd6', motes: 0, gold: 0.7, wind: 1.3 }),
  'hollowdown:barge_graves': down({ haze: '#c2ccc0', mid: '#a6bcbe', high: '#5f8aa2', cover: 0.6, sunI: 3.5, hemiI: 2.8, sight: 2100, mist: 300, mistTop: 8, keep: 0.84, tint: '#e6eae0', motes: 0.2, wind: 0.6 }),
  'hollowdown:pennyfield': down({ haze: '#c0c6c0', mid: '#a0b6c4', cover: 0.58, sunI: 3.5, sight: 2600, mist: 460, mistTop: 7, keep: 0.8, tint: '#e6e6de', motes: 0.25, wind: 0.5 }),
  // Where the river was, the ground still dries.
  'hollowdown:old_bed': down({ haze: '#dccfa8', mid: '#bccac0', high: '#5a8cae', sun: '#ffdf9c', sky: '#cfd0bc', soil: '#a08c58', cover: 0.34, sight: 2900, motes: 0.6, heat: 0.12, tint: '#f7ecd2' }),
  'hollowdown:abbey_water': down({ haze: '#b0c8a8', mid: '#a4c6b8', high: '#5590a0', sun: '#ffeaa8', sky: '#bcdcb8', sunI: 4, hemiI: 2.8, sight: 2400, mist: 600, mistTop: 24, motes: 1, beams: 1, wind: 0.5, tint: '#ecf0e0' }),
  'hollowdown:home_farms': down({ haze: '#dcd6b2', mid: '#acc8d2', sun: '#ffe0a0', cover: 0.36, sunI: 3.95, sight: 4400, motes: 0.65, keep: 1, tint: '#f9f1da', wind: 0.6 }),
  'hollowdown:prize_field': down({ mid: '#9cc6e0', high: '#4286c0', cloud: '#fffaee', cover: 0.26, sunI: 4, sight: 5600, keep: 1, tint: '#faf4e4', wind: 1 }),
  // The morning after: everything pale, and the river still smoking.
  'sallowfen:drift': fen({ haze: '#d2d4c4', mid: '#b8c8c4', high: '#7ba0ac', sun: '#fff0cc', cover: 0.5, sight: 1700, mist: 220, mistTop: 8, tint: '#eeeee0' }),
  'sallowfen:longreed': fen({ haze: '#d6cf98', mid: '#bccaa4', high: '#6f9a98', sun: '#ffe49a', sunI: 3.9, cover: 0.42, sight: 2200, mist: 520, motes: 1, keep: 0.92, tint: '#f2ecd0', wind: 0.9 }),
  'sallowfen:lantern_island': fen({ haze: '#8d9a78', mid: '#7e967c', high: '#46686c', cloud: '#c8c69c', sun: '#ffdc98', sky: '#98b090', sunI: 2.9, hemiI: 2.6, cover: 0.7, sight: 1100, mist: 200, mistTop: 9, motes: 1, dusk: 0.28, tint: '#dde2c4', wind: 0.2 }),
  'sallowfen:cuttings': fen({ haze: '#b2b4a8', mid: '#9eacac', high: '#627e88', sun: '#f6e8cc', cover: 0.74, sunI: 3.3, sight: 1700, mist: 420, keep: 0.7, tint: '#e0e0d8', motes: 0.1 }),
  'sallowfen:folly': fen({ haze: '#c6d2c6', mid: '#a6c2c4', high: '#5b8ca4', sun: '#fff2cc', cover: 0.46, sunI: 3.8, sight: 3000, mist: 900, keep: 0.92, tint: '#eef0e2', motes: 0.2, wind: 1.2 }),
  'sallowfen:bellwater': fen({ haze: '#a4beb2', mid: '#8fb4b0', high: '#4c8088', sun: '#f2f0c4', sky: '#aacfc0', cover: 0.62, sunI: 3.3, sight: 1300, mist: 150, mistTop: 6, tint: '#dcebe0', motes: 0.8, wind: 0.3 }),
  'sallowfen:hurry_bend': fen({ haze: '#b4b09a', mid: '#a0a89c', high: '#5e7c84', under: '#7f8678', cover: 0.7, sunI: 3.4, sight: 1600, tint: '#e4e0cc', motes: 0.2, wind: 0.9 }),
  // So much light on wet mud that one cannot say how far anything is.
  'sallowfen:give': fen({ haze: '#dcdcc8', mid: '#c4d0c8', high: '#7ea8b4', cloud: '#f6f2de', sunI: 3.9, hemiI: 3.2, cover: 0.52, sight: 2100, mist: 340, mistTop: 5, keep: 0.8, tint: '#f2f0e0', motes: 0.1, heat: 0.18, wind: 0.8 }),
  'sallowfen:posts': fen({ haze: '#bccaa8', mid: '#aac6b4', high: '#5e949c', sun: '#ffefb8', cover: 0.5, sunI: 3.7, sight: 1800, mist: 420, mistTop: 7, keep: 0.9, motes: 0.9, tint: '#eaeed8', wind: 0.3 }),
  'sallowfen:standing_wood': fen({ haze: '#ccd2ce', mid: '#b2c0c0', high: '#7c9aa4', cloud: '#eeeee8', sun: '#fff6e0', sky: '#c4d2d2', cover: 0.66, sunI: 3.4, hemiI: 3.2, sight: 1100, mist: 180, mistTop: 16, keep: 0.62, tint: '#eceeea', motes: 0.6, beams: 0.7, wind: 0.2 }),
  'sallowfen:stringtown': fen({ haze: '#d2d6ba', mid: '#b2ceca', high: '#5f9ab0', cloud: '#fbf6e2', sun: '#fff0c0', cover: 0.38, sunI: 4, sight: 3200, mist: 1200, keep: 0.98, tint: '#f6f2de', motes: 0.2, wind: 1.3 }),
  'sallowfen:old_reedwick': fen({ haze: '#9cb0ac', mid: '#8aa6ac', high: '#4a7282', cloud: '#d4d8cc', sun: '#f4eac8', sky: '#a8c2c0', cover: 0.7, sunI: 3.2, sight: 1200, mist: 140, mistTop: 5, keep: 0.78, tint: '#dfe8e2', motes: 0.4, wind: 0.3 }),
  // It is always about four in the afternoon there. Nine clocks say so.
  'sallowfen:keeping': fen({ haze: '#d0c094', mid: '#b8bea0', high: '#6e929a', sun: '#ffd88c', sky: '#ccc8a4', cover: 0.46, sunI: 3.8, sight: 1700, mist: 500, keep: 0.92, tint: '#f4ead0', motes: 1, beams: 0.5, wind: 0.1 }),
  'sallowfen:the_bar': fen({ haze: '#d6e0de', mid: '#a8c8d4', high: '#5a94b8', cloud: '#fdfaf0', sun: '#fff4d8', sky: '#c0d8e2', cover: 0.3, sunI: 3.9, sight: 5200, mist: 2400, keep: 0.94, tint: '#f6f4ea', motes: 0, wind: 1.6 }),
  'sallowfen:hundred_mouths': fen({ haze: '#a8b2ac', mid: '#94a6aa', high: '#4e6c7c', cloud: '#d2d2c6', under: '#6c7678', cover: 0.8, sunI: 3.2, sight: 1700, mist: 480, keep: 0.76, tint: '#dfe3dc', motes: 0, wind: 1.4 }),
  'sallowfen:swallow': fen({ haze: '#7e9490', mid: '#708a90', high: '#39555f', cloud: '#b4bcb0', under: '#4f5f62', sun: '#e6e8c8', sky: '#8eaaa6', cover: 0.72, sunI: 3.3, hemiI: 2.6, sight: 1300, mist: 170, mistTop: 12, keep: 0.68, tint: '#d2ddd6', motes: 0.2, dusk: 0.1, wind: 0.8 }),
};
/** Countries whose places have their own. */
const LIT_APART: ReadonlySet<string> = new Set(Object.keys(PLACE_MOODS).map((id) => id.slice(0, id.indexOf(':'))));
/** The place whose light it is here, if it has one. */
const placeHere = (region: RegionId, x: number, z: number): string | null => { const plan = LIT_APART.has(region) ? planOf(region) : null, id = plan ? placeIn(plan, x, z)?.row.id : undefined; return id && id in PLACE_MOODS ? id : null; };

const COLOURS = ['haze', 'mid', 'high', 'cloud', 'under', 'sun', 'sky', 'soil', 'tint'] as const satisfies readonly (keyof Mood)[];
const NUMBERS = ['sunI', 'hemiI', 'cover', 'sight', 'mist', 'mistTop', 'keep', 'rain', 'snow', 'ember', 'sand', 'motes', 'beams', 'aurora', 'wild', 'storm', 'heat', 'dusk', 'gold', 'wind'] as const satisfies readonly (keyof Mood)[];
export type MoodNow = { [K in (typeof COLOURS)[number]]: THREE.Color } & { [K in (typeof NUMBERS)[number]]: number };

const IDS: readonly string[] = ['sea', ...REGION_IDS, ...Object.keys(PLACE_MOODS)], COUNT = IDS.length, LANDS = 1 + REGION_IDS.length;
const live = IDS.map((id) => { const d = PLACE_MOODS[id] ?? MOODS[id as RegionId]; return { colours: COLOURS.map((k) => new THREE.Color(d[k])), numbers: NUMBERS.map((k) => (k === 'sight' || k === 'mist' ? (d[k] > 0 ? 1 / d[k] : 0) : d[k])) }; });

/** For concept pictures (preview/concept): the same light everywhere, laid over what each country has. */
export function relight(over: Partial<Mood>): void {
  for (const l of live) for (const [k, v] of Object.entries(over)) { const c = COLOURS.indexOf(k as (typeof COLOURS)[number]), n = NUMBERS.indexOf(k as (typeof NUMBERS)[number]); if (c >= 0) l.colours[c]!.set(v as string); else if (n >= 0) l.numbers[n] = k === 'sight' || k === 'mist' ? ((v as number) > 0 ? 1 / (v as number) : 0) : (v as number); }
}

export interface MoodMix {
  /** What it looks like here now. `sight` and `mist` are per metre in here. */
  readonly now: MoodNow;
  /** The country that counts most around the player, or null at sea. */
  readonly home: RegionId | null;
  /** 0..1: how much of the ground around stands under trees. */
  readonly wood: number;
  update(dt: number, x: number, z: number, high: number): void;
}

/** The weather that goes over a country, laid over the light it has (env/showers.ts). Call after the mixture has been made anew: it is written into. */
export function clouded(m: MoodNow, kind: WeatherKind, sky: number, fall: number): void {
  if (sky <= 0 && fall <= 0) return;
  const h = HEAVY[kind], k = sky * 0.72, grim = Math.max(m.dusk, m.ember * 0.6);
  m.haze.lerp(h.haze, k); m.mid.lerp(h.mid, k); m.high.lerp(h.high, k); m.cloud.lerp(h.cloud, k * 0.8); m.under.lerp(h.under, k); m.sun.lerp(h.sun, k * 0.8);
  m.sunI *= 1 - (1 - h.sunI) * sky * (1 - grim); m.hemiI *= 1 - (1 - h.hemiI) * sky; m.cover = Math.max(m.cover, m.cover + (h.cover - m.cover) * sky); m.sight += h.sight * fall;
  const open = 1 - sky; m.beams *= open; m.heat *= open; m.gold *= 1 - 0.7 * sky; m.motes *= 1 - 0.9 * sky; m.aurora *= open; m.wind += 0.55 * fall;
  if (kind === 'dust') m.sand = Math.max(m.sand, m.sand + (1 - m.sand) * fall); else if (kind === 'snowfall') m.snow = Math.max(m.snow, m.snow + (1 - m.snow) * fall); else m.rain = Math.max(m.rain, (kind === 'drizzle' ? 0.22 : 0.9) * fall);
}

/** Points of a small star around the player at which the country is asked. */
const STAR = 13, NIGH = 7;
const WOODS: ReadonlySet<BiomeId> = new Set(['broadleaf', 'oldgrowth', 'mangrove', 'conifer', 'taiga', 'jungle']);
export function createMoodMix(region: (x: number, z: number) => RegionId | null = regionAt, biome: (x: number, z: number) => BiomeId = biomeAt, place: (region: RegionId, x: number, z: number) => string | null = placeHere): MoodMix {
  const want = new Float32Array(COUNT), have = new Float32Array(COUNT), now = {} as Record<string, THREE.Color | number>;
  for (const k of COLOURS) now[k] = new THREE.Color();
  for (const k of NUMBERS) now[k] = 0;
  let started = false, ax = Infinity, az = Infinity, home: RegionId | null = null, trees = 0, wood = 0;
  const survey = (x: number, z: number, high: number): void => {
    want.fill(0);
    // From high up one sees further, and the light is that of a wider land.
    const reach = 130 + high * 1.2;
    let sum = 0, best = 0;
    for (let i = 0; i < STAR; i++) {
      const a = i * 2.39996, d = reach * Math.sqrt(i / (STAR - 1)), w = 1 - 0.55 * (d / reach), px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d, r = region(px, pz), k = r ? IDS.indexOf(r) : 0;
      want[k]! += w; sum += w;
    }
    home = null;
    for (let i = 0; i < LANDS; i++) { want[i]! /= sum; if (i > 0 && want[i]! > best) { best = want[i]!; home = IDS[i] as RegionId; } }
    if (want[0]! > best) home = null;
    // A place takes its share of what its country has here, and from closer by: one walks through it in two minutes.
    if (home) { const own = IDS.indexOf(home), all = want[own]!; for (let i = 0; i < NIGH; i++) { const a = i * 2.39996, d = (60 + high * 0.4) * Math.sqrt(i / (NIGH - 1)), id = place(home, x + Math.sin(a) * d, z + Math.cos(a) * d); if (id) { want[IDS.indexOf(id)]! += all / NIGH; want[own]! -= all / NIGH; } } }
    // Trees count from close by: one step out of the wood is out of the wood.
    trees = 0;
    for (let i = 0; i < 8; i++) if (WOODS.has(biome(x + Math.sin(i * 2.4) * i * 6, z + Math.cos(i * 2.4) * i * 6))) trees += 1 / 8;
  };
  return {
    now: now as unknown as MoodNow,
    get home() { return home; },
    get wood() { return wood; },
    update(dt, x, z, high) {
      if (Math.abs(x - ax) + Math.abs(z - az) > 12) { ax = x; az = z; survey(x, z, high); }
      const k = started ? 1 - Math.exp(-dt * 0.7) : 1;
      started = true; wood += (trees - wood) * k;
      for (let i = 0; i < COUNT; i++) have[i]! += (want[i]! - have[i]!) * k;
      COLOURS.forEach((key, c) => { const o = now[key] as THREE.Color; o.setRGB(0, 0, 0); for (let i = 0; i < COUNT; i++) if (have[i]! > 0.001) { const q = live[i]!.colours[c]!, w = have[i]!; o.r += q.r * w; o.g += q.g * w; o.b += q.b * w; } });
      NUMBERS.forEach((key, c) => { let v = 0; for (let i = 0; i < COUNT; i++) v += live[i]!.numbers[c]! * have[i]!; now[key] = v; });
    },
  };
}
