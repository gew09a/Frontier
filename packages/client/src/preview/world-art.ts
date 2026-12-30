import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { cellOf, contHeight, growthDef, mulberry32, type ScatterKind, type ScatterProp } from '@frontier/shared';
import { createWorldMaterial, worldUniforms } from '../render/materials/index.ts';
import { lieOf } from '../render/env/lie.ts';
import { formOf } from '../render/env/kit/grown/table.ts';
import type { Models } from '../render/env/continent/models.ts';

/**
 * Trees, rocks and plants of the art team set down in the real land, and ours at the same places, to compare: ?mode=continent&world=frontline&alone=1
 *   &art=theirs|ours|none   who stands there (one page for each; `none`: the bare hill, to count from)
 *   &view=5|40|150|400|meadow|stone|crown|close|foot|side   from how many metres, or what one looks at
 *   &lod=0|1|2   one shape at every distance  ·  &only=oak,bush  ·  &tufts=1200   how many tufts of grass  ·  &grass=0   without our own  ·  &hill=x:z:up   a few of each on another hill, `up` the way it rises in degrees
 *   &light=1.8,1.6,1.3   leaves, stone and bark so many times lighter than they were delivered  ·  &under=0   without what grows round every trunk of ours (for counting)
 *   &as=mossoak   which oak of ours stands there (`&land=new` lets the art team's models play them, see env/kit/grown)
 *   &kinds=beech,spruce:0.8,...   kinds of our scenery in a line instead, each at size 1 or the one given, `&gap=18` metres apart, `&view=line`
 *   &count=1   without the small animals, who come and go
 *   &measure=1   how much of its outline and its light a shape loses to the next
 * Files are fetched from assets/art/world, which is git-ignored; without them this page shows only ours. Nothing of the game uses this.
 */
type Kind = 'oak' | 'stump' | 'boulder' | 'bush' | 'tuft';
interface Asset { files: string[]; sheet: { solid?: Sheet; leaves?: Sheet }; /** Up to this height the foot goes along with the ground; none: it leans as one piece, so much. */ bend?: number; lean?: number; reach: number; wind: number }
interface Sheet { colour: string; bump: string; mask: string; /** What the four channels of the mask are painted with. */ dye: readonly [string, string, string, string] }
interface Spot { kind: Kind; x: number; z: number; yaw: number; s: number; seed: number }

const BASE = '/assets/art/world/', NEUTRAL = '#b1b1b1', NONE = NEUTRAL;
const sheet = (path: string, dye: Sheet['dye']): Sheet => ({ colour: `${path}basecolor.png`, bump: `${path}normal.png`, mask: `${path}mask.png`, dye });
const bark = (hex: string): Sheet => sheet('textures/oak/bark_', [NONE, NONE, '#5d6b30', hex]);
const lods = (path: string, n: number): string[] => Array.from({ length: n }, (_, i) => `${path}_lod${i}.glb`);
const ASSETS: Readonly<Record<Kind, Asset>> = {
  oak: { files: lods('trees/oak/oak_grown_a', 3), sheet: { solid: bark('#6b5847'), leaves: sheet('textures/oak/leaves_', ['#5a6d33', NONE, NONE, NONE]) }, bend: 2.2, reach: 2.9, wind: 0.34 },
  stump: { files: lods('trees/oak/oak_grown_a_stump', 3), sheet: { solid: bark('#6b5847') }, bend: 1.3, reach: 2.9, wind: 0 },
  boulder: { files: lods('rocks/boulder_a', 3), sheet: { solid: sheet('textures/stone/', [NONE, NONE, '#8a8b62', '#716f6b']) }, lean: 0.75, reach: 0.95, wind: 0 },
  bush: { files: lods('bushes/hawthorn_a', 3), sheet: { solid: bark('#5d4f45'), leaves: sheet('textures/undergrowth/leaves_', ['#4f6b35', '#a3281f', NONE, NONE]) }, bend: 1.6, reach: 1.1, wind: 0.16 },
  tuft: { files: lods('plants/grass_tuft_a', 2), sheet: { leaves: sheet('textures/undergrowth/leaves_', ['#7d8a3e', NONE, NONE, NONE]) }, bend: 0.8, reach: 0.35, wind: 0.2 },
};
/** From how many metres on the next shape is shown: ours change at 62 and become pictures at 124 to 152. */
const BANDS: Readonly<Record<Kind, readonly number[]>> = { oak: [28, 75], stump: [20, 60], boulder: [20, 55], bush: [18, 45], tuft: [14] };

/** The hill: a meadow in the farmland, twelve degrees, even, and seen from four hundred metres. */
const HILL = { x: 500, z: -300, up: (78 * Math.PI) / 180 };
let U = [1, 0] as readonly [number, number], V = [0, 1] as readonly [number, number];
function hill(steep: string | null): void { if (steep) { const [x, z, up] = steep.split(':').map(Number) as [number, number, number]; Object.assign(HILL, { x, z, up: (up * Math.PI) / 180 }); } U = [Math.cos(HILL.up), -Math.sin(HILL.up)]; V = [Math.sin(HILL.up), Math.cos(HILL.up)]; }
/** Metres to the right along the hill and up it. */
const at = (u: number, v: number): readonly [number, number] => [HILL.x - U[0] * u + V[0] * v, HILL.z - U[1] * u + V[1] * v];

function planted(tufts: number, few: boolean): Spot[] {
  const r = mulberry32(77), out: Spot[] = [], put = (kind: Kind, u: number, v: number, s: number): void => { const [x, z] = at(u, v); out.push({ kind, x, z, yaw: r() * 6.283, s, seed: Math.floor(r() * 1e9) }); };
  if (few) { put('oak', -4, 6, 1); put('stump', -5.5, -1.5, 1); put('boulder', 0, 0.5, 1); put('bush', 3.4, 0, 1); put('oak', 8, 7, 0.9); for (let i = 0; i < 60; i++) put('tuft', (r() * 2 - 1) * 5, -3.5 + r() * 3, 1); return out; }
  const wood: [number, number][] = [[0, 0]];
  for (let i = 0; i < 4000 && wood.length < 30; i++) { const u = (r() * 2 - 1) * 48, v = r() * 62; if ((u / 48) ** 2 + ((v - 30) / 36) ** 2 < 1 && wood.every(([a, b]) => (a - u) ** 2 + (b - v) ** 2 > 81)) wood.push([u, v]); }
  for (const [u, v] of wood) put('oak', u, v, 0.88 + r() * 0.3);
  for (const [u, v] of [[-7, -7], [16, -13], [-25, -9], [31, -4]] as const) put('stump', u, v, 0.9 + r() * 0.2);
  for (let i = 0; i < 12; i++) put('boulder', (r() * 2 - 1) * 38, -20 + r() * 17, 0.55 + r() * 0.8);
  put('boulder', 3.4, -3.2, 0.9); put('bush', -3.6, -2.4, 1);
  for (let i = 0; i < 18; i++) put('bush', (r() * 2 - 1) * 46, -9 + r() * 14, 0.8 + r() * 0.5);
  for (let i = 0; i < tufts; i++) put('tuft', (r() * 2 - 1) * 22, -44 + r() * 38, 0.75 + r() * 0.6);
  return out;
}

const TINT = new THREE.Color();
const by = (hex: string, light: number): THREE.Vector3 => { const n = new THREE.Color(NEUTRAL), c = TINT.set(hex), k = hex === NONE ? 1 : light; return new THREE.Vector3(c.r / n.r, c.g / n.g, c.b / n.b).multiplyScalar(k); };
const pictures = new Map<string, THREE.Texture>(), loader = new THREE.TextureLoader();
async function picture(path: string, colour: boolean): Promise<THREE.Texture> {
  const had = pictures.get(path); if (had) return had;
  const t = await loader.loadAsync(BASE + path); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; pictures.set(path, t); return t;
}
/** The foot goes along with the ground, and what is painted red moves in the wind, each cluster in its own time. Our own few lines, by the same reckoning as SLOPE in materials/toon.ts. */
const PARS = 'attribute vec4 aGrow;\nattribute vec3 aStand;\nuniform vec2 uFoot;\nvarying float vHue, vDeep;\n';
const MOVES = /* glsl */`
{
  vec2 r = vec2( dot( aStand.xy, instanceMatrix[0].xz ), dot( aStand.xy, instanceMatrix[2].xz ) ) / length( instanceMatrix[1].xyz );
  if ( uFoot.x > 0.0 ) transformed.y += dot( r, transformed.xz ) * ( 1.0 - smoothstep( 0.0, uFoot.x, transformed.y ) );
  vec3 wp = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;
  float gust = sin( artTime * 1.35 + wp.x * 0.32 + wp.z * 0.21 ) * 0.6 + sin( artTime * 3.1 + wp.x * 0.9 - wp.z * 0.7 + aGrow.g * 6.283 ) * 0.4;
  vec3 push = vec3( artWind.x, -0.12 * abs( gust ), artWind.y ) * ( 0.35 + gust ) * artWind.z * aGrow.r * uFoot.y;
  mat3 im = mat3( instanceMatrix ); transformed += ( push * im ) / dot( im[1], im[1] );
}
`;
const CLOCK = 'uniform float artTime;\nuniform vec3 artWind;\n';
function materials(a: Asset, part: 'solid' | 'leaves', colour: THREE.Texture, bump: THREE.Texture, mask: THREE.Texture, light: number): { paint: THREE.Material; shade: THREE.Material } {
  const s = a.sheet[part]!, dye = s.dye.map((h) => by(h, light)), own = { artTime: worldUniforms.uTime, artWind: worldUniforms.uWind, uFoot: { value: new THREE.Vector2(a.bend ?? 0, a.wind) }, uMask: { value: mask }, uDye: { value: dye } }, leaves = part === 'leaves';
  const paint = createWorldMaterial({ key: `art-${part}`, surfaced: false, fogBase: 0.3, ...(leaves ? { leafy: true } : {}), patch: (o) => {
    Object.assign(o.uniforms, own);
    o.vertexShader = o.vertexShader.replace('void main() {', `${CLOCK}${PARS}void main() {\nvHue = aStand.z; vDeep = aGrow.b;`).replace('#include <project_vertex>', `${MOVES}\n#include <project_vertex>`);
    o.fragmentShader = o.fragmentShader.replace('void main() {', 'uniform sampler2D uMask;\nuniform vec3 uDye[ 4 ];\nvarying float vHue, vDeep;\nvoid main() {')
      // A sheet of leaves has no fourth channel, and a picture without one says 1 there.
      .replace('#include <map_fragment>', `{ vec4 c = texture2D( map, vMapUv ), k = texture2D( uMask, vMapUv );${leaves ? ' k.a = 0.0;' : ''} diffuseColor = vec4( c.rgb * mix( vec3( 1.0 ), uDye[0], k.r ) * mix( vec3( 1.0 ), uDye[1], k.g ) * mix( vec3( 1.0 ), uDye[2], k.b ) * mix( vec3( 1.0 ), uDye[3], k.a ) * vDeep * ( ${leaves ? 'vec3( 1.0 + vHue * 0.5, 1.0, 1.0 - vHue * 0.3 ) * ( 1.0 + vHue * 0.25 )' : '( 1.0 + vHue * 0.3 )'} ), c.a ); }`)
      // The normals of a crown point out of the crown on both sides of a leaf.
      .replace('#include <normal_fragment_begin>', leaves ? THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '') : '#include <normal_fragment_begin>');
  } });
  paint.vertexColors = false; paint.map = colour; paint.normalMap = bump; if (leaves) { paint.side = THREE.DoubleSide; paint.alphaTest = 0.5; }
  const shade = new THREE.MeshDepthMaterial({ map: colour, ...(leaves ? { alphaTest: 0.5, side: THREE.DoubleSide } : {}) });
  shade.onBeforeCompile = (o) => { Object.assign(o.uniforms, own); o.vertexShader = o.vertexShader.replace('void main() {', `${CLOCK}${PARS}void main() {\nvHue = vDeep = 0.0;`).replace('#include <project_vertex>', `${MOVES}\n#include <project_vertex>`); };
  shade.customProgramCacheKey = () => `art-shade-${part}`;
  return { paint, shade };
}

interface Shape { part: 'solid' | 'leaves'; geometry: THREE.BufferGeometry }
export interface WorldArt {
  trees(all: (cx: number, cz: number) => readonly ScatterProp[]): (cx: number, cz: number) => readonly ScatterProp[];
  /** Once the land is there. */
  stand(object: THREE.Object3D, models: Models): void;
  /** Where one stands for a view, and what else the view wants of the camera. */
  view(q: URLSearchParams): { x: number; z: number; yaw: number };
  /** Before a picture is taken: which shape everybody shows from there. */
  look(q: URLSearchParams, eye: THREE.Vector3): object;
  measure(gl: THREE.WebGLRenderer): object;
}
/** Metres up the hill at which one stands, how far behind him the camera is, how high, and which way. */
const VIEWS: Readonly<Record<string, { u: number; v: number; d: number; h: number; pitch: number; fov?: number; turn?: number; hero?: boolean }>> = {
  5: { u: 1.4, v: -1.6, d: 5, h: 1.8, pitch: 6, hero: true }, 40: { u: 0, v: -2.5, d: 40, h: 2.6, pitch: 3, hero: true }, 150: { u: 0, v: -2, d: 150, h: 9, pitch: 2, fov: 40 }, 400: { u: 0, v: 0, d: 400, h: 24, pitch: -1, fov: 24 },
  meadow: { u: 2, v: -26, d: 5.5, h: 2.2, pitch: -12, hero: true }, stone: { u: 0.4, v: -4.4, d: 5, h: 1.7, pitch: -10, hero: true }, foot: { u: 0.5, v: 1, d: 11, h: 3, pitch: -4 }, close: { u: 0, v: -0.2, d: 4, h: 1.6, pitch: -8 }, side: { u: 0, v: 3, d: 13, h: 2.4, pitch: 2, turn: 90 }, line: { u: 0, v: -3, d: 62, h: 7, pitch: 7, fov: 62, hero: true }, crown: { u: 0, v: -9, d: 6, h: 1.7, pitch: 38 },
};
const viewOf = (q: URLSearchParams): (typeof VIEWS)[string] => VIEWS[q.get('view') ?? '40'] ?? VIEWS['40']!;

export async function worldArt(q: URLSearchParams): Promise<WorldArt> {
  hill(q.get('hill'));
  const who = q.get('art') ?? 'theirs', lights = (q.get('light') ?? '1,1,1').split(',').map(Number), spots = planted(who === 'theirs' ? Number(q.get('tufts') ?? 0) : 0, q.has('hill')), shapes = new Map<Kind, Shape[][]>(), mats = new Map<string, { paint: THREE.Material; shade: THREE.Material }>();
  if (who === 'theirs') for (const [kind, a] of Object.entries(ASSETS) as [Kind, Asset][]) {
    const all: Shape[][] = [];
    for (const f of a.files) {
      const g = await new GLTFLoader().loadAsync(BASE + f), list: Shape[] = [];
      g.scene.traverse((o) => { if (!(o instanceof THREE.Mesh)) return; const geometry = o.geometry as THREE.BufferGeometry; geometry.setAttribute('aGrow', geometry.getAttribute('color')); geometry.deleteAttribute('color'); list.push({ part: (o.material as THREE.Material).name === 'leaves' ? 'leaves' : 'solid', geometry }); });
      all.push(list);
    }
    for (const part of ['solid', 'leaves'] as const) { const s = a.sheet[part]; if (s) mats.set(`${kind}:${part}`, materials(a, part, await picture(s.colour, true), await picture(s.bump, false), await picture(s.mask, false), lights[part === 'leaves' ? 0 : kind === 'boulder' ? 1 : 2]!)); }
    shapes.set(kind, all);
  }
  const group = new THREE.Group(); group.name = 'art of the art team';
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), T = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), N = new THREE.Vector3(), P = new THREE.Vector3(), S = new THREE.Vector3();
  const stands = spots.map((p) => { const a = ASSETS[p.kind], l = lieOf(contHeight, p.x, p.z, a.reach * p.s * 0.8); return { ...p, ...l }; });
  let meshes: THREE.InstancedMesh[] = [];
  /** Ours at the same places, in the sizes the game gives them there. */
  const KINDS: Readonly<Partial<Record<Kind, ScatterKind>>> = { oak: (q.get('as') ?? 'oak') as ScatterKind, stump: 'stump', boulder: 'boulder' };
  const line = (q.get('kinds') ?? '').split(',').filter(Boolean).map((w, i, l) => { const [kind = '', s = '1', seed = '0'] = w.split(':'), [x, z] = at((i - (l.length - 1) / 2) * Number(q.get('gap') ?? 18), 0); return { kind, x, z, s: Number(s), seed: 7919 * (Number(seed) || i + 1) }; }), strewn = (k: string): boolean => /^(hazel|thicket|heatherbush)$/.test(k);
  const ours: ScatterProp[] = line.length ? line.filter((p) => !strewn(p.kind)).map((p) => { const kind = p.kind as ScatterKind, d = growthDef(kind); return { kind, x: p.x, z: p.z, r: d.r * p.s, h: d.h * p.s, s: p.s, yaw: p.seed % 6, seed: p.seed }; }) : spots.flatMap((p): ScatterProp[] => { const kind = KINDS[p.kind]; const d = kind && growthDef(kind); if (!kind || !d || who === 'none' || (who === 'theirs' && q.get('under') === '0')) return [];
    // Whoever is not ours stands here as well, as large as he is and drawn as large as a pinhead: then the same things grow round his foot, and the same shade lies under him from afar.
    if (who === 'theirs') return [{ kind, x: p.x, z: p.z, r: p.kind === 'oak' ? 0.62 * p.s : p.s, h: p.kind === 'oak' ? 16.7 * p.s : 1, s: 0.0005, yaw: 0, seed: p.seed }];
    const s = p.kind === 'oak' ? (kind === 'mossoak' ? 0.6 + ((p.s - 0.88) / 0.3) * 0.22 : 0.85 + ((p.s - 0.88) / 0.3) * 0.2) : p.kind === 'stump' ? p.s * 0.6 : p.s * 0.8; return [{ kind, x: p.x, z: p.z, r: d.r * s, h: d.h * s, s, yaw: p.yaw, seed: p.seed }]; });
  /** The hill is ours to plant, and so is the way one looks at it. */
  const bare = (x: number, z: number): boolean => { const dx = x - HILL.x, dz = z - HILL.z, v = dx * V[0] + dz * V[1], u = dx * U[0] + dz * U[1]; return (Math.abs(u) < 62 && v > -60 && v < 78) || (Math.abs(u) < 16 + Math.max(0, -v) * 0.05 && v < 0 && v > -430); };
  return {
    trees: (all) => (cx, cz) => [...all(cx, cz).filter((p) => !bare(p.x, p.z)), ...ours.filter((p) => cellOf(p.x) === cx && cellOf(p.z) === cz)],
    stand(object, models) {
      object.add(group);
      for (const p of line) if (strewn(p.kind)) { const kind = p.kind as 'hazel', l = lieOf(contHeight, p.x, p.z, 0.8); models.add(kind, formOf(kind, p.s, p.seed), p.x, l.y - 0.05, p.z, 0, p.s, p.s, p.s, 24, 90, 1, l, undefined, 'strewn'); }
      if (who === 'ours' && !line.length) for (const p of stands) if (p.kind === 'bush') { const l = lieOf(contHeight, p.x, p.z, 0.8), as = p.seed % 3 ? 'hazel' : 'thicket'; models.add(as, formOf(as, p.s, p.seed), p.x, l.y - 0.05, p.z, p.yaw, p.s, p.s, p.s, 24, 90, 1, l, undefined, 'strewn'); }
    },
    view(s) { const w = viewOf(s), [x, z] = at(w.u, w.v); for (const [k, v] of Object.entries({ d: w.d, h: w.h, pitch: w.pitch, fov: w.fov ?? 58, hero: w.hero ? 'warrior' : '0' })) if (!s.has(k)) s.set(k, String(v)); return { x, z, yaw: HILL.up + ((w.turn ?? 0) * Math.PI) / 180 }; },
    look(s, eye) {
      for (const m of meshes) { group.remove(m); m.dispose(); } meshes = [];
      const fixed = s.has('lod') ? Number(s.get('lod')) : null, only = s.get('only')?.split(','), told: Record<string, number[]> = {};
      for (const [kind, all] of shapes) {
        if (only && !only.includes(kind)) continue;
        const near = stands.filter((p) => p.kind === kind), bands = BANDS[kind], lodOf = (p: Spot & { y: number }): number => Math.min(all.length - 1, fixed ?? ((d) => { const i = bands.findIndex((b) => d < b * p.s); return i < 0 ? bands.length : i; })(Math.hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z)));
        told[kind] = [];
        all.forEach((parts, lod) => {
          const list = near.filter((p) => lodOf(p) === lod); told[kind]!.push(list.length); if (!list.length) return;
          for (const { part, geometry } of parts) {
            const { paint, shade } = mats.get(`${kind}:${part}`)!, g = geometry.clone(), stand = new Float32Array(list.length * 3), a = ASSETS[kind], m = new THREE.InstancedMesh(g, paint, list.length);
            list.forEach((p, i) => {
              Q.setFromAxisAngle(Y, p.yaw); if (a.lean) Q.premultiply(T.setFromUnitVectors(Y, N.set(-p.gx * a.lean, 1, -p.gz * a.lean).normalize()));
              m.setMatrixAt(i, M.compose(P.set(p.x, p.y, p.z), Q, S.setScalar(p.s))); stand[i * 3] = p.gx; stand[i * 3 + 1] = p.gz; stand[i * 3 + 2] = ((p.seed % 97) / 97 - 0.5) * 0.36;
            });
            g.setAttribute('aStand', new THREE.InstancedBufferAttribute(stand, 3)); m.customDepthMaterial = shade; m.castShadow = kind !== 'tuft'; m.receiveShadow = true; m.frustumCulled = false; m.name = `art-${kind}-${lod}-${part}`; group.add(m); meshes.push(m);
          }
        });
      }
      return { who, planted: Object.fromEntries((Object.keys(ASSETS) as Kind[]).map((k) => [k, stands.filter((p) => p.kind === k).length])), lods: told, slope: stands.length ? Math.round((Math.atan(Math.hypot(stands[0]!.gx, stands[0]!.gz)) * 180) / Math.PI) : 0 };
    },
    /** Every shape from four sides, as large as it is on a screen of 1080 lines where the next one takes over: how much of the outline stays, how much is new, how much lighter it gets. */
    measure(gl) {
      const out: Record<string, object[]> = {}, stage = new THREE.Scene(), was = gl.getRenderTarget(), tone = gl.toneMapping, clear = gl.getClearColor(new THREE.Color()), alpha = gl.getClearAlpha(); gl.toneMapping = THREE.NoToneMapping; gl.setClearColor(0, 0);
      for (const [kind, all] of shapes) {
        const box = new THREE.Box3(); for (const { geometry } of all[0]!) { geometry.computeBoundingBox(); box.union(geometry.boundingBox!); } box.min.y = 0;
        const tall = box.max.y, wide = Math.max(box.max.x, -box.min.x, box.max.z, -box.min.z) * 1.15, half = Math.max(wide, tall * 0.6);
        out[kind] = BANDS[kind].slice(0, all.length - 1).map((m, i) => {
          const px = Math.max(8, Math.round((2 * half * 1080) / (2 * Math.tan((29 * Math.PI) / 180) * m))), target = new THREE.WebGLRenderTarget(px, px), cam = new THREE.OrthographicCamera(-half, half, half, -half, 0.1, 100), shot = (lod: number, a: number): Uint8Array => {
            stage.clear(); for (const { part, geometry } of all[lod]!) { const s = ASSETS[kind].sheet[part]!, g = geometry.clone(), deep = g.getAttribute('aGrow'), c = new Float32Array(deep.count * 3); for (let k = 0; k < deep.count; k++) c.fill(deep.getZ(k), k * 3, k * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); stage.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: pictures.get(s.colour)!, vertexColors: true, ...(part === 'leaves' ? { alphaTest: 0.5, side: THREE.DoubleSide } : {}) }))); }
            cam.position.set(Math.sin(a) * 40, half - 0.2, Math.cos(a) * 40); cam.lookAt(0, half - 0.2, 0); gl.setRenderTarget(target); gl.clear(); gl.render(stage, cam); const d = new Uint8Array(px * px * 4); gl.readRenderTargetPixels(target, 0, 0, px, px, d); return d;
          };
          let had = 0, kept = 0, fresh = 0, la = 0, lb = 0, nb = 0; for (let t = 0; t < 4; t++) { const a = shot(i, t * 1.57), b = shot(i + 1, t * 1.57); for (let k = 0; k < a.length; k += 4) { const u = a[k + 3]! > 127, v = b[k + 3]! > 127; if (u) { had++; la += a[k + 1]!; if (v) kept++; } if (v) { nb++; lb += b[k + 1]!; if (!u) fresh++; } } }
          target.dispose(); return { at: m, px, stays: +(kept / had).toFixed(2), added: +(fresh / had).toFixed(2), lighter: +(lb / nb / (la / had)).toFixed(2) };
        });
      }
      gl.setRenderTarget(was); gl.toneMapping = tone; gl.setClearColor(clear, alpha); return out;
    },
  };
}
