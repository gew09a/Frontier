import * as THREE from 'three';
import { BRIARVALE, VALE_ROADS, ZONES, contHeight, theLand, valeHeight } from '@frontier/shared';
import type { EnvironmentView } from '../contracts.ts';
import { ensureLand } from '../net/land.ts';
import { runSteps } from '../steps.ts';
import { dayClock } from '../render/env/continent/day.ts';
import { loadGrounds } from '../render/env/continent/groundPictures.ts';
import { continentSteps, type ContinentEnvironment } from '../render/env/continent/index.ts';
import { smokeEye } from '../render/env/frontier/puffs.ts';
import { probe, type Layer } from '../render/env/probe.ts';
import { holdWeather } from '../render/env/showers.ts';
import { createVale } from '../render/env/vale/index.ts';
import { updateSeeThrough } from '../render/seeThrough.ts';
import type { EnvModeContext } from './env-mode.ts';

/**
 * What snaps while one walks. Somebody goes along a real road in steps; at every step the camera of the new place looks at the scenery as it
 * still was, and again after each part of it has done what it does in a frame. Between two such pictures nothing has moved but that part: what
 * differs is what one sees appear, vanish or change its shape. The wind stands still meanwhile.
 *   ?mode=pops&route=farm[&t=0.45]      then, from outside: await window.__pops.begin(route, level, step, t), and window.__pops.go() until it says null
 * scripts/pops.mjs does it for all routes and settings and knows the limits.
 */
type Spot = readonly [x: number, z: number];
export const ROUTES: Readonly<Record<string, { land: 'vale' | 'continent'; what: string; from: Spot; to: Spot }>> = {
  farm: { land: 'vale', what: 'Larkwell to Goldmeadow', from: [-50, 122], to: [-150, 180] },
  shore: { land: 'vale', what: 'the far shore', from: [214, 118], to: [276, 74] },
  web: { land: 'vale', what: 'the Webwood', from: [-120, -84], to: [-196, -140] },
  road: { land: 'continent', what: 'Hollowdown\'s road', from: [-2560, 1640], to: [-2640, 1790] },
  town: { land: 'continent', what: 'the streets of Dawnhold', from: [-2050, 520], to: [-2090, 390] },
  steppe: { land: 'continent', what: 'open Amberveldt', from: [3350, 1368], to: [3440, 1250] },
};
/** So long a route is, metres, and how fast somebody goes who rides. */
const LONG_M = 130, RIDES = 6.6 * 1.6;
/** Where the camera hangs as the game has it by itself. */
const BACK_M = 9, PITCH = 0.24, PIVOT_M = 1.65;
/**
 * The two pictures are held against each other patch by patch, so many pixels wide, a sixtieth of the height: an eye sees that a tree has
 * changed, and not that one pixel in twenty of it has. What goes away pixel by pixel over many metres is no snap; what does so at once is.
 */
const PATCH = 4;
/** Less than that on any of three colours nobody sees in a moving picture, 0..255. */
const SEEN = 9;

/** Means of the patches of a picture. */
function patches(p: Uint8Array, wide: number, tall: number, out: Float32Array): Float32Array {
  const w = Math.floor(wide / PATCH), h = Math.floor(tall / PATCH); out.fill(0);
  for (let y = 0; y < h * PATCH; y++) for (let x = 0; x < w * PATCH; x++) { const i = (y * wide + x) * 4, o = (Math.floor(y / PATCH) * w + Math.floor(x / PATCH)) * 3; out[o] += p[i]!; out[o + 1] += p[i + 1]!; out[o + 2] += p[i + 2]!; }
  for (let i = 0; i < out.length; i++) out[i] /= PATCH * PATCH;
  return out;
}

export interface Pop { layer: Layer | 'turning' | 'all'; /** Metres along the route. */ at: number; /** Share of the picture, 0..1, and how strongly it changed there, 0..1. */ share: number; much: number }

/** Along the road that leads from one to the other; where there is none, straight on. */
function pathOf(roads: readonly { points: readonly { x: number; z: number }[] }[], from: Spot, to: Spot, step: number): { x: number; z: number }[] {
  const near = (l: readonly { x: number; z: number }[], [x, z]: Spot): [number, number] => l.reduce<[number, number]>((b, p, i) => { const d = Math.hypot(p.x - x, p.z - z); return d < b[1] ? [i, d] : b; }, [0, Infinity]);
  let line: { x: number; z: number }[] = [{ x: from[0], z: from[1] }, { x: to[0], z: to[1] }], best = 60;
  for (const r of roads) { const [i, a] = near(r.points, from), [j, b] = near(r.points, to); if (i === j || a + b > best) continue; best = a + b; const s = Math.sign(j - i); line = []; for (let k = i; k >= 0 && k < r.points.length && line.length < 200; k += s) line.push(r.points[k]!); }
  const out: { x: number; z: number }[] = []; let left = 0;
  for (let i = 1; i < line.length && out.length * step < LONG_M; i++) { const a = line[i - 1]!, b = line[i]!, l = Math.hypot(b.x - a.x, b.z - a.z); for (; left < l && out.length * step < LONG_M; left += step) out.push({ x: a.x + ((b.x - a.x) * left) / l, z: a.z + ((b.z - a.z) * left) / l }); left -= l; }
  return out;
}

export async function popsScene({ q, scene, camera, renderer }: EnvModeContext): Promise<void> {
  const land = ROUTES[q.get('route') ?? 'farm']!.land;
  let env: EnvironmentView;
  if (land === 'vale') env = createVale(BRIARVALE);
  else { await ensureLand(); await loadGrounds(); env = await runSteps(continentSteps({ ...ZONES.continent, spawn: { x: ROUTES[q.get('route')!]!.from[0], z: ROUTES[q.get('route')!]!.from[1], yaw: 0 } }), () => 60, () => {}); }
  const height = land === 'vale' ? valeHeight : contHeight, gl = renderer.getContext(), fog = new THREE.Fog(0, 1, 2), focus = new THREE.Vector3(), aim = new THREE.Vector3(), T = 40;
  scene.add(env.object); scene.fog = fog;
  let path: { x: number; z: number }[] = [], k = 0, step = 1, turn = 0, old = new Uint8Array(0), now = new Uint8Array(0), before = new Float32Array(0), after = new Float32Array(0), wide = 0, tall = 0;
  let spots: Set<number> | null = null;
  const worst: (Pop & { a: Uint8Array; b: Uint8Array })[] = [];

  const draw = (into: Uint8Array): void => { renderer.info.reset(); renderer.setRenderTarget(null); renderer.render(scene, camera); gl.readPixels(0, 0, wide, tall, gl.RGBA, gl.UNSIGNED_BYTE, into); };
  const air = (): void => { fog.color.copy(env.mood.fog); fog.near = env.mood.fogNear; fog.far = env.mood.fogFar; scene.background = env.mood.sky; renderer.toneMappingExposure = env.mood.exposure; };
  const place = (i: number, more = 0): void => {
    const p = path[Math.min(i, path.length - 1)]!, a = path[Math.max(0, i - 5)]!, b = path[Math.min(path.length - 1, i + 5)]!, yaw = Math.atan2(b.x - a.x, b.z - a.z) + more, y = Math.max(-0.8, height(p.x, p.z)), sy = Math.sin(yaw), cy = Math.cos(yaw), cp = Math.cos(PITCH);
    focus.set(p.x, y, p.z); const cx = p.x - sy * cp * BACK_M, cz = p.z - cy * cp * BACK_M;
    camera.position.set(cx, Math.max(y + PIVOT_M + Math.sin(PITCH) * BACK_M, height(cx, cz) + 0.6), cz); camera.lookAt(aim.set(p.x + sy * 1.1, y + PIVOT_M + 0.25, p.z + cy * 1.1)); camera.updateMatrixWorld();
    smokeEye.copy(camera.position); updateSeeThrough(camera, p.x, y, p.z, 1);
  };
  const first = (): void => { draw(old); patches(old, wide, tall, before); };
  const compare = (layer: Pop['layer'], found: Pop[]): void => {
    draw(now); patches(now, wide, tall, after); let n = 0, sum = 0;
    for (let i = 0; i < after.length; i += 3) { const d = Math.max(Math.abs(after[i]! - before[i]!), Math.abs(after[i + 1]! - before[i + 1]!), Math.abs(after[i + 2]! - before[i + 2]!)); if (d > SEEN) { n++; sum += d; } }
    if (n) {
      const pop: Pop = { layer, at: k * step, share: n / (after.length / 3), much: sum / n / 255 }; found.push(pop);
      const same = worst.filter((w) => w.layer === layer), least = same.sort((a, b) => a.share * a.much - b.share * b.much)[0];
      if (same.length < 2 || least!.share * least!.much < pop.share * pop.much) { if (same.length >= 2) worst.splice(worst.indexOf(least!), 1); worst.push({ ...pop, a: old.slice(), b: now.slice() }); }
    }
    [old, now] = [now, old]; [before, after] = [after, before];
  };

  Object.assign(window, { __pops: {
    routes: ROUTES,
    /** `only`: look at these places alone, metres, and keep every one of them; on the way there one merely rides. */
    async begin(route: string, level: 0 | 2 | 3, by: number, t: number, only: number[] | null = null): Promise<number> {
      spots = only ? new Set(only.map((m) => Math.round(m / by))) : null;
      const r = ROUTES[route]!; step = by; k = turn = 0; worst.length = 0; dayClock.fixed = t; holdWeather([0, 0, 0]);
      path = pathOf(land === 'vale' ? VALE_ROADS : theLand().roads, r.from, r.to, step);
      wide = gl.drawingBufferWidth; tall = gl.drawingBufferHeight; old = new Uint8Array(wide * tall * 4); now = new Uint8Array(wide * tall * 4); before = new Float32Array(Math.floor(wide / PATCH) * Math.floor(tall / PATCH) * 3); after = new Float32Array(before.length);
      camera.fov = 58; camera.near = env.mood.viewNear ?? 0.1; camera.far = env.mood.viewFar ?? 900; camera.updateProjectionMatrix();
      env.setDetail?.(level); env.sun.castShadow = level > 0; place(0); probe.after = null;
      const c = env as ContinentEnvironment; if (land === 'continent') { await runSteps(c.settle(focus, camera.position), () => 60, () => {}); while (c.portraits.waiting) c.portraits.paint(renderer); }
      for (let i = 0; i < 160; i++) env.update(0.1, T, focus, camera);
      air(); draw(old); first(); return path.length;
    },
    /** One step further, and what snapped on it; then once round on the spot; null: there. */
    go(): Pop[] | null {
      const found: Pop[] = [];
      if (k < path.length - 1) {
        place(++k); if (spots && !spots.has(k)) { env.update(step / RIDES, T, focus, camera); return found; }
        if (spots) { first(); const a = old.slice(); env.update(step / RIDES, T, focus, camera); air(); compare('light', found); worst.splice(0, worst.length, ...worst.filter((w) => w.layer === 'all')); worst.push({ layer: 'all', at: k * step, share: 0, much: 1 - k / 1e4, a, b: old.slice() }); return found; }
        first(); probe.after = (layer) => compare(layer, found);
        env.update(step / RIDES, T, focus, camera); air(); compare('light', found); probe.after = null; return found;
      }
      if (turn < 36 && !spots) { turn++; place(k, (turn * Math.PI) / 18); first(); env.update(1 / 30, T, focus, camera); air(); compare('turning', found); return found; }
      return null;
    },
    /** The two worst of every layer: before, after, and what differs, side by side. */
    pictures(): { layer: string; at: number; share: number; much: number; url: string }[] {
      return worst.sort((a, b) => b.share * b.much - a.share * a.much).map((w) => {
        const c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = wide * 3; c.height = tall;
        const put = (from: (i: number) => readonly [number, number, number], x: number): void => { const im = g.createImageData(wide, tall); for (let y = 0; y < tall; y++) for (let i = 0; i < wide; i++) { const [r, gr, b] = from(((tall - 1 - y) * wide + i) * 4), o = (y * wide + i) * 4; im.data[o] = r; im.data[o + 1] = gr; im.data[o + 2] = b; im.data[o + 3] = 255; } g.putImageData(im, x, 0); };
        put((i) => [w.a[i]!, w.a[i + 1]!, w.a[i + 2]!], 0); put((i) => [w.b[i]!, w.b[i + 1]!, w.b[i + 2]!], wide);
        put((i) => { const d = Math.max(Math.abs(w.a[i]! - w.b[i]!), Math.abs(w.a[i + 1]! - w.b[i + 1]!), Math.abs(w.a[i + 2]! - w.b[i + 2]!)), v = (w.b[i]! + w.b[i + 1]! + w.b[i + 2]!) / 9; return d > SEEN * 2 ? [255, Math.max(0, 230 - d), 40] : [v, v, v]; }, wide * 2);
        return { layer: w.layer, at: w.at, share: w.share, much: w.much, url: c.toDataURL('image/jpeg', 0.86) };
      });
    },
    /** So many metres are behind us. */
    done: () => k * step,
    cost: () => { draw(now); return { triangles: renderer.info.render.triangles, calls: renderer.info.render.calls }; },
  } });
}
