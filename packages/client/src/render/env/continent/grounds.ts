import * as THREE from 'three';
import type { BiomeId, BiomeMix } from '@frontier/shared';
import { surfaceArrays } from '../../materials/surfaces.ts';

/**
 * What the ground of each country looks like. The land says which three countries share a point; the
 * numbers here are mixed by the same shares, so a meadow turns into heath the way it does outside.
 */
/** The pictures in grounds/, made by scripts/surfaces/grounds.py. */
export const LAYERS = ['turf', 'litter', 'sand', 'snow', 'gravel', 'crust', 'cracked', 'ice'] as const;
export type Layer = (typeof LAYERS)[number];
/** Metres one picture covers, how deep its bumps are in metres, how strongly it colours, how it shines when wet. */
const LOOK: Readonly<Record<Layer, readonly [tile: number, depth: number, colour: number, gloss: number]>> = {
  turf: [2.2, 0.05, 0.95, 0.1], litter: [2.8, 0.05, 0.95, 0.15], sand: [4.6, 0.075, 1.0, 0.06], snow: [7.5, 0.16, 0.9, 0.12], gravel: [4.2, 0.17, 0.8, 0.32], crust: [5.2, 0.20, 0.95, 0.4], cracked: [4.4, 0.09, 0.85, 0.12], ice: [9, 0.10, 1.0, 1.1],
};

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
}
const g = (pale: string, deep: string, rock: string, beds: number, of: Ground['of'], more: Partial<Ground> = {}): Ground => ({ pale, deep, rock, beds, of, ...more });

export const GROUNDS: Readonly<Record<BiomeId, Ground>> = {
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
  steppe: g('#c7a252', '#93803f', '#94805e', 0.4, { turf: 1 }, { wood: 0.02, crown: '#7d7a3c' }),
  scrub: g('#aa945e', '#827a49', '#a08562', 0.5, { turf: 0.45, cracked: 0.25, gravel: 0.3 }, { wood: 0.14, crown: '#6c6e40' }),
  savanna: g('#c39a49', '#938a3e', '#a2764c', 0.45, { turf: 0.85, cracked: 0.15 }, { wood: 0.09, crown: '#6d7234' }),
  dunes: g('#e0bc7e', '#c69b5e', '#b98350', 0.7, { sand: 1 }),
  mesa: g('#bd784f', '#9a5a3e', '#aa5733', 1, { cracked: 0.45, sand: 0.35, gravel: 0.2 }, { wood: 0.03, crown: '#7a7040' }),
  saltflat: g('#e2dccd', '#cdc3af', '#b09a80', 0.5, { cracked: 1 }),
  oasis: g('#75903f', '#4e6d2e', '#b98350', 0.6, { turf: 0.9, sand: 0.1 }, { wood: 0.75, crown: '#557233' }),
  jungle: g('#54702f', '#335023', '#5e6252', 0.3, { litter: 0.6, turf: 0.4 }, { wood: 1, crown: '#325f28' }),
  gloam: g('#454d5a', '#272f3e', '#434856', 0.3, { litter: 0.8, turf: 0.2 }, { wood: 1, crown: '#263140' }),
  blight: g('#655d66', '#443e4a', '#4b4650', 0.3, { cracked: 0.5, litter: 0.5 }, { wood: 0.35, crown: '#4b4650' }),
  ashland: g('#605956', '#403a3b', '#3f393b', 0.35, { snow: 0.45, gravel: 0.35, crust: 0.2 }, { wood: 0.06, crown: '#383233', glow: 0.12 }),
  lavafield: g('#403839', '#282327', '#2e292b', 0.2, { crust: 1 }, { glow: 0.85 }),
  stormrock: g('#666d77', '#484f5a', '#4f5561', 0.6, { gravel: 0.75, turf: 0.25 }, { snow: 430 }),
  badlands: g('#a8917a', '#806d5e', '#92745a', 0.95, { cracked: 0.6, gravel: 0.4 }, { snow: 400 }),
  rift: g('#6f647a', '#4a4057', '#51465d', 0.5, { cracked: 0.5, crust: 0.3, gravel: 0.2 }, { glow: 0.3 }),
};

// ── The same as rows of numbers, for mixing ──
export const PALE = 0, DEEP = 3, ROCK = 6, BEDS = 9, OF = 10, WOOD = 18, CROWN = 19, SNOW = 22, GLOW = 23, FIELDS = 24;
const rows = new Map<BiomeId, Float32Array>();
const c = new THREE.Color();
for (const [id, d] of Object.entries(GROUNDS) as [BiomeId, Ground][]) {
  const r = new Float32Array(FIELDS), sum = Object.values(d.of).reduce((a, b) => a + b, 0);
  c.set(d.pale).toArray(r, PALE); c.set(d.deep).toArray(r, DEEP); c.set(d.rock).toArray(r, ROCK);
  r[BEDS] = d.beds; r[WOOD] = d.wood ?? 0; r[SNOW] = d.snow ?? 900; r[GLOW] = d.glow ?? 0;
  LAYERS.forEach((l, i) => { r[OF + i] = (d.of[l] ?? 0) / sum; });
  c.set(d.crown ?? d.deep).toArray(r, CROWN);
  rows.set(id, r);
}
/** The mixture at a point into `out`, from `at` on. */
export function mixGround(m: BiomeMix, out: Float32Array, at: number): void {
  const a = rows.get(m.a)!, b = rows.get(m.b)!, d = rows.get(m.c)!, { wa, wb, wc } = m;
  for (let k = 0; k < FIELDS; k++) out[at + k] = a[k]! * wa + b[k]! * wb + d[k]! * wc;
}

const numbers = (i: 0 | 1 | 2 | 3): string => LAYERS.map((l) => LOOK[l][i].toFixed(4)).join(', ');
const steep = LAYERS.map((l) => ((LOOK[l][1] * 512 * 0.35) / LOOK[l][0]).toFixed(4)).join(', ');
const N = LAYERS.length;

/** Plain until the pictures are here. */
export const groundUniforms = { uGrounds: { value: flat(128, 128, 128, 128) }, uGroundsBump: { value: flat(128, 128, 255, 255) } };
function flat(r: number, gr: number, b: number, a: number): THREE.DataArrayTexture { const t = new THREE.DataArrayTexture(new Uint8Array(Array.from({ length: N }, () => [r, gr, b, a]).flat()), 1, 1, N); t.needsUpdate = true; return t; }

let loading: Promise<boolean> | null = null;
/** Once per page. Never throws: without them the land is drawn plain. */
export function loadGrounds(): Promise<boolean> {
  return (loading ??= surfaceArrays(new URL('./grounds/colour.webp', import.meta.url).href, new URL('./grounds/height.webp', import.meta.url).href, N).then(({ tint, bump }) => {
    groundUniforms.uGrounds.value.dispose(); groundUniforms.uGroundsBump.value.dispose();
    groundUniforms.uGrounds.value = tint; groundUniforms.uGroundsBump.value = bump;
    return true;
  }, (err: unknown) => { console.warn('ground textures are missing, the land will look plain', err); return false; }));
}

/** After SURFACE_GLSL: the same kind of `Surf`, read from the continent's own pictures. */
export const GROUND_GLSL = /* glsl */`
uniform sampler2DArray uGrounds;
uniform sampler2DArray uGroundsBump;
const float GR_TILE[${N}] = float[]( ${numbers(0)} );
const float GR_STEEP[${N}] = float[]( ${steep} );
const float GR_COLOUR[${N}] = float[]( ${numbers(2)} );
const float GR_GLOSS[${N}] = float[]( ${numbers(3)} );
${LAYERS.map((l, i) => `#define GR_${l.toUpperCase()} ${i}`).join('\n')}
Surf groundFlat( int l, vec2 p ) {
  vec2 uv = p / GR_TILE[ l ];
  vec4 c = texture( uGrounds, vec3( uv, float( l ) ) ), b = texture( uGroundsBump, vec3( uv, float( l ) ) );
  vec2 d = ( b.rg - 0.50196 ) * 2.0 * GR_STEEP[ l ];
  return Surf( pow( max( c.rgb * 2.0, vec3( 0.02 ) ), vec3( GR_COLOUR[ l ] * 1.25 ) ), c.a, b.b, vec3( d.x, 0.0, d.y ) );
}
`;
