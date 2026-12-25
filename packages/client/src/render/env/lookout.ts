import * as THREE from 'three';
import { mulberry32 } from '@frontier/shared';
import type { EnvironmentView } from '../../contracts.ts';
import { createWorldMaterial, tone as hex, toonStructureMaterial, viewFocus, worldUniforms } from '../materials/index.ts';
import { createMeshBuilder, type MeshBuilder } from '../materials/geo/index.ts';
import { lightUniforms } from './continent/light.ts';
import { createContinentSky } from './continent/sky.ts';
import { HOME_FAR } from './kit/biomes/index.ts';
import { propGeometry, stamp } from './kit/index.ts';
import type { Prop } from './kit/prop.ts';
import { KIT, type KitId } from './kit/structures.ts';
import { blossoms, clover, fern, rank, shrub, sward } from './kit/sward.ts';
import { fbm, noise2, smoothstep } from './noise.ts';
import { styledWind } from './styled.ts';
import { buildTerrain } from './terrain.ts';

/**
 * What one sees before one is in the world: a knoll above a valley, late in the afternoon, and far down there the town one will be
 * walking to. Whoever is being chosen stands in the middle of it, at 0, 0. Small enough to be there before the form is, and nobody ever
 * walks in it: there is no collision, only height().
 */
/** From where the light comes, low and golden: on the faces, and on the walls that look this way. */
const SUN = new THREE.Vector3(0.60, 0.50, 0.62).normalize();
/** The way down to the town: x, z. */
const WAY: readonly (readonly [number, number])[] = [[3.4, 14], [1.6, 4], [-1.4, -3.5], [-4.6, -12], [-3, -28], [-20, -56], [-48, -92], [-84, -124], [-112, -150]];
const TOWN = { x: -110, z: -148 }, CASTLE = { x: -130, z: -236 }, MILL = { x: 6, z: -128 };
const wayFrom = (x: number, z: number): number => { let best = 1e9; for (let i = 0; i + 1 < WAY.length; i++) { const [ax, az] = WAY[i]!, [bx, bz] = WAY[i + 1]!, dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return best; };

export function lookoutHeight(x: number, z: number): number {
  const r = Math.hypot(x, z) || 1, down = smoothstep(-0.15, 0.6, (-0.42 * x - 0.91 * z) / r), roll = fbm(x * 0.012 + 3, z * 0.012 - 7) - 0.5;
  // Off the knoll it goes down to the valley at once, so that one looks into it, and from there up again, softly, further than one can see.
  const valley = -21 * (1 - Math.exp(-Math.max(0, r - 3.2) / 26)) * down, back = (1 - down) * smoothstep(10, 90, r) * 7;
  const far = smoothstep(270, 760, r), hills = far * (24 + 190 * fbm(x * 0.0046 + 20, z * 0.0046 + 4) * smoothstep(0, 0.8, far + 0.15)) * (0.65 + 0.35 * down) + 13 * smoothstep(60, 12, Math.hypot(x - MILL.x, z - MILL.z));
  const mound = 27 * Math.exp(-((Math.hypot(x - CASTLE.x, z - CASTLE.z) / 42) ** 2)), square = Math.exp(-((Math.hypot(x - TOWN.x, z - TOWN.z) / 44) ** 2));
  const tufty = (fbm(x * 0.21, z * 0.21) - 0.5) * 0.5 * smoothstep(2, 9, r);
  return valley + back + hills + mound + roll * 15 * smoothstep(30, 110, r) * (1 - 0.85 * square) + tufty;
}

function tone(x: number, z: number, _y: number, slope: number, out: THREE.Color): number {
  const n = fbm(x * 0.07 + 9, z * 0.07), wide = noise2(x * 0.017 - 4, z * 0.017), r = Math.hypot(x, z);
  out.copy(hex('#55703a')).lerp(hex('#8f9a4c'), smoothstep(0.3, 0.72, n * 0.7 + wide * 0.35)).lerp(hex('#a9a458'), 0.45 * smoothstep(0.55, 0.8, wide));
  // Woods on the far hills are only their colour; higher up there is heath, and above it bare rock.
  out.lerp(hex(noise2(x * 0.03, z * 0.03) > 0.5 ? '#3f5c38' : '#566c3a'), smoothstep(210, 380, r) * 0.85).lerp(hex('#8b8478'), smoothstep(0.16, 0.42, slope) * 0.5);
  return 0;
}

/** The turf of the knoll, the trodden way, and round the town fields like a patched blanket. */
const GROUND = /* glsl */`
#include <color_fragment>
{
  vec2 wp = vWorld.xz; float far = vViewPosition.z, close = 1.0 - smoothstep( 40.0, 120.0, far );
  float n = texture( uSurfTint, vec3( wp / 29.0, float( SURF_EARTH ) ) ).a, wide = texture( uSurfTint, vec3( wp.yx / 97.0 + 0.37, float( SURF_STONE ) ) ).a;
  Surf s = surfFlat( SURF_TURF, wp, 1.0 ), soil = surfFlat( SURF_EARTH, wp, 1.2 );
  vec3 col = diffuseColor.rgb * ( 0.80 + 0.40 * wide );
  float best = 1e6; for ( int i = 0; i < ${WAY.length - 1}; i ++ ) { vec2 ba = uWay[ i + 1 ] - uWay[ i ], pa = wp - uWay[ i ], q = pa - ba * clamp( dot( pa, ba ) / dot( ba, ba ), 0.0, 1.0 ); best = min( best, dot( q, q ) ); }
  float way = 1.0 - smoothstep( 0.75, 1.9 + far * 0.004, sqrt( best ) + ( n - 0.5 ) * 1.5 );
  // Strips of corn, stubble and turned earth, each with its own edge.
  float farmed = smoothstep( 96.0, 74.0, distance( wp * vec2( 1.0, 0.86 ), uTown * vec2( 1.0, 0.86 ) ) + ( wide - 0.5 ) * 30.0 ) * smoothstep( 24.0, 32.0, distance( wp, uTown ) );
  if ( farmed > 0.0 ) {
    vec2 f = mat2( 0.88, 0.47, -0.47, 0.88 ) * wp / vec2( 19.0, 12.0 ); f.x += 0.37 * floor( f.y ); vec2 c = floor( f ), e = fract( f ); float dice = fract( sin( dot( c, vec2( 41.3, 289.1 ) ) ) * 43758.5453 );
    vec3 crop = dice < 0.34 ? vec3( 0.52, 0.38, 0.12 ) : dice < 0.58 ? vec3( 0.235, 0.285, 0.090 ) : dice < 0.80 ? vec3( 0.40, 0.33, 0.135 ) : vec3( 0.215, 0.150, 0.092 );
    float edge = min( min( e.x, 1.0 - e.x ) * 19.0, min( e.y, 1.0 - e.y ) * 12.0 ), row = 0.90 + 0.10 * sin( e.y * 75.0 );
    crop = mix( vec3( 0.090, 0.125, 0.045 ), crop * row * ( 0.86 + 0.28 * n ), smoothstep( 0.5, 1.5, edge ) );
    col = mix( col, crop, farmed * step( 0.12, dice ) );
  }
  vec3 dirt = mix( vec3( 0.250, 0.182, 0.114 ), vec3( 0.440, 0.338, 0.220 ), clamp( n * 0.9 + wide * 0.4 - 0.15, 0.0, 1.0 ) );
  float t = surfEdge( s, soil, way, 0.34 ); col = mix( col, dirt, t ); s = surfOver( s, soil, way, 0.34 );
  diffuseColor.rgb = col * mix( vec3( 1.0 ), s.tint * s.open, 0.25 + 0.65 * close );
  sPos = vWorld; sSlope = s.slope * close; sGloss = 0.1;
}
`;
function groundMaterial(): THREE.MeshToonMaterial {
  return createWorldMaterial({
    key: 'lookout',
    patch: (s) => {
      Object.assign(s.uniforms, { uWay: { value: WAY.map(([x, z]) => new THREE.Vector2(x, z)) }, uTown: { value: new THREE.Vector2(TOWN.x, TOWN.z) } });
      s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vWorld;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvWorld = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 vWorld;\nuniform vec2 uWay[ ${WAY.length} ];\nuniform vec2 uTown;\nvoid main() {`).replace('#include <color_fragment>', GROUND);
    },
  });
}
/** Blades and leaves, lit from above on both sides, as everywhere in the world (continent/cover.ts). */
function leafMaterial(): THREE.MeshToonMaterial {
  const m = createWorldMaterial({ key: 'lookout-leaves', leafy: true, patch: (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;'); } });
  m.side = THREE.DoubleSide; return m;
}

type H = typeof lookoutHeight;
const put = (mb: MeshBuilder, id: KitId, v: number, detail: 0 | 1, x: number, z: number, yaw: number, scale = 1, sink = 0): void => stamp(mb, KIT[id].build(v % KIT[id].variants, detail), { p: [x, lookoutHeight(x, z) - sink, z], yaw, scale });

/** What stands on the knoll. */
function near(mb: MeshBuilder): void {
  put(mb, 'oak', 0, 0, -10.6, -4.4, 0.7, 1, 0.14); put(mb, 'birch', 1, 0, 7.6, -7.6, 2, 0.95, 0.12); put(mb, 'birch', 0, 0, 9.6, -5.6, 4, 0.8, 0.12);
  put(mb, 'boulder', 0, 0, 2.9, -2.7, 0.8, 0.72, 0.12); put(mb, 'boulder', 2, 0, 3.8, -2.0, 2.1, 0.42, 0.06); put(mb, 'boulder', 1, 0, -5.6, -3.6, 0.3, 0.55, 0.1);
  for (const [x, z, yaw] of [[-7.6, -7.2, -1.2], [-9.0, -10.3, -1.1]] as const) put(mb, 'fence', 1, 0, x, z, yaw);
  put(mb, 'signpost', 0, 0, 2.5, -4.9, 0.35);
  for (const [x, z, s, v] of [[-8.8, -2.6, 0.9, 0], [-12.4, -3.2, 1.2, 1], [6.2, -6.2, 1.0, 2], [8.6, -4.0, 0.8, 4], [4.9, -3.4, 0.5, 0], [-13.4, -7, 1.2, 2], [10.6, -7, 1.2, 1]] as const) put(mb, 'bush', v, 0, x, z, v * 1.3, s, 0.1);
}

/** The valley: a town round its square, a castle over it, a mill, and trees wherever nobody ploughs. `plain`: the trees as they are on a horizon, a tenth of the triangles. */
function valley(mb: MeshBuilder, plain: boolean): void {
  const rnd = mulberry32(311), taken: [number, number, number][] = [];
  const free = (x: number, z: number, r: number): boolean => taken.every(([a, b, q]) => Math.hypot(a - x, b - z) > q + r) && wayFrom(x, z) > r * 0.55 + 1.2;
  const house = (id: KitId, a: number, d: number, r: number, yaw = Math.atan2(-Math.cos(a), -Math.sin(a))): void => { const x = TOWN.x + Math.cos(a) * d, z = TOWN.z + Math.sin(a) * d; if (!free(x, z, r)) return; taken.push([x, z, r]); put(mb, id, taken.length, 1, x, z, yaw, 1, 0.3); };
  house('chapel', 0.4, 9, 5); house('guildhall', 3.6, 11, 5.5); house('inn', 1.9, 12, 6);
  const HOUSES: readonly KitId[] = ['gable_house', 'townhouse', 'cottage', 'high_house', 'gable_house', 'longhouse', 'cottage'];
  for (let ring = 0, i = 0; ring < 4; ring++) for (let k = 0, n = 9 + ring * 5; k < n; k++, i++) house(HOUSES[i % HOUSES.length]!, (k / n) * Math.PI * 2 + ring * 0.4 + (rnd() - 0.5) * 0.18, 14 + ring * 8.2 + rnd() * 2.4, 3.7);
  put(mb, 'windmill', 0, 1, MILL.x, MILL.z, 0.3, 1.7, 0.4); put(mb, 'cottage', 1, 1, MILL.x + 13, MILL.z + 4, 0.4, 1, 0.3); put(mb, 'barn', 0, 1, -62, -112, 1.1, 1, 0.3); put(mb, 'haystack', 0, 1, -54, -106, 0); put(mb, 'haystack', 1, 1, -50.5, -109, 1);
  // The castle turns its good side this way.
  const { x, z } = CASTLE, wall = (dx: number, dz: number, yaw: number): void => put(mb, 'castle_wall', 0, 1, x + dx, z + dz, yaw, 1.5, 1.2);
  put(mb, 'keep', 0, 1, x, z - 4, 0.45, 1.7, 0.6); for (const [dx, dz] of [[-17, 12], [17, 12], [-17, -15], [17, -15]] as const) put(mb, 'castle_tower', 0, 1, x + dx, z + dz, 0, 1.5, 1.2);
  for (const dx of [-9.5, 9.5]) wall(dx, 12.5, 0); put(mb, 'castle_gate', 0, 1, x, z + 13, 0, 1.3, 1.2); for (const s of [-1, 1]) for (const dz of [-8, 0, 7]) wall(s * 17.5, dz, Math.PI / 2);
  const TREES: readonly KitId[] = ['oak', 'beech', 'birch', 'tree', 'fir', 'pine', 'beech'];
  for (let i = 0, tries = 0; i < 460 && tries < 12000; tries++) {
    const a = -2.75 + rnd() * 1.75, r = 30 + 440 * rnd() ** 0.62, tx = Math.cos(a) * r, tz = Math.sin(a) * r, d = Math.hypot(tx - TOWN.x, tz - TOWN.z), wood = noise2(tx * 0.022 + 50, tz * 0.022);
    // In copses, along the edges, and none before the town or it could not be seen.
    if (d < 47 || (d < 88 && rnd() > 0.08) || Math.hypot(tx - CASTLE.x, tz - CASTLE.z) < 34 || Math.hypot(tx - MILL.x, tz - MILL.z) < 24 || wood < 0.52 - (r > 230 ? 0.22 : 0) || wayFrom(tx, tz) < 6 || (r < 120 && Math.abs(Math.atan2(tx, -tz) + 0.52) < 0.34)) continue;
    const cold = r > 170 && noise2(tx * 0.01, tz * 0.01 + 8) > 0.5, kind = cold ? (i % 2 ? 'fir' : 'pine') : TREES[i % 5]!, yaw = rnd() * 6.28, size = (0.8 + rnd() * 0.45) * (r > 260 ? 1.35 : 1), far = plain && r > 55 ? (HOME_FAR as Partial<Record<KitId, (v: number) => Prop>>)[kind] : undefined;
    // Every third of them is not missed.
    if (far && i % 3 === 2) { i++; continue; }
    if (far) stamp(mb, far(i), { p: [tx, lookoutHeight(tx, tz) - 0.3, tz], yaw, scale: size }); else put(mb, kind, i, 1, tx, tz, yaw, size, 0.3);
    i++;
  }
}

/** A few thousand tufts, thick at one's feet and thinner down the slope. */
function sown(prop: Prop, mat: THREE.Material, count: number, reach: number, size: readonly [number, number], seed: number, dark: string, light: string, high = 1, where: (x: number, z: number, r: number) => number = () => 1): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(propGeometry(prop), mat, count), rnd = mulberry32(seed), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(), soil = new THREE.Color();
  let n = 0;
  for (let tries = 0; n < count && tries < count * 40; tries++) {
    // Only where the camera ever looks.
    const a = -3.5 + rnd() * 4.05, r = reach * rnd() ** 0.62, x = 1.6 + Math.cos(a) * r, z = 4.6 + Math.sin(a) * r;
    if (wayFrom(x, z) + (noise2(x * 0.6, z * 0.6) - 0.5) * 1.3 < 1.5 + rnd() * 0.5 || rnd() > where(x, z, r)) continue;
    const k = size[0] + (size[1] - size[0]) * rnd() ** 1.5; m.compose(p.set(x, lookoutHeight(x, z), z), q.setFromAxisAngle(up, rnd() * 6.283), s.set(k, k * high * (1 - 0.42 * smoothstep(6.5, 9.5, r)), k)); mesh.setMatrixAt(n, m);
    tone(x, z, 0, 0, soil); c.copy(hex(dark)).lerp(hex(light), rnd() * 0.75 + 0.25 * noise2(x * 0.2, z * 0.2)).lerp(soil.multiplyScalar(1.2), 0.38); mesh.setColorAt(n++, c);
  }
  mesh.count = n; mesh.receiveShadow = true; mesh.computeBoundingSphere(); return mesh;
}

export function createLookout(): EnvironmentView & { readonly height: H } {
  const object = new THREE.Group(); object.name = 'env:lookout';
  const owned: { dispose(): void }[] = [], own = <T extends { dispose(): void }>(o: T): T => { owned.push(o); return o; }, still = (o: THREE.Object3D): void => { o.matrixAutoUpdate = false; o.updateMatrix(); object.add(o); };
  const earth = own(groundMaterial()), ground = (cell: number, grow: number, maxCell: number): THREE.Mesh => { const m = new THREE.Mesh(own(buildTerrain({ bounds: { minX: -16, maxX: 16, minZ: -20, maxZ: 12 }, height: lookoutHeight, tone, bare: () => 0, cell, grow, extent: 900, maxCell })), earth); m.receiveShadow = true; still(m); return m; };
  const land = ground(0.9, 1.09, 17), a = createMeshBuilder(false), b = createMeshBuilder(false); near(a); valley(b, false);
  /** Nobody ever stands behind what lies down there: it need not open up for him, and that is asked at every corner and pixel. */
  const distant = own(createWorldMaterial({ key: 'valley', grounded: true, fogBase: 0.3 }));
  const knoll = new THREE.Mesh(own(a.build(false)), toonStructureMaterial()), below = new THREE.Mesh(own(b.build(false)), distant); knoll.castShadow = knoll.receiveShadow = true; still(knoll); still(below);
  const grown: [THREE.InstancedMesh, number][] = [], leaves = own(leafMaterial()), patches = (x: number, z: number, m: number, from: number): number => smoothstep(from, from + 0.12, noise2(x * m + 31, z * m - 12));
  for (const mesh of [
    sown(sward(3, 7, 0.32, 0.015, 0.25, 0.5, 3), leaves, 10500, 19, [0.75, 1.4], 1, '#527332', '#a3ad54', 1.3), sown(sward(11, 7, 0.41, 0.026, 0.38, 0.55, 5), leaves, 6500, 70, [0.95, 1.9], 2, '#4a682e', '#94a24c', 1.3, (_x, _z, r) => smoothstep(9, 17, r)),
    sown(rank(9, 0.66), leaves, 620, 34, [0.7, 1.4], 3, '#66783a', '#bdb262', 1.25, (x, z) => patches(x, z, 0.12, 0.48)), sown(clover(31), leaves, 500, 14, [0.8, 1.5], 4, '#3f6330', '#6f8c42'), sown(fern(8, 7, 0.82), leaves, 70, 17, [0.7, 1.3], 5, '#3c5c26', '#879a40', 1, (x, z) => (Math.hypot(x + 10.6, z + 4.4) < 5.5 || Math.hypot(x - 8, z + 7) < 4 ? 1 : 0)),
    sown(shrub(3), leaves, 26, 22, [0.6, 1.2], 6, '#4c6630', '#7c8f42', 1, (x, z) => patches(x, z, 0.2, 0.62)),
    ...(['#c83a28', '#ece2c8', '#5b64c0'] as const).map((petal, i) => sown(blossoms(23 + i, 12, 1.7, 1.3, petal), leaves, 260, 20, [0.95, 1.5], 10 + i, '#ffffff', '#ffffff', 1.35, (x, z) => patches(x + i * 40, z, 0.2, 0.44))),
  ]) { own(mesh); owned.push(mesh.geometry); still(mesh); grown.push([mesh, mesh.count]); }

  /** For machines that paint without a card; made when the first of them asks. */
  let plain: THREE.Mesh[] | null = null;
  const sky = createContinentSky(true), u = sky.u, colour = (k: string, v: string): void => { (u[k]!.value as THREE.Color).set(v); };
  colour('uHorizon', '#ecd3aa'); colour('uMid', '#b4ccd2'); colour('uHigh', '#5a8fc0'); colour('uCloud', '#fff1da'); colour('uUnder', '#a99fae'); u.uCover!.value = 0.54; u.uGlow!.value = 0.10; (u.uSun!.value as THREE.Vector3).copy(SUN); (u.uMoon!.value as THREE.Vector3).set(0, -1, 0);
  object.add(sky.mesh);
  const sun = new THREE.DirectionalLight('#ffd9a0', 4.3), hemi = new THREE.HemisphereLight('#bccfe8', '#94864f', 2.35), cam = sun.shadow.camera;
  sun.position.copy(SUN).multiplyScalar(60).add(new THREE.Vector3(-2, 0, -5)); sun.target.position.set(-2, 0, -5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); cam.left = cam.bottom = -19; cam.right = cam.top = 19; cam.near = 5; cam.far = 120; cam.updateProjectionMatrix();
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 1.8; sun.shadow.intensity = 0.82;
  object.add(sun, sun.target, hemi);

  return {
    object, sun, height: lookoutHeight,
    mood: { sky: new THREE.Color('#b4ccd2'), fog: new THREE.Color('#ecd3aa'), fogNear: 60, fogFar: 780, exposure: 1, viewFar: 1600 },
    update(_dt, timeSec) {
      worldUniforms.uTime.value = timeSec; viewFocus.on = true; viewFocus.x = viewFocus.z = 0;
      worldUniforms.uWind.value.z = 0.7 + 0.4 * Math.sin(timeSec * 0.31) + 0.2 * Math.sin(timeSec * 0.83); styledWind();
      // The same few numbers that the lands set for themselves in every frame: whoever has been out there and comes back finds evening here, not the night he left.
      worldUniforms.uDark.value = 0; worldUniforms.uFogLift.value = 0; worldUniforms.uFogNorth.value.w = 0; worldUniforms.uHaze.value.set(0, 0, 0, 0); worldUniforms.uHazeSun.value.set(0, 0, 0, 0); worldUniforms.uShade.value.set(0, 0, 0, 0); worldUniforms.uPall.value.set(0.97, 0.96, 0.95, 0.84);
      lightUniforms.uNight.value = 0; lightUniforms.uSunCol.value.copy(sun.color).multiplyScalar(1.1);
    },
    // The tufts stand in no order, so fewer of them are thinner everywhere.
    setDetail(level) {
      if (level === 0 && !plain) { const m = createMeshBuilder(false); valley(m, true); const far = new THREE.Mesh(own(m.build(false)), distant); still(far); plain = [ground(2, 1.2, 30), far]; }
      for (const m of [land, below]) m.visible = level > 0; for (const m of plain ?? []) m.visible = level === 0;
      for (const [i, [mesh, all]] of grown.entries()) mesh.count = Math.round(all * (level === 0 ? (i === 1 ? 0.08 : 0.15) : [0, 0.6, 1, 1][level]!));
    },
    dispose() { viewFocus.on = false; worldUniforms.uPall.value.set(0.86, 0.88, 0.92, 0.66); object.removeFromParent(); for (const o of owned) o.dispose(); sky.dispose(); sun.shadow.map?.dispose(); sun.dispose(); hemi.dispose(); },
  };
}
