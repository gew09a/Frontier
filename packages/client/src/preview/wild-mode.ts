import * as THREE from 'three';
import { BIOME_GROWTH, CELL_M, GROWTH, PLACE_LOOKS, GROWTH_SETS, growCell, isGrowth, mulberry32, patches, type BiomeId, type GrowthLand, type ScatterProp, type SetId } from '@frontier/shared';
import { createFinish } from '../render/finish.ts';
import { createMeshBuilder } from '../render/materials/geo/index.ts';
import { createWorldMaterial, structureDepthMaterial, toonBatchMaterial, worldUniforms } from '../render/materials/index.ts';
import { SURFACES } from '../render/materials/surfaces.ts';
import { createLightRig } from '../render/env/lights.ts';
import { createSky } from '../render/env/sky.ts';
import { propGeometry, stamp, type Prop } from '../render/env/kit/prop.ts';
import { BIOME_COVER, HOME_FAR, dressCell, levelsOf, wildEntry, type Level, type WildKind } from '../render/env/kit/biomes/index.ts';
import { KIT, type KitId } from '../render/env/kit/structures.ts';
import { updateSeeThrough } from '../render/seeThrough.ts';
import type { EnvModeContext } from './env-mode.ts';
import { simulate, spawnUnit } from './simulate.ts';
import { coverMeshes } from './wild-cover.ts';
import { WILD_LOOKS, type WildLook } from './wild-looks.ts';

/**
 * What grows on the continent.
 *   ?mode=wild&b=jungle[&cam=game|wide|low][&yaw=deg][&x=][&z=][&d=][&h=][&pitch=][&hero=0][&cover=0][&set=dragon]
 *        one country, planted by the same code as the game: near, far and horizon models at their distances
 *   ?mode=wild&b=marsh&look=fen_village[&radius=17]   a place of PLACE_LOOKS in that country
 *   ?mode=wild&list=redwood:0,redwood:1[&level=0|1|2][&gap=20][&d=80][&h=14][&up=20][&b=meadow]
 *        models alone, a person for scale
 * One page draws any number of these, one after the other (see shoot.mjs).
 */
export const buildWild = (k: WildKind | KitId, v: number, l: Level): Prop => {
  const w = wildEntry(k as WildKind);
  if (w) return w.build(v % w.variants, l);
  return l === 2 && k in HOME_FAR ? HOME_FAR[k as keyof typeof HOME_FAR](v % 3) : KIT[k as KitId].build(v % KIT[k as KitId].variants, l ? 1 : 0);
};
const geometries = new Map<string, THREE.BufferGeometry>();
function geometry(k: WildKind | KitId, v: number, l: Level): THREE.BufferGeometry {
  const key = `${k}:${v}:${l}`;
  let g = geometries.get(key);
  if (!g) { g = propGeometry(buildWild(k, v, l)); geometries.set(key, g); }
  return g;
}

const wave = (x: number, z: number): number => (patches(x, z, 64, 71) * 0.62 + patches(x, z, 27, 72) * 0.28 + patches(x, z, 11, 73) * 0.1) * 2 - 1;
/** One country and nothing else, for ever. */
function wildLand(b: BiomeId, look: WildLook, flat = 0): GrowthLand {
  const height = (x: number, z: number): number => {
    let h = wave(x, z) * look.relief;
    if (flat) { const t = Math.max(0, Math.min(1, (Math.hypot(x, z) - flat) / flat)); h = (h + look.relief * 0.2) * t * t * (3 - 2 * t); }
    if (b === 'beach') h = -(x + 14) * 0.07 + wave(x, z) * 0.7;
    if (b === 'seacliff') { const t = Math.max(0, Math.min(1, (x - 26 + wave(z, x) * 9) / 13)); h = 9 + wave(x, z) * 3 - t * t * (3 - 2 * t) * 20; }
    if (b === 'oasis') h = Math.min(1.6 + wave(x, z) * 1.2, (Math.hypot((x - 9) * 0.8, z + 14) - 13) * 0.16);
    return h;
  };
  return {
    height, road: () => 40, biomes: (_x, _z, out) => { out.a = out.b = out.c = b; out.wa = 1; out.wb = out.wc = 0; return out; },
    water: (x, z) => { if (look.water === undefined) return null; const d = look.water - height(x, z); return d > 0 ? { kind: 'swamp', level: look.water, depth: d, flowX: 0, flowZ: 0 } : null; },
  };
}

const HALF = 420;
function groundMesh(land: GrowthLand, look: WildLook, key: string): THREE.Mesh {
  // Fine where one stands, coarse towards the horizon.
  const at: number[] = [];
  for (let v = 0, step = 1.6; v < HALF; v += step, step = v < 60 ? 1.6 : step * 1.13) at.push(v);
  const line = [...at.slice(1).reverse().map((v) => -v), ...at], n = line.length, pos = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), idx: number[] = [];
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) {
    const x = line[i]!, z = line[k]!, o = (k * n + i) * 3, dx = land.height(x + 1, z) - land.height(x - 1, z), dz = land.height(x, z + 1) - land.height(x, z - 1), l = Math.hypot(dx, 2, dz);
    pos[o] = x; pos[o + 1] = land.height(x, z); pos[o + 2] = z; nor[o] = -dx / l; nor[o + 1] = 2 / l; nor[o + 2] = -dz / l;
    if (i + 1 < n && k + 1 < n) { const a = k * n + i; idx.push(a, a + n, a + n + 1, a, a + n + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * n * 3).fill(1), 3)); g.setAttribute('aFx', new THREE.BufferAttribute(new Float32Array(n * n * 3), 3)); g.setIndex(idx);
  const c = (h: string): string => { const q = new THREE.Color(h); return `vec3( ${q.r.toFixed(4)}, ${q.g.toFixed(4)}, ${q.b.toFixed(4)} )`; }, s = (x: string): string => String(SURFACES.indexOf(x as never));
  const mat = createWorldMaterial({ key: `wildground-${key}`, patch: (sh) => {
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vW;\nvarying vec3 vN;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvW = position; vN = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec3 vW;\nvarying vec3 vN;\nfloat gHot = 0.0;\nvoid main() {').replace('#include <color_fragment>', /* glsl */`
      { vec2 p = vW.xz; float n = texture( uSurfTint, vec3( p / 29.0, float( SURF_EARTH ) ) ).a, wide = texture( uSurfTint, vec3( p.yx / 87.0 + 0.37, float( SURF_STONE ) ) ).a, dist = vViewPosition.z;
        Surf a = surfFlat( ${s(look.base[0])}, p, 1.25 ), b = surfFlat( ${s(look.over[0])}, p, 1.2 );
        float t = smoothstep( 0.62, 1.1, ( n * 0.6 + wide * 0.75 ) * 0.72 + ( ${look.share.toFixed(2)} - 0.5 ) * 0.9 + 0.36 );
        vec3 ca = mix( ${c(look.base[1])}, ${c(look.base[2])}, smoothstep( 0.25, 0.75, wide * 0.7 + n * 0.3 ) ), cb = mix( ${c(look.over[1])}, ${c(look.over[2])}, smoothstep( 0.25, 0.75, n ) );
        float k = surfEdge( a, b, t, 0.18 ); Surf q = surfOver( a, b, t, 0.18 ); vec3 col = mix( ca, cb, k );
        float steep = smoothstep( 0.80, 0.62, vN.y + ( n - 0.5 ) * 0.14 ); if ( steep > 0.0 ) { Surf r = surfRound( SURF_STONE, vW * vec3( 1.0, 1.4, 1.0 ), vN, 1.5 ); col = mix( col, mix( vec3( 0.16, 0.15, 0.135 ), col, 0.4 ), steep ); q = surfOver( q, r, steep, 0.2 ); }
        float near_ = 1.0 - smoothstep( 40.0, 120.0, dist );
        diffuseColor.rgb = col * mix( vec3( 1.0 ), q.tint * q.open, 0.4 + 0.6 * near_ ); sPos = vW; sSlope = q.slope * near_; sGloss = 0.2;
        ${look.hot ? `gHot = ( 1.0 - k ) * ( 1.0 - smoothstep( 0.05, 0.30, a.h ) ) * smoothstep( 0.42, 0.62, n * 0.5 + wide * 0.5 );` : ''} }`)
      .replace('#include <opaque_fragment>', 'outgoingLight = mix( outgoingLight, mix( vec3( 0.55, 0.05, 0.012 ), vec3( 1.0, 0.36, 0.05 ), gHot ), gHot );\n#include <opaque_fragment>');
  } });
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true;
  return m;
}
function waterMesh(look: WildLook): THREE.Mesh {
  const g = new THREE.PlaneGeometry(HALF * 2, HALF * 2).rotateX(-Math.PI / 2), n = g.getAttribute('position').count;
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('aFx', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const c = new THREE.Color(look.wet), s = new THREE.Color(look.haze), mat = createWorldMaterial({ key: `wildwater-${look.wet}`, surfaced: false, patch: (sh) => {
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vW;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvW = position;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec3 vW;\nvoid main() {').replace('#include <color_fragment>', `{ vec3 e = normalize( vViewPosition ); float g = 1.0 - max( dot( e, normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz ) ), 0.0 ); float r = texture( uSurfTint, vec3( vW.xz * vec2( 0.05, 0.16 ), float( SURF_EARTH ) ) ).a; float k = smoothstep( 0.4, 1.0, g + ( r - 0.5 ) * 0.25 ); diffuseColor = vec4( mix( vec3( ${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)} ), vec3( ${s.r.toFixed(3)}, ${s.g.toFixed(3)}, ${s.b.toFixed(3)} ), k * 0.8 ), 0.72 + 0.26 * k ); }`);
  } });
  mat.transparent = true; mat.depthWrite = false;
  const m = new THREE.Mesh(g, mat); m.position.y = look.water!;
  return m;
}

const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

/** Where to stand, and which way to look (0 south, 90 east), where the middle is no good. */
const SPOT: Partial<Record<BiomeId, readonly [number, number, number]>> = { marsh: [-22, 10, 150], mangrove: [-16, -22, 215], beach: [-20, 0, 200], seacliff: [13, 0, 125], oasis: [22, 4, 235] };

export function wildScene({ q, scene, camera, renderer }: EnvModeContext): void {
  const rig = createLightRig(34), sky = createSky({ zenith: '#5b8db8', mid: '#a5bfc8', horizon: '#c3c8b6', smoke: '#8d98a4', furnace: '#000000', cover: 0.35 }), show = new THREE.Group(), finish = createFinish(renderer);
  sky.scale.setScalar(8);
  scene.add(rig.group, sky, show); finish.setSize(innerWidth, innerHeight);
  const look = (s: URLSearchParams): object => {
    const num = (k: string, d: number): number => Number(s.get(k) ?? d), b = (s.get('b') ?? (s.has('list') ? 'meadow' : 'broadleaf')) as BiomeId, l = WILD_LOOKS[b], tris: Record<string, number> = {}, u = (sky.material as THREE.ShaderMaterial).uniforms;
    for (const o of [...show.children]) { show.remove(o); if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh)) o.geometry.dispose(); }
    rig.sun.color.set(l.sun); rig.sun.intensity = l.sunI; rig.hemi.color.set(l.sky); rig.hemi.groundColor.set(l.soil); rig.hemi.intensity = l.hemiI;
    u.uHorizon!.value.set(l.haze); u.uZenith!.value.set(l.high); u.uMid!.value.set(l.haze).lerp(new THREE.Color(l.high), 0.4); u.uFoe!.value = 0; u.uGloom!.value = b === 'gloam' ? 0.7 : 0;
    scene.fog = new THREE.Fog(l.haze, l.near, l.far); const t = new THREE.Color(l.tint).convertLinearToSRGB(); worldUniforms.uPall.value.set(t.r, t.g, t.b, l.keep);
    worldUniforms.uTime.value = num('t', 12);

    if (s.has('list')) {
      const list = s.get('list')!.split(','), gap = num('gap', 14), level = num('level', 0) as Level, flat: GrowthLand = { ...wildLand(b, l), height: () => 0 };
      show.add(groundMesh(flat, l, `flat-${b}`));
      list.forEach((k, i) => {
        const [kind, v] = k.split(':') as [KitId, string], mb = createMeshBuilder(false);
        stamp(mb, buildWild(kind, Number(v ?? 0), level), { p: [(i - (list.length - 1) / 2) * gap, 0, 0], yaw: num('turn', 0.4) });
        const m = new THREE.Mesh(mb.build(false), toonBatchMaterial()); m.castShadow = m.receiveShadow = true; m.customDepthMaterial = structureDepthMaterial(); show.add(m); tris[k] = mb.triangles;
      });
      const man = spawnUnit('warrior'); simulate(man, 'warrior', 'idle', 0); man.object.position.set(num('hx', 0), 0, num('hz', 5)); show.add(man.object);
      camera.fov = num('fov', 40); camera.near = 0.1; camera.far = 1500; camera.position.set(0, num('h', 5), num('d', 40)); camera.lookAt(0, num('up', 4), 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      updateSeeThrough(camera, 0, 0, 0, 0); rig.follow(new THREE.Vector3());
      return { tris };
    }

    const cam = s.get('cam') ?? 'game', land = wildLand(b, l, s.has('look') ? num('radius', 17) : 0), x = num('x', SPOT[b]?.[0] ?? 0), z = num('z', SPOT[b]?.[1] ?? 0), wide = cam === 'wide', yaw = (num('yaw', wide ? 200 : SPOT[b]?.[2] ?? 180) * Math.PI) / 180, d = num('d', wide ? 62 : cam === 'low' ? 5 : 8), h = num('h', wide ? 34 : cam === 'low' ? 1.8 : 4.6), pitch = (num('pitch', wide ? -27 : cam === 'low' ? 5 : -11) * Math.PI) / 180, dx = Math.sin(yaw), dz = Math.cos(yaw), y = Math.max(land.height(x, z), l.water ?? -99);
    camera.fov = num('fov', wide ? 46 : 58); camera.near = 0.1; camera.far = 1500;
    const cx = x - dx * d, cz = z - dz * d;
    camera.position.set(cx, Math.max(y + h, land.height(cx, cz) + 0.6), cz); camera.lookAt(cx + dx * Math.cos(pitch), camera.position.y + Math.sin(pitch), cz + dz * Math.cos(pitch)); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    show.add(groundMesh(land, l, b)); if (l.water !== undefined) show.add(waterMesh(l));

    const spots: { key: string; k: WildKind | KitId; v: number; lv: Level; x: number; y: number; z: number; yaw: number; s: number }[] = [], count: Record<string, number> = {}, R = 5;
    const put = (p: { kind: WildKind; x: number; z: number; yaw: number; s: number; seed: number }, reach: number): void => {
      const far = Math.hypot(p.x - cx, p.z - cz);
      if (far > reach || Math.hypot(p.x - x, p.z - z) < 2.4) return;
      const at = levelsOf(p.kind, p.s), lv: Level = far < at[0] + (wide ? 60 : 0) ? 0 : far < at[1] ? 1 : 2, v = p.seed % (wildEntry(p.kind)?.variants ?? KIT[p.kind as KitId].variants);
      spots.push({ key: `${p.kind}:${v}:${lv}`, k: p.kind, v, lv, x: p.x, y: land.height(p.x, p.z) - (isGrowth(p.kind) ? 0.05 : 0.02), z: p.z, yaw: p.yaw, s: p.s });
      count[p.kind] = (count[p.kind] ?? 0) + 1;
    };
    const set = s.get('set') as SetId | null, r = mulberry32(num('seed', 5)), parts: ScatterProp[] = set ? GROWTH_SETS[set].lay(r).map(([kind, px, pz, a, k]) => ({ kind, x: px, z: pz, yaw: a, s: k, seed: Math.floor(r() * 1e9), r: (isGrowth(kind) ? GROWTH[kind].r : 1) * k, h: 1 })) : [];
    for (const p of parts) put(p, 999);
    // A place: its middle is the middle of the world, its front looks towards +z.
    const place = s.get('look'), room = num('radius', 17);
    for (const [i, [kind, px, pz, a = 0, k = 1]] of (place ? PLACE_LOOKS[place] ?? [] : []).entries()) { const v = i % KIT[kind].variants; spots.push({ key: `${kind}:${v}:0`, k: kind, v, lv: 0, x: px, y: land.height(px, pz) - 0.02, z: pz, yaw: a, s: k }); count[kind] = (count[kind] ?? 0) + 1; }
    for (let i = -R; i < R; i++) for (let k = -R; k < R; k++) {
      const cell = growCell(land, i, k, set ? (px, pz) => Math.hypot(px, pz) > GROWTH_SETS[set].r + 2 : place ? (px, pz) => Math.hypot(px, pz) > room : undefined);
      for (const p of cell) put(p, CELL_M * (R - 0.4));
      if (Math.max(Math.abs(i + 0.5), Math.abs(k + 0.5)) < 2) for (const p of dressCell(land, i, k, cell)) if (!place || Math.hypot(p.x, p.z) > room * 0.75) put(p, 75);
    }
    const groups = new Map<string, typeof spots>();
    for (const p of spots) { const q = groups.get(p.key); if (q) q.push(p); else groups.set(p.key, [p]); }
    for (const list of groups.values()) {
      const f = list[0]!, m = new THREE.InstancedMesh(geometry(f.k, f.v, f.lv), toonBatchMaterial(), list.length);
      list.forEach((p, i) => m.setMatrixAt(i, M.compose(P.set(p.x, p.y, p.z), Q.setFromAxisAngle(UP, p.yaw), S.setScalar(p.s))));
      m.castShadow = m.receiveShadow = true; m.customDepthMaterial = structureDepthMaterial(); m.computeBoundingSphere(); show.add(m);
      const key = `${f.k}:${f.lv}`; tris[key] = (tris[key] ?? 0) + (m.geometry.index!.count / 3) * list.length;
    }
    if (s.get('cover') !== '0') {
      const fx = wide ? x : cx + dx * 20, fz = wide ? z : cz + dz * 20, blocked = spots.filter((p) => isGrowth(p.k) && p.lv === 0);
      for (const m of coverMeshes(BIOME_COVER[b], fx, fz, land.height, (px, pz, id) => (land.water(px, pz)?.depth ?? 0) < (id === 'reeds' ? 0.55 : id === 'seagrass' ? 0.4 : 0.02) && !blocked.some((o) => Math.hypot(o.x - px, o.z - pz) < GROWTH[o.k as keyof typeof GROWTH].r * o.s * 0.9), l.base[2])) show.add(m);
    }
    const hero = s.get('hero') ?? 'warrior';
    if (hero !== '0') { const man = spawnUnit(hero); simulate(man, hero, 'idle', 0.3); man.object.position.set(x, y, z); man.object.rotation.y = yaw; show.add(man.object); }
    updateSeeThrough(camera, x, y, z, hero !== '0' && !wide ? 1 : 0);
    sky.position.copy(camera.position); rig.follow(new THREE.Vector3(x + dx * 8, y, z + dz * 8));
    return { n: Object.entries(count).map(([k, v]) => `${k} ${v}`).join(', '), tris: Object.fromEntries(Object.entries(tris).sort((p, w) => w[1] - p[1]).slice(0, 8).map(([k, v]) => [k, Math.round(v)])), per: BIOME_GROWTH[b].per };
  };
  const again = (query: string): object => { const extra = look(new URLSearchParams(query)); renderer.info.reset(); finish.render(scene, camera); return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, ...extra }; };
  Object.assign(window, { __extra: look(q), __again: again });
}
