import * as THREE from 'three';
import { SANDBOX } from '@frontier/shared';
import { createEnvironment } from '../../env/index.ts';
import { applyRendererGrade } from '../../materials/index.ts';
import { createVfx } from '../index.ts';
import { SCENARIOS } from './scenarios.ts';
import { createFakeWorld } from './world.ts';

/**
 * Dev-only effect viewer: the real environment, characters and game camera, with a scripted fight.
 *   ?fx=firebolt&t=0.35          one frozen frame
 *   ?fx=firebolt                 contact sheet of six frames (times from the scenario, or ?times=0.1,0.2)
 * Options: ash=1 (stand on scorched ground), crit=1, calm=1 (reduce flashing), zoom=, pitch=, yaw=, fov=, plain=1 (no vfx)
 */
const q = new URLSearchParams(location.search);
const num = (k: string): number | undefined => (q.has(k) ? Number(q.get(k)) : undefined);
const canvas = document.querySelector<HTMLCanvasElement>('#c')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(innerWidth, innerHeight, false);
applyRendererGrade(renderer);
renderer.shadowMap.enabled = true;
renderer.info.autoReset = false;

const id = q.get('fx') ?? 'firebolt', sc = SCENARIOS[id];
if (!sc) throw new Error(`unknown fx "${id}". Known: ${Object.keys(SCENARIOS).join(' ')}`);
const times = q.has('times') ? q.get('times')!.split(',').map(Number) : q.has('t') ? [num('t')!] : [...sc.times];
const cols = times.length === 1 ? 1 : times.length <= 4 ? 2 : 3, rows = Math.ceil(times.length / cols);
const w = Math.floor(innerWidth / cols), h = Math.floor(innerHeight / rows);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(num('fov') ?? 58, w / h, 0.1, 900);
const env = createEnvironment(SANDBOX);
scene.add(env.object);
scene.fog = new THREE.Fog(env.mood.fog, env.mood.fogNear, env.mood.fogFar);
scene.background = env.mood.sky;

const world = createFakeWorld(scene, camera);
world.settings.reduceFlashing = q.has('calm');
sc.run(world, { ash: q.has('ash'), crit: q.has('crit') });
world.frame(num('yaw') ?? sc.yaw ?? 0, num('pitch') ?? sc.pitch, num('zoom') ?? sc.zoom);

const vfx = createVfx(world.ctx);
const group = scene.getObjectByName('vfx')!;
if (q.has('plain')) group.visible = false;
interface Stats { drawCalls: number; triangles: number; particles: number }
const stats = group.userData.stats as Stats, peak: Stats = { drawCalls: 0, triangles: 0, particles: 0 };
let cpu = 0, frames = 0;
const probe = {
  update(dt: number, now: number) {
    const t0 = performance.now();
    vfx.update(dt, now);
    cpu += performance.now() - t0; frames++;
    for (const k of ['drawCalls', 'triangles', 'particles'] as const) peak[k] = Math.max(peak[k], stats[k]);
  },
  dispose() {},
};

renderer.setScissorTest(true);
const focus = new THREE.Vector3(world.hero.x, 0, world.hero.z);
times.forEach((t, i) => {
  world.step(probe, t);
  env.update(0, 3 + t, focus);
  const x = (i % cols) * w, y = innerHeight - (Math.floor(i / cols) + 1) * h;
  renderer.setViewport(x, y, w, h); renderer.setScissor(x, y, w, h);
  renderer.render(scene, camera);
  const d = document.createElement('div');
  d.className = 'tag'; d.textContent = `${id}  ${Math.round(t * 1000)} ms`;
  d.style.left = `${x + 8}px`; d.style.top = `${innerHeight - y - h + 6}px`;
  document.body.append(d);
});
Object.assign(window, { __preview: { peak, cpuMsPerFrame: +(cpu / Math.max(1, frames)).toFixed(3) }, __ready: true });
