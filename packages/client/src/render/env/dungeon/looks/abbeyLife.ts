import * as THREE from 'three';
import { DUNGEONS, clockAt, mulberry32, onRide, rideOf, type DungeonGround, type OnRide, type WireDungeon } from '@frontier/shared';
import { createWorldMaterial } from '../../../materials/index.ts';
import { PLAIN } from '../../../graphics.ts';
import { sight } from '../../sight.ts';
import { block, join, loft, tube, xf, type Poly } from '../../../materials/geo/index.ts';
import { part, propGeometry, type Prop } from '../../kit/prop.ts';
import type { BreathPlan } from '../world/breath.ts';
import { keelOver } from '../world/keel.ts';
import { ABBEY_PIECES, HOUSE_SPECS } from '../pieces/abbey.ts';
import { courseOf } from '../pieces/abbeyTown.ts';
import { styleOf } from '../styles.ts';

/**
 * What goes on in the valley without anybody meaning it: somebody rows over it, chimneys smoke because fires that nobody feeds have never been told to go out,
 * snails go about their business on the terraces, and behind a window somebody looks down into the street and steps back when he is looked at.
 */
export interface Life { readonly object: THREE.Group; update(dt: number, now: number, state: WireDungeon | null, eye: THREE.Vector3): void; dispose(): void }
const SURFACE_M = 55.2, SNAILS = PLAIN ? 0 : 14, SNAIL_M = 17, FACE = { near: 7.5, far: 36 } as const;
const houses = DUNGEONS.drowned_abbey.props.flatMap((p) => { const spec = HOUSE_SPECS[p.kind.replace('abbey_house_', '')]; return p.kind.startsWith('abbey_house_') && spec ? [{ x: p.x, z: p.z, yaw: p.yaw ?? 0, spec: spec(p.v ?? 0) }] : []; });
const from = (h: { x: number; z: number; yaw: number }, x: number, z: number): [number, number] => [h.x + Math.cos(h.yaw) * x + Math.sin(h.yaw) * z, h.z - Math.sin(h.yaw) * x + Math.cos(h.yaw) * z];
/** One chimney in three. The river has never asked where the smoke goes. */
export const CHIMNEYS: readonly BreathPlan[] = houses.flatMap((h, i): BreathPlan[] => { const c = h.spec.chimney; if (!c || i % 3 !== 0) return []; return [{ kind: 'smoke', line: [from(h, c[0], c[1])], up: c[2] + 0.2, each: 1, count: 20, high: 7.5, hue: '#98a39c', much: 0.2 }]; });

const hull = (): Prop => {
  // Along z, keel down: a lighter, seen by somebody who should not be able to.
  const ribs: Poly[] = [xf(loft([{ y: -5.6, rx: 0.1, rz: 0.12 }, { y: -4.6, rx: 0.9, rz: 0.42 }, { y: -2.4, rx: 1.45, rz: 0.62 }, { y: 0.6, rx: 1.55, rz: 0.66 }, { y: 3.4, rx: 1.2, rz: 0.55 }, { y: 5.2, rx: 0.35, rz: 0.3 }, { y: 5.7, rx: 0.06, rz: 0.1 }], { n: 12 }), { p: [0, 0, 0], r: [Math.PI / 2, 0, 0] }), xf(block(0.16, 0.42, 10.2, { bev: 0 }), { p: [0, -0.86, 0] })];
  return [part(join(...ribs), { c: (f) => (f.g % 3 ? '#1d211e' : '#262a25'), v: 0.08, surf: 'timber' })];
};
const oar = (): Prop => [part(join(xf(block(0.09, 0.09, 3.6, { bev: 0 }), { p: [0, 0, 1.9] }), xf(block(0.34, 0.05, 1.2, { bev: 0 }), { p: [0, 0, 4] })), { c: '#2a2a22', v: 0.05, surf: 'timber' })];
const snail = (): Prop => [
  part(join(xf(loft([{ y: -0.035, r: 0.02 }, { y: -0.018, r: 0.062 }, { y: 0.018, r: 0.062 }, { y: 0.04, r: 0.018 }], { n: 9 }), { p: [0, 0.072, -0.01], r: [0, 0, Math.PI / 2] }), xf(loft([{ y: -0.045, r: 0.012 }, { y: -0.022, r: 0.036 }, { y: 0.022, r: 0.036 }, { y: 0.05, r: 0.01 }], { n: 8 }), { p: [0.006, 0.078, -0.004], r: [0, 0, Math.PI / 2] })), { c: (f) => (f.g % 3 === 0 ? '#5a4a36' : '#8d7a58'), v: 0.08, top: 0.12, surf: 'plaster' }),
  part(join(xf(loft([{ y: -0.1, rx: 0.006, rz: 0.005 }, { y: -0.04, rx: 0.03, rz: 0.014 }, { y: 0.05, rx: 0.026, rz: 0.016 }, { y: 0.105, rx: 0.014, rz: 0.014 }], { n: 8 }), { p: [0, 0.013, 0.015], r: [Math.PI / 2, 0, 0] }), ...[-1, 1].map((s) => xf(block(0.005, 0.045, 0.005, { y0: 0, bev: 0 }), { p: [s * 0.012, 0.02, 0.112], r: [0.5, 0, s * -0.3] }))), { c: '#6f6f58', v: 0.06, top: 0.1 }),
];
/** Iron that has lain in wine: one link lies, the next one stands. */
const link = (): Prop => [part(join(...[-1, 1].map((s) => xf(block(0.03, 0.036, 0.2, { bev: 0 }), { p: [s * 0.045, 0, 0] })), ...[-1, 1].map((s) => xf(block(0.12, 0.036, 0.03, { bev: 0 }), { p: [0, 0, s * 0.1] }))), { c: (f) => (f.g % 2 ? '#3d3331' : '#574640'), v: 0.12, top: 0.35, surf: 'metal' })];
/** An arm out of the river, from the elbow, palm down. */
const arm = (): Prop => [part(join(tube([[0, 0.5, 0], [0.03, -0.25, 0.02], [0, -0.92, 0]], [0.085, 0.07, 0.045], 8), xf(block(0.13, 0.17, 0.05, { bev: 0.02 }), { p: [0, -1.02, 0] }), ...[0, 1, 2, 3].map((k) => tube([[-0.05 + k * 0.034, -1.09, 0], [-0.056 + k * 0.038, -1.18, 0.012], [-0.056 + k * 0.038, -1.24 - (k === 1 || k === 2 ? 0.03 : 0), 0.045]], [0.017, 0.015, 0.009], 5)), tube([[0.06, -0.97, 0], [0.11, -1.05, 0.02], [0.115, -1.12, 0.045]], [0.02, 0.017, 0.01], 5)), { c: (f) => (f.g % 6 === 0 ? '#8d927f' : '#a6a992'), v: 0.05, top: 0.1, surf: 'stone' })];
/** Metres between two links; how far the beam pulls them, and how fast. */
const LINK_M = 0.21, PULLS_M = 3.4, PULL_MPS = 1.15;
const FACE_VERT = 'varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }';
/** Against the light of his own room: a head, shoulders, and one hand flat on the pane. */
const FACE_FRAG = /* glsl */`varying vec2 vUv; uniform float uThere, uLean;
float blob( vec2 p, vec2 c, vec2 r ) { return smoothstep( 1.12, 0.82, length( ( p - c ) / r ) ); }
void main() {
  vec2 p = vUv - vec2( uLean, 0.0 );
  float head = blob( p, vec2( 0.0, 0.18 ), vec2( 0.36, 0.44 ) ), body = blob( p, vec2( 0.02, -1.12 ), vec2( 0.92, 0.92 ) ), palm = blob( p, vec2( 0.62, -0.02 ), vec2( 0.13, 0.17 ) );
  for ( int i = 0; i < 4; i ++ ) palm = max( palm, blob( p, vec2( 0.52 + 0.066 * float( i ), 0.24 + ( i == 0 || i == 3 ? 0.0 : 0.05 ) ), vec2( 0.035, 0.15 ) ) );
  float eyes = blob( p, vec2( -0.13, 0.2 ), vec2( 0.09, 0.06 ) ) + blob( p, vec2( 0.13, 0.2 ), vec2( 0.09, 0.06 ) ), mouth = blob( p, vec2( 0.0, -0.06 ), vec2( 0.1, 0.03 ) );
  vec3 skin = vec3( 0.42, 0.42, 0.34 ), c = mix( vec3( 0.12, 0.10, 0.08 ), skin * ( 0.75 + 0.35 * p.y ), max( head, palm ) ); c = mix( c, vec3( 0.05, 0.055, 0.05 ), clamp( eyes + mouth * 0.7, 0.0, 1.0 ) * head );
  float a = max( max( head, body ), palm ) * uThere; if ( a < 0.01 ) discard; gl_FragColor = vec4( c, a * 0.94 );
}`;
/** Behind the water a keel puts aside there is light for a moment. */
const WAKE_FRAG = 'varying vec2 vUv; uniform float uK, uTime; void main() { float back = ( 1.0 - vUv.y ) * 0.5, wide = 0.12 + 0.75 * back, e = abs( abs( vUv.x ) - wide * 0.8 ), a = exp( - e * e * 90.0 ) * ( 1.0 - back ) + 0.35 * exp( - vUv.x * vUv.x * 30.0 ) * pow( 1.0 - back, 2.0 ); a *= 0.6 + 0.4 * sin( back * 40.0 - uTime * 3.0 + vUv.x * 9.0 ); a *= smoothstep( 1.0, 0.75, back ) * smoothstep( 0.0, 0.05, back ); gl_FragColor = vec4( vec3( 0.55, 0.78, 0.7 ) * a * uK, 1.0 ); }';

/** Water over stone, dark, with a few streaks of light that run along on it; it comes as far as it has come. */
const CLEAR_FRAG = 'varying vec2 vUv; uniform float uRun, uTime; void main() { float t = ( vUv.y + 1.0 ) * 0.5; if ( t > uRun ) discard; float s = t * 260.0 - uTime * 2.4, g = pow( max( 0.0, sin( s + 1.3 * sin( vUv.x * 4.0 + s * 0.37 ) ) ), 9.0 ) * ( 1.0 - abs( vUv.x ) ); gl_FragColor = vec4( mix( vec3( 0.055, 0.092, 0.090 ), vec3( 0.20, 0.28, 0.27 ), 0.75 * g + 0.10 * ( 1.0 - abs( vUv.x ) ) ), 1.0 ); }';

export function createAbbeyLife(g: DungeonGround): Life {
  const object = new THREE.Group(), def = DUNGEONS.drowned_abbey, mat = createWorldMaterial({ key: 'abbey-life' }), geos: THREE.BufferGeometry[] = [], shaders: THREE.ShaderMaterial[] = [], rng = mulberry32(31); object.name = 'abbey-life';
  const geo = (p: Prop): THREE.BufferGeometry => { const q = propGeometry(p); geos.push(q); return q; }, ground = g.tiers[0]!;
  // The boat, its four oars, and what it leaves behind.
  const boat = new THREE.Group(), oars: THREE.Mesh[] = [], oarGeo = geo(oar()); boat.add(new THREE.Mesh(geo(hull()), mat)); boat.visible = false; object.add(boat);
  for (const [s, z] of [[1, 1.7], [-1, 1.7], [1, -1.5], [-1, -1.5]] as const) { const m = new THREE.Mesh(oarGeo, mat); m.position.set(s * 1.2, -0.05, z); m.rotation.order = 'YXZ'; m.userData.s = s; boat.add(m); oars.push(m); }
  const wakeMat = new THREE.ShaderMaterial({ vertexShader: FACE_VERT, fragmentShader: WAKE_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uK: { value: 0.3 }, uTime: { value: 0 } } }), wakeGeo = new THREE.PlaneGeometry(15, 34); wakeGeo.rotateX(Math.PI / 2); wakeGeo.translate(0, 0.3, -14); geos.push(wakeGeo); shaders.push(wakeMat);
  const wake = new THREE.Mesh(wakeGeo, wakeMat); wake.renderOrder = 1; boat.add(wake);
  // Snails: a great many, of whom the nearest have a body.
  const trail: { x: number; z: number; r: number; a: number; w: number }[] = []; for (let i = 0; i < 4000 && trail.length < 260; i++) { const x = -96 + 124 * rng(), z = 74 + 56 * rng(), at = ground.at(x, z); if (at?.room.id === 'vines' && !at.room.id.includes('gate')) trail.push({ x, z, r: 0.25 + 0.7 * rng(), a: rng() * 6.283, w: (0.016 + 0.014 * rng()) * (rng() < 0.5 ? -1 : 1) }); }
  const snailGeo = SNAILS ? geo(snail()) : null, snails = Array.from({ length: SNAILS }, () => { const m = new THREE.Mesh(snailGeo!, mat); m.visible = false; m.scale.setScalar(1.15); object.add(m); return m; }), near: { t: (typeof trail)[number]; d: number }[] = [];
  // Those who look out: upper windows on the street, one house in five.
  const pane = new THREE.PlaneGeometry(0.7, 0.8); geos.push(pane);
  const faces = houses.flatMap((h, i) => { const w = h.spec.windows.filter(([, y]) => y > (h.spec.floor ?? 3) && y < h.spec.wall); if (i % 5 !== 2 || !w.length) return []; const [x, y] = w[i % w.length]!, D = (h.spec.d - 0.3 + (h.spec.jetty ?? 0) * 2) / 2, [px, pz] = from(h, x, D + 0.075), m = new THREE.ShaderMaterial({ vertexShader: FACE_VERT, fragmentShader: FACE_FRAG, transparent: true, depthWrite: false, uniforms: { uThere: { value: 0 }, uLean: { value: 0 } } }), mesh = new THREE.Mesh(pane, m); shaders.push(m); const y0 = ground.height(h.x, h.z); mesh.position.set(px, (Number.isFinite(y0) ? y0 : 0) + y, pz); mesh.rotation.y = h.yaw; mesh.visible = false; object.add(mesh); return [{ mesh, m, i, nx: Math.sin(h.yaw), nz: Math.cos(h.yaw), there: 0 }]; });
  // The chain from the beam of the Press to the hatch: it lies in the gutter, and runs when somebody turns the screw.
  const pts = courseOf(), along = [0]; for (let i = 1; i < pts.length; i++) along.push(along[i - 1]! + Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y, pts[i]!.z - pts[i - 1]!.z));
  const whole = along.at(-1)!, chain = new THREE.InstancedMesh(geo(link()), mat, PLAIN ? 0 : Math.floor((whole - PULLS_M) / LINK_M)), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), roll = new THREE.Quaternion(), v3 = new THREE.Vector3(), way = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), AXIS = new THREE.Vector3(0, 0, 1); let pulled = 0, laid = -1; chain.frustumCulled = false; chain.name = 'chain'; if (chain.count) object.add(chain);
  const lay = (by: number): void => { laid = by; let j = 0; for (let n = 0; n < chain.count; n++) { const s = whole - n * LINK_M - by; while (j + 1 < pts.length && along[pts.length - 2 - j]! > s) j++; const a = pts[Math.max(0, pts.length - 2 - j)]!, b = pts[Math.max(1, pts.length - 1 - j)]!, a0 = along[Math.max(0, pts.length - 2 - j)]!, l = along[Math.max(1, pts.length - 1 - j)]! - a0 || 1, t = Math.max(0, Math.min(1, (s - a0) / l)); way.set(b.x - a.x, b.y - a.y, b.z - a.z).normalize(); q4.setFromUnitVectors(AXIS, way); roll.setFromAxisAngle(AXIS, n % 2 ? 1.35 : 0.12); q4.multiply(roll); m4.compose(v3.set(a.x + (b.x - a.x) * t + a.nx * 0.12, a.y + (b.y - a.y) * t + 0.135, a.z + (b.z - a.z) * t + a.nz * 0.12), q4, one); chain.setMatrixAt(n, m4); } chain.instanceMatrix.needsUpdate = true; };
  if (chain.count) lay(0);
  // Once nobody presses any more what runs down the gutter is water, from the Press on to the hatch.
  const clear = new THREE.BufferGeometry(); { const p: number[] = [], u: number[] = [], f: number[] = []; for (const [i, q] of pts.entries()) { for (const e of [-1, 1]) { p.push(q.x + q.nx * e * 0.35, q.y + 0.125, q.z + q.nz * e * 0.35); u.push((e + 1) / 2, along[i]! / whole); } if (i) { const k = i * 2; f.push(k - 2, k, k - 1, k, k + 1, k - 1); } } clear.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); clear.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); clear.setIndex(f); geos.push(clear); }
  const runsClear = new THREE.ShaderMaterial({ vertexShader: FACE_VERT, fragmentShader: CLEAR_FRAG, side: THREE.DoubleSide, uniforms: { uRun: { value: 0 }, uTime: { value: 0 } } }), brook = new THREE.Mesh(clear, runsClear); brook.name = 'brook'; brook.visible = false; shaders.push(runsClear); object.add(brook); let washed: number | null = null;
  // A hand for whoever reaches up from the last ladder, and hands under whoever lets them hold him.
  const at = { style: styleOf('church'), tall: 6, s: 1 }, reach = new THREE.Mesh(geo(arm()), mat), /** One of the barrows' boats lies at the quay beside the Crane, unless somebody lies in it. */ barge = new THREE.Mesh(geo(ABBEY_PIECES.abbey_boat!.build(1, at)), mat), QUAYSIDE = { x: 41.6, y: -1.95, z: -1.6, yaw: 1.2 }, under = Array.from({ length: 3 }, (_, i) => { const m = new THREE.Mesh(geo(ABBEY_PIECES.abbey_hands!.build(i, at)), mat); m.visible = false; object.add(m); return m; }), sits: OnRide = { x: 0, y: 0, z: 0, yaw: 0 }; reach.visible = false; object.add(reach); barge.receiveShadow = true; object.add(barge);
  let turn = 0;
  return {
    object,
    update(dt, now, state, eye) {
      const after = state?.clocks?.after, gone = after !== undefined && after.stands === undefined && now - after.from > 95_000, k = gone ? null : keelOver(now); boat.visible = k !== null;
      if (chain.count) { const to = state?.open.includes('vintner_hatch') ? PULLS_M : 0; pulled += Math.max(-PULL_MPS * dt, Math.min(PULL_MPS * dt, to - pulled)); if (Math.abs(pulled - laid) > 0.004) lay(pulled); }
      if (state) { const dry = state.bosses.cellarer === 'down'; washed = washed === null ? (dry ? 1 : 0) : dry ? Math.min(1, washed + dt / 25) : 0; brook.visible = washed > 0; runsClear.uniforms.uRun!.value = washed; runsClear.uniforms.uTime!.value = now / 1000 % 1000; }
      reach.visible = false; for (const m of under) m.visible = false; let held = 0, rowed = false;
      for (const id in state?.riders) {
        const w = state.riders[id as never]!, r = rideOf(def, w.fixture), t = (now - w.from) / 1000; if (!r || !['ladder', 'hands', 'boat'].includes(r.look ?? '')) continue; onRide(r, w, now, sits);
        // It carries them as far as the foot of the slide; from there on a rope has them.
        if (r.look === 'boat') { if (w.seat === 0 && sits.y < -1.3) { rowed = true; barge.position.set(sits.x + Math.sin(sits.yaw) * 0.9, QUAYSIDE.y + 0.03 * Math.sin(now / 700), sits.z + Math.cos(sits.yaw) * 0.9); barge.rotation.y = sits.yaw; } continue; }
        if (r.look === 'ladder') { const u = Math.max(0, Math.min(1, (t - r.seconds * 0.3) / 1.4)) * Math.max(0, Math.min(1, (r.seconds * 0.68 - t) / 0.8)); if (u > 0) { reach.visible = true; reach.position.set(-56.72, SURFACE_M + 2.6 - 1.15 * u, -65.05); reach.rotation.set(0.12 * Math.sin(now / 420), 0.4, 0.1 * Math.sin(now / 610)); } }
        else { const m = under[held++ % under.length]!; /* Between narrow walls the lens comes close, and then it would stand among the arms. */ m.visible = sight.y > sits.y + 1.6 || Math.hypot(sight.x - sits.x, sight.z - sits.z) > 2.2; m.position.set(sits.x, sits.y - 5.1, sits.z); m.rotation.y = now / 9000 + held; }
      }
      if (!rowed) { barge.position.set(QUAYSIDE.x, QUAYSIDE.y + 0.03 * Math.sin(now / 700), QUAYSIDE.z); barge.rotation.y = QUAYSIDE.yaw; } barge.visible = Math.hypot(barge.position.x - eye.x, barge.position.z - eye.z) < 160;
      if (k) {
        boat.position.set(k.x, SURFACE_M, k.z); boat.rotation.y = k.yaw; wakeMat.uniforms.uTime!.value = (now / 1000) % 1000; wakeMat.uniforms.uK!.value = 0.34 * Math.min(1, k.t * 8, (1 - k.t) * 8);
        const a = k.stroke * Math.PI * 2; for (const m of oars) { const s = m.userData.s as number; m.rotation.y = s * (Math.PI / 2 + 0.55 * Math.sin(a)); m.rotation.x = 0.22 + 0.16 * Math.max(0, Math.cos(a)); }
      }
      if (SNAILS && turn++ % 20 === 0) { near.length = 0; for (const t of trail) { const d = Math.hypot(t.x - eye.x, t.z - eye.z); if (d < SNAIL_M) near.push({ t, d }); } near.sort((a, b) => a.d - b.d); }
      const sec = now / 1000; for (const [i, m] of snails.entries()) { const t = near[i]?.t; m.visible = t !== undefined; if (!t) continue; const a = t.a + ((sec * t.w) / t.r) % 6.2832, x = t.x + Math.sin(a) * t.r, z = t.z + Math.cos(a) * t.r, y = ground.height(x, z); if (!Number.isFinite(y)) { m.visible = false; continue; } m.position.set(x, y + 0.004, z); m.rotation.y = a + (t.w > 0 ? Math.PI / 2 : -Math.PI / 2); }
      const c = def.clocks![0]!, still = state?.clocks?.[c.id] ? clockAt(c, state.clocks[c.id]!, now).phase === 'still' : false;
      for (const f of faces) {
        const dx = eye.x - f.mesh.position.x, dz = eye.z - f.mesh.position.z, d = Math.hypot(dx, dz), before = (dx * f.nx + dz * f.nz) / (d || 1) > 0.3, round = (now / 1000 + f.i * 7.3) % 31, want = !still && before && d > FACE.near && d < FACE.far && round < 17 ? 1 : 0;
        // He comes slowly and is gone quickly.
        f.there += (want - f.there) * Math.min(1, dt * (want ? 0.9 : 4.5)); f.mesh.visible = f.there > 0.02; f.m.uniforms.uThere!.value = f.there; f.m.uniforms.uLean!.value = 0.5 * (1 - f.there) + 0.04 * Math.sin(now / 1700 + f.i);
      }
    },
    dispose() { for (const q of geos) q.dispose(); for (const s of shaders) s.dispose(); mat.dispose(); object.removeFromParent(); },
  };
}
