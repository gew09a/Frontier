import * as THREE from 'three';
import type { ClientSettings, EnvironmentView } from '../contracts.ts';
import { applyRendererGrade } from './materials/index.ts';

const MAX_DPR = 2;
/** Resolution steps back and forth; below 0.55 the picture falls apart, so CPU-bound machines keep it. */
const MIN_SCALE = 0.55;
const SCALE_STEP = 0.85;
const SLOW_FPS = 50;
const FAST_FPS = 58;

export interface RenderStats { drawCalls: number; triangles: number }

export type RenderQuality = 'auto' | 'low' | 'high';
export interface RendererOptions { quality: RenderQuality; settings: ClientSettings }

/** Everything that is specific to one graphics API lives behind this, so WebGPU can be a second factory. */
export interface GraphicsBackend {
  readonly canvas: HTMLCanvasElement;
  render(scene: THREE.Scene, camera: THREE.Camera): void;
  setSize(width: number, height: number, pixelRatio: number): void;
  setShadows(on: boolean): void;
  setExposure(v: number): void;
  readonly stats: RenderStats;
  dispose(): void;
}

function createWebGLBackend(canvas: HTMLCanvasElement, antialias: boolean): GraphicsBackend {
  const gl = new THREE.WebGLRenderer({ canvas, antialias, powerPreference: 'high-performance', stencil: false });
  applyRendererGrade(gl);
  gl.info.autoReset = true;
  const stats: RenderStats = { drawCalls: 0, triangles: 0 };
  return {
    canvas,
    render(scene, camera) {
      gl.render(scene, camera);
      stats.drawCalls = gl.info.render.calls;
      stats.triangles = gl.info.render.triangles;
    },
    setSize(w, h, ratio) {
      gl.setPixelRatio(ratio);
      gl.setSize(w, h, false);
    },
    setShadows(on) { gl.shadowMap.enabled = on; },
    setExposure(v) { gl.toneMappingExposure = v; },
    stats,
    dispose() { gl.dispose(); },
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
  /** The environment has already moved its sun, sky and shadow frustum for this frame. */
  render(frameMs: number): void;
  dispose(): void;
}

export function createRenderer(canvas: HTMLCanvasElement, opts: RendererOptions): Renderer {
  let quality = opts.quality;
  const backend = createWebGLBackend(canvas, quality !== 'low');
  const scene = new THREE.Scene();
  const fog = new THREE.Fog(0x1b1f2a, 30, 120);
  const background = new THREE.Color(0x1b1f2a);
  scene.background = background;
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 900);

  let env: EnvironmentView | null = null;
  let width = 1, height = 1;
  let scale = 1;
  let ratio = 1;
  let slowMs = 0, fastMs = 0, avgMs = 16;
  /** After lowering resolution did not help, stop trying: the CPU is the limit, not the pixels. */
  let scalingHelps = true;
  let avgBeforeDrop = 0;

  const applySize = () => {
    width = Math.max(1, window.innerWidth);
    height = Math.max(1, window.innerHeight);
    ratio = quality === 'low' ? 0.5 : Math.max(0.5, Math.min(MAX_DPR, window.devicePixelRatio || 1) * scale);
    backend.setSize(width, height, ratio);
    camera.aspect = width / height;
    // Keep the horizontal view on narrow windows: seeing flankers matters more than seeing sky.
    camera.fov = camera.aspect < 1.4 ? 66 : 58;
    camera.updateProjectionMatrix();
  };
  applySize();
  window.addEventListener('resize', applySize);

  const adaptResolution = (frameMs: number) => {
    // A single hitch (loading, tab switch) says nothing about fill rate.
    if (quality !== 'auto' || frameMs > 250) return;
    avgMs += (frameMs - avgMs) * 0.05;
    const fps = 1000 / avgMs;
    slowMs = fps < SLOW_FPS ? slowMs + frameMs : 0;
    fastMs = fps > FAST_FPS ? fastMs + frameMs : 0;
    if (slowMs > 1500 && scalingHelps && scale > MIN_SCALE) {
      if (avgBeforeDrop > 0 && avgMs > avgBeforeDrop * 0.95 && scale < 0.8) {
        scalingHelps = false;
        scale = 1;
      } else {
        avgBeforeDrop = avgMs;
        scale = Math.max(MIN_SCALE, scale * SCALE_STEP);
      }
      slowMs = 0;
      applySize();
    } else if (fastMs > 8000 && scale < 1) {
      scale = Math.min(1, scale / SCALE_STEP);
      fastMs = 0;
      avgBeforeDrop = 0;
      applySize();
    }
  };

  return {
    scene, camera,
    stats: backend.stats,
    get width() { return width; },
    get height() { return height; },
    get pixelRatio() { return ratio; },
    setQuality(q) {
      quality = q;
      scale = 1;
      applySize();
    },
    setEnvironment(next) {
      if (env === next) return;
      if (env) scene.remove(env.object);
      env = next;
      if (next) scene.add(next.object);
    },
    render(frameMs) {
      adaptResolution(frameMs);
      if (env) {
        const shadows = opts.settings.shadows && quality !== 'low';
        backend.setShadows(shadows);
        env.sun.castShadow = shadows;
        background.copy(env.mood.sky);
        fog.color.copy(env.mood.fog);
        fog.near = env.mood.fogNear;
        fog.far = env.mood.fogFar;
        backend.setExposure(env.mood.exposure);
      }
      backend.render(scene, camera);
    },
    dispose() {
      window.removeEventListener('resize', applySize);
      backend.dispose();
    },
  };
}
