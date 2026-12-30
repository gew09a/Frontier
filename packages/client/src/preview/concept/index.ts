import * as THREE from 'three';
import { cellOf, contHeight } from '@frontier/shared';
import { structureFeed } from '../../render/env/continent/feed.ts';
import { MOODS, PLACE_MOODS, type Mood } from '../../render/env/continent/moods.ts';

/**
 * Concept pictures: ?mode=continent&concept=<file in zones/>&shot=<one of its shots>. A zone that is not built yet is staged on a piece of the continent that has its climate.
 * Everything is said in metres round one spot: +z ahead, +x to the LEFT, y over the ground at that spot.
 */
export interface Shot { /** Where the eye is. */ x: number; y: number; z: number; /** Degrees: 0 looks ahead, + turns to the left; + looks up. */ yaw?: number; pitch?: number; fov?: number; /** 0..1: 0.25 sunrise, 0.5 noon, 0.75 dusk, 0 midnight. */ t?: number; /** Clouds, rain, wet ground, 0..1 each. */ rain?: readonly [number, number, number] }
export interface Stage { /** How high the land lies there, in metres over the spot. */ ground(x: number, z: number): number }
export interface Concept {
  /** The spot on the big land and which way is ahead, degrees. */
  land: { x: number; z: number; yaw: number };
  /** Circles in which nothing grows. */
  bare?: readonly { x: number; z: number; r: number }[];
  /** How far one sees, metres (default 6000), and where the haze begins and ends. */
  sight?: number; haze?: readonly [near: number, far: number];
  /** The light and the air of it (continent/moods.ts), over what that country has: colours of haze, sky and sun, clouds, sight, mist, snow, embers, northern lights … */
  mood?: Partial<Mood>;
  /** People and beasts of the game standing about: their unit names as in simulate.ts. `y`: over the ground, or over the spot if `aloft`. */
  units?: readonly { unit: string; x: number; z: number; yaw?: number; y?: number; aloft?: boolean; s?: number }[];
  build(stage: Stage): THREE.Object3D[] | Promise<THREE.Object3D[]>;
  shots: Readonly<Record<string, Shot>>;
}
const FILES = import.meta.glob<{ default: Concept }>('./zones/*.ts');
let id = '', now: Concept | null = null, group: THREE.Group | null = null, fed = false;
const world = (l: Concept['land'], x: number, z: number): { x: number; z: number } => { const a = (l.yaw * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a); return { x: l.x + x * c + z * s, z: l.z - x * s + z * c }; };
/** The question as continent-mode understands it, with the eye where the shot has it. */
export async function staged(q: URLSearchParams): Promise<URLSearchParams> {
  const want = q.get('concept'); if (!want) return q;
  if (want !== id) { id = want; now = (await FILES[`./zones/${want}.ts`]!()).default; group = null; if (now.mood) for (const m of [...Object.values(MOODS), ...Object.values(PLACE_MOODS)]) Object.assign(m, now.mood); }
  const c = now!, shot = c.shots[q.get('shot') ?? Object.keys(c.shots)[0]!]!, p = world(c.land, shot.x, shot.z), out = new URLSearchParams(q), base = contHeight(c.land.x, c.land.z);
  if (!fed) { fed = true; structureFeed.add({ id: 'concept', structures: (cx, cz) => [].filter(() => cellOf(cx) === cz), clears: () => (now?.bare ?? []).map((b) => ({ ...world(now!.land, b.x, b.z), r: b.r })) }); }
  const set = (k: string, v: number | string): void => { if (!q.has(k)) out.set(k, String(v)); };
  set('x', p.x); set('z', p.z); set('yaw', c.land.yaw + (shot.yaw ?? 0)); set('h', base + shot.y - Math.max(0, contHeight(p.x, p.z))); set('pitch', shot.pitch ?? 0); set('fov', shot.fov ?? 50); set('t', shot.t ?? 0.4); set('d', 0); set('hero', 0); set('men', 0); if (shot.rain) set('rain', shot.rain.join(',')); set('level', 3);
  return out;
}
export async function stage(scene: THREE.Object3D, spawn: (unit: string) => THREE.Object3D): Promise<void> {
  if (!now || group) return;
  const l = now.land, base = contHeight(l.x, l.z), g = new THREE.Group(); group = g;
  g.position.set(l.x, base, l.z); g.rotation.y = (l.yaw * Math.PI) / 180;
  const ground = (x: number, z: number): number => { const p = world(l, x, z); return contHeight(p.x, p.z) - base; };
  for (const o of await now.build({ ground })) g.add(o);
  for (const u of now.units ?? []) { const o = spawn(u.unit), h = new THREE.Group(); h.add(o); o.position.set(0, 0, 0); h.position.set(u.x, u.aloft ? u.y ?? 0 : ground(u.x, u.z) + (u.y ?? 0), u.z); h.rotation.y = ((u.yaw ?? 0) * Math.PI) / 180; h.scale.setScalar(u.s ?? 1); g.add(h); }
  scene.add(g); g.updateMatrixWorld(true);
  if (now.bare) for (const b of now.bare) { const p = world(l, b.x, b.z); structureFeed.invalidateAround(p.x, p.z, b.r + 64); }
}
export const air = (fog: THREE.Fog, camera: THREE.PerspectiveCamera): void => { if (!now) return; camera.far = Math.max(camera.far, now.sight ?? 6000); camera.updateProjectionMatrix(); if (now.haze) { fog.near = now.haze[0]; fog.far = now.haze[1]; } };
