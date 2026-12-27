import * as THREE from 'three';
import { DUNGEONS, hazardPose, trapPhase, type GameEvent, type HazardDef, type HazardPose, type TelegraphShape, type TrapDef } from '@frontier/shared';
import type { GameContext } from '../../contracts.ts';
import { clamp01 } from './core/ease.ts';
import { RAMP_ID } from './core/ramps.ts';
import type { Stage } from './core/stage.ts';
import { shapeParams, shapePatch, telegraphProgress } from './telegraphShape.ts';

/**
 * What moves across a room in a dungeon: a wave of the drowned, the ring a bell sends out, pages on a
 * wind, barrels. Place and size come from the same function of time the server judges by, so what is
 * drawn is what hurts. On the ground lies its true outline in the colours of a warning; the body above
 * it is only there to be believed.
 */
export interface Hazards { add(ev: Extract<GameEvent, { e: 'haz' }>): void; stop(id: number): void; update(dt: number, time: number): void; clear(): void; dispose(): void }

const EMBER = RAMP_ID.ember, SEE_M = 60;
type Ev = Extract<GameEvent, { e: 'haz' }>;
interface Track { ev: Ev; def: HazardDef; slot: number; body: Body; settled: 'no' | 'lane' | 'foot'; x: number; z: number; yaw: number }
interface Body { readonly object: THREE.Object3D; /** `k` 0..1 how much of it is there. */ pose(p: HazardPose, y: number, k: number, time: number, moved: number): void }

const GLOW_VERT = /* glsl */`
varying vec2 vUv; varying vec3 vN; varying vec3 vEye;
uniform float uTime, uWave;
void main() {
  vUv = uv; vec3 p = position;
  p.y *= 1.0 + uWave * 0.14 * sin( uTime * 5.0 + position.x * 3.1 ); p.z += uWave * 0.12 * sin( uTime * 4.2 + position.x * 2.3 + position.y * 2.0 );
  vec4 w = modelMatrix * vec4( p, 1.0 ); vN = normalize( mat3( modelMatrix ) * normal ); vEye = normalize( cameraPosition - w.xyz );
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const GLOW_FRAG = /* glsl */`
varying vec2 vUv; varying vec3 vN; varying vec3 vEye;
uniform float uTime, uK, uStreak; uniform vec3 uHue, uEdge;
void main() {
  float rim = 1.0 - abs( dot( normalize( vN ), normalize( vEye ) ) );
  float run = 0.5 + 0.5 * sin( vUv.x * uStreak + sin( vUv.y * 7.0 - uTime * 3.0 ) * 1.4 + uTime * 2.0 ), top = smoothstep( 0.62, 1.0, vUv.y + 0.12 * run );
  float a = ( 0.30 + 0.35 * run + 0.35 * rim ) * smoothstep( 0.0, 0.08, vUv.y ) * ( 1.0 - 0.55 * smoothstep( 0.85, 1.0, vUv.y ) );
  gl_FragColor = vec4( mix( uHue, uEdge, max( top, rim * 0.6 ) ), clamp( a * uK, 0.0, 0.92 ) );
}`;

export function createHazards(ctx: GameContext, stage: Stage): Hazards {
  const group = new THREE.Group(), tracks: Track[] = [], jets = new Map<string, { slot: number; mesh: THREE.Mesh }>(), geos: THREE.BufferGeometry[] = [], mats: THREE.Material[] = [], uTime = { value: 0 }, pose: HazardPose = { x: 0, z: 0, yaw: 0, r: 0 };
  group.name = 'hazards';
  ctx.scene.add(group);
  const keep = <T extends THREE.BufferGeometry>(g: T): T => { geos.push(g); return g; };
  const glow = (hue: string, edge: string, wave: number, streak: number): THREE.ShaderMaterial => { const m = new THREE.ShaderMaterial({ vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime, uK: { value: 1 }, uWave: { value: wave }, uStreak: { value: streak }, uHue: { value: new THREE.Color(hue).convertLinearToSRGB() }, uEdge: { value: new THREE.Color(edge).convertLinearToSRGB() } } }); mats.push(m); return m; };
  const solid = (c: string): THREE.MeshToonMaterial => { const m = new THREE.MeshToonMaterial({ color: c }); mats.push(m); return m; };
  const setK = (m: THREE.Material, k: number): void => { (m as THREE.ShaderMaterial).uniforms.uK!.value = k; };

  /** A wall of river with people walking in it. */
  let wave: THREE.BufferGeometry | null = null, walker: THREE.BufferGeometry | null = null;
  const tide = (w: number): Body => {
    wave ??= keep(waveShape()); walker ??= keep(walkerShape());
    const o = new THREE.Group(), water = glow('#1f5a5e', '#d6fff4', 1, 34), folk = glow('#0c2426', '#7fd8cc', 0.4, 6), sheet = new THREE.Mesh(wave, water);
    sheet.scale.set(w / 2, 1, 1); o.add(sheet);
    const n = Math.max(2, Math.round(w / 1.25)), people = Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(walker!, folk); m.position.set((i - (n - 1) / 2) * (w / n), 0, 0.1 - (i % 2) * 0.3); o.add(m); return m; });
    return { object: o, pose(p, y, k, time) { o.position.set(p.x, y - (1 - k) * 0.9, p.z); o.rotation.y = p.yaw; setK(water, 0.35 + 0.65 * k); setK(folk, k * 1.3); people.forEach((m, i) => { m.position.y = 0.08 * Math.sin(time * 5 + i * 1.7); m.rotation.z = 0.09 * Math.sin(time * 2.5 + i * 2.1); }); } };
  };
  const ringBody = (hue = '#1d7f78', edge = '#dcfff8'): Body => {
    const wall = keep(new THREE.CylinderGeometry(1, 1, 1, 64, 1, true).translate(0, 0.5, 0)), m = glow(hue, edge, 0, 180), mesh = new THREE.Mesh(wall, m);
    return { object: mesh, pose(p, y, k) { mesh.position.set(p.x, y + 0.02, p.z); mesh.scale.set(p.r, 0.62 * Math.max(0.15, k), p.r); setK(m, 0.4 + 0.9 * k); } };
  };
  const pagesBody = (len: number, thick: number): Body => {
    const sheet = keep(new THREE.PlaneGeometry(0.3, 0.4)), n = Math.round(len * 3.2), mat = new THREE.MeshBasicMaterial({ color: '#e9dcb8', side: THREE.DoubleSide }), mesh = new THREE.InstancedMesh(sheet, mat, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    mats.push(mat); mesh.frustumCulled = false;
    const o = new THREE.Group(), band = glow('#4a3a7a', '#d9c8ff', 1, 40), wind = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1, 24, 4).rotateY(-Math.PI / 2).translate(0, 0.5, 0.5)), band);
    wind.scale.set(1, 1.5, len); o.add(mesh, wind);
    return { object: o, pose(p, y, k, time) {
      o.position.set(p.x, y, p.z); o.rotation.y = p.yaw;
      setK(band, 0.25 + 0.5 * k);
      for (let i = 0; i < n; i++) { const a = i * 2.399 + time * (2.6 + (i % 5) * 0.3), along = ((i / n) * len + time * 1.8) % len; v.set(Math.cos(a) * thick * 0.42, 0.35 + ((i * 7) % 10) * 0.13 + 0.12 * Math.sin(a), along); m.compose(v, q.setFromEuler(e.set(a, a * 0.7, i)), s.setScalar(k)); mesh.setMatrixAt(i, m); }
      mesh.instanceMatrix.needsUpdate = true;
    } };
  };
  const barrelBody = (r: number): Body => {
    const pts = [0, 0.18, 0.5, 0.82, 1].map((t) => new THREE.Vector2(r * (0.8 + 0.2 * Math.sin(t * Math.PI)), (t - 0.5) * r * 2.1)), staves = keep(new THREE.LatheGeometry(pts, 14)), caps = keep(new THREE.CylinderGeometry(r * 0.79, r * 0.79, r * 2.0, 14)), hoop = keep(new THREE.TorusGeometry(r * 0.97, r * 0.05, 5, 18).rotateX(Math.PI / 2)), wood = solid('#7a5534'), iron = solid('#4a4644');
    const o = new THREE.Group(), roll = new THREE.Group(), lie = new THREE.Group();
    lie.rotation.z = Math.PI / 2;
    for (const [g, c, y] of [[staves, wood, 0], [caps, wood, 0], [hoop, iron, r * 0.5], [hoop, iron, -r * 0.5]] as const) { const x = new THREE.Mesh(g, c); x.position.y = y; x.castShadow = true; lie.add(x); }
    roll.add(lie); o.add(roll);
    return { object: o, pose(p, y, k, time, moved) { o.position.set(p.x, y + r * 0.96 + (moved > 0 ? 0.05 * Math.abs(Math.sin(moved * 1.7)) : 0), p.z); o.rotation.y = p.yaw; roll.rotation.x = moved / r + (moved > 0 ? 0 : 0.05 * Math.sin(time * 26) * k); } };
  };
  /** A jet out of a pipe: a rope of resin that sags, and spatters where it comes down. */
  const spoutBody = (len: number, thick: number): Body => {
    const line = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.0, 0.2), new THREE.Vector3(0, 1.02, len * 0.35), new THREE.Vector3(0, 0.7, len * 0.7), new THREE.Vector3(0, 0.08, len)]), rope = glow('#c9761a', '#ffe0a0', 0.5, 60), film = glow('#a85c10', '#ffc868', 0.3, 30);
    const o = new THREE.Group(), jet = new THREE.Mesh(keep(new THREE.TubeGeometry(line, 24, thick * 0.26, 9)), rope), floor = new THREE.Mesh(keep(new THREE.PlaneGeometry(thick * 0.9, len).rotateX(-Math.PI / 2).translate(0, 0.05, len / 2)), film);
    jet.frustumCulled = false; floor.frustumCulled = false; o.add(jet, floor);
    return { object: o, pose(p, y, k, time) { o.position.set(p.x, y, p.z); o.rotation.y = p.yaw; jet.scale.set(1 + 0.08 * Math.sin(time * 23), 1, k < 0.95 ? 0.12 + 0.1 * k : 1); setK(rope, k < 0.95 ? 0.7 : 1.5); setK(film, k < 0.95 ? 0.15 : 0.8); } };
  };
  /** Light one can touch: a sheet of it that stands on the floor, brightest at its foot. */
  const beamBody = (len: number, thick: number): Body => {
    const o = new THREE.Group(), core = glow('#c98a2a', '#fff2c4', 0.1, 8), foot = glow('#a8641a', '#ffd88a', 0, 4), sheet = new THREE.Mesh(keep(new THREE.PlaneGeometry(1, 1, 16, 2).rotateY(-Math.PI / 2).translate(0, 0.5, 0.5)), core), strip = new THREE.Mesh(keep(new THREE.PlaneGeometry(thick * 0.9, len).rotateX(-Math.PI / 2).translate(0, 0.05, len / 2)), foot);
    sheet.scale.set(1, 1.7, len); sheet.frustumCulled = false; strip.frustumCulled = false; o.add(sheet, strip);
    return { object: o, pose(p, y, k, time) { o.position.set(p.x, y, p.z); o.rotation.y = p.yaw; const t = 0.92 + 0.08 * Math.sin(time * 17); setK(core, (k < 0.95 ? 0.25 : 0.95) * t); setK(foot, (k < 0.95 ? 0.2 : 1.1) * t); } };
  };
  /** Something thick, or the wind: the wave of the river without anybody in it. */
  const rollBody = (w: number, high: number, hue: string, edge: string, wave: number): Body => {
    const o = new THREE.Mesh(keep(waveShape()), glow(hue, edge, wave, 26));
    o.scale.set(w / 2, high, 1); o.frustumCulled = false;
    return { object: o, pose(p, y, k) { o.position.set(p.x, y - (1 - k) * 0.7 * high, p.z); o.rotation.y = p.yaw; setK(o.material as THREE.Material, 0.3 + 0.8 * k); } };
  };
  /** A tub on rails, heaped, and nobody at the brake: its wheels go round as far as it has come. */
  const tubBody = (w: number, d: number): Body => {
    const o = new THREE.Group(), box = new THREE.Group(), wood = solid('#7c5c3a'), iron = solid('#4a494a'), rock = solid('#4d5661'), W = w * 0.62, wheels: THREE.Mesh[] = [];
    const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, into: THREE.Object3D = box): THREE.Mesh => { const mesh = new THREE.Mesh(keep(g), m); mesh.position.set(x, y, z); mesh.castShadow = true; into.add(mesh); return mesh; };
    add(new THREE.CylinderGeometry(W * 0.62, W * 0.46, 0.82, 4, 1).rotateY(Math.PI / 4).scale(1, 1, (d / w) * 1.25), wood, 0, 0.92, 0); add(new THREE.BoxGeometry(W * 0.98, 0.09, d * 0.92), iron, 0, 1.3, 0); add(new THREE.BoxGeometry(W * 0.7, 0.12, d * 0.8), iron, 0, 0.46, 0);
    for (let i = 0; i < 7; i++) add(new THREE.DodecahedronGeometry(0.24 + (i % 3) * 0.07), rock, (((i * 5) % 7) / 7 - 0.43) * W * 0.8, 1.42 + (i % 2) * 0.12, (((i * 3) % 7) / 7 - 0.43) * d * 0.75).rotation.set(i, i * 2, 0);
    for (const x of [-0.5, 0.5]) for (const z of [-0.3, 0.3]) wheels.push(add(new THREE.CylinderGeometry(0.21, 0.21, 0.1, 9).rotateZ(Math.PI / 2), iron, x, 0.21, z * d, o));
    o.add(box);
    return { object: o, pose(p, y, k, time, moved) { o.position.set(p.x, y, p.z); o.rotation.y = p.yaw; for (const m of wheels) m.rotation.x = moved / 0.21; box.position.y = moved > 0 ? 0.03 * Math.abs(Math.sin(moved * 3.1)) : 0.02 * Math.sin(time * 30) * k; box.rotation.z = moved > 0 ? 0.03 * Math.sin(moved * 1.3) : 0; } };
  };
  /** Before it comes, threads of dust; then all of it at once. */
  const roofBody = (r: number): Body => {
    const o = new THREE.Group(), n = 26, rocks = new THREE.InstancedMesh(keep(new THREE.DodecahedronGeometry(0.62)), solid('#59636e'), n), dust = glow('#8b8478', '#d9d2c4', 0.2, 14), thread = keep(new THREE.CylinderGeometry(0.05, 0.16, 7.5, 6, 1, true).translate(0, 3.75, 0)), cloud = glow('#6f695e', '#cfc7b7', 0.3, 30), low = new THREE.Mesh(keep(new THREE.CylinderGeometry(r, r * 0.92, 1.5, 28, 1, true).translate(0, 0.75, 0)), cloud);
    const threads = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(thread, dust), a = i * 2.4, d = r * Math.sqrt((i + 0.5) / 9) * 0.9; m.position.set(Math.sin(a) * d, 0, Math.cos(a) * d); o.add(m); return m; }), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    let fell = -1;
    rocks.castShadow = true; rocks.frustumCulled = false; rocks.visible = false; o.add(rocks, low);
    return { object: o, pose(p, y, k, time) {
      o.position.set(p.x, y, p.z);
      const down = k > 0.86 || fell >= 0;
      if (down && fell < 0) fell = time;
      const t = fell < 0 ? 0 : time - fell;
      setK(dust, down ? 0 : 0.5 + 0.5 * k); threads.forEach((h, i) => { h.scale.x = h.scale.z = 0.7 + 0.5 * Math.sin(time * 9 + i * 2); });
      low.visible = down; low.scale.set(0.6 + 0.4 * Math.min(1, t * 4), Math.min(1.4, t * 5), 0.6 + 0.4 * Math.min(1, t * 4)); setK(cloud, down ? 0.9 * k : 0);
      rocks.visible = down;
      if (!down) return;
      for (let i = 0; i < n; i++) { const a = i * 2.399, d = r * Math.sqrt((i + 0.4) / n) * 0.94, from = (i % 5) * 0.035, h = Math.max(0.1 + (i % 3) * 0.12, 8 - 90 * Math.max(0, t - from) ** 2); v.set(Math.sin(a) * d, h, Math.cos(a) * d); m.compose(v, q.setFromEuler(e.set(i + t * 3, i * 2, 0)), s.setScalar((0.6 + ((i * 7) % 5) * 0.2) * Math.min(1, k * 1.2))); rocks.setMatrixAt(i, m); }
      rocks.instanceMatrix.needsUpdate = true;
    } };
  };
  /** Where the note is the air is clear, as if a glass stood over it. */
  const airBody = (r: number): Body => {
    const o = new THREE.Group(), glass = glow('#c9a93a', '#fff6c8', 0, 24), rim = glow('#d8b93f', '#fffbe0', 0, 60), dome = new THREE.Mesh(keep(new THREE.SphereGeometry(r, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1)), glass), ring = new THREE.Mesh(keep(new THREE.CylinderGeometry(r, r, 0.5, 48, 1, true).translate(0, 0.25, 0)), rim);
    o.add(dome, ring);
    return { object: o, pose(p, y, k, time) { o.position.set(p.x, y + 0.02, p.z); const beat = 0.85 + 0.15 * Math.sin(time * 7); setK(glass, 0.16 * k * beat); setK(rim, 1.15 * k * beat); } };
  };
  /** A wall of wind with the snow of the whole cliff in it. */
  const galeBody = (w: number, d: number): Body => {
    const o = new THREE.Group(), n = 150, white = new THREE.MeshBasicMaterial({ color: '#f3f8fc', transparent: true, opacity: 0.8, depthWrite: false }), flakes = new THREE.InstancedMesh(keep(new THREE.BoxGeometry(0.05, 0.05, 1.5)), white, n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
    mats.push(white); flakes.frustumCulled = false; o.add(flakes);
    const sheets = [[-0.42, 1.5], [0, 2.1], [0.42, 1.3]].map(([z, h], i) => { const mat = glow('#8fa3b4', '#ffffff', 1.1 + i * 0.2, 40), mesh = new THREE.Mesh(keep(waveShape()), mat); mesh.scale.set(w / 2, h!, 2.2); mesh.position.z = z! * d; mesh.frustumCulled = false; o.add(mesh); return mat; });
    return { object: o, pose(p, y, k, time) {
      o.position.set(p.x, y - (1 - Math.min(1, k * 1.15)) * 1.2, p.z); o.rotation.y = p.yaw;
      for (const mat of sheets) setK(mat, k > 0.86 ? 0.8 : 0.28 * k);
      white.opacity = k > 0.86 ? 0.85 : 0.4 * k;
      for (let i = 0; i < n; i++) { const along = (((i * 0.618) % 1) * d * 1.6 + time * 9) % (d * 1.6) - d * 0.8; v.set((((i * 0.381) % 1) - 0.5) * w, 0.15 + ((i * 7) % 23) * 0.14 + 0.2 * Math.sin(time * 5 + i), along); m.compose(v, q, s); flakes.setMatrixAt(i, m); }
      flakes.instanceMatrix.needsUpdate = true;
    } };
  };
  const lightBody = (r: number): Body => { const m = glow('#8a7a3a', '#fff3c8', 0, 20), mesh = new THREE.Mesh(keep(new THREE.CylinderGeometry(r * 0.8, r, 6, 20, 1, true).translate(0, 3, 0)), m); return { object: mesh, pose(p, y, k) { mesh.position.set(p.x, y, p.z); setK(m, k); } }; };

  const bodyOf = (d: HazardDef): Body => {
    const s = d.shape, wide = s.k === 'bar' ? s.w : s.k === 'disc' ? s.r * 2 : 3;
    switch (d.look) {
      case 'tide': return tide(wide);
      case 'toll': return ringBody();
      case 'pages': return s.k === 'arm' ? pagesBody(s.len, s.thick) : lightBody(wide / 2);
      case 'barrel': return barrelBody(wide / 2);
      case 'light': return lightBody(wide / 2);
      case 'beam': return s.k === 'arm' ? beamBody(s.len, s.thick) : lightBody(wide / 2);
      case 'spout': return s.k === 'arm' ? spoutBody(s.len, s.thick) : lightBody(wide / 2);
      case 'pour': return rollBody(wide, 0.72, '#b8660f', '#ffd98a', 0.35);
      case 'draught': return rollBody(wide, 0.5, '#39434a', '#dfe9ee', 1.4);
      case 'powder': return ringBody('#7a6038', '#f0dcae');
      case 'tub': return tubBody(wide, s.k === 'bar' ? s.d : 2);
      case 'roof': return roofBody(wide / 2);
      case 'air': return airBody(s.k === 'outside' ? s.r : wide / 2);
      case 'gale': return galeBody(wide, s.k === 'bar' ? s.d : 6);
    }
  };
  /** The outline it has at this moment, as a telegraph and where that begins. */
  const outline = (d: HazardDef, p: HazardPose): { shape: TelegraphShape; back: number } => {
    const s = d.shape;
    switch (s.k) {
      case 'disc': return { shape: { k: 'circle', r: s.r }, back: 0 };
      case 'ring': return { shape: { k: 'ring', inner: Math.max(0.1, p.r - s.thick / 2), r: p.r + s.thick / 2 }, back: 0 };
      case 'bar': return { shape: { k: 'line', len: s.d, width: s.w }, back: s.d / 2 };
      case 'arm': return { shape: { k: 'line', len: s.len, width: s.thick }, back: 0 };
      // What is drawn is where it begins: from there on outward it is bad everywhere.
      case 'outside': return { shape: { k: 'ring', inner: s.r, r: s.r + 1.6 }, back: 0 };
    }
  };
  const drop = (i: number): void => { const t = tracks[i]!; stage.decals.release(t.slot); group.remove(t.body.object); tracks.splice(i, 1); };

  const drawTraps = (now: number, time: number, near: boolean): void => {
    const d = ctx.state.dungeon, me = ctx.state.me;
    if (!d || !me || !near) { for (const j of jets.values()) { stage.decals.release(j.slot); j.mesh.visible = false; } jets.clear(); return; }
    for (const t of DUNGEONS[d.id].traps) {
      const quiet = t.until !== undefined && over(t.until, d.used, d.bosses), far = Math.hypot(t.x - me.x, t.z - me.z) > 34;
      let j = jets.get(t.id);
      if (quiet || far) { if (j) { stage.decals.release(j.slot); group.remove(j.mesh); jets.delete(t.id); } continue; }
      if (!j) { j = { slot: stage.decals.claim(true), mesh: trapMesh(t) }; const patch = shapePatch(t.shape, 0.2); if (j.slot >= 0) stage.decals.settle(j.slot, t.x, t.z, t.yaw, patch.halfX, patch.halfZ, patch.offZ); group.add(j.mesh); jets.set(t.id, j); }
      const p = trapPhase(t, now - d.startedAt), [style, p0, p1] = shapeParams(t.shape);
      j.mesh.visible = p.on || p.warn;
      const k = p.on ? Math.min(1, p.k * 8) * Math.min(1, (1 - p.k) * 5) : p.warn ? 0.16 + 0.1 * Math.sin(time * 40) : 0;
      j.mesh.scale.z = p.on ? Math.min(1, 0.3 + p.k * 6) : 0.22;
      setK(j.mesh.material as THREE.Material, k * 1.3);
      if (j.slot >= 0 && (p.on || p.warn)) stage.decals.put(j.slot, style, p0, p1, 0, EMBER, 0, p.on ? 1 : p.k, 0, p.on ? 0.25 : 0, p.on ? 0.8 : 0.9, 0, 0);
    }
  };
  const trapMesh = (t: TrapDef): THREE.Mesh => {
    const len = t.shape.k === 'line' ? t.shape.len : 'r' in t.shape ? t.shape.r : 3, w = t.shape.k === 'line' ? t.shape.width : 2, fire = t.kind === 'flame';
    const g = keep(new THREE.CylinderGeometry(w * 0.52, w * 0.2, len, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, len / 2)), mesh = new THREE.Mesh(g, glow(fire ? '#c2481a' : '#3f8a90', fire ? '#ffd58a' : '#e8fffb', 0.6, 46));
    mesh.position.set(t.x, ctx.groundHeight(t.x + Math.sin(t.yaw) * 0.6, t.z + Math.cos(t.yaw) * 0.6) + 0.95, t.z); mesh.rotation.y = t.yaw; mesh.frustumCulled = false;
    return mesh;
  };

  return {
    add(ev) {
      const def = ctx.state.dungeon ? DUNGEONS[ctx.state.dungeon.id].hazards.find((h) => h.id === ev.hazard) : undefined;
      if (!def) return;
      const body = bodyOf(def);
      body.object.visible = false;
      group.add(body.object);
      tracks.push({ ev, def, slot: stage.decals.claim(true), body, settled: 'no', x: 0, z: 0, yaw: 0 });
    },
    stop(id) { const i = tracks.findIndex((t) => t.ev.id === id); if (i >= 0) drop(i); },
    update(_dt, time) {
      uTime.value = time;
      const now = ctx.state.serverNow(), me = ctx.state.me;
      for (let i = tracks.length - 1; i >= 0; i--) {
        const t = tracks[i]!, { ev, def } = t;
        if (now > ev.end + 260) { drop(i); continue; }
        if (now < ev.at) continue;
        hazardPose(def, ev, now, pose);
        // What comes over the edge of a room has no floor under it yet: it is as high as the middle of its way.
        const wild = def.look === 'gale', y = wild ? ctx.groundHeight((ev.x + ev.x2) / 2, (ev.z + ev.z2) / 2) : ctx.groundHeight(pose.x, pose.z), warn = now < ev.start, arrive = clamp01((now - ev.at) / 500), gone = clamp01((now - ev.end) / 260), moved = Math.hypot(pose.x - ev.x, pose.z - ev.z);
        t.body.object.visible = !me || Math.hypot(pose.x - me.x, pose.z - me.z) < SEE_M;
        t.body.pose(pose, y, (warn ? 0.3 + 0.55 * arrive : 1) * (1 - gone), time, moved);
        if (t.slot < 0) continue;
        const lane = warn && !wild && def.shape.k !== 'arm' && def.shape.k !== 'ring' ? Math.hypot(ev.x2 - ev.x, ev.z2 - ev.z) : 0, { shape, back } = outline(def, pose);
        if (lane > 0) {
          // Before it moves one sees where it will go: which lane is free is the whole question.
          const wide = def.shape.k === 'bar' ? def.shape.w : def.shape.k === 'disc' ? def.shape.r * 2 : 1, way: TelegraphShape = { k: 'line', len: lane, width: wide - 0.15 };
          if (t.settled !== 'lane') { const p = shapePatch(way, 0.2); stage.decals.settle(t.slot, ev.x, ev.z, ev.yaw, p.halfX, p.halfZ, p.offZ); t.settled = 'lane'; }
          const [style, p0, p1] = shapeParams(way);
          stage.decals.put(t.slot, style, p0, p1, 0, EMBER, 0, telegraphProgress(now, ev.at, ev.start), 0, 0, 0.75, 0, 0);
          continue;
        }
        const x = pose.x - Math.sin(pose.yaw) * back, z = pose.z - Math.cos(pose.yaw) * back;
        // A ring grows inside its patch; everything else takes its patch along.
        if (t.settled !== 'foot' || (def.shape.k !== 'ring' && (Math.hypot(x - t.x, z - t.z) > 0.04 || Math.abs(pose.yaw - t.yaw) > 0.004))) {
          const p = shapePatch(def.shape.k === 'ring' ? { k: 'circle', r: def.shape.to + 1 } : shape, 0.25);
          stage.decals.settle(t.slot, x, z, pose.yaw, p.halfX, p.halfZ, p.offZ); t.settled = 'foot'; t.x = x; t.z = z; t.yaw = pose.yaw;
        }
        const [style, p0, p1] = shapeParams(shape);
        stage.decals.put(t.slot, style, p0, p1, 0, EMBER, 0, warn ? telegraphProgress(now, ev.at, ev.start) : 1, gone, 0, 1, 0, 0);
      }
      drawTraps(now, time, true);
    },
    clear() { for (let i = tracks.length - 1; i >= 0; i--) drop(i); drawTraps(0, 0, false); },
    dispose() { this.clear(); group.removeFromParent(); for (const g of geos) g.dispose(); for (const m of mats) m.dispose(); },
  };
}

/** Has this happened, as far as a client can tell? */
function over(until: string, used: readonly string[], bosses: Readonly<Record<string, string>>): boolean {
  const [what, id, how] = until.split(':');
  return what === 'use' ? used.includes(id!) : what === 'boss' && how === 'down' ? bosses[id!] === 'down' : false;
}
/** A breaker: thin at the foot, curling forward at the top. Two metres wide, scaled to its width. */
function waveShape(): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(2, 1, 20, 8), p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), t = p.getY(i) + 0.5; p.setXYZ(i, x, t * (1.75 + 0.18 * Math.sin(x * 9)), -0.5 + 0.95 * t * t + 0.1 * Math.sin(x * 7)); }
  g.computeVertexNormals();
  return g;
}
/** A hood, shoulders, and a habit that ends in water. */
function walkerShape(): THREE.BufferGeometry {
  return new THREE.LatheGeometry([[0.42, 0], [0.34, 0.5], [0.3, 0.95], [0.33, 1.25], [0.2, 1.42], [0.19, 1.6], [0.13, 1.76], [0.001, 1.84]].map(([r, y]) => new THREE.Vector2(r, y)), 12);
}
