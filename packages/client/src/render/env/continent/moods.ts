import * as THREE from 'three';
import { REGION_IDS, regionAt, type RegionId } from '@frontier/shared';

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
  /** Strength of the wind. */
  wind: number;
}
const PLAIN: Mood = {
  haze: '#b6c3c4', mid: '#9dbacb', high: '#5788b4', cloud: '#ece7da', under: '#8d98a4', sun: '#ffe9c6', sky: '#b6cade', soil: '#7d7752', sunI: 3.0, hemiI: 2.5, cover: 0.42, sight: 4600, mist: 0, mistTop: 30, keep: 0.82, tint: '#e2e4e6',
  rain: 0, snow: 0, ember: 0, sand: 0, motes: 0.35, beams: 0, aurora: 0, wild: 0, storm: 0, heat: 0, dusk: 0, wind: 0.8,
};
const m = (over: Partial<Mood>): Mood => ({ ...PLAIN, ...over });

export const MOODS: Readonly<Record<RegionId | 'sea', Mood>> = {
  sea: m({ haze: '#b2c4cc', mid: '#94b6ca', high: '#4f80ae', sunI: 2.8, sight: 5200, motes: 0, wind: 1 }),
  // Late summer, a fair wind, and somewhere a sheep.
  hollowdown: m({ haze: '#c3c8b6', mid: '#a5bfc8', high: '#5b8db8', sun: '#ffe6b8', soil: '#878050', sunI: 3.2, cover: 0.46, sight: 4400, mist: 1500, mistTop: 26, keep: 0.86, tint: '#e8e4d8' }),
  sallowfen: m({ haze: '#a3a988', mid: '#9ba999', high: '#6c8587', cloud: '#cfcbb0', under: '#7c8374', sun: '#f2e4ae', sky: '#a9b8a2', soil: '#6c6a40', sunI: 2.3, hemiI: 2.6, cover: 0.72, sight: 1700, mist: 260, mistTop: 13, keep: 0.72, tint: '#dcdfc8', motes: 0.7, wind: 0.5 }),
  elderwood: m({ haze: '#94ab8b', mid: '#97b1a4', high: '#588694', cloud: '#e4e6d2', sun: '#fff0b4', sky: '#aacda8', soil: '#748748', sunI: 3.3, hemiI: 3.2, cover: 0.5, sight: 2100, mist: 520, mistTop: 34, keep: 0.86, tint: '#e0e8da', motes: 1, beams: 1, wind: 0.6 }),
  skerrow: m({ haze: '#aab8be', mid: '#8fa5b2', high: '#58788f', cloud: '#d8dcdc', under: '#6e7c88', sun: '#eceade', sky: '#a9bccc', soil: '#6c7060', sunI: 2.5, cover: 0.74, sight: 2900, mist: 900, mistTop: 40, keep: 0.72, tint: '#dce2e6', rain: 0.25, motes: 0, wind: 1.5 }),
  dawnreach: m({ haze: '#c8c8b2', mid: '#a6c1cc', high: '#5389ba', sun: '#ffe6b4', soil: '#8a804e', sunI: 3.3, cover: 0.34, sight: 5000, mist: 1700, mistTop: 24, keep: 0.9, tint: '#eae6da' }),
  highmarch: m({ haze: '#b2c8d8', mid: '#86b2d2', high: '#3873b2', cloud: '#f4f2ec', sun: '#fff1d6', sky: '#b4d0ec', soil: '#768056', sunI: 3.4, cover: 0.38, sight: 7600, keep: 0.92, tint: '#e6e9ec', motes: 0.2, wind: 1.3 }),
  amberveldt: m({ haze: '#dac69a', mid: '#b9c4ba', high: '#5c8fb2', cloud: '#fbeccb', under: '#a89a8a', sun: '#ffd994', sky: '#c4c8c4', soil: '#a5834a', sunI: 3.5, cover: 0.26, sight: 5200, keep: 0.92, tint: '#efe6d4', wind: 1.4, heat: 0.2 }),
  jadewater: m({ haze: '#aac6b0', mid: '#8fc0c0', high: '#4590aa', cloud: '#eef0e0', sun: '#fff2c0', sky: '#a6d2c0', soil: '#6f8444', sunI: 3.1, hemiI: 3.0, cover: 0.56, sight: 2200, mist: 460, mistTop: 40, keep: 0.95, tint: '#e2ebde', motes: 0.9, beams: 0.7, rain: 0.15, wind: 0.5 }),
  // Nothing between here and the sun.
  sunscar: m({ haze: '#ead7b2', mid: '#cfd6ca', high: '#6aa2c6', cloud: '#fff6e2', sun: '#fff0ca', sky: '#cfd6da', soil: '#cda06a', sunI: 4.0, hemiI: 2.9, cover: 0.08, sight: 3700, keep: 0.94, tint: '#f4ebdc', sand: 0.5, motes: 0, heat: 1, wind: 1 }),
  frostmere: m({ haze: '#b9cad9', mid: '#92b1ca', high: '#547fa9', cloud: '#eef2f4', under: '#8494a6', sun: '#f3efe6', sky: '#b2cae6', soil: '#8794a2', sunI: 2.6, hemiI: 2.8, cover: 0.56, sight: 3300, keep: 0.76, tint: '#dde6ee', snow: 0.5, motes: 0, aurora: 0.8, wind: 1 }),
  // Somebody put out the light.
  gloamwood: m({ haze: '#3b4a68', mid: '#3e4a6e', high: '#1b2340', cloud: '#55608a', under: '#242b44', sun: '#a3b4de', sky: '#7f90b4', soil: '#4d4c5e', sunI: 1.25, hemiI: 2.4, cover: 0.7, sight: 950, mist: 210, mistTop: 16, keep: 0.8, tint: '#d2dcf2', motes: 1, dusk: 1, wind: 0.35 }),
  palewaste: m({ haze: '#d2dfe9', mid: '#a7c5dd', high: '#6493c0', cloud: '#fbfdff', under: '#97a9bc', sun: '#f6f3f4', sky: '#c4daf2', soil: '#a9b9c8', sunI: 2.8, hemiI: 2.6, cover: 0.45, sight: 2700, mist: 700, mistTop: 18, keep: 0.78, tint: '#e4ecf4', snow: 0.9, motes: 0, aurora: 1, wind: 1.6 }),
  cinderlands: m({ haze: '#80594a', mid: '#6a4a44', high: '#38303a', cloud: '#9a6450', under: '#2f272a', sun: '#ffb084', sky: '#a58a8a', soil: '#92533c', sunI: 2.2, hemiI: 2.2, cover: 0.94, sight: 1900, mist: 900, mistTop: 60, keep: 0.86, tint: '#ecdcd4', ember: 1, motes: 0, heat: 0.8, wind: 0.9 }),
  stormcrown: m({ haze: '#74839a', mid: '#5d6d86', high: '#2f3c54', cloud: '#93a2b8', under: '#39434f', sun: '#ccd8ee', sky: '#94a9ca', soil: '#5f6674', sunI: 2.0, hemiI: 2.5, cover: 0.95, sight: 3000, keep: 0.74, tint: '#dbe2ec', rain: 0.6, motes: 0, storm: 1, wind: 2 }),
  wyrmspine: m({ haze: '#b99f8a', mid: '#a59b9c', high: '#5a6a8c', cloud: '#e8cfb4', under: '#75686c', sun: '#ffd4a4', sky: '#b4b2bc', soil: '#93745a', sunI: 3.0, cover: 0.55, sight: 4000, keep: 0.84, tint: '#ebe2d8', ember: 0.2, motes: 0, wind: 1.3 }),
  riven: m({ haze: '#8b7aa2', mid: '#766a9e', high: '#372f68', cloud: '#c9a0c4', under: '#453c66', sun: '#ffdcd6', sky: '#aba4c0', soil: '#75666e', sunI: 2.9, cover: 0.6, sight: 2900, keep: 0.94, tint: '#e6deee', ember: 0.3, motes: 0.6, wild: 1, storm: 0.35, wind: 1.6 }),
};

const COLOURS = ['haze', 'mid', 'high', 'cloud', 'under', 'sun', 'sky', 'soil', 'tint'] as const satisfies readonly (keyof Mood)[];
const NUMBERS = ['sunI', 'hemiI', 'cover', 'sight', 'mist', 'mistTop', 'keep', 'rain', 'snow', 'ember', 'sand', 'motes', 'beams', 'aurora', 'wild', 'storm', 'heat', 'dusk', 'wind'] as const satisfies readonly (keyof Mood)[];
export type MoodNow = { [K in (typeof COLOURS)[number]]: THREE.Color } & { [K in (typeof NUMBERS)[number]]: number };

const IDS = ['sea', ...REGION_IDS] as const, COUNT = IDS.length;
const live = IDS.map((id) => { const d = MOODS[id]; return { colours: COLOURS.map((k) => new THREE.Color(d[k])), numbers: NUMBERS.map((k) => (k === 'sight' || k === 'mist' ? (d[k] > 0 ? 1 / d[k] : 0) : d[k])) }; });

export interface MoodMix {
  /** What it looks like here now. `sight` and `mist` are per metre in here. */
  readonly now: MoodNow;
  /** The country that counts most around the player, or null at sea. */
  readonly home: RegionId | null;
  update(dt: number, x: number, z: number, high: number): void;
}

/** Points of a small star around the player at which the country is asked. */
const STAR = 13;
export function createMoodMix(region: (x: number, z: number) => RegionId | null = regionAt): MoodMix {
  const want = new Float32Array(COUNT), have = new Float32Array(COUNT), now = {} as Record<string, THREE.Color | number>;
  for (const k of COLOURS) now[k] = new THREE.Color();
  for (const k of NUMBERS) now[k] = 0;
  let started = false, ax = Infinity, az = Infinity, home: RegionId | null = null;
  const survey = (x: number, z: number, high: number): void => {
    want.fill(0);
    // From high up one sees further, and the light is that of a wider land.
    const reach = 130 + high * 1.2;
    let sum = 0, best = 0;
    for (let i = 0; i < STAR; i++) {
      const a = i * 2.39996, d = reach * Math.sqrt(i / (STAR - 1)), w = 1 - 0.55 * (d / reach), r = region(x + Math.sin(a) * d, z + Math.cos(a) * d), k = r ? IDS.indexOf(r) : 0;
      want[k]! += w; sum += w;
    }
    home = null;
    for (let i = 0; i < COUNT; i++) { want[i]! /= sum; if (i > 0 && want[i]! > best) { best = want[i]!; home = IDS[i] as RegionId; } }
    if (want[0]! > best) home = null;
  };
  return {
    now: now as unknown as MoodNow,
    get home() { return home; },
    update(dt, x, z, high) {
      if (Math.abs(x - ax) + Math.abs(z - az) > 12) { ax = x; az = z; survey(x, z, high); }
      const k = started ? 1 - Math.exp(-dt * 0.7) : 1;
      started = true;
      for (let i = 0; i < COUNT; i++) have[i]! += (want[i]! - have[i]!) * k;
      COLOURS.forEach((key, c) => { const o = now[key] as THREE.Color; o.setRGB(0, 0, 0); for (let i = 0; i < COUNT; i++) if (have[i]! > 0.001) { const q = live[i]!.colours[c]!, w = have[i]!; o.r += q.r * w; o.g += q.g * w; o.b += q.b * w; } });
      NUMBERS.forEach((key, c) => { let v = 0; for (let i = 0; i < COUNT; i++) v += live[i]!.numbers[c]! * have[i]!; now[key] = v; });
    },
  };
}
