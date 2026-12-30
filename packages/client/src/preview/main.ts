import * as THREE from 'three';
import { KNOWN_CHARACTERS } from '../render/characters/index.ts';
import { createLightRig } from '../render/env/lights.ts';
import { createFinish } from '../render/finish.ts';
import { applyRendererGrade, bePainted, loadSurfaces } from '../render/materials/index.ts';
import { MODELS } from '../render/materials/kitPage.ts';
import { scaleOf, simulate, spawnUnit } from './simulate.ts';

/**
 * Dev-only turntable. Everything is driven by the query string so a headless browser can grab a
 * single deterministic frame:
 *   ?unit=brute&anim=slam&t=0.3[&yaw=30][&pitch=8][&dist=1][&dur=600]
 *   ?mode=sheet[&anim=ready][&sil=1][&game=1]   every unit; game=1 frames them as seen at 25 m
 *   …&affix=swift|burning|armored|frenzied[&roused=1]   on unit, sheet and strip
 *   ?mode=strip&unit=brute&anim=slam&from=0&to=0.6[&n=6][&yaw=60]
 *   ?mode=env&cam=game|spawn|entry|arena|south|west|east|high|top[&units=1|fight|entry]
 *   ?node=…, ?mode=tiers, ?mode=fly, ?mode=build   the frontier; see world-mode.ts
 *   ?mode=lookout[&who=mage|everyone]                      what stands behind the login; see lookout-mode.ts
 *   ?mode=hall&at=nave|crossing|…                         a dungeon from inside; see hall-mode.ts
 *   ?mode=abbey&pieces=abbey_press,abbey_crane            what stands in the abbey's valley, piece by piece; see abbey-mode.ts
 *   ?mode=deep&scene=hollow&at=reveal|bridge|door|nave    great places that no dungeon has yet; see deep-mode.ts
 *   ?mode=cave&x=&z=&yaw=                                 a cave under the continent; see cave-mode.ts
 *   ?mode=vale&at=town|farm|…, ?mode=valekit&list=inn:0   Briarvale; see vale-mode.ts
 *   ?mode=cells&cells=unit~anim~t~yaw~pitch~size;…  contact sheets and motion strips; see cells-mode.ts
 *   ?mode=close&list=barrels:0~35~14~1.2;…        close-ups of models and people; see close-mode.ts
 *   ?mode=craft[&list=bloom,smith]                what there is to take and how one works at it; see craft-mode.ts
 *   ?mode=slope&deg=12,27,40                     trees, a rock and a fence on a hillside; see slope-mode.ts
 *   ?mode=continent&at=hollowdown[&h=300]        the big land; see continent-mode.ts
 *   ?mode=wear&kind=mail, ?mode=wear&who=…        what players wear; see wear-mode.ts
 *   ?mode=army&n=300, ?mode=army&side=1          hundreds at once, and what is drawn of them far off; see army-mode.ts
 *   ?mode=wild&b=jungle, ?mode=wild&list=redwood:0   what grows on the continent; see wild-mode.ts
 *   ?mode=print                                what this browser makes of all towns, to compare with the server; see print-mode.ts
 *   ?mode=surfaces[&cards=1]                     what the world is made of; see surface-mode.ts
 *   ?mode=pops&route=farm                         what snaps while one walks; see pops-mode.ts and scripts/pops.mjs
 *   ?mode=kit[&set=ashen]                        the reusable prop kit on a line
 *   …&models=old                                 as if nobody had made any models by hand
 *   ?mode=art[&list=m.guard~run~0.2~40;…]        models made by hand, if there are any (npm run art); see art-mode.ts
 *   ?mode=beasts&rows=wolf,bear|stag              creatures of the game in a row beside a person, as large as they are; see beast-mode.ts
 */
const q = new URLSearchParams(location.search);
const num = (k: string, d: number) => { const v = q.get(k); return v === null ? d : Number(v); };
const canvas = document.querySelector<HTMLCanvasElement>('#c')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(innerWidth, innerHeight, false);
applyRendererGrade(renderer);
renderer.shadowMap.enabled = true;
renderer.info.autoReset = false;
// &thrift: the shaders of a machine without a graphics card.
if (q.has('thrift')) bePainted();
if (!q.has('plain')) await loadSurfaces();
// &models=1: houses and what stands about them out of carved parts (render/env/kit/modelled).
if (MODELS) await (await import('../render/env/kit/modelled/index.ts')).parts();

// Models made by hand, where there are any (npm run art); &models=old without them.
const { castPump, castReady, missed } = await import('../render/models/cast/index.ts'), { dress } = await import('../render/models/dress.ts'), { irons } = await import('../render/models/irons.ts'), CAST = `cast ${location.search}`;
// Who is in the picture is known when it has been put up: so it is put up twice, the second time with everybody's model at hand.
if (await castReady()) { castPump(renderer); for (const build of ['elf_f', 'dwarf_m']) irons(build); for (const worn of JSON.parse(sessionStorage.getItem(CAST) ?? '[]') as string[][]) await dress(worn); }

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(24, innerWidth / innerHeight, 0.1, 600);
const aspect = innerWidth / innerHeight;

function tag(text: string, p: THREE.Vector3): void {
  p.project(camera);
  const d = document.createElement('div');
  d.className = 'tag'; d.textContent = text;
  d.style.left = `${(p.x * 0.5 + 0.5) * 100}%`; d.style.top = `${Math.min(97.5, (-p.y * 0.5 + 0.5) * 100)}%`;
  document.body.append(d);
}

function studio(): void {
  const rig = createLightRig();
  rig.follow(new THREE.Vector3());
  scene.add(rig.group);
  scene.background = new THREE.Color(q.has('sil') ? '#e8e2d2' : '#9aa38c');
  if (q.has('sil')) return;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ color: '#8b9058' }));
  floor.receiveShadow = true;
  scene.add(floor);
}

const flat = new THREE.MeshBasicMaterial({ color: '#15121c' });
/** Everything in one flat dark tone: if it cannot be named here it will not read at range. */
const silhouette = () => scene.traverse((o) => { if (o instanceof THREE.Mesh) o.material = flat; });

function aim(target: THREE.Vector3, halfW: number, halfH: number, yaw: number, pitch: number, zoom: number): void {
  const t = Math.tan((camera.fov * Math.PI) / 360), d = Math.max(halfH / t, halfW / (t * aspect)) * zoom;
  camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(d).add(target);
  camera.lookAt(target);
  camera.updateMatrixWorld();
}

const mode = q.get('mode') ?? (q.has('node') ? 'node' : 'unit');
const rad = Math.PI / 180;
const dur = q.has('dur') ? num('dur', 0) : undefined;

if (mode === 'unit') {
  studio();
  const unit = q.get('unit') ?? 'warrior', v = spawnUnit(unit);
  simulate(v, unit, q.get('anim') ?? 'idle', num('t', 0), dur);
  scene.add(v.object);
  if (q.has('carry')) { v.setCarrying?.(true); for (let i = 0; i < 60; i++) v.update(1 / 60, { speed: 0, moveAngle: 0, grounded: true, vy: 0 }); }
  if (q.has('flash')) { v.flash(1); v.update(0, { speed: 0, moveAngle: 0, grounded: true, vy: 0 }); }
  if (q.has('hl')) { v.setHighlight(true); v.update(0.2, { speed: 0, moveAngle: 0, grounded: true, vy: 0 }); }
  aim(new THREE.Vector3(0, v.height * 0.5, 0), v.height * 0.72, v.height * 0.72, num('yaw', 28) * rad, num('pitch', 8) * rad, num('dist', 1));
} else if (mode === 'turn') {
  studio();
  const unit = q.get('unit') ?? 'warrior', angles = [0, 45, 90, 135, 180, 270];
  let h = 1;
  const w = scaleOf(unit) * num('gap', 1.9);
  angles.forEach((a, i) => {
    const v = spawnUnit(unit); h = v.height;
    simulate(v, unit, q.get('anim') ?? 'ready', num('t', 0), dur);
    v.object.position.x = (i - (angles.length - 1) / 2) * w; v.object.rotation.y = a * rad; scene.add(v.object);
  });
  aim(new THREE.Vector3(0, h * 0.52, 0), (angles.length * w) / 2, h * 0.68, 0, num('pitch', 8) * rad, num('dist', 1));
} else if (mode === 'strip') {
  studio();
  const unit = q.get('unit') ?? 'warrior', anim = q.get('anim') ?? 'attack', n = num('n', 6), from = num('from', 0), to = num('to', 0.5);
  const w = scaleOf(unit) * num('gap', 2.3), yaw = num('yaw', 50) * rad;
  let h = 1;
  const tags: [string, THREE.Vector3][] = [];
  for (let i = 0; i < n; i++) {
    const v = spawnUnit(unit), t = from + ((to - from) * i) / (n - 1); h = v.height;
    simulate(v, unit, anim, t, dur);
    v.object.position.x = (i - (n - 1) / 2) * w; v.object.rotation.y = yaw; scene.add(v.object);
    tags.push([`${Math.round(t * 1000)} ms`, new THREE.Vector3(v.object.position.x, 0, h * 0.75)]);
  }
  aim(new THREE.Vector3(0, h * 0.62, 0), (n * w) / 2, h * 0.9, 0, num('pitch', 6) * rad, num('dist', 1));
  for (const [s, p] of tags) tag(s, p);
} else if (mode === 'sheet') {
  studio();
  const units = q.get('units')?.split(',') ?? [...KNOWN_CHARACTERS], anim = q.get('anim') ?? 'ready';
  const views = units.map((u) => { const v = spawnUnit(u); simulate(v, u, anim, num('t', 0)); return v; });
  const widths = views.map((v, i) => Math.max(2.1, scaleOf(units[i]!) * 2.2) * num('gap', 1)), total = widths.reduce((a, b) => a + b, 0);
  let x = -total / 2, hMax = 0;
  const tags: [string, THREE.Vector3][] = [];
  views.forEach((v, i) => {
    v.object.position.x = x + widths[i]! / 2; x += widths[i]!; hMax = Math.max(hMax, v.height);
    v.object.rotation.y = num('yaw', 25) * rad; scene.add(v.object);
    tags.push([units[i]!, new THREE.Vector3(v.object.position.x, -0.25, 0)]);
  });
  if (q.has('game')) { camera.fov = 55; camera.updateProjectionMatrix(); camera.position.set(0, 3, 25); camera.lookAt(0, 1.2, 0); camera.updateMatrixWorld(); }
  else aim(new THREE.Vector3(0, hMax * 0.48, 0), total / 2, hMax * 0.6, 0, num('pitch', 5) * rad, num('dist', 1));
  if (!q.has('game')) for (const [s, p] of tags) tag(s, p);
} else if (['node', 'tiers', 'fly', 'build', 'kinds', 'damage'].includes(mode)) {
  const { worldScene } = await import('./world-mode.ts');
  worldScene({ q, scene, camera, renderer });
} else if (mode === 'lookout') {
  (await import('./lookout-mode.ts')).lookoutScene({ q, scene, camera, renderer });
} else if (mode === 'hall') {
  await (await import('../render/env/dungeon/carved.ts')).loadCarved(); (await import('./hall-mode.ts')).hallScene({ q, scene, camera, renderer });
} else if (mode === 'holes') {
  await (await import('../render/env/dungeon/carved.ts')).loadCarved(); (await import('./holes-mode.ts')).holesScene({ q, scene, camera, renderer });
} else if (mode === 'abbey') {
  (await import('./abbey-mode.ts')).abbeyScene({ q, scene, camera, renderer });
} else if (mode === 'deep') {
  await (await import('./deep-mode.ts')).deepScene({ q, scene, camera, renderer });
} else if (mode === 'cave') {
  await (await import('./cave-mode.ts')).caveScene({ q, scene, camera, renderer });
} else if (mode === 'cells') {
  (await import('./cells-mode.ts')).cellScene(q, renderer);
  Object.assign(window, { __tiled: true });
} else if (mode === 'close') {
  (await import('./close-mode.ts')).closeScene(q, renderer);
  Object.assign(window, { __tiled: true });
} else if (mode === 'slope') {
  (await import('./slope-mode.ts')).slopeScene(q, renderer);
  Object.assign(window, { __tiled: true });
} else if (mode === 'craft') {
  (await import('./craft-mode.ts')).craftScene(q, renderer);
  Object.assign(window, { __tiled: true });
} else if (mode === 'vale' || mode === 'valekit') {
  const { valeKitScene, valeScene } = await import('./vale-mode.ts');
  (mode === 'vale' ? valeScene : valeKitScene)({ q, scene, camera, renderer });
} else if (mode === 'pops') {
  await (await import('./pops-mode.ts')).popsScene({ q, scene, camera, renderer });
} else if (mode === 'continent') {
  await (await import('./continent-mode.ts')).continentScene({ q, scene, camera, renderer });
} else if (mode === 'wear') {
  studio();
  if (q.get('cam') !== 'game' && !q.has('crowd')) scene.children.filter((o) => o instanceof THREE.Mesh).forEach((o) => scene.remove(o));
  await (await import('./wear-mode.ts')).wearScene({ q, scene, camera, renderer });
} else if (mode === 'army') {
  (await import('./army-mode.ts')).armyScene({ q, scene, camera, renderer });
} else if (mode === 'wild') {
  (await import('./wild-mode.ts')).wildScene({ q, scene, camera, renderer });
} else if (mode === 'beasts') {
  (await import('./beast-mode.ts')).beastScene(q, renderer);
} else if (mode === 'art') {
  await (await import('./art-mode.ts')).artScene({ q, scene, camera, renderer });
} else if (mode === 'print') {
  await (await import('./print-mode.ts')).printScene();
} else if (mode === 'surfaces') {
  studio();
  (await import('./surface-mode.ts')).surfaceScene({ q, scene, camera, renderer });
} else {
  const { envScene, kitScene } = await import('./env-mode.ts');
  if (mode === 'kit') { studio(); kitScene({ q, scene, camera, renderer }); } else envScene({ q, scene, camera, renderer });
}

if (missed.size > 0 && !sessionStorage.getItem(CAST)) { sessionStorage.setItem(CAST, JSON.stringify([...missed.values()])); location.reload(); await new Promise(() => {}); }
sessionStorage.removeItem(CAST);
if (q.has('sil')) silhouette();
if (!('__tiled' in window)) {
  renderer.info.reset();
  // As in the game; `&raw` shows what went in.
  if (q.has('raw') || q.has('sil')) renderer.render(scene, camera);
  else { const f = createFinish(renderer); f.setSize(innerWidth, innerHeight); const draw = () => f.render(scene, camera); draw(); Object.assign(window, { __draw: draw }); }
}
const info = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, programs: renderer.info.programs?.length ?? 0, geometries: renderer.info.memory.geometries, ...(window as { __extra?: object }).__extra };
Object.assign(window, { __preview: info, __ready: true, __renderer: renderer, __camera: camera });
