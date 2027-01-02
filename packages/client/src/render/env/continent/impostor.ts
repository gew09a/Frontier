import * as THREE from 'three';
import { mulberry32, type BiomeId, type RegionId, type ScatterKind } from '@frontier/shared';
import type { Steps } from '../../../steps.ts';
import { createMeshBuilder } from '../../materials/geo/index.ts';
import { surfaceUniforms } from '../../materials/index.ts';
import { PAINTED } from '../../materials/look.ts';
import { SURFACE_GLSL } from '../../materials/surfaces.ts';
import { LAND, LAND_PARS, LAND_PORTRAIT, LAND_SIDES, landPages, sendLand } from '../../materials/landPage.ts';
import { sight } from '../sight.ts';
import { createFoundry, type Foundry } from './foundry.ts';
import { HOME_FAR, wildEntry } from '../kit/biomes/index.ts';
import { stamp, type Prop } from '../kit/prop.ts';
import { KIT } from '../kit/structures.ts';
import { LOOKS, treesOf } from './planting.ts';

/**
 * Portraits of trees. A tree a few hundred metres off is one flat card that always faces the eye and
 * shows a picture of the very model one would find there, taken from the side, from above and from
 * high above. Further out one card is a whole grove. The pictures are painted on the card the first
 * time somebody sees that kind, and painted over when nobody has for a long time.
 */
const TILE = 128, ACROSS = 20, SHEET = TILE * ACROSS;
/** From how high each picture is taken, radians. */
export const PITCHES = [0.06, 0.66, 1.30] as const;
const VIEWS = PITCHES.length;
/**
 * Blank paper round every picture, as a share of its half, and how small a copy may be read: between
 * them nothing of the picture next door is ever seen. (It was: as a dash hanging over every tree.)
 */
const RIM = 0.14;
export const SMALLEST = 3;
/** Portraits that fit on the sheet. */
export const PORTRAITS = Math.floor((ACROSS * ACROSS) / VIEWS);

export interface Portrait { /** Which one it is on the sheet, -1 while there is none. */ slot: number; /** Half the side of the card in metres at scale 1, and the height of its middle. */ half: number; mid: number; used: number; key: string; /** Since when it is painted, by the clock in sight.ts; Infinity while it is not. */ since: number }

export interface Portraits {
  /** The picture of a tree or rock, or of a grove as it stands in some country. Ordered when there is none yet; read `slot` when you use it. */
  tree(kind: ScatterKind, variant: number): Portrait;
  grove(biome: BiomeId, of?: RegionId): Portrait;
  /** Make models for missing ones. True while there is more to make on this side. */
  work(until: number, waiting?: boolean): boolean;
  /** Paint what is ready. Needs the renderer, so it is called from inside a picture. */
  paint(gl: THREE.WebGLRenderer, /** Somebody has been looking at this country for a while: they come up instead of being there. */ late?: boolean): void;
  /** A new look around: whoever shows a portrait says so again. */
  tick(): void;
  /** Says that somebody still shows it. */
  touch(p: Portrait): void;
  readonly uniforms: { uSheet: { value: THREE.Texture }; uSheetN: { value: THREE.Texture }; uFrames: { value: THREE.DataTexture } };
  /** Told whenever a portrait has got its place. */
  onReady: (() => void) | null;
  readonly made: number;
  /** Models are ready, but nobody has painted them yet. */
  readonly waiting: boolean;
  /** Some still have no model to be painted from. */
  readonly making: boolean;
  dispose(): void;
}

const VERT = /* glsl */`
in vec3 aFx, aTex; in vec4 aTexN;
#ifdef TINTED
in vec3 aTint;
#endif
out vec3 vN, vC, vTex, vP; out vec4 vTexN;
void main() {
  vN = normalize( mat3( viewMatrix ) * normal ); vC = color; vTex = aTex; vTexN = aTexN; vP = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`;
const FRAG = /* glsl */`
in vec3 vN, vC, vTex, vP; in vec4 vTexN;
layout( location = 0 ) out vec4 oColour;
layout( location = 1 ) out vec4 oNormal;
vec3 vViewPosition = vec3( 0.0 );
${PAINTED ? 'uniform vec4 uPaint;' : ''}
${SURFACE_GLSL}${LAND_PARS}
void main() {
  ${LAND_SIDES}
  vec3 c = vC;
  ${LAND_PORTRAIT}if ( vTexN.w > 0.5 && dot( vTexN.xyz, vTexN.xyz ) > 100.0 ) {
    if ( vTexN.w > CARDS_FROM ) { vec3 k = cardAt( vTex ); if ( k.y < 0.0 ) discard; c *= k.x; if ( vTexN.w > CARDS_FROM + 1.0 ) { vec3 b = vTexN.xyz / 127.0; c = mix( c, b * b * ( 0.35 + 0.5 * k.x ), k.z ); } }
    else { Surf f = surfRound( int( vTexN.w - 0.5 ), vTex, vTexN.xyz, 1.0 ); c *= f.tint * f.open; }
  }
  // Square roots, or everything dark would be one of ten steps.
  oColour = vec4( sqrt( clamp( c, 0.0, 1.0 ) ), 1.0 );
  oNormal = vec4( normalize( vN ) * 0.5 + 0.5, 1.0 );
}`;

/** Metres from the middle of a grove to its edge. */
export const GROVE_R = 13;

const distant = (k: ScatterKind, v: number): Prop => { const e = wildEntry(k); return e ? e.build(v % e.variants, 2) : HOME_FAR[k as keyof typeof HOME_FAR](v); };

/** `foundry`: where the shapes are cast that are painted. */
export function createPortraits(cardsFrom: number, foundry: Foundry = createFoundry(null)): Portraits {
  const sheet = new THREE.WebGLRenderTarget(SHEET, SHEET, { count: 2, depthBuffer: true, generateMipmaps: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  for (const t of sheet.textures) { t.minFilter = THREE.LinearMipmapLinearFilter; t.colorSpace = THREE.NoColorSpace; }
  const frames = new Float32Array(PORTRAITS * 4), framesT = new THREE.DataTexture(frames, PORTRAITS, 1, THREE.RGBAFormat, THREE.FloatType);
  framesT.needsUpdate = true;
  const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, vertexColors: true, defines: { CARDS_FROM: cardsFrom.toFixed(1) }, uniforms: { ...surfaceUniforms, ...(LAND ? landPages : {}) }, side: LAND ? THREE.DoubleSide : THREE.FrontSide });
  const stage = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400), mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat);
  mesh.frustumCulled = false; stage.add(mesh); stage.matrixWorldAutoUpdate = true;
  const known = new Map<string, Portrait>(), bySlot: (Portrait | null)[] = new Array<Portrait | null>(PORTRAITS).fill(null), queue: { p: Portrait; make: () => Steps<THREE.BufferGeometry> }[] = [], ready: { p: Portrait; g: THREE.BufferGeometry }[] = [];
  let job: { p: Portrait; steps: Steps<THREE.BufferGeometry> } | null = null, clock = 0, made = 0;
  const viewport = new THREE.Vector4(), scissor = new THREE.Vector4(), clear = new THREE.Color();

  /** Shapes that the foundry still has. */
  let casting = 0;
  const order = (key: string, make: (p: Portrait) => void): Portrait => {
    let p = known.get(key);
    if (!p) { p = { slot: -1, half: 1, mid: 0, used: clock, key, since: Infinity }; known.set(key, p); make(p); }
    p.used = clock;
    return p;
  };
  /** Eight trees or so, as they would stand there. */
  function* several(b: BiomeId, of?: RegionId): Steps<THREE.BufferGeometry> {
    const r = mulberry32(911), mb = createMeshBuilder(false), kinds = treesOf(b, of), sum = kinds.reduce((a, k) => a + k[1], 0), n = 9;
    for (let i = 0; i < n; i++) {
      let q = r() * sum, k = kinds[0]!;
      for (const c of kinds) { if (q < c[1]) { k = c; break; } q -= c[1]; }
      const a = i * 2.39996 + r() * 0.6, d = GROVE_R * Math.sqrt((i + 0.3) / n) * 0.86;
      // Old ones and young ones, or a row of groves would have the outline of a hedge.
      stamp(mb, distant(k[0], Math.floor(r() * 3)), { p: [Math.sin(a) * d, -0.4, Math.cos(a) * d], yaw: r() * 6.283, scale: k[2] * (0.60 + 0.58 * r() ** 0.8) });
      yield 0;
    }
    return mb.build(false);
  }

  /** A free place, or that of a portrait nobody shows any more. -1 when all of them are needed: then that kind is not seen from afar. */
  const place = (): number => {
    for (let i = 0; i < PORTRAITS; i++) if (!bySlot[i]) return i;
    let old = 0;
    for (let i = 1; i < PORTRAITS; i++) if (bySlot[i]!.used < bySlot[old]!.used) old = i;
    const p = bySlot[old]!;
    if (p.used >= clock) return -1;
    p.slot = -1; p.since = Infinity; known.delete(p.key); bySlot[old] = null;
    return old;
  };

  const self: Portraits = {
    uniforms: { uSheet: { value: sheet.textures[0]! }, uSheetN: { value: sheet.textures[1]! }, uFrames: { value: framesT } }, onReady: null,
    get made() { return made; }, get waiting() { return ready.length > 0 && !job && !queue.length && !casting; }, get making() { return job !== null || queue.length > 0 || casting > 0; },
    /* Below nought: somebody else's look (kit/grown), painted from the shape between near and far. */ tree: (kind, variant) => { const v = variant < 0 ? variant : variant % Math.min(LOOKS, KIT[kind].variants); return order(`${kind}:${v}`, (p) => { casting++; foundry.cast(kind, v, variant < 0 ? 2 : 1, (g) => { casting--; ready.push({ p, g }); }); }); },
    grove: (biome, of) => order(`grove-${biome}${of ? `-${of}` : ''}`, (p) => { queue.push({ p, make: () => several(biome, of) }); }),
    tick() { clock++; },
    touch(p) { p.used = clock; },
    work(until, waiting = false) {
      if (casting && foundry.work(until, waiting)) return true;
      for (;;) {
        if (!job) { const q = queue.shift(); if (!q) return false; job = { p: q.p, steps: q.make() }; }
        const s = job.steps.next();
        if (s.done) { ready.push({ p: job.p, g: s.value }); job = null; }
        if (performance.now() > until) return true;
      }
    },
    paint(gl, late = false) {
      if (LAND) sendLand(gl);
      if (!ready.length) return;
      const target = gl.getRenderTarget(), auto = gl.shadowMap.autoUpdate, autoClear = gl.autoClear, alpha = gl.getClearAlpha();
      gl.getClearColor(clear); gl.getViewport(viewport); gl.getScissor(scissor);
      gl.shadowMap.autoUpdate = false; gl.autoClear = true; gl.setClearColor(0, 0);
      // A few at a time: on the first evening in a new country there are a dozen.
      const some = ready.splice(0, late ? 6 : 30);
      for (const { p, g } of some) {
        g.computeBoundingBox();
        const b = g.boundingBox!, wide = Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z), tall = b.max.y;
        p.mid = tall / 2; p.half = Math.hypot(wide * 0.82, tall / 2) * 1.02; p.half = Math.max(tall / 2, wide, p.half * 0.92) * (1 + RIM);
        const slot = place();
        if (slot < 0) { known.delete(p.key); g.dispose(); continue; }
        bySlot[slot] = p; made++;
        mesh.geometry = g;
        cam.left = cam.bottom = -p.half; cam.right = cam.top = p.half; cam.updateProjectionMatrix();
        for (let v = 0; v < VIEWS; v++) {
          const t = slot * VIEWS + v, a = PITCHES[v]!, x = (t % ACROSS) * TILE, y = Math.floor(t / ACROSS) * TILE;
          cam.position.set(0, p.mid + Math.sin(a) * 200, Math.cos(a) * 200); cam.up.set(0, 1, 0); cam.lookAt(0, p.mid, 0); cam.updateMatrixWorld();
          sheet.viewport.set(x, y, TILE, TILE); sheet.scissor.set(x, y, TILE, TILE); sheet.scissorTest = true;
          gl.setRenderTarget(sheet);
          gl.render(stage, cam);
        }
        frames.set([p.half, p.mid, slot * VIEWS, p.since = sight.now], slot * 4);
        p.slot = slot; p.used = clock;
        g.dispose();
      }
      // One more pass over nothing, for the smaller copies of the whole sheet.
      mesh.geometry = EMPTY; mesh.visible = false; gl.autoClear = false;
      for (const tx of sheet.textures) tx.generateMipmaps = true;
      gl.setRenderTarget(sheet); gl.render(stage, cam);
      for (const tx of sheet.textures) tx.generateMipmaps = false;
      mesh.visible = true;
      framesT.needsUpdate = true;
      gl.setRenderTarget(target);
      gl.setClearColor(clear, alpha); gl.shadowMap.autoUpdate = auto; gl.autoClear = autoClear;
      if (!target) { gl.setViewport(viewport); gl.setScissor(scissor); }
      self.onReady?.();
    },
    dispose() { sheet.dispose(); framesT.dispose(); mat.dispose(); for (const r of ready) r.g.dispose(); queue.length = ready.length = 0; job = null; known.clear(); },
  };
  return self;
}
const EMPTY = new THREE.BufferGeometry();
EMPTY.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));

/** Where on the sheet picture `t` lies, for shaders. */
export const TILE_GLSL = /* glsl */`
const float TILES = ${ACROSS.toFixed(1)};
vec2 tileAt( float t, vec2 uv ) { return ( vec2( mod( t, TILES ), floor( t / TILES + 0.001 ) ) + uv ) / TILES; }
`;
/** Pixels along the sheet. */
export const SHEET_PX = SHEET;
