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
export interface Shot { /** Where the eye is. */ x: number; y: number; z: number; /** Degrees: 0 looks ahead, + turns to the left; + looks up. */ yaw?: number; pitch?: number; fov?: number; /** 0..1: 0.25 sunrise, 0.5 noon, 0.75 dusk, 0 midnight. */ t?: number; /** Clouds, rain, wet ground, 0..1 each. */ rain?: readonly [number, number, number]; /** What is different in the air for this one. */ mood?: Partial<Mood>; bloom?: number; exposure?: number }
export interface Stage { /** How high the land lies there, in metres over the spot. */ ground(x: number, z: number): number }
export interface Concept {
  /** The spot on the big land and which way is ahead, degrees. */
  land: { x: number; z: number; yaw: number; /** What y 0 is, metres over the sea; without it the ground at that spot. 0 on the open sea is a stage with nothing on it. */ y?: number };
  /** Shadows reach so far from `shadeAt` (a spot of the stage, or the middle), metres; without it as in the game. */
  shade?: number; shadeAt?: { x: number; y?: number; z: number };
  /** Circles in which nothing grows. */
  bare?: readonly { x: number; z: number; r: number }[];
  /** How far one sees, metres (default 6000), and where the haze begins and ends. */
  sight?: number; haze?: readonly [near: number, far: number];
  /** The light and the air of it (continent/moods.ts), over what that country has: colours of haze, sky and sun, clouds, sight, mist, snow, embers, northern lights … */
  mood?: Partial<Mood>;
  /** How large things are, times a man's world: for the shade in corners. How far light bleeds. Shadows of clouds over the land, 0..1 (none unless said). */
  unit?: number; bloom?: number; clouds?: number;
  /** The lights of the north stand all round, and at dusk already: how strong. */
  north?: number; /** Turned by so many degrees, and how much of the fire along the horizon is left (1: all). */ northTurn?: number; dawn?: number;
  /** People and beasts of the game standing about: their unit names as in simulate.ts. `y`: over the ground, or over the spot if `aloft`. */
  units?: readonly { unit: string; x: number; z: number; yaw?: number; /** Nose down, and over to one side, degrees. */ pitch?: number; roll?: number; y?: number; aloft?: boolean; s?: number; /** What it does (simulate.ts): run, walk, fly, do:graze …, and for how long already. */ anim?: string; time?: number }[];
  build(stage: Stage): THREE.Object3D[] | Promise<THREE.Object3D[]>;
  shots: Readonly<Record<string, Shot>>;
}
/** A file in zones/ gives one stage for all its shots, or makes one for each of them. */
export type Zone = Concept | ((shot: string) => Concept);
const FILES = import.meta.glob<{ default: Zone }>('./zones/*.ts');
let shotName = '', id = '', now: Concept | null = null, group: THREE.Group | null = null, root: THREE.Object3D | null = null, fed = false;
const world = (l: Concept['land'], x: number, z: number): { x: number; z: number } => { const a = (l.yaw * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a); return { x: l.x + x * c + z * s, z: l.z - x * s + z * c }; };
/** The question as continent-mode understands it, with the eye where the shot has it. */
export async function staged(q: URLSearchParams): Promise<URLSearchParams> {
  const want = q.get('concept'); if (!want) return q;
  const name = q.get('shot') ?? '', of = (await FILES[`./zones/${want}.ts`]!()).default, key = typeof of === 'function' ? `${want}:${name}` : want;
  if (key !== id) { id = key; now = typeof of === 'function' ? of(name) : of; group?.removeFromParent(); group = null; shotName = name; }
  const c = now!, shot = c.shots[name] ?? c.shots[Object.keys(c.shots)[0]!]!, p = world(c.land, shot.x, shot.z), out = new URLSearchParams(q), base = c.land.y ?? contHeight(c.land.x, c.land.z);
  relight({ ...c.mood, ...shot.mood });
  if (!fed) { fed = true; structureFeed.add({ id: 'concept', structures: (cx, cz) => [].filter(() => cellOf(cx) === cz), clears: () => (now?.bare ?? []).map((b) => ({ ...world(now!.land, b.x, b.z), r: b.r })) }); }
  const set = (k: string, v: number | string): void => { if (!q.has(k)) out.set(k, String(v)); };
  set('x', p.x); set('z', p.z); set('yaw', c.land.yaw + (shot.yaw ?? 0)); set('h', base + shot.y - Math.max(0, contHeight(p.x, p.z))); set('pitch', shot.pitch ?? 0); set('fov', shot.fov ?? 50); set('t', shot.t ?? 0.4); set('d', 0); set('hero', 0); set('men', 0); if (shot.rain) set('rain', shot.rain.join(',')); set('level', 3);
  return out;
}
export async function stage(scene: THREE.Object3D, spawn: (unit: string, anim: string, time: number) => THREE.Object3D): Promise<void> {
  root = scene; if (!now || group) return;
  const l = now.land, base = l.y ?? contHeight(l.x, l.z), g = new THREE.Group(); group = g;
  g.position.set(l.x, base, l.z); g.rotation.y = (l.yaw * Math.PI) / 180;
  const ground = (x: number, z: number): number => { const p = world(l, x, z); return contHeight(p.x, p.z) - base; };
  for (const o of await now.build({ ground })) g.add(o);
  for (const u of now.units ?? []) { let o: THREE.Object3D; try { o = spawn(u.unit, u.anim ?? 'idle', u.time ?? 0.3); } catch (e) { console.error(`nobody of that name: ${u.unit} (${String(e).slice(0, 90)})`); continue; } const h = new THREE.Group(); h.add(o); o.position.set(0, 0, 0); h.position.set(u.x, u.aloft ? u.y ?? 0 : ground(u.x, u.z) + (u.y ?? 0), u.z); h.rotation.set(((u.pitch ?? 0) * Math.PI) / 180, ((u.yaw ?? 0) * Math.PI) / 180, ((u.roll ?? 0) * Math.PI) / 180, 'YXZ'); h.scale.setScalar(u.s ?? 1); g.add(h); }
  scene.add(g); g.updateMatrixWorld(true);
  if (now.north || now.dawn !== undefined) scene.traverse((o) => { if (o.name !== 'sky' || !(o instanceof THREE.Mesh)) return; const m = o.material as THREE.ShaderMaterial; m.fragmentShader = m.fragmentShader.replace('float north = smoothstep( 0.55, -0.35, d.z )', 'float north = 1.0').replace('uAurora * ( 0.10 + 0.90 * uNight )', `uAurora * ${(now!.north ?? 0).toFixed(2)}`).replace('vec2 a = d.xz / ( d.y + 0.22 );', `float turn_ = ${(((now!.northTurn ?? 0) * Math.PI) / 180).toFixed(4)}; vec2 a = mat2( cos( turn_ ), - sin( turn_ ), sin( turn_ ), cos( turn_ ) ) * d.xz / ( d.y + 0.22 );`).replace('vec3( 0.36, 0.14, 0.60 )', 'vec3( 0.08, 0.26, 0.52 )').replace('uGlow * exp( - up * 5.5 )', `uGlow * ${(now!.dawn ?? 1).toFixed(2)} * exp( - up * 5.5 )`); m.needsUpdate = true; });
  scene.traverse((o) => { if (o.name === 'sky' && o instanceof THREE.Mesh) lendSky(g, o); });
  if (now.bare) for (const b of now.bare) { const p = world(l, b.x, b.z); structureFeed.invalidateAround(p.x, p.z, b.r + 64); }
}
/** When everything stands and the camera too. */
export function last(camera: THREE.PerspectiveCamera): void {
  if (!now || !group) return; const c = now, shot = c.shots[shotName] ?? c.shots[Object.keys(c.shots)[0]!]!; group.updateMatrixWorld(true);
  worldUniforms.uShade.value.x *= c.clouds ?? 0; LARGE.unit = c.unit ?? 1; LARGE.bloom = shot.bloom ?? c.bloom ?? 1; sorted(group, camera);
}
export const exposed = (): number | undefined => (now ? (now.shots[shotName] ?? now.shots[Object.keys(now.shots)[0]!]!).exposure : undefined);
export const air = (fog: THREE.Fog, camera: THREE.PerspectiveCamera): void => { if (!now) return; camera.far = Math.max(camera.far, now.sight ?? 6000); camera.updateProjectionMatrix(); if (now.shade && root) wideShade(root, now); if (now.haze) { fog.near = now.haze[0]; fog.far = now.haze[1]; } };

/** One field of shadows over the whole stage instead of the one round the player: coarse, but a wood has its shade and a tower lies long over the land. */
const widened = new WeakSet<THREE.Object3D>();
function wideShade(scene: THREE.Object3D, c: Concept): void {
  scene.traverse((o) => { if (!(o instanceof THREE.DirectionalLight) || !o.castShadow || widened.has(o)) return; widened.add(o);
    const s = o.shadow, cam = s.camera, half = c.shade!, was = s.updateMatrices.bind(s), dir = new THREE.Vector3(), mid = new THREE.Vector3(), at = world(c.land, c.shadeAt?.x ?? 0, c.shadeAt?.z ?? 0); mid.set(at.x, (c.land.y ?? contHeight(c.land.x, c.land.z)) + (c.shadeAt?.y ?? 0), at.z);
    s.mapSize.set(8192, 8192); s.map?.dispose(); s.map = null; s.radius = 1.2;
    s.updateMatrices = (light) => { dir.setFromMatrixPosition(light.matrixWorld).sub(new THREE.Vector3().setFromMatrixPosition(o.target.matrixWorld)).normalize(); cam.left = cam.bottom = -half; cam.right = cam.top = half; cam.near = 10; cam.far = half * 5; cam.updateProjectionMatrix(); s.bias = -0.00015; s.normalBias = half / 1100;
      const a = light.matrixWorld.clone(), b = o.target.matrixWorld.clone(); light.matrixWorld.setPosition(mid.clone().addScaledVector(dir, half * 2.5)); o.target.matrixWorld.setPosition(mid); was(light); light.matrixWorld.copy(a); o.target.matrixWorld.copy(b); };
  });
}
