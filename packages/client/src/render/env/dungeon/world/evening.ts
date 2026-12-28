import * as THREE from 'three';
import { clockAt, phaseStart, type ClockDef, type WireClock } from '@frontier/shared';
import { PLAIN } from '../../../graphics.ts';
import { dice } from './dice.ts';
import { riverUniforms } from './river.ts';

/**
 * A river for a sky that goes away: what hangs in it lets go of what held it down, and goes up; then the water draws back to one side like a curtain, and
 * behind it is an evening. Everything follows from one clock of the data, so everybody sees it at the same moment, and whoever comes later finds the evening.
 */
export interface SkyOpens {
  /** The clock, and its phases in this order: the last one is the evening, and it does not end. */
  clock: string; seams: string; hail: string; rise: string; part: string; evening: string;
  /** Which way the edge of the water goes, and between which two lines (metres along it) lies all of it. */
  way: readonly [x: number, z: number]; from: number; to: number;
  /** Over this ground it hails. */ over: readonly [x0: number, z0: number, x1: number, z1: number];
  /** As it appears on the screen: overhead, half way down, over the hills, where the sun has gone; and what the air turns to. */
  zenith: string; mid: string; low: string; sun: string; air: string;
  /** The great light then, against what it was. */ key: readonly [number, number, number];
}
/** How far it has come: 0 not begun, 1 done; `lead` how much of it has let go, `rising` seconds since the first of them went up. */
export interface Hour { on: boolean; hail: number; lead: number; rising: number; part: number; day: number }
const NOT_YET: Hour = { on: false, hail: 0, lead: 0, rising: -1, part: 0, day: 0 };
export function hourOf(o: SkyOpens, c: ClockDef | undefined, w: WireClock | undefined, now: number): Hour {
  if (!c || !w || w.stands !== undefined) return NOT_YET;
  const at = clockAt(c, w, now), t = phaseStart(c, at.phase) + at.since, share = (from: string, to: string): number => { const a = phaseStart(c, from), b = phaseStart(c, to); return Math.max(0, Math.min(1, (t - a) / (b - a))); };
  const hail = share(o.seams, o.hail) * (1 - share(o.hail, o.rise) ** 6), part = share(o.part, o.evening);
  return { on: true, hail, lead: share(o.seams, o.rise), rising: (t - phaseStart(c, o.rise)) / 1000, part, day: part * part * (3 - 2 * part) };
}

const VERT = 'varying vec3 vDir;\nvoid main() { vDir = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 ); gl_Position = p.xyww; }';
const FRAG = /* glsl */`
varying vec3 vDir;
uniform vec3 uZenith, uMid, uLow, uSun;
uniform vec2 uWest;
uniform float uTime;
float h( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
float n( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h( i ), h( i + vec2( 1, 0 ) ), f.x ), mix( h( i + vec2( 0, 1 ) ), h( i + vec2( 1, 1 ) ), f.x ), f.y ); }
void main() {
  vec3 d = normalize( vDir ); float up = max( d.y, 0.0 ), west = 0.5 + 0.5 * dot( normalize( d.xz + 1e-4 ), uWest );
  vec3 c = mix( uLow, uMid, smoothstep( 0.0, 0.26, up ) ); c = mix( c, uZenith, smoothstep( 0.18, 0.85, up ) );
  c = mix( c, uSun, pow( west, 5.0 ) * exp( - up * 5.5 ) * 0.85 );
  // A few long clouds, lit from underneath by what is left of the sun.
  vec2 p = d.xz / ( up + 0.16 ) * vec2( 0.55, 1.7 ) + vec2( uTime * 0.004, 0.0 ); float s = n( p * 1.7 ) * 0.6 + n( p * 4.3 ) * 0.28 + n( p * 9.1 ) * 0.12, there = smoothstep( 0.54, 0.80, s ) * smoothstep( 0.03, 0.16, up ) * smoothstep( 0.95, 0.4, up );
  c = mix( c, mix( uSun, uLow, 0.45 + 0.4 * ( 1.0 - west ) ), there * 0.62 );
  gl_FragColor = vec4( c, 1.0 );
}`;
/** Plates of lead on their way down, and where one of them has hit the ground. */
const LEAD_VERT = /* glsl */`
attribute vec4 aAt, aDice;
varying vec2 vUv; varying float vKind, vK;
uniform float uTime, uHail, uTop;
void main() {
  vUv = uv * 2.0 - 1.0; float round_ = 4.0 + 5.0 * aDice.y, t = fract( uTime / round_ + aDice.x ) * round_, high = uTop - aAt.y, falls = sqrt( high / 7.5 ), on = step( aDice.z, uHail );
  vKind = aAt.w; vec3 at = aAt.xyz, side = vec3( viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0] );
  if ( aAt.w < 0.5 ) { float k = t / falls; on *= step( k, 1.0 ); at.y = uTop - high * k * k; vK = k; float far = distance( at, cameraPosition ), long = 0.12 + 1.9 * k; at += side * position.x * max( 0.055, far * 0.0013 ) + vec3( 0.0, position.y * long * ( 1.0 + far * 0.006 ), 0.0 ); }
  else { float k = ( t - falls ) / 0.7; on *= step( 0.0, k ) * step( k, 1.0 ); vK = k; float r = 0.35 + 2.1 * k; at += vec3( position.x * r, 0.06, position.y * r ); }
  gl_Position = on > 0.5 ? projectionMatrix * viewMatrix * vec4( at, 1.0 ) : vec4( 2.0, 2.0, 2.0, 1.0 );
}`;
const LEAD_FRAG = 'varying vec2 vUv; varying float vKind, vK; void main() { float a = vKind < 0.5 ? ( 1.0 - vUv.x * vUv.x ) * ( 0.35 + 0.65 * vUv.y * 0.5 + 0.3 ) * 0.7 : ( 1.0 - vK ) * smoothstep( 0.22, 0.0, abs( length( vUv ) - 0.8 ) ) * 0.55; if ( a < 0.01 ) discard; gl_FragColor = vec4( vKind < 0.5 ? vec3( 0.66, 0.72, 0.72 ) : vec3( 0.80, 0.88, 0.86 ), a ); }';
/** Swallows: two wings each, and always on their way round something. */
const BIRD_VERT = /* glsl */`
attribute vec4 aAt, aDice;
uniform float uTime, uDay;
void main() {
  float t = uTime * ( 0.30 + 0.16 * aDice.x ) + aDice.y * 40.0; vec2 r = 14.0 + 22.0 * aDice.zw;
  vec3 at = aAt.xyz + vec3( sin( t ) * r.x + sin( t * 2.3 ) * 6.0, sin( t * 1.7 + aDice.z * 9.0 ) * 5.0, cos( t ) * r.y + sin( t * 1.9 ) * 5.0 );
  vec2 way = normalize( vec2( cos( t ) * r.x + cos( t * 2.3 ) * 13.8, - sin( t ) * r.y + cos( t * 1.9 ) * 9.5 ) ); float flap = sin( uTime * ( 15.0 + 5.0 * aDice.w ) + aDice.x * 60.0 ) * step( 0.0, sin( uTime * 0.9 + aDice.y * 30.0 ) + 0.4 );
  vec3 p = position; p.y += abs( p.x ) * ( 0.25 + 0.75 * flap ); vec3 w = at + vec3( way.y * p.x + way.x * p.z, p.y, - way.x * p.x + way.y * p.z );
  gl_Position = uDay > aDice.x * 0.6 + 0.35 ? projectionMatrix * viewMatrix * vec4( w, 1.0 ) : vec4( 2.0, 2.0, 2.0, 1.0 );
}`;

export interface Evening { readonly object: THREE.Group; update(h: Hour, time: number): void; dispose(): void }
/** `ground`: where something that falls comes to lie. */
export function createEvening(o: SkyOpens, top: number, ground: (x: number, z: number) => number): Evening {
  const object = new THREE.Group(), seen = (hex: string): THREE.Color => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace), geos: THREE.BufferGeometry[] = [], mats: THREE.ShaderMaterial[] = [], time = { value: 0 }; object.name = 'evening';
  const l = Math.hypot(o.way[0], o.way[1]), add = (g: THREE.BufferGeometry, m: THREE.ShaderMaterial, name: string, order: number): THREE.Mesh => { geos.push(g); mats.push(m); const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = order; q.name = name; q.visible = false; object.add(q); return q; };
  const dome = add(new THREE.SphereGeometry(10, PLAIN ? 16 : 32, PLAIN ? 10 : 20), new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, uniforms: { uTime: time, uZenith: { value: seen(o.zenith) }, uMid: { value: seen(o.mid) }, uLow: { value: seen(o.low) }, uSun: { value: seen(o.sun) }, uWest: { value: new THREE.Vector2(-o.way[0] / l, -o.way[1] / l) } } }), 'evening sky', -900);
  const many = PLAIN ? 260 : 1100, at = new Float32Array(many * 8), luck = new Float32Array(many * 8), quad = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(2, 2), [x0, z0, x1, z1] = o.over;
  for (let i = 0; i < many; i++) { const x = x0 + (x1 - x0) * dice(i, 1, 71), z = z0 + (z1 - z0) * dice(i, 2, 71), y = ground(x, z); for (const k of [0, 1]) { at.set([x, y, z, k], (i * 2 + k) * 4); luck.set([dice(i, 3, 71), dice(i, 4, 71), dice(i, 5, 71), 0], (i * 2 + k) * 4); } }
  quad.index = plane.index; quad.setAttribute('position', plane.getAttribute('position')); quad.setAttribute('uv', plane.getAttribute('uv')); quad.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); quad.setAttribute('aDice', new THREE.InstancedBufferAttribute(luck, 4)); quad.instanceCount = many * 2;
  const hail = { value: 0 }, lead = add(quad, new THREE.ShaderMaterial({ vertexShader: LEAD_VERT, fragmentShader: LEAD_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: time, uHail: hail, uTop: { value: top - 1 } } }), 'lead', 7);
  const wings = new THREE.InstancedBufferGeometry(), n = PLAIN ? 14 : 34, day = { value: 0 }; wings.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.16, -0.42, 0, -0.16, 0, 0, -0.08, 0, 0, 0.16, 0, 0, -0.08, 0.42, 0, -0.16, 0, 0, -0.04, -0.09, 0, -0.34, 0, 0, -0.16, 0, 0, -0.04, 0, 0, -0.16, 0.09, 0, -0.34], 3));
  wings.setAttribute('aAt', new THREE.InstancedBufferAttribute(Float32Array.from(Array.from({ length: n }, (_, i) => [x0 + (x1 - x0) * (0.12 + 0.76 * dice(i, 1, 72)), 26 + 30 * dice(i, 2, 72), z0 + (z1 - z0) * (0.12 + 0.76 * dice(i, 3, 72)), 0]).flat()), 4)); wings.setAttribute('aDice', new THREE.InstancedBufferAttribute(Float32Array.from(Array.from({ length: n * 4 }, (_, i) => dice(i, 4, 72))), 4)); wings.instanceCount = n;
  const birds = add(wings, new THREE.ShaderMaterial({ vertexShader: BIRD_VERT, fragmentShader: 'void main() { gl_FragColor = vec4( 0.07, 0.08, 0.10, 1.0 ); }', side: THREE.DoubleSide, uniforms: { uTime: time, uDay: day } }), 'swallows', 2);
  riverUniforms.uWay.value.set(o.way[0] / l, o.way[1] / l);
  return {
    object,
    update(h, t) {
      time.value = t; hail.value = h.hail; day.value = h.day; dome.visible = h.part > 0; lead.visible = h.hail > 0.001; birds.visible = h.day > 0.3;
      riverUniforms.uLead.value = h.lead; riverUniforms.uRising.value = h.rising; riverUniforms.uEdge.value = h.part > 0 ? o.from + (o.to - o.from) * h.part : -1e6; riverUniforms.uSun.value = h.on ? Math.max(0, Math.min(1, h.rising / 24)) : 0;
    },
    dispose() { for (const g of geos) g.dispose(); plane.dispose(); for (const m of mats) m.dispose(); object.removeFromParent(); },
  };
}
/** The next one who stands under a river finds it as rivers are. */
export const shutSky = (): void => { riverUniforms.uLead.value = 0; riverUniforms.uRising.value = -1; riverUniforms.uEdge.value = -1e6; riverUniforms.uSun.value = 0; };
