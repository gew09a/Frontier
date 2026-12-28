import * as THREE from 'three';
import { MODELS } from '../../../materials/kitPage.ts';
import { readGlb, type RawPage } from '../../kit/modelled/glb.ts';
import type { LightAt } from '../light.ts';
import { dice } from './dice.ts';
import type { Box3, Solid, V3 } from './field.ts';
import { pack, skinOf, type Grime } from './mason.ts';

/**
 * Rock with mass. Its skin (contour.ts) says where it is and closes it; what one sees of it comes from here: three pictures that go round in every
 * direction, made from a cliff, from stone the water has worn and from stone somebody has hewn (scripts/models/rocks.py), and great pieces, beds that
 * stand out, buttresses, fallen blocks, worn boulders, that are let into that skin wherever nobody walks. Only where there are carved parts at all.
 */
interface Shape { pos: Float32Array; nor: Float32Array; /** How much sky it sees; how far it stands out from what is beside it (0.5 not at all). */ uv: Float32Array; idx: ArrayLike<number> }
interface Lump { near: Shape; far: Shape; size: V3 }
type Kind = 'ledge' | 'crag' | 'block' | 'worn' | 'leaf';
let lumps: Record<Kind, Lump[]> | null = null, loading: Promise<void> | null = null;
const LAYERS = 3, blank = (r: number, g: number, b: number): THREE.DataArrayTexture => { const t = new THREE.DataArrayTexture(new Uint8Array(Array.from({ length: LAYERS }, () => [r, g, b, 255]).flat()), 1, 1, LAYERS); t.needsUpdate = true; return t; };
export const cragUniforms: Record<'uCragPaint' | 'uCragBump', { value: THREE.Texture }> & { uCrag: { value: THREE.Vector4 } } = { uCragPaint: { value: blank(188, 188, 188) }, uCragBump: { value: blank(128, 128, 255) }, /** x: the pictures are here; y: height of the water. */ uCrag: { value: new THREE.Vector4(0, -999, 0, 0) } };
/** One tall picture, its layers one under the other, as an array of them. */
function layered(raw: RawPage, colour: boolean): THREE.Texture {
  let t: THREE.Texture;
  if ('mips' in raw) t = new THREE.CompressedArrayTexture(raw.mips.map((m) => ({ data: m.data, width: m.width, height: m.height / LAYERS })) as never, raw.w, raw.h / LAYERS, LAYERS, (colour ? THREE.RGB_S3TC_DXT1_Format : THREE.RED_GREEN_RGTC2_Format) as THREE.CompressedPixelFormat);
  else { const c = Object.assign(document.createElement('canvas'), { width: raw.width, height: raw.height }), g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(raw, 0, 0); t = new THREE.DataArrayTexture(new Uint8Array(g.getImageData(0, 0, raw.width, raw.height).data.buffer), raw.width, raw.height / LAYERS, LAYERS); t.generateMipmaps = true; }
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t;
}
/** Shapes, and with `pictures` what they are painted with; once. */
export const loadCrag = (pictures = true): Promise<void> => (loading ??= (async () => {
  const f = await readGlb(new URL('./rock.glb', import.meta.url).href), by = new Map(f.nodes.map((n) => [n.name, n])), out: Record<Kind, Lump[]> = { ledge: [], crag: [], block: [], worn: [], leaf: [] };
  for (const [n, m] of by) if (!n.endsWith('.far')) out[n.replace(/_\d+$/, '') as Kind].push({ near: m, far: by.get(`${n}.far`)!, size: m.extras.size as V3 });
  if (pictures) { const [a, b] = await f.pages(); cragUniforms.uCragPaint.value = layered(a, true); cragUniforms.uCragBump.value = layered(b, false); cragUniforms.uCrag.value.x = 1; }
  lumps = out;
})().catch((e: unknown) => { loading = null; throw e; }));
/** One of its shapes by itself, for a mason. */
export const lumpOf = (kind: Kind, i: number): Lump | null => { const l = lumps?.[kind]; return l?.length ? l[((i % l.length) + l.length) % l.length]! : null; };
export const hasCrag = (): boolean => lumps !== null;

export interface Loose { x: number; y: number; z: number; hx: number; hy: number; hz: number; rx: number; ry: number; rz: number }
export interface Laying {
  /** Which part of the place something belongs to; and how many there are. */ part: (x: number, z: number) => number; parts: number;
  /** Metres of air that has to stay air: over every way, inside every building. */ free: Solid; /** The same of what has been built. */ built: (x: number, y: number, z: number) => number;
  /** Metres to where somebody walks, 0 there. */ away: (x: number, z: number) => number; /** Single stones that lie at an edge: where, half their sides, how they are turned. */ loose: readonly Loose[];
  /** Height of the ground there. */ ground: (x: number, z: number) => number; water: number; dip: readonly [number, number]; seed: number; paint: Grime; light: LightAt;
}
/** Metres from one great piece to the next, roughly: near where one walks, and on walls nobody ever comes close to, where they are larger and always in their plain dress. */
const GRID = 5.6, WIDE = 10.5, REACH = 24;
/** Over that skin, one great piece for every few metres of it: for each part of the place, near and from afar. */
export function* cragSteps(skin: { pos: Float32Array; quads: Uint32Array }, o: Laying): Generator<number, ({ near: THREE.BufferGeometry; far: THREE.BufferGeometry } | null)[], void> {
  const { pos, quads } = skin, faces = quads.length / 4, best = new Map<number, { q: number; d: number; wide: boolean }>(), at = (q: number): [number, number, number] => { let x = 0, y = 0, z = 0; for (let i = 0; i < 4; i++) { const v = quads[q * 4 + i]! * 3; x += pos[v]!; y += pos[v + 1]!; z += pos[v + 2]!; } return [x / 4, y / 4, z / 4]; };
  // In each cube of a lattice the face nearest to a point thrown into it: they stand apart, and never in rows.
  for (let q = 0; q < faces; q++) { const [x, y, z] = at(q), wide = o.away(x, z) > REACH || y - o.ground(x, z) > 26, G = wide ? WIDE : GRID, i = Math.floor(x / G), j = Math.floor(y / G), k = Math.floor(z / G), key = (((i + 512) * 1024 + j + 256) * 1024 + k + 512) * 2 + (wide ? 1 : 0), dx = x / G - i - 0.15 - 0.7 * dice(i, j, k, o.seed), dy = y / G - j - 0.15 - 0.7 * dice(i, j, k, o.seed + 1), dz = z / G - k - 0.15 - 0.7 * dice(i, j, k, o.seed + 2), d = dx * dx + dy * dy + dz * dz, had = best.get(key); if (!had || d < had.d) best.set(key, { q, d, wide }); }
  yield 0.1;
  interface Heap2 { pos: number[]; nor: number[]; paint: number[]; lit: number[]; idx: number[] }
  const fresh = (): Heap2 => ({ pos: [], nor: [], paint: [], lit: [], idx: [] }), out = Array.from({ length: o.parts }, () => [fresh(), fresh()] as const), c = new Float32Array(4), l = new Float32Array(3), b4 = new Uint8Array(4), l4 = new Uint8Array(4), P: [number, number, number] = [0, 0, 0];
  /** `m`: its three ways and where its middle is. */
  const lay = (w: Heap2, s: Shape, m: readonly number[], k: V3, tone: number, bare = 1): void => {
    const base = w.pos.length / 3; for (let i = 0; i < s.pos.length; i += 3) {
      const x = s.pos[i]! * k[0], y = s.pos[i + 1]! * k[1], z = s.pos[i + 2]! * k[2], a = s.nor[i]! / k[0], b = s.nor[i + 1]! / k[1], e = s.nor[i + 2]! / k[2], X = m[0]! * x + m[3]! * y + m[6]! * z + m[9]!, Y = m[1]! * x + m[4]! * y + m[7]! * z + m[10]!, Z = m[2]! * x + m[5]! * y + m[8]! * z + m[11]!; let nx = m[0]! * a + m[3]! * b + m[6]! * e, ny = m[1]! * a + m[4]! * b + m[7]! * e, nz = m[2]! * a + m[5]! * b + m[8]! * e; const r = Math.hypot(nx, ny, nz) || 1; nx /= r; ny /= r; nz /= r;
      o.paint(X, Y, Z, nx, ny * bare, nz, c); const ao = 0.42 + 0.58 * s.uv[i / 3 * 2]!, rim = Math.max(0, s.uv[i / 3 * 2 + 1]! - 0.5) * 2, t = tone * ao * (1 + 0.55 * rim); for (let q = 0; q < 3; q++) c[q]! *= t; o.light(X + nx * 0.15, Y + ny * 0.15, Z + nz * 0.15, nx, ny, nz, '', l); pack(b4, l4, 0, c, l, CRAG);
      w.pos.push(X, Y, Z); w.nor.push(nx, ny, nz); w.paint.push(b4[0]!, b4[1]!, b4[2]!, b4[3]!); w.lit.push(l4[0]!, l4[1]!, l4[2]!, l4[3]!);
    }
    for (let i = 0; i < s.idx.length; i++) w.idx.push(base + s.idx[i]!);
  };
  /** Does it stand where somebody goes, or in a wall? Asked at the corners of its plain shape. */
  const stands = (s: Shape, m: readonly number[], k: V3): boolean => { for (let i = 0; i < s.pos.length; i += 3) { const x = s.pos[i]! * k[0], y = s.pos[i + 1]! * k[1], z = s.pos[i + 2]! * k[2]; P[0] = m[0]! * x + m[3]! * y + m[6]! * z + m[9]!; P[1] = m[1]! * x + m[4]! * y + m[7]! * z + m[10]!; P[2] = m[2]! * x + m[5]! * y + m[8]! * z + m[11]!; if (o.free(P[0], P[1], P[2]) > -0.12 || o.built(P[0], P[1], P[2]) < 0.1) return true; } return false; };
  let wide = false;
  const put = (kind: Kind, p: V3, n: V3, size: V3, deep: number, r: (i: number) => number, lean = 0): boolean => {
    if (wide) size = [size[0] * 1.75, size[1] * 1.6, size[2] * 1.5]; const list = lumps![kind], s = list[Math.floor(r(20) * list.length)]!, k: V3 = [size[0] / s.size[0], size[1] / s.size[1], size[2] / s.size[2]], flat = Math.hypot(n[0], n[2]) || 1, yaw = Math.atan2(n[0] / flat, n[2] / flat) + (r(21) - 0.5) * 0.5, sy = Math.sin(yaw), cy = Math.cos(yaw), turned = r(22) < 0.5 ? -1 : 1, roll = lean + (r(23) - 0.5) * 0.12, tilt = (r(24) - 0.5) * 0.22 - (Math.abs(n[1]) < 0.6 ? n[1] * 0.5 : 0);
    // Its own x lies along the wall, z looks out of it; first rolled, then tipped, then turned.
    const cr = Math.cos(roll), sr = Math.sin(roll), ct = Math.cos(tilt), st = Math.sin(tilt), ax: V3 = [cr, sr, 0], ay: V3 = [-sr * ct, cr * ct, st], az: V3 = [sr * st, -cr * st, ct], way = (v: V3): V3 => [v[0] * cy + v[2] * sy, v[1], -v[0] * sy + v[2] * cy], A = way(ax), B = way(ay), C = way(az);
    for (let t = 0; t < 3; t++) {
      const d = deep * (wide ? 1.5 : 1) + t * 0.45, m = [A[0], A[1], A[2], B[0], B[1], B[2], C[0], C[1], C[2], p[0] - n[0] * d, p[1] - n[1] * d, p[2] - n[2] * d], kk: V3 = [k[0] * turned, k[1], k[2]];
      if (stands(s.far, m, kk)) continue;
      const w = out[o.part(p[0], p[2])]!, tone = 0.86 + 0.30 * r(25), i0 = w[0].idx.length, i1 = w[1].idx.length; lay(w[0], wide ? s.far : s.near, m, kk, tone); // From afar the picture of the cliff says most of it: only what is large, and of the rest every other one, still stands out.
      if (wide || (kind !== 'block' && size[0] * size[1] > 5 && r(26) < 0.6)) lay(w[1], s.far, m, kk, tone);
      // Mirrored, it would be seen from inside.
      if (turned < 0) for (const [h, from] of [[w[0], i0], [w[1], i1]] as const) for (let i = from; i < h.idx.length; i += 3) { const e = h.idx[i + 1]!; h.idx[i + 1] = h.idx[i + 2]!; h.idx[i + 2] = e; }
      return true;
    }
    return false;
  };
  let done = 0; for (const [key, { q, wide: broad }] of best) {
    wide = broad;
    if (++done % 40 === 0) yield 0.1 + (0.85 * done) / best.size;
    const p = at(q), a = quads[q * 4]! * 3, b = quads[q * 4 + 1]! * 3, e = quads[q * 4 + 2]! * 3, g = quads[q * 4 + 3]! * 3, ux = pos[e]! - pos[a]!, uy = pos[e + 1]! - pos[a + 1]!, uz = pos[e + 2]! - pos[a + 2]!, vx = pos[g]! - pos[b]!, vy = pos[g + 1]! - pos[b + 1]!, vz = pos[g + 2]! - pos[b + 2]!, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.hypot(nx, ny, nz); if (L < 1e-4) continue;
    const n: V3 = [nx / L, ny / L, nz / L], r = (i: number): number => dice(key & 0xffff, key >>> 8, i, o.seed + 40), over = p[1] - o.ground(p[0], p[2]), wet = p[1] - o.water, wall = Math.abs(n[1]) < 0.62, what = r(1);
    if (n[1] < -0.62) { if (what < 0.45) put('ledge', p, [n[0] * 0.3, n[1], n[2] * 0.3], [4 + 4 * r(2), 1.1 + r(3), 3 + 2 * r(4)], 0.25, r); continue; }
    if (wall && wet > -1.5 && wet < 2.4 && o.water > -900) { put('worn', [p[0], Math.min(p[1], o.water + 0.6), p[2]], [n[0], 0, n[2]], [2.6 + 2.8 * r(2), 1.5 + 1.2 * r(3), 2.2 + 1.6 * r(4)], 0.4, r); continue; }
    if (wall && over < 2.2 && over > -2) { if (what < 0.75) put(what < 0.2 ? 'crag' : 'block', p, n, what < 0.2 ? [2.2 + r(2), 3 + 2 * r(3), 1.8] : [1.3 + 1.7 * r(2), 1 + 1.2 * r(3), 1.2 + r(4)], 0.35, r, (r(5) - 0.5) * 0.7); continue; }
    if (!wall) { if (what < 0.3) put(wet < 3 ? 'worn' : 'block', p, n, [1.2 + 1.6 * r(2), 0.9 + 0.8 * r(3), 1.1 + r(4)], 0.35, r, (r(5) - 0.5) * 0.5); continue; }
    // On the wall itself: beds one above the other, all of them on the same few levels, and now and then a buttress.
    if (what < 0.56) { const bed = 2.9, slope = o.dip[0] * p[0] + o.dip[1] * p[2], y = Math.round((p[1] + slope) / bed) * bed - slope + (r(6) - 0.5) * 0.3, along = Math.atan(-(o.dip[0] * -n[2] + o.dip[1] * n[0])); put('ledge', Math.abs(y - p[1]) < 1.6 ? [p[0], y, p[2]] : p, n, [4.4 + 5.4 * r(2), 0.9 + 1.1 * r(3) * r(3), 2.2 + 1.5 * r(4)], 0.5, r, along * 0.6); }
    else if (what < 0.86) put('crag', p, n, [2.3 + 2.6 * r(2), 4.2 + 5 * r(3), 2.1 + 1.4 * r(4)], 0.62, r);
  }
  // What lies at the edges, half over: the small ones are plain from close by, and not there from afar.
  for (const [i, e] of o.loose.entries()) {
    if (i % 60 === 59) yield 0.97; const flat = e.hy < Math.min(e.hx, e.hz) * 0.5, list = lumps![flat ? 'ledge' : i % 5 === 0 ? 'worn' : 'block'], s = list[i % list.length]!, big = Math.max(e.hx, e.hz), k: V3 = [(e.hx * 2.1) / s.size[0], (e.hy * 2.2) / s.size[1], (e.hz * 2.1) / s.size[2]], cx = Math.cos(e.rx), sx = Math.sin(e.rx), cy = Math.cos(e.ry), sy = Math.sin(e.ry), cz = Math.cos(e.rz), sz = Math.sin(e.rz);
    const turn = (a: number, b: number, c: number): V3 => { const y1 = b * cx - c * sx, z1 = b * sx + c * cx, x2 = a * cy + z1 * sy, z2 = -a * sy + z1 * cy; return [x2 * cz - y1 * sz, x2 * sz + y1 * cz, z2]; }, m = [...turn(1, 0, 0), ...turn(0, 1, 0), ...turn(0, 0, 1), e.x, e.y, e.z], w = out[o.part(e.x, e.z)]!, tone = 0.9 + 0.35 * dice(i, 3, 1, o.seed);
    lay(w[0], big > 0.3 ? s.near : s.far, m, k, tone, 0.5); if (big > 0.34) lay(w[1], s.far, m, k, tone, 0.5);
  }
  return out.map((w) => { if (!w[0].idx.length) return null; const [near, far] = w.map((h) => { const k = h.pos.length / 3, texN = new Int8Array(k * 4), fx = new Float32Array(k * 3); for (let i = 0; i < k; i++) { fx[i * 3 + 2] = 1; for (let q = 0; q < 3; q++) texN[i * 4 + q] = Math.round(h.nor[i * 3 + q]! * 127); } return skinOf(Float32Array.from(h.pos), h.nor, Uint8Array.from(h.paint), Uint8Array.from(h.lit), fx, texN, null, h.idx); }) as [THREE.BufferGeometry, THREE.BufferGeometry]; return { near, far }; });
}
/** What the fourth part of the light says of these: grown rock, but the lens may come close to it, and then it gives way (stone.ts). */
export const CRAG = 0.9;
/** Where one stands in a box of built things; far from all of them, far. */
export const builtOf = (solids: readonly { solid: Solid; box: Box3 }[]) => (x: number, y: number, z: number): number => { let d = 9; for (const s of solids) { const b = s.box; if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1 || z < b.z0 || z > b.z1) continue; const e = s.solid(x, y, z); if (e < d) d = e; } return d; };

export const CRAG_PARS = MODELS ? /* glsl */`
uniform mediump sampler2DArray uCragPaint, uCragBump;
uniform vec4 uCrag;
/** One picture of the cliff laid row on row, each row shifted: its first line is a seam, so nobody sees where they meet. \`q\`: metres along the wall and up it. */
void cragRow( vec2 q, float wide, float share, inout vec3 paint, inout vec2 bump ) {
  vec2 e = vec2( q.x, - q.y ) / wide; float row = floor( e.y ); vec2 dx = dFdx( e ), dy = dFdy( e ); vec3 at = vec3( e.x + sunkHash( vec2( row, 3.0 ) ) * 7.0, e.y, 0.0 );
  paint += share * textureGrad( uCragPaint, at, dx, dy ).rgb; bump += share * ( textureGrad( uCragBump, at, dx, dy ).rg * 2.0 - 1.0 );
}
void cragWorn( vec2 q, float share, inout vec3 paint, inout vec2 bump ) { vec3 at = vec3( q.x / 6.0, - q.y / 6.0, 1.0 ); paint += share * texture( uCragPaint, at ).rgb; bump += share * ( texture( uCragBump, at ).rg * 2.0 - 1.0 ); }
/** Stone somebody has hewn, from three sides. */
vec3 hewnAt( vec3 p, inout vec3 n ) {
  vec3 w = pow( abs( n ), vec3( 6.0 ) ); w /= w.x + w.y + w.z; vec3 paint = vec3( 0.0 ), bend = vec3( 0.0 ); float all = 0.0;
  for ( int i = 0; i < 3; i ++ ) { float part = i == 0 ? w.x : i == 1 ? w.y : w.z; if ( part < 0.06 ) continue; vec3 at = vec3( ( i == 0 ? p.zy : i == 1 ? p.xz : p.xy ) / 2.3, 2.0 ); vec2 b = texture( uCragBump, at ).rg * 2.0 - 1.0; all += part; paint += part * texture( uCragPaint, at ).rgb; bend += part * ( i == 0 ? vec3( 0.0, - b.y, b.x ) : i == 1 ? vec3( b.x, 0.0, - b.y ) : vec3( b.x, - b.y, 0.0 ) ); }
  n = normalize( n + 0.8 * bend ); return paint * 2.0 / all;
}
/** Paint (1: as it was given) and the normal of the world: from three sides, near by in its true size and from afar three times as large. */
vec3 cragAt( vec3 p, float lie, inout vec3 n ) {
  vec3 w = pow( abs( n ), vec3( 5.0 ) ); w /= w.x + w.y + w.z; float away = smoothstep( 30.0, 95.0, length( vViewPosition ) ), over = p.y - uCrag.y + 1.6 * sunkNoise( p.xz * 0.21 ), smoothed = smoothstep( 5.0, 0.6, over ) * smoothstep( -5.5, -3.0, over ); vec3 paint = vec3( 0.0 ), bend = vec3( 0.0 );
  for ( int i = 0; i < 2; i ++ ) {
    float part = i == 0 ? w.x : w.z; if ( part < 0.03 ) continue; vec2 q = vec2( i == 0 ? p.z : p.x, lie ); vec3 c = vec3( 0.0 ); vec2 b = vec2( 0.0 );
    if ( smoothed > 0.01 ) cragWorn( q, smoothed, c, b );
    if ( smoothed < 0.99 ) { if ( away < 0.99 ) cragRow( q, 9.0, ( 1.0 - smoothed ) * ( 1.0 - away ), c, b ); if ( away > 0.01 ) cragRow( q + 40.0, 26.0, ( 1.0 - smoothed ) * away, c, b ); }
    paint += part * c; bend += part * ( i == 0 ? vec3( 0.0, b.y, b.x ) : vec3( b.x, b.y, 0.0 ) );
  }
  if ( w.y >= 0.03 ) { vec3 c = vec3( 0.0 ); vec2 b = vec2( 0.0 ); cragWorn( p.xz, 1.0, c, b ); paint += w.y * c; bend += w.y * vec3( b.x, 0.0, - b.y ); }
  // Close by it has a grain of its own.
  float close = smoothstep( 15.0, 5.0, length( vViewPosition ) ); if ( close > 0.01 ) { vec2 q = ( w.y > 0.5 ? p.xz : w.x > w.z ? p.zy : p.xy ) / 2.1; vec3 g = texture( uCragPaint, vec3( q, 2.0 ) ).rgb; vec2 b = texture( uCragBump, vec3( q, 2.0 ) ).rg * 2.0 - 1.0; paint *= mix( vec3( 1.0 ), g * 2.0, close ); bend += close * 0.8 * ( w.y > 0.5 ? vec3( b.x, 0.0, - b.y ) : w.x > w.z ? vec3( 0.0, - b.y, b.x ) : vec3( b.x, - b.y, 0.0 ) ); }
  // From afar one sees how it lies and not every crack in it.
  paint /= w.x * step( 0.03, w.x ) + w.y * step( 0.03, w.y ) + w.z * step( 0.03, w.z ); n = normalize( n + ( 1.25 - 0.35 * away ) * bend ); return mix( paint, vec3( 0.5 ), 0.36 * away ) * 2.16;
}
` : '';
