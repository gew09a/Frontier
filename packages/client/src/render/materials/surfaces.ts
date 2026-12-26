import * as THREE from 'three';
import { PLAIN } from '../graphics.ts';
import { PAINTED, styleUniforms } from './look.ts';
import { BUILDS, BUILT, GROWS } from './way.ts';
import { PAL } from './palette.ts';

/**
 * What things are made of. One texture array holds every surface, so a whole town is still one
 * material and one draw call; a number per vertex says which layer a triangle shows. The pictures
 * are tints around mid-grey: colour stays with the paint, the surface adds grain, dirt and bumps.
 * Made by scripts/surfaces/make.py. If they cannot be loaded, everything is drawn plain.
 */
export const SURFACES = [
  'stone', 'brick', 'timber', 'bark', 'plaster', 'thatch', 'slate', 'cloth', 'metal', 'earth', 'turf', 'cobble', 'leaf', 'bone',
  // The continent's own, made by scripts/surfaces/wild.py and kept in files of their own.
  'snow', 'ice', 'sand', 'lava', 'moss', 'redrock', 'salt', 'scree', 'mud',
] as const;
/** How many layers come out of the first pair of files. */
const FIRST = 14;
export type Surface = (typeof SURFACES)[number] | 'none';

/** Metres one picture covers, how deep its bumps are in metres, how strongly it colours, how it shines when wet. */
type Laid = Record<(typeof SURFACES)[number], readonly [tile: number, depth: number, colour: number, gloss: number]>;
const CLASSIC: Laid = {
  stone: [3.2, 0.085, 1.1, 0.35], brick: [2.6, 0.05, 1.15, 0.3], timber: [1.5, 0.014, 1.15, 0.16], bark: [1.5, 0.05, 1.1, 0.12], plaster: [3.0, 0.016, 1.0, 0.08],
  thatch: [2.4, 0.045, 1.1, 0.05], slate: [2.0, 0.03, 1.15, 0.6], cloth: [1.3, 0.012, 1.0, 0], metal: [1.6, 0.008, 1.0, 1.0], earth: [2.6, 0.045, 1.0, 0.4],
  turf: [2.2, 0.05, 0.95, 0.1], cobble: [2.8, 0.05, 1.1, 0.5], leaf: [1.7, 0.05, 0.9, 0.1], bone: [1.2, 0.012, 1.0, 0.2],
  snow: [4.2, 0.09, 0.8, 0.25], ice: [4.5, 0.05, 1.1, 1.3], sand: [4.4, 0.032, 0.5, 0], lava: [3.4, 0.14, 1.15, 0.45], moss: [1.6, 0.06, 1.0, 0.1], redrock: [4.6, 0.16, 1.0, 0.08], salt: [3.6, 0.06, 1.0, 0.3], scree: [3.0, 0.12, 1.05, 0.25], mud: [2.6, 0.05, 1.05, 0.3],
};

/** Without grain (scripts/surfaces/painted.py): the same sizes and as strongly coloured, but with softer bumps and hardly any shine. */
const calm = (l: Laid): Laid => Object.fromEntries(Object.entries(l).map(([k, [tile, depth, colour, gloss]]) => [k, [tile, depth * (SOFTER[k as keyof Laid] ?? 0.6), colour, gloss * (k === 'ice' || k === 'metal' ? 0.6 : 0.3)]])) as unknown as Laid;
const SOFTER: Partial<Record<keyof Laid, number>> = { timber: 0.5, turf: 0.45, earth: 0.55, cobble: 0.5, slate: 0.8, leaf: 0.5 };
const LOOK: Laid = BUILDS ? (Object.fromEntries(Object.entries(calm(CLASSIC)).map(([k, [tile, depth, colour, gloss]]) => [k, [tile, depth * (BUILT === 'paint' ? 0.9 : 1.35), colour, gloss]])) as unknown as Laid) : PAINTED ? calm(CLASSIC) : CLASSIC;
/** How much paler the edges of something are, painted: worn wood and hewn stone most, a plastered wall hardly. */
const RIMS: Record<(typeof SURFACES)[number], number> = {
  stone: 0.30, brick: 0.26, timber: 0.34, bark: 0.1, plaster: 0.08, thatch: 0.12, slate: 0.2, cloth: 0.15, metal: 0.4, earth: 0.05, turf: 0.05, cobble: 0.2, leaf: 0.05, bone: 0.3,
  snow: 0.2, ice: 0.4, sand: 0.1, lava: 0.2, moss: 0.05, redrock: 0.25, salt: 0.2, scree: 0.1, mud: 0.05,
};

/** Pictures of foliage with holes in it, for flat cards. The order is that of make.py, then that of wild_cards.py. */
export const CARDS = [
  'broadleaf', 'conifer', 'twigs', 'tussock', 'canopy',
  'palm', 'umbrella', 'thorn', 'snowfir', 'blossom', 'frond', 'bamboo', 'hanging', 'kelp', 'fan', 'plume', 'wildflower', 'bigleaf', 'heather', 'bells', 'spire', 'clover', 'litter', 'bough', 'berries', 'needles',
] as const;
const FIRST_CARDS = 5;
export type Card = (typeof CARDS)[number];
/** What a vertex says instead of a surface when it belongs to a card. */
export const CARD_LAYER = SURFACES.length + 1;
/** The same, with a second colour for whatever is brightest in the picture: snow, petals, glowing caps. */
export const BLOOM_LAYER = CARD_LAYER + 1;

/** 0 is none: the value a mesh without the attribute has. */
export const surfaceId = (s: Surface): number => (s === 'none' ? 0 : SURFACES.indexOf(s) + 1);

/** The surfaces whose picture has a direction, laid along the longest side of whatever wears it. */
export const GRAINED: ReadonlySet<Surface> = new Set<Surface>(['timber', 'bark', 'cloth', 'metal', 'bone']);
/** Laid in courses down a slope. */
export const COURSED: ReadonlySet<Surface> = new Set<Surface>(['thatch', 'slate']);

const BY_PAINT = new Map<string, Surface>(([
  ['stone', ['stone', 'stoneShade', 'obsidian', 'obsidianLight', 'obsidianDark', 'ash', 'ashDark', 'slag', 'slagWarm']],
  ['plaster', ['cream', 'creamShade']], ['metal', ['brass', 'brassDark', 'steel', 'steelDark', 'steelBlue']],
  ['cloth', ['leather', 'leatherDark', 'crimson', 'crimsonDark', 'crimsonDeep', 'crimsonBlack', 'teal', 'tealDark', 'tealPale', 'moss', 'mossDark']],
  ['timber', ['wood', 'woodDark', 'coal']], ['bone', ['bone', 'boneShade']], ['none', ['ember', 'emberHot', 'emberRed', 'skin', 'skinDark', 'hair', 'ashSkin', 'ashSkinDark']],
  ['turf', ['grass', 'grassLight', 'grassDark', 'dryGrass']], ['earth', ['path', 'pathDark', 'ashGround', 'ashGroundDark', 'scorch']], ['leaf', ['leaf', 'leafWarm', 'leafDark']],
] as [Surface, (keyof typeof PAL)[]][]).flatMap(([s, names]) => names.map((n): [string, Surface] => [PAL[n], s])));

const guesses = new Map<string, Surface>();
/** The paint says it for most things. For mixed colours: greens grow, browns are timber, greys are stone, pale is plaster. */
export function surfaceOfPaint(hex: string): Surface {
  let s = BY_PAINT.get(hex) ?? guesses.get(hex);
  if (s === undefined) {
    const { h, s: sat, l } = new THREE.Color(hex).getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace);
    s = h > 0.15 && h < 0.46 && sat > 0.13 ? 'leaf' : h > 0.03 && h < 0.13 && sat > 0.22 && l < 0.5 ? 'timber' : l > 0.62 && sat < 0.5 ? 'plaster' : sat < 0.24 ? 'stone' : 'none';
    guesses.set(hex, s);
  }
  return s;
}

/**
 * For a browser that paints on the processor. A card skips the side of an `if` that is not wanted; such a painter works out both sides in
 * every pixel, and pays for each picture it looks into. So there: no water on the ground, things are looked at from one side instead of
 * three, and pictures are not sharpened towards the horizon. Said once, before the first shader is made; shaders ask for THRIFTY.
 */
export const thrift = { on: PLAIN };
export function bePainted(): void { thrift.on = true; for (const u of [surfaceUniforms.uSurfTint, surfaceUniforms.uSurfBump, surfaceUniforms.uCards]) { u.value.anisotropy = 1; u.value.needsUpdate = true; } }

const SIZE = 512, LAYERS = SURFACES.length;
function arrayTexture(data: Uint8Array<ArrayBuffer>, size: number, layers: number = LAYERS): THREE.DataArrayTexture {
  const t = new THREE.DataArrayTexture(data, size, size, layers);
  t.format = data.length === size * size * layers * 2 ? THREE.RGFormat : THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = thrift.on ? 1 : 8; t.needsUpdate = true;
  return t;
}
const plain = (r: number, g: number, b: number, a: number): THREE.DataArrayTexture => arrayTexture(new Uint8Array(Array.from({ length: LAYERS }, () => [r, g, b, a]).flat()), 1);

/** Shared by every material that shows surfaces. Plain grey until the pictures are here. */
export const surfaceUniforms = {
  /** Tint (rgb, 0.5 = leave as it is) and height (a). */
  uSurfTint: { value: plain(128, 128, 128, 128) },
  /** Slope of the height along u and v (rg), and how open to the sky a point is (b). */
  uSurfBump: { value: plain(128, 128, 255, 255) },
  /** Brightness (r) and cover (g) of the foliage cards. */
  uCards: { value: arrayTexture(new Uint8Array(CARDS.length * 2).fill(255), 1, CARDS.length) },
  /** 0 dry … 1 soaked: how much things shine. */
  uWet: { value: 0.6 },
  /** 0..1: how wet the weather has made everything, and how hard it rains at the moment (env/showers.ts). */
  uRained: { value: new THREE.Vector2() },
  /** What each layer comes to from far away: where a mood wants plain planes, the drawing gives way to this. */
  uSurfMean: { value: Array.from({ length: LAYERS }, () => new THREE.Vector3(1, 1, 1)) },
  uPaint: styleUniforms.uPaint,
};

async function pixels(url: string, width: number, height: number, less = 1): Promise<Uint8ClampedArray> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const image = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none', ...(less > 1 ? { resizeWidth: width / less, resizeHeight: height / less, resizeQuality: 'medium' as const } : {}) });
  width /= less; height /= less;
  if (image.width !== width || image.height !== height) throw new Error(`${url} is ${image.width} x ${image.height}`);
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  if (!c) throw new Error('no 2d canvas');
  c.drawImage(image, 0, 0);
  image.close();
  return c.getImageData(0, 0, canvas.width, canvas.height).data;
}

/** Slopes between neighbouring pixels, up to this many eighths of the full height per pixel. */
export const SLOPE_RANGE = 0.35;

/** Over how many pixels a slope is measured. Soft heights kept in bytes go down in steps, and one would see each of them as a line. */
const WIDE = PAINTED ? 3 : 1;

/** Two pictures of layers, one below the other. The second may be missing. */
async function pair(a: string, na: number, b: string, nb: number, width: number): Promise<Uint8ClampedArray> {
  const [p, q] = await Promise.all([pixels(a, width, SIZE * na), nb > 0 ? pixels(b, width, SIZE * nb) : null]);
  if (!q) return p;
  const out = new Uint8ClampedArray(p.length + q.length);
  out.set(p); out.set(q, p.length);
  return out;
}

/** Colour and height pictures, one layer below the other, as the two textures shaders read: tint with height, slopes with openness. `more`: a second pair with the remaining layers. */
export async function surfaceArrays(colourUrl: string, heightUrl: string, layers: number, more?: { colour: string; height: string; from: number }): Promise<{ tint: THREE.DataArrayTexture; bump: THREE.DataArrayTexture }> {
  const first = more?.from ?? layers, [colour, height] = await Promise.all([pair(colourUrl, first, more?.colour ?? '', layers - first, SIZE), pair(heightUrl, first, more?.height ?? '', layers - first, SIZE)]);
  const tint = new Uint8Array(colour), bump = new Uint8Array(colour.length), M = SIZE - 1;
  for (let l = 0; l < layers; l++) {
    const base = l * SIZE * SIZE, at = (x: number, y: number): number => height[(base + (y & M) * SIZE + (x & M)) * 4]! / 255;
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const i = (base + y * SIZE + x) * 4, h = at(x, y), dx = (at(x + WIDE, y) - at(x - WIDE, y)) / (2 * WIDE), dy = (at(x, y + WIDE) - at(x, y - WIDE)) / (2 * WIDE);
      tint[i + 3] = h * 255;
      bump[i] = Math.max(0, Math.min(255, 128 + (dx / SLOPE_RANGE) * 127)); bump[i + 1] = Math.max(0, Math.min(255, 128 + (dy / SLOPE_RANGE) * 127));
      // Lower than what is around it: less sky gets in.
      const around = (at(x + 5, y) + at(x - 5, y) + at(x, y + 5) + at(x, y - 5) + at(x + 11, y + 11) + at(x - 11, y - 11)) / 6;
      // Painted hollows are a shade darker, never holes.
      bump[i + 2] = PAINTED ? Math.max(205, 255 - Math.max(0, around - h) * 130) : Math.max(70, Math.min(255, 255 - Math.max(0, around - h) * 420));
      bump[i + 3] = 255;
    }
    // All of these in one go would be half a second without a picture.
    await new Promise((r) => { setTimeout(r, 0); });
  }
  return { tint: arrayTexture(tint, SIZE, layers), bump: arrayTexture(bump, SIZE, layers) };
}

/** How many times smaller the pictures are where they are looked at on a coarse screen: a sixteenth of the room on the card for the leaves, less for the rest, and no heights at all. */
const LESS = 4, LESS_CARDS = 2;
async function loadSmall(): Promise<void> {
  const size = SIZE / LESS, leaf = SIZE / LESS_CARDS;
  const [colour, few, wild] = await Promise.all([pixels(new URL('./surfaces/painted/colour.webp', import.meta.url).href, SIZE, SIZE * LAYERS, LESS), pixels(new URL('./surfaces/cards.webp', import.meta.url).href, SIZE * 2, SIZE * FIRST_CARDS, LESS_CARDS), pixels(new URL('./surfaces/cards-wild.webp', import.meta.url).href, SIZE * 2, SIZE * (CARDS.length - FIRST_CARDS), LESS_CARDS)]);
  const tint = new Uint8Array(colour), sprays = new Uint8Array(leaf * leaf * CARDS.length * 2);
  // Where one surface goes over into another its own light and dark stand for its height.
  for (let i = 0; i < tint.length; i += 4) tint[i + 3] = (tint[i]! * 77 + tint[i + 1]! * 143 + tint[i + 2]! * 36) >> 8;
  let i = 0; for (const [part, n] of [[few, FIRST_CARDS], [wild, CARDS.length - FIRST_CARDS]] as const) for (let y = 0; y < leaf * n; y++) for (let x = 0; x < leaf; x++, i += 2) { sprays[i] = part[(y * leaf * 2 + leaf + x) * 4]!; sprays[i + 1] = part[(y * leaf * 2 + x) * 4]!; }
  const old = [surfaceUniforms.uSurfTint.value, surfaceUniforms.uCards.value];
  surfaceUniforms.uSurfTint.value = arrayTexture(tint, size, LAYERS); surfaceUniforms.uCards.value = arrayTexture(sprays, leaf, CARDS.length);
  surfaceUniforms.uCards.value.wrapS = surfaceUniforms.uCards.value.wrapT = THREE.ClampToEdgeWrapping;
  for (const t of old) t.dispose();
}

async function load(): Promise<void> {
  if (PLAIN) return loadSmall();
  const [{ tint, bump }, cards] = await Promise.all([
    BUILDS ? (BUILT === 'paint' ? surfaceArrays(new URL('./surfaces/brushed/colour.webp', import.meta.url).href, new URL('./surfaces/brushed/height.webp', import.meta.url).href, LAYERS) : surfaceArrays(new URL('./surfaces/true/colour.webp', import.meta.url).href, new URL('./surfaces/true/height.webp', import.meta.url).href, LAYERS)) : PAINTED ? surfaceArrays(new URL('./surfaces/painted/colour.webp', import.meta.url).href, new URL('./surfaces/painted/height.webp', import.meta.url).href, LAYERS) : surfaceArrays(new URL('./surfaces/colour.webp', import.meta.url).href, new URL('./surfaces/height.webp', import.meta.url).href, LAYERS,
      { colour: new URL('./surfaces/colour-wild.webp', import.meta.url).href, height: new URL('./surfaces/height-wild.webp', import.meta.url).href, from: FIRST }),
    // Cover on the left, brightness on the right.
    GROWS ? pair(new URL('./surfaces/true/cards.webp', import.meta.url).href, FIRST_CARDS, new URL('./surfaces/true/cards-wild.webp', import.meta.url).href, CARDS.length - FIRST_CARDS, SIZE * 2) : pair(new URL('./surfaces/cards.webp', import.meta.url).href, FIRST_CARDS, new URL('./surfaces/cards-wild.webp', import.meta.url).href, CARDS.length - FIRST_CARDS, SIZE * 2),
  ]);
  const sprays = new Uint8Array(SIZE * SIZE * CARDS.length * 2);
  for (let i = 0, y = 0; y < SIZE * CARDS.length; y++) for (let x = 0; x < SIZE; x++, i += 2) { sprays[i] = cards[(y * SIZE * 2 + SIZE + x) * 4]!; sprays[i + 1] = cards[(y * SIZE * 2 + x) * 4]!; }
  const old = [surfaceUniforms.uSurfTint.value, surfaceUniforms.uSurfBump.value, surfaceUniforms.uCards.value];
  surfaceUniforms.uCards.value = arrayTexture(sprays, SIZE, CARDS.length);
  surfaceUniforms.uCards.value.wrapS = surfaceUniforms.uCards.value.wrapT = THREE.ClampToEdgeWrapping;
  surfaceUniforms.uSurfTint.value = tint; surfaceUniforms.uSurfBump.value = bump;
  const px = tint.image.data as Uint8Array;
  for (let l = 0; l < LAYERS; l++) { const sum = [0, 0, 0], k = LOOK[SURFACES[l]!][2] * 1.25; let n = 0; for (let i = l * SIZE * SIZE * 4; i < (l + 1) * SIZE * SIZE * 4; i += 4 * 61) { for (let c = 0; c < 3; c++) sum[c]! += Math.max(0.02, (px[i + c]! / 255) * 2) ** k; n++; } surfaceUniforms.uSurfMean.value[l]!.set(sum[0]! / n, sum[1]! / n, sum[2]! / n); }
  for (const t of old) t.dispose();
}

let loading: Promise<boolean> | null = null;
/** Once per page. False: they could not be had, and the world is drawn plain. Never throws. */
export function loadSurfaces(): Promise<boolean> {
  return (loading ??= load().then(() => true, (err: unknown) => { console.warn('surface textures are missing, the world will look plain', err); return false; }));
}

const numbers = (i: 0 | 1 | 2 | 3): string => SURFACES.map((s) => LOOK[s][i].toFixed(4)).join(', ');
/** Texture pixels per metre of depth, already divided out: slope of the surface in metres per metre. */
const steep = SURFACES.map((s) => ((LOOK[s][1] * SIZE * SLOPE_RANGE) / LOOK[s][0]).toFixed(4)).join(', ');

/**
 * For fragment shaders. `Surf` is what a surface looks like at one point: `tint` multiplies the paint,
 * `h` is its height (0..1, for laying one ground over another), `open` how much sky it sees, `slope`
 * how the height changes, in the same space as the position that was passed in.
 *
 * After <color_fragment> a material sets sPos and sSlope (and sGloss); the bump itself is applied
 * where the normal is ready. World materials do both by themselves from the vertex attributes.
 */
const FULL_GLSL = /* glsl */`
uniform sampler2DArray uSurfTint;
uniform sampler2DArray uSurfBump;
uniform sampler2DArray uCards;
uniform float uWet;
uniform vec2 uRained;
/** Water that stands here, 0..1: only a ground knows. */
float sPuddle = 0.0, sSplash = 0.0;
const float SURF_TILE[${LAYERS}] = float[]( ${numbers(0)} );
const float SURF_STEEP[${LAYERS}] = float[]( ${steep} );
const float SURF_COLOUR[${LAYERS}] = float[]( ${numbers(2)} );
const float SURF_GLOSS[${LAYERS}] = float[]( ${numbers(3)} );
${PAINTED ? `#define PAINTED\nconst float SURF_RIM[${LAYERS}] = float[]( ${SURFACES.map((s) => RIMS[s].toFixed(2)).join(', ')} );` : ''}
${PAINTED ? `uniform vec3 uSurfMean[${LAYERS}];` : ''}
${SURFACES.map((s, i) => `#define SURF_${s.toUpperCase()} ${i}`).join('\n')}
struct Surf { vec3 tint; float h; float open; vec3 slope; };
vec3 sPos = vec3( 0.0 ), sSlope = vec3( 0.0 );
float sGloss = 0.0;
/** Painted look: how the ground falls away towards the edge of a face, per pixel. */
vec2 sFall = vec2( 0.0 );

vec3 surfTint( vec3 c, int l ) { vec3 t = pow( max( c * 2.0, vec3( 0.02 ) ), vec3( SURF_COLOUR[ l ] * 1.25 ) ); return ${PAINTED ? 'max( mix( uSurfMean[ l ], t, uPaint.x ), vec3( 0.0 ) )' : 't'}; }

/** One foliage card at uv, cell. Brightness around 1, and what is left of the pixel: far away the holes between leaves close, so the edge moves with the size. */
vec3 cardAt( vec3 uvc ) {
  vec2 t = texture( uCards, uvc ).rg, size = fwidth( uvc.xy ) * 512.0;
  float blurred = clamp( log2( max( max( size.x, size.y ), 1.0 ) ) / 5.0, 0.0, 1.0 );
  // The last one: how much of this is petal, snow or cap.
  return vec3( ${GROWS ? '0.45 + 1.15' : PAINTED ? '0.62 + 0.76' : '0.45 + 1.1'} * t.r, t.g - mix( 0.5, ${GROWS ? '0.36' : '0.26'}, blurred ), smoothstep( mix( 0.70, 0.50, blurred ), mix( 0.80, 0.72, blurred ), t.r ) );
}

/** Seen from straight above, for ground: p is world xz in metres, k scales the picture (2 = twice as big). */
Surf surfFlat( int l, vec2 p, float k ) {
  vec2 uv = p / ( SURF_TILE[ l ] * k );
  vec4 c = texture( uSurfTint, vec3( uv, float( l ) ) ), b = texture( uSurfBump, vec3( uv, float( l ) ) );
  vec2 d = ( b.rg - 0.50196 ) * 2.0 * SURF_STEEP[ l ];
  return Surf( surfTint( c.rgb, l ), c.a, b.b, vec3( d.x, 0.0, d.y ) );
}
/** From all three sides at once. y is up, or along the grain. n need not be of length one. */
Surf surfRound( int l, vec3 p, vec3 n, float k ) {
  vec3 w = abs( n ); w *= w; w *= w; w /= max( w.x + w.y + w.z, 1e-6 );
  // One picture repeated is seen from afar; turned and shifted a little it is not.
  vec3 q = p / ( SURF_TILE[ l ] * k ), dx = dFdx( q ), dy = dFdy( q );
#ifdef THRIFTY
  // From the side it faces most, and from no other.
  bool top = w.y >= max( w.x, w.z ), side = w.x > w.z; vec3 m = top ? vec3( 1.0 ) : vec3( 1.0, -1.0, 1.0 );
  q *= m; dx *= m; dy *= m; vec2 at = top ? q.xz : side ? q.zy : q.xy, ax = top ? dx.xz : side ? dx.zy : dx.xy, ay = top ? dy.xz : side ? dy.zy : dy.xy;
  vec4 c = textureGrad( uSurfTint, vec3( at, float( l ) ), ax, ay ), b = textureGrad( uSurfBump, vec3( at, float( l ) ), ax, ay ); vec2 d = b.rg - 0.50196;
  vec3 s = top ? vec3( d.x, 0.0, d.y ) : side ? vec3( 0.0, -d.y, d.x ) : vec3( d.x, -d.y, 0.0 );
#else
  vec4 c = vec4( 0.0 ), b = vec4( 0.0 ); vec3 s = vec3( 0.0 ); float f = float( l ), sum = 0.0;
  if ( w.x > 0.03 ) { vec2 m = vec2( 1.0, -1.0 ); vec4 t = textureGrad( uSurfBump, vec3( q.zy * m, f ), dx.zy * m, dy.zy * m ); c += w.x * textureGrad( uSurfTint, vec3( q.zy * m, f ), dx.zy * m, dy.zy * m ); b += w.x * t; vec2 d = t.rg - 0.50196; s += w.x * vec3( 0.0, -d.y, d.x ); sum += w.x; }
  if ( w.z > 0.03 ) { vec2 m = vec2( 1.0, -1.0 ); vec4 t = textureGrad( uSurfBump, vec3( q.xy * m, f ), dx.xy * m, dy.xy * m ); c += w.z * textureGrad( uSurfTint, vec3( q.xy * m, f ), dx.xy * m, dy.xy * m ); b += w.z * t; vec2 d = t.rg - 0.50196; s += w.z * vec3( d.x, -d.y, 0.0 ); sum += w.z; }
  if ( w.y > 0.03 ) { vec4 t = textureGrad( uSurfBump, vec3( q.xz, f ), dx.xz, dy.xz ); c += w.y * textureGrad( uSurfTint, vec3( q.xz, f ), dx.xz, dy.xz ); b += w.y * t; vec2 d = t.rg - 0.50196; s += w.y * vec3( d.x, 0.0, d.y ); sum += w.y; }
  c /= sum; b /= sum; s /= sum;
#endif
  return Surf( surfTint( c.rgb, l ), c.a, b.b, s * 2.0 * SURF_STEEP[ l ] );
}
/** Lays b over a where b stands higher; t 0..1 is how much b there is. Edges follow the stones, not a line. */
Surf surfOver( Surf a, Surf b, float t, float soft ) {
  float k = smoothstep( -soft, soft, ( b.h - a.h ) * 0.5 + ( t - 0.5 ) * ( 1.0 + soft * 2.0 ) );
  return Surf( mix( a.tint, b.tint, k ), mix( a.h, b.h, k ), mix( a.open, b.open, k ), mix( a.slope, b.slope, k ) );
}
/** How far that was, for mixing other things along the same edge. */
float surfEdge( Surf a, Surf b, float t, float soft ) { return smoothstep( -soft, soft, ( b.h - a.h ) * 0.5 + ( t - 0.5 ) * ( 1.0 + soft * 2.0 ) ); }

vec3 surfBend( vec3 n, float face ) {
  ${PAINTED ? 'sSlope *= min( uPaint.x, 1.0 );' : ''}
  if ( dot( sSlope, sSlope ) + dot( sFall, sFall ) < 1e-8 ) return n;
  vec3 px = dFdx( - vViewPosition ), py = dFdy( - vViewPosition );
  vec2 dh = vec2( dot( sSlope, dFdx( sPos ) ), dot( sSlope, dFdy( sPos ) ) ) + sFall;
  vec3 r1 = cross( py, n ), r2 = cross( n, px );
  float det = dot( px, r1 ) * face;
  return normalize( abs( det ) * n - sign( det ) * ( dh.x * r1 + dh.y * r2 ) );
}
`;
/**
 * The same names for very weak machines (render/graphics.ts): one look into one picture, no bumps, no wet, and shorter to translate, which on
 * two slow cores takes longer than anything else before the first picture.
 */
const PLAIN_GLSL = /* glsl */`
uniform sampler2DArray uSurfTint;
uniform sampler2DArray uCards;
uniform float uWet;
uniform vec2 uRained;
float sPuddle = 0.0, sSplash = 0.0;
const float SURF_TILE[${LAYERS}] = float[]( ${numbers(0)} );
const float SURF_COLOUR[${LAYERS}] = float[]( ${numbers(2)} );
const float SURF_GLOSS[${LAYERS}] = float[]( ${numbers(3)} );
${SURFACES.map((s, i) => `#define SURF_${s.toUpperCase()} ${i}`).join('\n')}
struct Surf { vec3 tint; float h; float open; vec3 slope; };
vec3 sPos = vec3( 0.0 ), sSlope = vec3( 0.0 );
float sGloss = 0.0;
vec2 sFall = vec2( 0.0 );
vec3 surfTint( vec3 c, int l ) { return mix( vec3( 1.0 ), c * 2.0, SURF_COLOUR[ l ] ); }
vec3 cardAt( vec3 uvc ) {
  vec2 t = texture( uCards, uvc ).rg;
  float blurred = clamp( log2( max( max( fwidth( uvc.x ), fwidth( uvc.y ) ) * 512.0, 1.0 ) ) / 5.0, 0.0, 1.0 );
  return vec3( 0.62 + 0.76 * t.r, t.g - mix( 0.5, 0.24, blurred ), smoothstep( mix( 0.70, 0.50, blurred ), mix( 0.80, 0.72, blurred ), t.r ) );
}
Surf surfFlat( int l, vec2 p, float k ) { vec4 c = texture( uSurfTint, vec3( p / ( SURF_TILE[ l ] * k ), float( l ) ) ); return Surf( surfTint( c.rgb, l ), c.a, 1.0, vec3( 0.0 ) ); }
Surf surfRound( int l, vec3 p, vec3 n, float k ) {
  vec3 w = abs( n ), q = p / ( SURF_TILE[ l ] * k ), dx = dFdx( q ), dy = dFdy( q );
  bool top = w.y >= max( w.x, w.z ), side = w.x > w.z; vec3 m = top ? vec3( 1.0 ) : vec3( 1.0, -1.0, 1.0 );
  q *= m; dx *= m; dy *= m;
  vec4 c = textureGrad( uSurfTint, vec3( top ? q.xz : side ? q.zy : q.xy, float( l ) ), top ? dx.xz : side ? dx.zy : dx.xy, top ? dy.xz : side ? dy.zy : dy.xy );
  return Surf( surfTint( c.rgb, l ), c.a, 1.0, vec3( 0.0 ) );
}
float surfEdge( Surf a, Surf b, float t, float soft ) { return smoothstep( -soft, soft, ( b.h - a.h ) * 0.5 + ( t - 0.5 ) * ( 1.0 + soft * 2.0 ) ); }
Surf surfOver( Surf a, Surf b, float t, float soft ) { float k = surfEdge( a, b, t, soft ); return Surf( mix( a.tint, b.tint, k ), mix( a.h, b.h, k ), 1.0, vec3( 0.0 ) ); }
vec3 surfBend( vec3 n, float face ) { return n; }
`;
export const SURFACE_GLSL = PLAIN ? PLAIN_GLSL : FULL_GLSL;

/** For grounds: where rain stands, 0..1, and in `sSplash` the rings that drops make in it. After SURFACE_GLSL. `worn`: feet and wheels have made it hollow. */
export const PUDDLE_GLSL = /* glsl */`
float puddleAt( vec2 p, float worn, float up, float far ) {
  float low = texture( uSurfTint, vec3( p / 11.0 + 0.2, float( SURF_EARTH ) ) ).a * 0.62 + texture( uSurfTint, vec3( p.yx / 4.3, float( SURF_STONE ) ) ).a * 0.38;
  float stands = smoothstep( 0.0, 0.035, uRained.x * mix( 0.235, 0.405, worn ) - low ) * smoothstep( 0.965, 0.99, up ) * ( 1.0 - smoothstep( 70.0, 160.0, far ) );
  if ( uRained.y > 0.02 && far < 22.0 ) {
    // One drop to a hand's breadth, each on its own clock: a ring that runs out and is gone.
    vec2 q = p * 3.7, c = floor( q ); vec3 h = fract( vec3( c.xyx ) * 0.1031 ); h += dot( h, h.yzx + 33.33 ); vec2 off = fract( ( h.xx + h.yz ) * h.zy );
    float t = fract( uPulse * ( 1.1 + off.x * 0.7 ) + off.y * 7.0 ), r = length( fract( q ) - 0.5 - ( off - 0.5 ) * 0.4 );
    sSplash = smoothstep( 0.07, 0.0, abs( r - t * 0.30 ) ) * ( 1.0 - t ) * ( 1.0 - t ) * step( 0.35, off.y ) * uRained.y * ( 1.0 - smoothstep( 12.0, 22.0, far ) ) * mix( 0.12, 1.0, stands );
  }
  return stands;
}
`;
