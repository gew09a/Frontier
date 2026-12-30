import * as THREE from 'three';
import { mulberry32 } from '@frontier/shared';
import { createCharacter, type FrontierCharacter } from '../render/characters/index.ts';
import { SHADE_LAYER, createRanks } from '../render/characters/ranks.ts';
import { createLightRig } from '../render/env/lights.ts';
import { viewFocus } from '../render/materials/index.ts';
import { scaleOf, simulate } from './simulate.ts';

/**
 * Hundreds in one picture, drawn as the game draws them (render/characters/ranks.ts):
 *   ?mode=army[&n=300][&who=front:spear(shore/1),front:hound(shore/1),…][&alone=1: each by himself, as it used to be][&near=44: up to there bodies are as they were made][&ahead=12][&high=4.1][&pitch=-6][&world=frontline]
 *   ?mode=army&side=1[&who=…]        the same man twice at 20, 30, 45, 60, 85 and 120 metres, each pair as large as it is on a screen of `lines` points: on the left as he was made, on the right as he is drawn from there on
 * Says what the picture took: calls, triangles, and ms of our own for putting everybody in his place.
 */
interface Ctx { q: URLSearchParams; scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer }
const SQUAD = ['front:spear(shore/1)', 'front:axe(shore/1)', 'front:slinger(shore/1)', 'front:spear(shore/1)', 'front:hound(shore/1)', 'front:singer(shore/1)', 'front:axe(shore/1)', 'front:caller(shore/1)'];
const ANIMS = ['idle', 'ready', 'run', 'walk', 'attack', 'ready'];

export function armyScene({ q, scene, camera, renderer }: Ctx): void {
  const num = (k: string, d: number): number => Number(q.get(k) ?? d), who = q.get('who')?.split(',') ?? SQUAD, near = num('near', 44), rng = mulberry32(7), ranks = createRanks(), views: FrontierCharacter[] = [];
  const light = createLightRig(52); light.sun.shadow.camera.layers.enable(SHADE_LAYER); light.follow(new THREE.Vector3(0, 0, -20)); scene.add(light.group, ranks.object); scene.background = new THREE.Color('#aeb7a4');
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ color: '#8b9058' })); floor.receiveShadow = true; scene.add(floor);
  const put = (unit: string, seed: number, x: number, z: number, yaw: number, anim: string, t: number, alone: boolean): FrontierCharacter => {
    const m = /^(.+)\((\w+\/\d)\)$/.exec(unit), def = m ? m[1]! : unit, v = createCharacter({ kind: def.startsWith('ours.') ? 'npc' : 'enemy', def, seed, scale: scaleOf(def), level: 13, ...(m ? { gear: { kit: m[2]! } } : {}) }, alone ? null : ranks);
    simulate(v, def, anim, t); v.object.position.set(x, 0, z); v.object.rotation.y = yaw; scene.add(v.object); views.push(v);
    return v;
  };
  camera.fov = 58; camera.far = 600; camera.updateProjectionMatrix(); camera.position.set(0, num('high', 4.1), num('ahead', 8.4)); camera.rotation.set((num('pitch', -6) * Math.PI) / 180, 0, 0, 'YXZ'); camera.updateMatrixWorld();
  viewFocus.on = true; viewFocus.x = 0; viewFocus.z = 0; viewFocus.shade = 75;
  if (q.has('side')) { side({ q, scene, camera, renderer }, put, ranks, near); return; }
  const n = num('n', 300), across = Math.max(3, Math.round(Math.sqrt((n / 8) * 2.4)));
  for (let i = 0; i < n; i++) {
    const s = Math.floor(i / 8), row = Math.floor(s / across), cx = ((s % across) - (across - 1) / 2) * 13 + (row % 2 ? 6.5 : 0), cz = -(num('from', 6) + row * 12 + (s % 3) * 1.6), k = i % 8;
    put(who[(who.length > 8 ? i : k) % who.length]!, i * 31 + 5, cx + ((k % 4) - 1.5) * 1.9 + rng() * 0.3, cz - Math.floor(k / 4) * 2.2, rng() * 0.5 - 0.25, ANIMS[Math.floor(rng() * ANIMS.length)]!, rng() * 0.4, q.has('alone'));
  }
  const t0 = performance.now(); for (let i = 0; i < 20; i++) ranks.muster(camera, near); const each = (performance.now() - t0) / 20;
  // What it takes to work out everybody's pose once.
  const m = { speed: 4, moveAngle: 0, grounded: true, vy: 0 }; for (let i = 0; i < 20; i++) for (const v of views) v.update(1 / 60, m); const t1 = performance.now(); for (let i = 0; i < 40; i++) for (const v of views) v.update(1 / 60, m); const pose = (performance.now() - t1) / 40; ranks.muster(camera, near);
  Object.assign(window, { __extra: { poseMs: Number(pose.toFixed(2)), poseUs: Math.round((pose * 1000) / views.length), bodies: views.length, ...ranks.stats, musterMs: Number(each.toFixed(2)) } });
}

/** Pairs, each from so far off, and then enlarged as far as it takes to see it. */
function side({ q, scene, camera, renderer }: Ctx, put: (unit: string, seed: number, x: number, z: number, yaw: number, anim: string, t: number, alone: boolean) => FrontierCharacter, ranks: ReturnType<typeof createRanks>, near: number): void {
  const far = [20, 30, 45, 60, 85, 120], who = q.get('who')?.split(',') ?? SQUAD.slice(0, 5), lines = Number(q.get('lines') ?? 1311), sheet = document.createElement('canvas'), W = Math.floor(innerWidth / far.length), H = Math.floor(innerHeight / who.length);
  sheet.width = innerWidth; sheet.height = innerHeight; sheet.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh'; document.body.append(sheet);
  const ctx = sheet.getContext('2d')!; ctx.imageSmoothingEnabled = false; ctx.font = '13px sans-serif'; ctx.fillStyle = '#fff';
  who.forEach((unit, r) => far.forEach((d, c) => {
    // As many points as the pair would have on that screen, and then drawn that much larger.
    const pair = [put(unit, 5, -0.95, 0, 0.5, 'ready', 0.2, true), put(unit, 5, 0.95, 0, 0.5, 'ready', 0.2, false)], tall = 2.9, wide = (tall * W) / H, points = Math.max(8, Math.round((tall / (2 * d * Math.tan((58 * Math.PI) / 360))) * lines)), pw = Math.round((points * W) / H);
    camera.fov = (Math.atan(tall / 2 / d) * 360) / Math.PI; camera.aspect = wide / tall; camera.position.set(0, 1.05 + d * 0.12, Math.sqrt(d * d - (d * 0.12) ** 2)); camera.lookAt(0, 1.05, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    viewFocus.x = camera.position.x; viewFocus.z = camera.position.z;
    for (const v of pair) v.update(0.0001, { speed: 0, moveAngle: 0, grounded: true, vy: 0 });
    ranks.muster(camera, near); renderer.setSize(pw, points, false); renderer.render(scene, camera);
    ctx.drawImage(renderer.domElement, 0, 0, pw, points, c * W, r * H, W, H); ctx.fillText(`${d} m, ${points} points`, c * W + 6, r * H + 15);
    for (const v of pair) { v.object.removeFromParent(); v.dispose(); }
  }));
  Object.assign(window, { __tiled: true, __extra: { pairs: who.length * far.length } });
}
