import { alike, type BiomeId, type BiomeMix, type Crop } from '@frontier/shared';
import { BOLD_SOIL } from '../kit/biomes/bold.ts';
import { fbm } from '../noise.ts';

/**
 * What the ground of each country looks like. The land says which three countries share a point; the
 * numbers here are mixed by the same shares, so a meadow turns into heath the way it does outside.
 * Numbers only, no graphics library: a worker reads this too.
 */
/** The pictures in grounds/, made by scripts/surfaces/grounds.py; read by groundPictures.ts. */
export const LAYERS = ['turf', 'litter', 'sand', 'snow', 'gravel', 'crust', 'cracked', 'ice'] as const;
export type Layer = (typeof LAYERS)[number];
export interface Ground {
  /** Two colours of the soil and what covers it. They drift into each other over some tens of metres. */
  pale: string; deep: string;
  /** Bare rock where it is steep, and how clearly it lies in beds (0..1). */
  rock: string; beds: number;
  /** Shares of the pictures. */
  of: Partial<Record<Layer, number>>;
  /** Crowns as one sees them from far off: how closed the wood is, and its colour. */
  wood?: number; crown?: string;
  /** Above this many metres snow stays. */
  snow?: number;
  /** Heat in the cracks, 0..1. */
  glow?: number;
  /** The ground has come apart, and pieces of other worlds lie side by side. */
  torn?: number;
  /** The tide has just left it: a film of water lies on it wherever it is low, 0..1. */
  wet?: number;
}
const g = (pale: string, deep: string, rock: string, beds: number, of: Ground['of'], more: Partial<Ground> = {}): Ground => ({ pale, deep, rock, beds, of, ...more });

export const GROUNDS: Readonly<Record<BiomeId, Ground>> = alike({
  meadow: g('#7d8644', '#4f6332', '#6f6a5c', 0.3, { turf: 1 }, { wood: 0.08, crown: '#51662f', snow: 380 }),
  downs: g('#93924f', '#64733a', '#b5ae9a', 0.35, { turf: 1 }, { wood: 0.06, crown: '#5c6a34' }),
  broadleaf: g('#66703c', '#46552d', '#6b6556', 0.3, { turf: 0.42, litter: 0.58 }, { wood: 0.9, crown: '#55692f', snow: 380 }),
  oldgrowth: g('#55633a', '#364822', '#5d5e4c', 0.25, { litter: 0.66, turf: 0.34 }, { wood: 1, crown: '#3a5a2c', snow: 420 }),
  marsh: g('#757242', '#474c2c', '#57523f', 0.1, { turf: 0.72, litter: 0.28 }, { wood: 0.25, crown: '#5c6438' }),
  mangrove: g('#61603a', '#3d4028', '#57523f', 0.1, { litter: 0.85, turf: 0.15 }, { wood: 0.85, crown: '#476032' }),
  beach: g('#c9b58a', '#a8946c', '#8d8470', 0.5, { sand: 1 }),
  seacliff: g('#7b8552', '#5a653c', '#73777a', 0.8, { turf: 0.8, gravel: 0.2 }, { wood: 0.05, crown: '#46563a' }),
  heath: g('#8a7560', '#6e5160', '#6d6a66', 0.35, { turf: 1 }, { wood: 0.04, crown: '#5d6440', snow: 330 }),
  alpine: g('#87934e', '#5e703a', '#807e79', 0.45, { turf: 0.85, gravel: 0.15 }, { wood: 0.12, crown: '#4a5a38', snow: 285 }),
  conifer: g('#625e3e', '#414629', '#716f6b', 0.45, { litter: 0.8, turf: 0.2 }, { wood: 0.95, crown: '#344e3a', snow: 310 }),
  taiga: g('#9aa19c', '#5f6452', '#6a6d70', 0.4, { snow: 0.5, turf: 0.3, litter: 0.2 }, { wood: 0.66, crown: '#46594f', snow: 130 }),
  tundra: g('#958a5e', '#716e4e', '#76767a', 0.4, { turf: 0.72, gravel: 0.28 }, { snow: 165 }),
  glacier: g('#dce7ee', '#a9c8d8', '#8fb6ca', 0.7, { snow: 0.62, ice: 0.5 }, { snow: 0 }),
  scree: g('#8a867e', '#69665f', '#78746d', 0.55, { gravel: 1 }, { snow: 320 }),
  snowpeak: g('#e4ebf0', '#c2d1dc', '#6c6e74', 0.55, { snow: 1 }, { snow: 0 }),
  steppe: g('#bda363', '#8c8048', '#94805e', 0.4, { turf: 1 }, { wood: 0.02, crown: '#7d7a3c' }),
  scrub: g('#aa945e', '#827a49', '#a08562', 0.5, { turf: 0.45, cracked: 0.25, gravel: 0.3 }, { wood: 0.14, crown: '#6c6e40' }),
  savanna: g('#c39a49', '#938a3e', '#a2764c', 0.45, { turf: 0.85, cracked: 0.15 }, { wood: 0.09, crown: '#6d7234' }),
  dunes: g('#dcc18f', '#c4a06c', '#b98350', 0.7, { sand: 1 }),
  mesa: g('#bd784f', '#9a5a3e', '#aa5733', 1, { cracked: 0.45, sand: 0.35, gravel: 0.2 }, { wood: 0.03, crown: '#7a7040' }),
  saltflat: g('#e2dccd', '#cdc3af', '#b09a80', 0.5, { cracked: 1 }),
  oasis: g('#75903f', '#4e6d2e', '#b98350', 0.6, { turf: 0.9, sand: 0.1 }, { wood: 0.75, crown: '#557233' }),
  jungle: g('#54702f', '#335023', '#5e6252', 0.3, { litter: 0.6, turf: 0.4 }, { wood: 1, crown: '#325f28' }),
  gloam: g('#5a626c', '#39414e', '#565b66', 0.3, { litter: 0.8, turf: 0.2 }, { wood: 1, crown: '#263140' }),
  blight: g('#655d66', '#443e4a', '#4b4650', 0.3, { cracked: 0.5, litter: 0.5 }, { wood: 0.35, crown: '#4b4650' }),
  ashland: g('#605956', '#403a3b', '#3f393b', 0.35, { snow: 0.45, gravel: 0.35, crust: 0.2 }, { wood: 0.06, crown: '#383233', glow: 0.12 }),
  lavafield: g('#403839', '#282327', '#2e292b', 0.2, { crust: 1 }, { glow: 0.85 }),
  stormrock: g('#666d77', '#484f5a', '#4f5561', 0.6, { gravel: 0.75, turf: 0.25 }, { snow: 430 }),
  badlands: g('#a8917a', '#806d5e', '#92745a', 0.95, { cracked: 0.6, gravel: 0.4 }, { snow: 400 }),
  rift: g('#7b6f78', '#51474f', '#5a4d5c', 0.5, { cracked: 0.5, crust: 0.3, gravel: 0.2 }, { glow: 0.12, torn: 1 }),
}, {
  greatwood: g('#5d6a38', '#3c4e26', '#6f6c62', 0.25, { litter: 0.55, turf: 0.45 }, { wood: 0.92, crown: '#4f7034' }), greatglade: g('#6c7c3c', '#48602c', '#6f6c62', 0.25, { turf: 0.95, litter: 0.05 }, { wood: 0.06, crown: '#4f7034' }),
  copperwood: g('#7a5530', '#523820', '#77767a', 0.45, { litter: 0.85, turf: 0.15 }, { wood: 0.92, crown: '#8c4a26' }), valemead: g('#80703f', '#5c4f2c', '#77767a', 0.45, { turf: 0.9, litter: 0.1 }, { wood: 0.08, crown: '#865828' }),
  larchwood: g('#6a5934', '#463c24', '#717074', 0.5, { litter: 0.8, turf: 0.2 }, { wood: 0.9, crown: '#766830' }),
  moorheath: g('#8d5f76', '#5f4050', '#706c74', 0.35, { turf: 1 }), silvergrass: g('#bab6a6', '#8f8a7a', '#706c74', 0.4, { turf: 1 }),
  sheepdown: g('#868a68', '#62684e', '#6b7076', 0.6, { turf: 1 }, { wood: 0.03, crown: '#566038' }), wetsand: g('#9b9485', '#6f6a60', '#5f5a50', 0.3, { sand: 1 }, { wet: 1 }),
  chalkdown: g('#75884e', '#566e3c', '#f4efe2', 0.9, { turf: 0.95, gravel: 0.05 }, { wood: 0.03, crown: '#5f7a38' }), chalkcliff: g('#7f8e58', '#5f7642', '#f6f1e5', 1, { turf: 0.8, gravel: 0.2 }, { wood: 0.05, crown: '#5f6c40' }),
});

/** The colour of a meadow drifts from pale to deep, over tens of metres and over hundreds. */
export const driftNear = (x: number, z: number): number => fbm(x * 0.021 + 3, z * 0.021), driftFar = (x: number, z: number): number => fbm(x * 0.0041 - 7, z * 0.0041 + 11);

// ── The same as rows of numbers, for mixing ──
export const PALE = 0, DEEP = 3, ROCK = 6, BEDS = 9, OF = 10, WOOD = 18, CROWN = 19, SNOW = 22, GLOW = 23, TORN = 24, WET = 25, FIELDS = 26;
const rows = new Map<string, Float32Array>();
/** As the light adds up, not as the screen shows it. */
const linear = (hex: string, into: Float32Array, at: number): void => { for (let i = 0; i < 3; i++) { const v = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255; into[at + i] = v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; } };
/** In the clear colours of the present look, or in those of the first. A worker cannot see which one the page has, so it is told (labour.ts). */
export function paintSoil(bold: boolean): void {
  for (const [id, d] of Object.entries(GROUNDS) as [BiomeId, Ground][]) {
    const r = new Float32Array(FIELDS), sum = Object.values(d.of).reduce((a, b) => a + b, 0), [pale, deep, rock] = (bold ? BOLD_SOIL[id] : undefined) ?? [d.pale, d.deep, d.rock];
    linear(pale, r, PALE); linear(deep, r, DEEP); linear(rock ?? d.rock, r, ROCK);
    r[BEDS] = d.beds; r[WOOD] = d.wood ?? 0; r[SNOW] = d.snow ?? 900; r[GLOW] = d.glow ?? 0; r[TORN] = d.torn ?? 0; r[WET] = d.wet ?? 0;
    LAYERS.forEach((l, i) => { r[OF + i] = (d.of[l] ?? 0) / sum; });
    linear(d.crown ?? deep, r, CROWN);
    rows.set(id, r);
  }
}
paintSoil(false);
/** What people have made of a field: pale and deep, and how much of that shows. Late summer, so the corn stands ripe. */
const TILLED: Readonly<Record<Crop, readonly [string, string, number]>> = { grass: ['#86994c', '#5f7a38', 0.55], hay: ['#b3a95c', '#8f9148', 0.75], corn: ['#d0ad55', '#b18a3d', 0.88], plough: ['#83664a', '#634a35', 0.88] };
const tilled = new Map(Object.entries(TILLED).map(([c, [pale, deep, k]]) => { const r = new Float32Array(6); linear(pale, r, 0); linear(deep, r, 3); return [c as Crop, { r, k }]; }));
/** Turns the ground at `at` into a field. `dice`: no two of them in quite the same colour. */
export function till(out: Float32Array, at: number, crop: Crop, dice: number): void {
  const { r, k } = tilled.get(crop)!, tint = 0.9 + 0.2 * ((dice * 37) % 1);
  for (let i = 0; i < 6; i++) out[at + PALE + i]! += (r[i]! * tint - out[at + PALE + i]!) * k;
  out[at + WOOD]! *= 0.15;
}

/** The mixture at a point into `out`, from `at` on. */
export function mixGround(m: BiomeMix, out: Float32Array, at: number): void {
  const a = rows.get(m.a)!, b = rows.get(m.b)!, d = rows.get(m.c)!, { wa, wb, wc } = m;
  for (let k = 0; k < FIELDS; k++) out[at + k] = a[k]! * wa + b[k]! * wb + d[k]! * wc;
}

/** The same from numbered shares (GroundSamples): `ids` count in `names`. */
export function mixGroundOf(names: readonly BiomeId[], ids: Uint8Array, shares: Float32Array, i: number, out: Float32Array, at: number): void {
  const a = rows.get(names[ids[i * 3]!]!)!, b = rows.get(names[ids[i * 3 + 1]!]!)!, d = rows.get(names[ids[i * 3 + 2]!]!)!, wa = shares[i * 3]!, wb = shares[i * 3 + 1]!, wc = shares[i * 3 + 2]!;
  for (let k = 0; k < FIELDS; k++) out[at + k] = a[k]! * wa + b[k]! * wb + d[k]! * wc;
}
