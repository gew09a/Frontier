import * as THREE from 'three';
import type { ClassId } from '@frontier/shared';
import { applyRendererGrade } from '../../materials/index.ts';
import { castFor, castSoon } from '../../models/cast/index.ts';
import { definitionFor } from '../registry.ts';
import { createCharacterView, type FrontierCharacter } from '../view.ts';
import type { Looks } from './types.ts';

/**
 * Somebody in a window: a character in a set of looks, drawn into a canvas of its own and turned
 * with the mouse (or the arrow keys, when the canvas has the focus). It draws only while it can be
 * seen. The same body, clothes and paint as in the world: whoever stands here stands there.
 */
export interface DollOptions {
  classId: ClassId;
  /** Decides face and hair; in the world it is `hashString(name)`. */
  seed: number;
  looks?: Looks | null;
  /** Radians; 0 looks at you. */
  yaw?: number;
  /** Weapon up instead of at ease. */
  ready?: boolean;
  /** False if the page around it turns him itself. */
  drag?: boolean;
  /** Share of the picture that stays empty under the feet. */
  floor?: number;
  /** He can be seen: called once, with the first picture. */
  onDrawn?(): void;
}
export interface Doll {
  /** Slot → look, as `visibleGear()` gives it. Null: the class as everybody knows it. */
  setLooks(looks: Looks | null): void;
  /** Somebody else, or the same one in other clothes. */
  setWho(classId: ClassId, seed: number, looks: Looks | null): void;
  turn(by: number): void;
  /** After the canvas has changed its size on the page. Also happens by itself. */
  resize(): void;
  /** False if there is no picture: no graphics context to be had. Everything else goes on working. */
  readonly drawn: boolean;
  dispose(): void;
}

const FRAME_S = 1 / 30, STILL = { speed: 0, moveAngle: 0, grounded: true, vy: 0 };
/** Tall enough for a plume, a staff head and a shouldered greatsword. */
const TALL = 2.62, WIDE = 1.75;
const NO_DOLL: Doll = { setLooks() {}, setWho() {}, turn() {}, resize() {}, drawn: false, dispose() {} };

export function createDoll(canvas: HTMLCanvasElement, o: DollOptions): Doll {
  let gl: THREE.WebGLRenderer;
  try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: false }); } catch (err) { console.warn('no paper doll', err); return NO_DOLL; }
  applyRendererGrade(gl);
  gl.setClearColor(0, 0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(22, 1, 0.1, 40);
  // The world's late sun, and a little light from behind so that dark cloth does not sink into a dark window.
  const sun = new THREE.DirectionalLight('#ffe7c4', 2.15), back = new THREE.DirectionalLight('#8fa6e0', 0.9);
  sun.position.set(-3.4, 4.6, 4.4); back.position.set(3, 3, -4);
  const shade = new THREE.Mesh(new THREE.CircleGeometry(0.62, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0d0a12', transparent: true, opacity: 0.34, depthWrite: false }));
  scene.add(sun, back, new THREE.HemisphereLight('#b9c2e4', '#a07f6c', 1.9), shade);

  let modelled = false, soon: ((far: number) => boolean) | null = null, { classId, seed } = o, looks = o.looks ?? null, yaw = o.yaw ?? 0.35, spin = 0, held: number | null = null, view: FrontierCharacter | null = null, raf = 0, last = 0, since = FRAME_S, w = 0, h = 0, gone = false;
  const stand = (): void => {
    view?.dispose();
    const who = { kind: 'player', def: classId, seed, scale: 1, level: 1, gear: looks, close: true } as const, made = castFor(classId, who);
    // Whoever is a model in the world is one here, too; until it has come he stands there as ever.
    view = createCharacterView(made ?? definitionFor(classId, 'player'), who); modelled = made !== null; soon = null;
    view.setCombat(o.ready ?? false);
    scene.add(view.object);
    since = FRAME_S;
  };
  const resize = (): void => {
    const nw = canvas.clientWidth, nh = canvas.clientHeight;
    if (nw < 2 || nh < 2 || (nw === w && nh === h)) return;
    w = nw; h = nh;
    gl.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); gl.setSize(w, h, false);
    camera.aspect = w / h;
    const t = Math.tan((camera.fov * Math.PI) / 360), low = o.floor ?? 0, all = Math.max(TALL / (1 - low), WIDE / camera.aspect), d = all / 2 / t, mid = all * (0.5 - low) - 0.16;
    camera.position.set(0, mid + d * 0.09, d); camera.lookAt(0, mid, 0); camera.updateProjectionMatrix();
    since = FRAME_S;
  };
  let seen = false;
  const draw = (dt: number): void => {
    if (!view || w < 2 || gone) return;
    if (!modelled) { soon ??= castSoon(classId, { kind: 'player', def: classId, seed, gear: looks }); if (soon?.(0)) stand(); }
    view.object.rotation.y = yaw;
    view.update(Math.min(0.1, dt), STILL);
    since = 0;
    gl.render(scene, camera);
    if (!seen) { seen = true; o.onDrawn?.(); }
  };
  const frame = (now: number): void => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    // Not on the page, or its window is closed.
    if (document.hidden || canvas.getClientRects().length === 0) return;
    resize();
    if (held === null && Math.abs(spin) > 0.01) { yaw += spin * dt; spin *= Math.exp(-dt * 5); }
    if ((since += dt) >= FRAME_S) draw(since);
  };
  const down = (e: PointerEvent): void => { held = e.clientX; spin = 0; canvas.setPointerCapture(e.pointerId); };
  const move = (e: PointerEvent): void => { if (held === null) return; const by = (e.clientX - held) * 0.011; held = e.clientX; yaw += by; spin = by * 24; };
  const up = (): void => { held = null; };
  const key = (e: KeyboardEvent): void => { const by = e.key === 'ArrowLeft' ? -0.35 : e.key === 'ArrowRight' ? 0.35 : 0; if (by) { yaw += by; e.preventDefault(); } };
  const lost = (e: Event): void => { e.preventDefault(); gone = true; }, found = (): void => { gone = false; w = 0; };
  const on: [string, EventListener][] = [['pointerdown', down as EventListener], ['pointermove', move as EventListener], ['pointerup', up], ['pointercancel', up], ['keydown', key as EventListener], ['webglcontextlost', lost], ['webglcontextrestored', found]];
  const mine = o.drag === false ? on.filter(([n]) => n.startsWith('webgl')) : on;
  for (const [n, f] of mine) canvas.addEventListener(n, f);
  if (o.drag !== false) canvas.style.touchAction = 'none';

  stand();
  resize();
  // At once, not with the next picture: on a slow machine that is a long look at an empty frame.
  draw(FRAME_S);
  raf = requestAnimationFrame((t) => { last = t; frame(t); });
  return {
    drawn: true, resize,
    setLooks(next) { looks = next; soon = null; view?.setGear(next); },
    setWho(c, n, l) { looks = l; soon = null; if (c === classId && n === seed) { view?.setGear(l); return; } classId = c; seed = n; stand(); },
    turn(by) { yaw += by; },
    dispose() {
      cancelAnimationFrame(raf);
      for (const [n, f] of mine) canvas.removeEventListener(n, f);
      view?.dispose(); view = null;
      shade.geometry.dispose(); (shade.material as THREE.Material).dispose();
      gl.dispose();
    },
  };
}
