import * as THREE from 'three';
import { cellOf, contHeight } from '@frontier/shared';
import { structureFeed } from '../../render/env/continent/feed.ts';
import { relight, type Mood } from '../../render/env/continent/moods.ts';
import { LARGE } from '../../render/finish.ts';
import { worldUniforms } from '../../render/materials/index.ts';
import { lendSky, sorted } from './more.ts';

/**
 * Concept pictures: ?mode=continent&concept=<file in zones/>&shot=<one of its shots>. A zone that is not built yet is staged on a piece of the continent that has its climate.
 * Everything is said in metres round one spot: +z ahead, +x to the LEFT, y over the ground at that spot.
 */
export interface Shot { /** Where the eye is. */ x: number; y: number; z: number; /** Degrees: 0 looks ahead, + turns to the left; + looks up. */ yaw?: number; pitch?: number; fov?: number; /** 0..1: 0.25 sunrise, 0.5 noon, 0.75 dusk, 0 midnight. */ t?: number; /** Clouds, rain, wet ground, 0..1 each. */ rain?: readonly [number, number, number]; /** What is different in the air for this one. */ mood?: Partial<Mood>; shade?: Shade; /** How large things are, times a man's world: for the shade in corners. */ unit?: number; bloom?: number; exposure?: number; /** Another spot or another way to look for this one: the sun then stands elsewhere. */ land?: { x: number; z: number; yaw: number }; mirror?: number }
/** Where the sun throws real shadows: a square of 2 x `half` metres round a point, as fine as 8192 dots allow. */
export interface Shade { x: number; z: number; y?: number; half: number; /** How high the light stands, degrees, if lower than the game lets it: for long shadows. */ low?: number }
export interface Stage { /** How high the land lies there, in metres over the spot. */ ground(x: number, z: number): number }
export interface Concept {
  /** The spot on the big land and which way is ahead, degrees. */
  land: { x: number; z: number; yaw: number };
  /** Circles in which nothing grows. */
  bare?: readonly { x: number; z: number; r: number }[];
  /** How far one sees, metres (default 6000), and where the haze begins and ends. */
  sight?: number; haze?: readonly [near: number, far: number];
  /** The spot lies at the height of the sea, however deep it is there. */
  sea?: boolean;
  /** Nothing of the land and the water is shown: only the sky, and what is built here. */
  void?: boolean;
  /** The sky is seen again below the horizon, as in still water; how much the water moves, 0..1. Build what stands in it twice. */
  mirror?: number;
  /** Shadows of clouds over the land, 0..1 (default none: they fall where they like). */
  clouds?: number;
  shade?: Shade; unit?: number; bloom?: number;
  /** The light and the air of it (continent/moods.ts), over what that country has: colours of haze, sky and sun, clouds, sight, mist, snow, embers, northern lights … */
  mood?: Partial<Mood>;
  /** People and beasts of the game standing about: their unit names as in simulate.ts. `y`: over the ground, or over the spot if `aloft`. */
  units?: readonly { unit: string; x: number; z: number; yaw?: number; y?: number; aloft?: boolean; s?: number; /** What he does (simulate.ts), and at which second of it. */ anim?: string; t?: number; shots?: readonly string[] }[];
  build(stage: Stage, /** Which picture is wanted: whatever is not in it need not be built. */ shot: string): THREE.Object3D[] | Promise<THREE.Object3D[]>;
  shots: Readonly<Record<string, Shot>>;
}
const FILES = import.meta.glob<{ default: Concept }>('./zones/*.ts');
let id = '', now: Concept | null = null, group: THREE.Group | null = null, fed = false, shotName = '';
const world = (l: Concept['land'], x: number, z: number): { x: number; z: number } => { const a = (l.yaw * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a); return { x: l.x + x * c + z * s, z: l.z - x * s + z * c }; };
/** The question as continent-mode understands it, with the eye where the shot has it. */
export async function staged(q: URLSearchParams): Promise<URLSearchParams> {
  const want = q.get('concept'); if (!want) return q;
  if (want !== id) { id = want; now = (await FILES[`./zones/${want}.ts`]!()).default; group = null; }
  shotName = q.get('shot') ?? Object.keys(now!.shots)[0]!;
  const own = now!.shots[shotName]!; if (own.land || own.mirror !== undefined) now = { ...now!, land: own.land ?? now!.land, mirror: own.mirror ?? now!.mirror };
  const c = now!, shot = c.shots[shotName]!, p = world(c.land, shot.x, shot.z), out = new URLSearchParams(q), base = c.sea ? 0 : contHeight(c.land.x, c.land.z);
  relight({ ...c.mood, ...shot.mood });
  if (!fed) { fed = true; structureFeed.add({ id: 'concept', structures: (cx, cz) => [].filter(() => cellOf(cx) === cz), clears: () => (now?.bare ?? []).map((b) => ({ ...world(now!.land, b.x, b.z), r: b.r })) }); }
  const set = (k: string, v: number | string): void => { if (!q.has(k)) out.set(k, String(v)); };
  set('x', p.x); set('z', p.z); set('yaw', c.land.yaw + (shot.yaw ?? 0)); set('h', base + shot.y - Math.max(0, contHeight(p.x, p.z))); set('pitch', shot.pitch ?? 0); set('fov', shot.fov ?? 50); set('t', shot.t ?? 0.4); set('d', 0); set('hero', 0); set('men', 0); if (shot.rain) set('rain', shot.rain.join(',')); set('level', 3);
  return out;
}
export async function stage(scene: THREE.Object3D, spawn: (unit: string, anim?: string, t?: number) => THREE.Object3D): Promise<void> {
  if (!now || group) return;
  const l = now.land, base = now.sea ? 0 : contHeight(l.x, l.z), g = new THREE.Group(); group = g;
  g.position.set(l.x, base, l.z); g.rotation.y = (l.yaw * Math.PI) / 180;
  const ground = (x: number, z: number): number => { const p = world(l, x, z); return contHeight(p.x, p.z) - base; };
  for (const o of await now.build({ ground }, shotName)) g.add(o);
  for (const u of now.units ?? []) { const o = spawn(u.unit, u.anim, u.t), h = new THREE.Group(); h.add(o); o.position.set(0, 0, 0); h.position.set(u.x, u.aloft ? u.y ?? 0 : ground(u.x, u.z) + (u.y ?? 0), u.z); h.rotation.y = ((u.yaw ?? 0) * Math.PI) / 180; h.scale.setScalar(u.s ?? 1); if (u.shots) h.userData.shots = u.shots; g.add(h); }
  scene.add(g); g.updateMatrixWorld(true);
  scene.traverse((o) => { if (o.name === 'sky' && o instanceof THREE.Mesh) lendSky(g, o); });
  if (now.mirror !== undefined) scene.traverse((o) => {
    if (o.name !== 'sky' || !(o instanceof THREE.Mesh)) return; const m = o.material as THREE.ShaderMaterial;
    m.fragmentShader = m.fragmentShader.replace('vec3 d = normalize( vDir );', `vec3 d = normalize( vDir ); float under_ = 0.0; if ( d.y < 0.0 ) { under_ = 1.0; vec2 w_ = d.xz / max( - d.y, 0.004 ); float r_ = ( fbm( w_ * vec2( 1.7, 1.7 ) ) - 0.5 ) * ${now!.mirror!.toFixed(3)} * min( 1.0, - d.y * 6.0 ); d.y = max( 0.0, - d.y + r_ * 0.10 ); d.x += r_ * 0.05; d = normalize( d ); }`).replace('  // At the horizon the sky is the haze', '  col *= mix( 1.0, 0.90, under_ );\n  // At the horizon the sky is the haze'); m.needsUpdate = true;
  });
  if (now.bare) for (const b of now.bare) { const p = world(l, b.x, b.z); structureFeed.invalidateAround(p.x, p.z, b.r + 64); }
}
export const air = (fog: THREE.Fog, camera: THREE.PerspectiveCamera): void => { if (!now) return; camera.far = Math.max(camera.far, now.sight ?? 6000); camera.updateProjectionMatrix(); if (now.haze) { fog.near = now.haze[0]; fog.far = now.haze[1]; } };
/** When everything stands and the camera too: which things belong to this picture, how far shadows reach, how large the world is. */
export function last(scene: THREE.Object3D, camera: THREE.PerspectiveCamera, land: THREE.Object3D): void {
  if (!now || !group) return;
  const c = now, shot = c.shots[shotName]!, shade = shot.shade ?? c.shade; group.updateMatrixWorld(true);
  group.traverse((o) => { if (o.userData.shots) o.visible = (o.userData.shots as string[]).includes(shotName); });
  if (c.void) for (const o of land.children) if (o.name !== 'air') o.visible = false;
  worldUniforms.uShade.value.x *= c.clouds ?? 0;
  LARGE.unit = shot.unit ?? c.unit ?? 1; LARGE.bloom = shot.bloom ?? c.bloom ?? 1;
  if (shade) scene.traverse((o) => {
    if (!(o instanceof THREE.DirectionalLight) || !o.castShadow) return;
    const d = o.position.clone().sub(o.target.position).normalize(); if (shade.low !== undefined) { const e = (shade.low * Math.PI) / 180, w = Math.hypot(d.x, d.z); d.set((d.x / w) * Math.cos(e), Math.sin(e), (d.z / w) * Math.cos(e)); } const at = group!.localToWorld(new THREE.Vector3(shade.x, shade.y ?? 0, shade.z)), cam = o.shadow.camera, size = 8192, texel = (2 * shade.half) / size;
    o.target.position.copy(at); o.position.copy(at).addScaledVector(d, shade.half * 4); o.target.updateMatrixWorld(true); o.updateMatrixWorld(true);
    cam.left = cam.bottom = -shade.half; cam.right = cam.top = shade.half; cam.near = 1; cam.far = shade.half * 8; cam.updateProjectionMatrix(); o.shadow.normalBias = Math.max(0.04, texel * 1.6); o.shadow.bias = -0.00012; if (o.shadow.mapSize.x !== size) { o.shadow.mapSize.set(size, size); o.shadow.map?.dispose(); o.shadow.map = null; }
  });
  sorted(group, camera);
}
export const exposed = (): number | undefined => now?.shots[shotName]?.exposure;
