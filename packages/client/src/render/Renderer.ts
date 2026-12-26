import * as THREE from 'three';
import type { ClientSettings, EnvironmentView } from '../contracts.ts';
import { createAdaptive } from './adaptive.ts';
import { wantBlades } from './env/blades.ts';
import { expected } from './env/continent/detail.ts';
import { createFarShade, pieceFor } from './farShade.ts';
import { createFinish, type Finish } from './finish.ts';
import { createGpuClock, type GpuClock } from './gpuClock.ts';
import { createPrimer, type Primer } from './priming.ts';
import { createGrant, richByHand, scales, type LightCost } from './rich.ts';
import { beforePicture } from './richLight.ts';
import { asked, folkUniforms, light, USUAL_LIGHT } from './materials/lightSet.ts';
import { setLight } from './materials/look.ts';
import { farUniforms } from './materials/sunShade.ts';
import { breathe } from '../steps.ts';
import { applyRendererGrade, bePainted, loadSurfaces, surfaceUniforms, viewFocus } from './materials/index.ts';

const MAX_DPR = 2;
/** The field of shadows is a square seen from the sun: on the ground it reaches this much further than half its side. */
const SHADE_ROOM = 1.45;
/** Share of the sun a shadow takes away with rich light. */
const DEEP_SHADE = 0.88;
/** How far one sees where the scenery does not say otherwise. */
const VIEW_FAR = 900, VIEW_NEAR = 0.1;
/** Parts of a scenery that are not in the same place in the next picture, or are only painted on the sky. */
const PASSING: ReadonlySet<string> = new Set(['sky', 'skyline', 'puffs', 'drift', 'foliage', 'motes']);

export interface RenderStats { drawCalls: number; triangles: number }

export type RenderQuality = 'auto' | 'low' | 'high';
export interface RendererOptions { quality: RenderQuality; settings: ClientSettings; /** See `Renderer.ahead`. */ prime?: boolean }

/** Everything that is specific to one graphics API lives behind this, so WebGPU can be a second factory. */
export interface GraphicsBackend {
  readonly canvas: HTMLCanvasElement;
  render(scene: THREE.Scene, camera: THREE.Camera): void;
  /** Build the shaders of everything in `scene`, seen or not, without drawing it. */
  compile(scene: THREE.Scene, camera: THREE.Camera): Promise<void>;
  /** Draw what has never been drawn once, out of sight, for about so many ms; true when there is nothing left (see priming.ts). */
  prime(root: THREE.Object3D, fog: THREE.Fog, camera: THREE.Camera, ms: number): boolean;
  upload(textures: readonly THREE.Texture[]): void;
  setSize(width: number, height: number, pixelRatio: number): void;
  setShadows(on: boolean): void;
  setExposure(v: number): void;
  /** Gathered shade, bleeding light, grading. */
  setFinish(on: boolean): void;
  /** What stands in front of nothing, as seen by this camera: one byte per pixel, bottom row first, 0 where the sky shows. */
  shapes(scene: THREE.Scene, camera: THREE.Camera, width: number, height: number): Uint8Array;
  readonly stats: RenderStats;
  /** No graphics card: a program paints the picture on the processor. */
  readonly software: boolean;
  /** Points along the side of the largest texture. */
  readonly largest: number;
  /** What it calls itself. */
  readonly card: string;
  /** Null where the browser does not say how long the card takes. */
  readonly clock: GpuClock | null;
  dispose(): void;
}

/** Longest time the picture may stand still for new shaders. After that they are waited for one by one. */
const PATIENCE_MS = 15_000;
/** What such painters call themselves. */
const PAINTERS = /swiftshader|llvmpipe|softpipe|basic render/i;

function createWebGLBackend(canvas: HTMLCanvasElement, antialias: boolean): GraphicsBackend {
  const gl = new THREE.WebGLRenderer({ canvas, antialias, powerPreference: 'high-performance', stencil: false });
  applyRendererGrade(gl);
  const stats: RenderStats = { drawCalls: 0, triangles: 0 };
  // Made when first wanted. Null after a failure: the game goes on without.
  let finish: Finish | null | undefined, finished = false, primer: Primer | null = null;
  const px = new THREE.Vector2();
  gl.info.autoReset = false;
  const context = gl.getContext() as WebGL2RenderingContext, about = context.getExtension('WEBGL_debug_renderer_info');
  const card = String(context.getParameter(about ? about.UNMASKED_RENDERER_WEBGL : context.RENDERER)), clock = createGpuClock(context);
  return {
    canvas, card, clock,
    render(scene, camera) {
      gl.info.reset();
      if (finished && finish === undefined) {
        try { finish = createFinish(gl); gl.getDrawingBufferSize(px); finish.setSize(px.x, px.y); } catch (err) { finish = null; console.warn('drawing without the finish', err); }
      }
      clock?.begin();
      if (finished && finish) finish.render(scene, camera); else gl.render(scene, camera);
      clock?.end();
      stats.drawCalls = gl.info.render.calls;
      stats.triangles = gl.info.render.triangles;
    },
    async compile(scene, camera) {
      // Without this extension there is nothing to wait for, and three.js complains about being asked to.
      if (gl.extensions.has('KHR_parallel_shader_compile')) await gl.compileAsync(scene, camera); else gl.compile(scene, camera);
    },
    prime(root, fog, camera, ms) { return (primer ??= createPrimer(gl)).work(root, fog, camera, ms); },
    upload(textures) { for (const t of textures) gl.initTexture(t); },
    setSize(w, h, ratio) {
      gl.setPixelRatio(ratio);
      gl.setSize(w, h, false);
      gl.getDrawingBufferSize(px);
      finish?.setSize(px.x, px.y);
    },
    software: about !== null && PAINTERS.test(card), largest: gl.capabilities.maxTextureSize,
    setShadows(on) { gl.shadowMap.enabled = on; },
    setExposure(v) { gl.toneMappingExposure = v; },
    setFinish(on) { finished = on; },
    shapes(scene, camera, w, h) {
      const target = new THREE.WebGLRenderTarget(w, h), flat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, side: THREE.DoubleSide });
      const { background, overrideMaterial } = scene, shadows = gl.shadowMap.enabled, clear = gl.getClearColor(new THREE.Color()), clearAlpha = gl.getClearAlpha(), rgba = new Uint8Array(w * h * 4), out = new Uint8Array(w * h);
      scene.background = null; scene.overrideMaterial = flat; gl.shadowMap.enabled = false;
      gl.setClearColor(0, 0);
      gl.setRenderTarget(target);
      gl.clear();
      gl.render(scene, camera);
      gl.readRenderTargetPixels(target, 0, 0, w, h, rgba);
      gl.setRenderTarget(null);
      gl.setClearColor(clear, clearAlpha);
      scene.background = background; scene.overrideMaterial = overrideMaterial; gl.shadowMap.enabled = shadows;
      target.dispose(); flat.dispose();
      for (let i = 0; i < out.length; i++) out[i] = rgba[i * 4]! > 127 ? 1 : 0;
      return out;
    },
    stats,
    dispose() { finish?.dispose(); primer?.dispose(); gl.dispose(); },
  };
}

export interface Renderer {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly stats: RenderStats;
  readonly width: number;
  readonly height: number;
  /** Current pixel ratio after automatic scaling. */
  readonly pixelRatio: number;
  setQuality(q: RenderQuality): void;
  /** Show this scenery instead of the last one. The caller owns both. */
  setEnvironment(env: EnvironmentView | null): void;
  /** Compile a scenery that is not on screen yet, with the characters and lights it will be seen with, and send it to the card, `sliceMs` at a time. */
  prepare(env: EnvironmentView, extras: readonly THREE.Object3D[], sliceMs?: () => number): Promise<void>;
  /** The same for whatever is in the scene by now, for about so many ms: called behind a cover until it says true. */
  prime(ms: number): boolean;
  /** Whether anything is sent to the card before it is seen. Where there is no card it would only be painted twice. */
  readonly ahead: boolean;
  /** Shaders for everything are being built, and until then the last picture stays. */
  readonly building: boolean;
  /** Compile whatever is in the scene now and has not been drawn, such as effects waiting for their first use. */
  warm(): void;
  /** For tests and tools: how high the land and what is built on it reach into the sky, per column, as a share of the picture. */
  skyline(columns: number): number[];
  /** The graphics card has forgotten everything (driver reset, laptop switching cards). Nothing is drawn until it is back. */
  readonly lost: boolean;
  onLost: ((lost: boolean) => void) | null;
  /** No graphics card: a program paints the picture on the processor, a few pictures a second at best. */
  readonly software: boolean;
  readonly card: string;
  /** What the machine has been found to bear, and what was asked for. */
  readonly bears: { quality: RenderQuality; blades: number; shadows: boolean; finish: boolean; detail: 0 | 1 | 2 | 3; wantsShadows: boolean; light: boolean; wantsLight: boolean; lightCost: LightCost | null };
  /** For tests and tools: is rich light drawn, how many pieces of the far shadows have been, how deep is their shade, and how high does the sun stand, degrees. */
  readonly lightNow: { on: boolean; pieces: number; deep: number; sun: number };
  /** Hear how long the graphics card takes for a picture now and then. */
  onGpuTime(fn: ((ms: number) => void) | null): void;
  /** The environment has already moved its sun, sky and shadow frustum for this frame. */
  render(frameMs: number): void;
  dispose(): void;
}

export function createRenderer(canvas: HTMLCanvasElement, opts: RendererOptions): Renderer {
  let quality = opts.quality;
  const backend = createWebGLBackend(canvas, quality !== 'low');
  const byHand = richByHand();
  if (backend.software && !byHand) bePainted();
  // To the graphics card at once, not in the middle of the first step into the world.
  void loadSurfaces().then((ok) => { if (ok && !lost) backend.upload([surfaceUniforms.uSurfTint.value, surfaceUniforms.uSurfBump.value, surfaceUniforms.uCards.value]); });
  const scene = new THREE.Scene();
  // It never moves. Left on, it would tell everything below it in every picture that it has, and all of that would be worked out again.
  scene.matrixAutoUpdate = false;
  const fog = new THREE.Fog(0x1b1f2a, 30, 120);
  const background = new THREE.Color(0x1b1f2a);
  scene.background = background;
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(58, 1, VIEW_NEAR, VIEW_FAR);

  if (asked() === null) setLight(USUAL_LIGHT, false);
  const shade = createFarShade(pieceFor(window.innerHeight * Math.min(MAX_DPR, window.devicePixelRatio || 1), backend.largest));
  scene.add(shade.object);
  let env: EnvironmentView | null = null;
  let width = 1, height = 1;
  let ratio = 1;
  // What this card bore the last time it begins with this time: nobody wants to see the woods grow denser every evening.
  const memory = `frontier.fit:${backend.card}`, recall = (): { rich?: boolean } => { try { return JSON.parse(localStorage.getItem(memory) ?? '{}') as { rich?: boolean }; } catch { return {}; } };
  const fit = createAdaptive(backend.software, recall());
  let remembered = recall().rich === true;
  const remember = (): void => { if (fit.rich === remembered) return; remembered = fit.rich; try { localStorage.setItem(memory, JSON.stringify({ rich: remembered })); } catch { /* then not */ } };
  /** A country that has just been entered loads for so long, and what is built anew is built for so long. */
  const ARRIVING_MS = 14_000, BUILDING_MS = 4000;
  let told: ((ms: number) => void) | null = null;
  if (backend.clock) backend.clock.onTime = (ms) => { fit.gpu(ms); scales.weigh(ms, rich); told?.(ms); };

  const applySize = () => {
    width = Math.max(1, window.innerWidth);
    height = Math.max(1, window.innerHeight);
    ratio = quality === 'low' ? 0.5 : Math.max(0.5, Math.min(MAX_DPR, window.devicePixelRatio || 1) * fit.scale);
    backend.setSize(width, height, ratio);
    camera.aspect = width / height;
    // Keep the horizontal view on narrow windows: seeing flankers matters more than seeing sky.
    camera.fov = camera.aspect < 1.4 ? 66 : 58;
    camera.updateProjectionMatrix();
  };
  applySize();
  window.addEventListener('resize', applySize);

  // three.js uploads everything again after a restore; it only has to be allowed to happen.
  let lost = false;
  const onContextLost = (e: Event) => { e.preventDefault(); lost = true; self.onLost?.(true); };
  const onContextRestored = () => { lost = false; applySize(); self.onLost?.(false); };
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);

  const ahead = !backend.software || opts.prime === true;
  const shadowed = (): boolean => opts.settings.shadows && quality !== 'low' && (fit.shadows || quality === 'high');
  /** What the shaders on the card were built for, and whether new ones are being built. */
  let builtFor: boolean | null = null, building = false;
  const detail = (): 0 | 1 | 2 | 3 => (quality === 'low' ? 0 : quality === 'high' ? 3 : fit.slow ? 0 : fit.rich ? 3 : fit.finish ? 2 : 1);
  expected.level = detail();
  const thin = new WeakMap<THREE.DirectionalLight, number>(), grant = createGrant();
  let rich = false;
  const richly = (): boolean => (rich = grant(detail() === 3 && shadowed() && (!backend.software || byHand), opts.settings.light && opts.settings.shadows && quality !== 'low'));
  const mood = (e: EnvironmentView) => {
    const shadows = shadowed();
    backend.setShadows(shadows);
    e.sun.castShadow = shadows;
    backend.setFinish(opts.settings.effects && quality !== 'low' && (fit.finish || quality === 'high'));
    // Asked for by name it is all there; found out by itself, as much as the machine bears, and never more than two thirds without the finish.
    wantBlades(quality === 'auto' ? Math.min(fit.blades, fit.finish ? 1 : 0.67) : 1);
    expected.level = detail(); e.setDetail?.(expected.level);
  };

  const self: Renderer = {
    scene, camera, onLost: null, software: backend.software, card: backend.card,
    get bears() { return { quality, blades: quality === 'auto' ? Math.min(fit.blades, fit.finish ? 1 : 0.67) : 1, shadows: shadowed(), finish: opts.settings.effects && quality !== 'low' && (fit.finish || quality === 'high'), detail: detail(), wantsShadows: opts.settings.shadows, light: rich, wantsLight: opts.settings.light, lightCost: scales.answer }; },
    onGpuTime(fn) { told = fn; },
    get lightNow() { const s = env?.sun, d = s ? s.position.clone().sub(s.target.position).normalize() : null; return { on: rich, pieces: shade.drawn, deep: farUniforms.uFarOf.value.y, sun: d ? Math.round((Math.asin(d.y) * 180) / Math.PI) : 0 }; },
    get lost() { return lost; },
    stats: backend.stats,
    get width() { return width; },
    get height() { return height; },
    get pixelRatio() { return ratio; },
    setQuality(q) {
      quality = q;
      fit.reset(); expected.level = detail();
      applySize();
    },
    setEnvironment(next) {
      if (env === next) return;
      if (env) scene.remove(env.object);
      env = next; fit.excuse(ARRIVING_MS); shade.forget();
      if (next) scene.add(next.object);
    },
    async prepare(next, extras, sliceMs = () => 40) {
      // A stage of its own: the login scene goes on in front of it. Fog and shadows are part of a shader.
      const stage = new THREE.Scene();
      stage.fog = new THREE.Fog(0, 1, 2);
      stage.background = background;
      stage.add(next.object, ...extras);
      mood(next);
      await backend.compile(stage, camera);
      stage.clear();
      if (ahead) while (!lost && !backend.prime(next.object, stage.fog as THREE.Fog, camera, sliceMs())) await breathe();
    },
    ahead,
    prime(ms) { return !ahead || lost || backend.prime(scene, fog, camera, ms); },
    get building() { return building; },
    warm() { void backend.compile(scene, camera); },
    skyline(columns) {
      const rows = Math.round(columns / camera.aspect), hidden: THREE.Object3D[] = [];
      const hide = (o: THREE.Object3D) => { if (o.visible) { o.visible = false; hidden.push(o); } };
      // Only what stands there for good: no people, no weather, no smoke, no mountains on the horizon.
      for (const o of scene.children) if (o !== env?.object) hide(o);
      env?.object.traverse((o) => { if (PASSING.has(o.name)) hide(o); });
      const seen = backend.shapes(scene, camera, columns, rows);
      for (const o of hidden) o.visible = true;
      return Array.from({ length: columns }, (_, x) => { for (let y = rows - 1; y >= 0; y--) if (seen[y * columns + x]) return (y + 1) / rows; return 0; });
    },
    render(frameMs) {
      if (lost) return;
      // The last picture stays up meanwhile, and the game goes on behind it.
      if (building) return;
      if (quality === 'auto' && fit.frame(frameMs)) { applySize(); remember(); }
      if (env) {
        if (builtFor !== null && builtFor !== shadowed()) {
          // With or without shadows is another shader for everything there is: all of them at once, and not one by one in the middle of drawing.
          mood(env); builtFor = shadowed(); building = true;
          const done = (): void => { building = false; fit.excuse(BUILDING_MS); };
          // A card that lost its memory never says that it is ready.
          window.setTimeout(done, PATIENCE_MS); backend.compile(scene, camera).then(done, done);
          return;
        }
        builtFor = shadowed();
        mood(env);
        // Bodies throw a shadow as far as the field of shadows goes, corner to corner; where that ends, and how, is for the light to say.
        viewFocus.shade = env.sun.shadow.camera.right * SHADE_ROOM;
        const lit = env.open === true && richly();
        // With shadows as far as one sees they may be as deep as they are; without, a dark ring round the player would show where they end.
        if (!thin.has(env.sun)) thin.set(env.sun, env.sun.shadow.intensity);
        env.sun.shadow.intensity = lit ? DEEP_SHADE : thin.get(env.sun)!; folkUniforms.uOwnDeep.value = lit ? thin.get(env.sun)! / DEEP_SHADE : 1;
        shade.update(env.sun, lit, frameMs / 1000);
        background.copy(env.mood.sky);
        fog.color.copy(env.mood.fog);
        fog.near = env.mood.fogNear;
        fog.far = env.mood.fogFar;
        // Behind the login somebody has set the light by hand.
        if (light.id) setLight(light.id, env.open !== undefined && richly());
        backend.setExposure(beforePicture({ sun: env.sun, open: env.open === true, fog, exposure: env.mood.exposure, time: performance.now() / 1000 }));
        const far = env.mood.viewFar ?? VIEW_FAR, near = env.mood.viewNear ?? VIEW_NEAR;
        if (camera.far !== far || camera.near !== near) { camera.far = far; camera.near = near; camera.updateProjectionMatrix(); }
      }
      backend.render(scene, camera);
    },
    dispose() {
      window.removeEventListener('resize', applySize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      shade.dispose(); backend.dispose();
    },
  };
  return self;
}
