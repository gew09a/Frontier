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
export interface Shot { /** Where the eye is. */ x: number; y: number; z: number; /** Degrees: 0 looks ahead, + turns to the left; + looks up. */ yaw?: number; pitch?: number; fov?: number; /** 0..1: 0.25 sunrise, 0.5 noon, 0.75 dusk, 0 midnight. */ t?: number; /** Clouds, rain, wet ground, 0..1 each. */ rain?: readonly [number, number, number];
  /** Shadows of the sun as far as `half` metres round a place `ahead` of the eye (default the eye itself), instead of only at one's feet. */
  shade?: { half: number; ahead?: number; aside?: number; high?: number; size?: number; hard?: number };
  /** How large things are, times a man's world: for the shade in corners. */ unit?: number; bloom?: number; exposure?: number; /** Shadows of clouds over the land, 0..1. */ clouds?: number;
  /** All below this height over the spot lies in water: how thick it is, and how strong the net of light on it (10 and more: large). */ sunk?: { level: number; thick: number; net: number };
  /** What is different for this one picture: another place, another light, other people, another scene. */
  own?: Partial<Omit<Concept, 'shots'>> }
export interface Stage { /** How high the land lies there, in metres over the spot. */ ground(x: number, z: number): number;
  /** Which picture this is for. */ shot: string; /** Where its eye is. */ eye: Shot;
  /** Somebody standing at a place that is worked out only while building; `y` over the spot. `wolf#run`: what he is doing (simulate.ts). */
  put(unit: string, x: number, y: number, z: number, yaw?: number, s?: number): void }
export interface Concept {
  /** The spot on the big land and which way is ahead, degrees. */
  land: { x: number; z: number; yaw: number };
  /** Circles in which nothing grows. */
  bare?: readonly { x: number; z: number; r: number }[];
  /** How far one sees, metres (default 6000), and where the haze begins and ends. */
  sight?: number; haze?: readonly [near: number, far: number];
  /** The light and the air of it (continent/moods.ts), over what that country has: colours of haze, sky and sun, clouds, sight, mist, snow, embers, northern lights … */
  mood?: Partial<Mood>;
  /** Leave the sea of clouds of the land where it is. */
  cloudsea?: boolean;
  /** Nothing but the sky and the light: the whole land is built here (scene.ts `country`). */
  empty?: boolean;
  /** People and beasts of the game standing about: their unit names as in simulate.ts. `y`: over the ground, or over the spot if `aloft`. */
  units?: readonly { unit: string; x: number; z: number; yaw?: number; y?: number; aloft?: boolean; s?: number }[];
  build(stage: Stage): THREE.Object3D[] | Promise<THREE.Object3D[]>;
  shots: Readonly<Record<string, Shot>>;
}
const FILES = import.meta.glob<{ default: Concept }>('./zones/*.ts');
let id = '', now: Concept | null = null, group: THREE.Group | null = null, fed = false, eye: Shot | null = null, name = '';
/** The height of the spot; where everything is built here and the place is out at sea, a little over the water, so that no ground of the real land is in the way. */
const baseOf = (c: Concept): number => (c.empty ? 4 : contHeight(c.land.x, c.land.z));
const world = (l: Concept['land'], x: number, z: number): { x: number; z: number } => { const a = (l.yaw * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a); return { x: l.x + x * c + z * s, z: l.z - x * s + z * c }; };
/** The question as continent-mode understands it, with the eye where the shot has it. */
export async function staged(q: URLSearchParams): Promise<URLSearchParams> {
  const want = q.get('concept'); if (!want) return q;
  const file = (await FILES[`./zones/${want}.ts`]!()).default, called = q.get('shot') ?? Object.keys(file.shots)[0]!, shot = file.shots[called]!;
  if (want !== id || (called !== name && (shot.own || eye?.own))) { id = want; now = { ...file, ...shot.own }; group?.removeFromParent(); group = null; }
  if (now!.mood) relight(now!.mood);
  eye = shot; name = called;
  const c = now!, p = world(c.land, shot.x, shot.z), out = new URLSearchParams(q), base = baseOf(c);
  if (!fed) { fed = true; structureFeed.add({ id: 'concept', structures: (cx, cz) => [].filter(() => cellOf(cx) === cz), clears: () => (now?.bare ?? []).map((b) => ({ ...world(now!.land, b.x, b.z), r: b.r })) }); }
  const set = (k: string, v: number | string): void => { if (!q.has(k)) out.set(k, String(v)); };
  set('x', p.x); set('z', p.z); set('yaw', c.land.yaw + (shot.yaw ?? 0)); set('h', base + shot.y - Math.max(0, contHeight(p.x, p.z))); set('pitch', shot.pitch ?? 0); set('fov', shot.fov ?? 50); set('t', shot.t ?? 0.4); set('d', 0); set('hero', 0); set('men', 0); if (shot.rain) set('rain', shot.rain.join(',')); set('level', 3);
  return out;
}
export async function stage(scene: THREE.Object3D, spawn: (unit: string) => THREE.Object3D): Promise<void> {
  if (!now || group) return;
  const l = now.land, base = baseOf(now), g = new THREE.Group(); group = g;
  g.position.set(l.x, base, l.z); g.rotation.y = (l.yaw * Math.PI) / 180;
  const ground = (x: number, z: number): number => { const p = world(l, x, z); return contHeight(p.x, p.z) - base; };
  const more: NonNullable<Concept['units']>[number][] = [], put: Stage['put'] = (unit, x, y, z, yaw, s) => { more.push({ unit, x, y, z, yaw: ((yaw ?? 0) * 180) / Math.PI, aloft: true, s }); };
  for (const o of await now.build({ ground, shot: name, eye: eye!, put })) g.add(o);
  for (const u of [...(now.units ?? []), ...more]) { const o = spawn(u.unit), h = new THREE.Group(); h.add(o); o.position.set(0, 0, 0); h.position.set(u.x, u.aloft ? u.y ?? 0 : ground(u.x, u.z) + (u.y ?? 0), u.z); h.rotation.y = ((u.yaw ?? 0) * Math.PI) / 180; h.scale.setScalar(u.s ?? 1); g.add(h); }
  scene.add(g); g.updateMatrixWorld(true); scene.traverse((o) => { if (o.name === 'sky' && o instanceof THREE.Mesh) lendSky(g, o); });
  if (now.bare) for (const b of now.bare) { const p = world(l, b.x, b.z); structureFeed.invalidateAround(p.x, p.z, b.r + 64); }
}
export const cloudsea = (): boolean => now?.cloudsea ?? !now;
export const emptied = (): boolean => now?.empty ?? false;
/** Shadows of the sun over a wide piece of the picture. Last of all, when the light has found its place. */
export function shaded(sun: THREE.DirectionalLight, camera: THREE.PerspectiveCamera): void {
  if (now && group && eye) { worldUniforms.uShade.value.x *= eye.clouds ?? 0; LARGE.unit = eye.unit ?? 1; LARGE.bloom = eye.bloom ?? 1; if (eye.sunk) worldUniforms.uSunk.value.set(eye.sunk.net, group.position.y + eye.sunk.level, 3.1, eye.sunk.thick); group.updateMatrixWorld(true); sorted(group, camera); }
  if (!now || !eye?.shade) return;
  const { half, ahead = 0, aside = 0, high = 0, size = 4096, hard = 1.4 } = eye.shade, d = sun.position.clone().sub(sun.target.position).normalize(), c = sun.shadow.camera, f = camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize(), at = camera.position.clone().addScaledVector(f, ahead).add(new THREE.Vector3(f.z, 0, -f.x).multiplyScalar(aside)); at.y += high;
  sun.target.position.copy(at); sun.position.copy(at).addScaledVector(d, half * 2); c.left = c.bottom = -half; c.right = c.top = half; c.near = 5; c.far = half * 4; c.updateProjectionMatrix();
  sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; sun.shadow.bias = -0.00025; sun.shadow.normalBias = (half * 2 / size) * 1.6; sun.shadow.radius = hard; sun.shadow.intensity = 0.86; sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
}
export const air = (fog: THREE.Fog, camera: THREE.PerspectiveCamera): void => { if (!now) return; camera.far = Math.max(camera.far, now.sight ?? 6000); camera.updateProjectionMatrix(); if (now.haze) { fog.near = now.haze[0]; fog.far = now.haze[1]; } };

export const exposed = (): number | undefined => eye?.exposure;
