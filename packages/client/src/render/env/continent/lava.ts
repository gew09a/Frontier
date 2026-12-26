import * as THREE from 'three';
import { mulberry32, type Land } from '@frontier/shared';
import type { Steps } from '../../../steps.ts';
import { join, type Paint, type Poly, type V3 } from '../../materials/geo/index.ts';
import { createWorldMaterial, toonStructureMaterial } from '../../materials/index.ts';
import { slab } from '../kit/biomes/rocks.ts';
import { part, propGeometrySliced, type Prop } from '../kit/prop.ts';
import type { Item } from '../frontier/batch.ts';
import { noise2, smoothstep } from '../noise.ts';
import { flowOf, haste, shoresOf, type Flow } from './flows.ts';

import { landUniforms } from './ground.ts';
import { GROUND_GLSL, groundUniforms } from './groundPictures.ts';
import { lightUniforms } from './light.ts';
import { MELT_GLSL, rafts } from './melt.ts';

/**
 * Molten rock. It runs the way lava does in a channel: along the banks it has stood still for long and carries black crust, in the
 * middle rafts of crust drift by as one, and between what stands and what runs it is torn open. Where it falls the rafts break to
 * pieces, towards the end they close, and out of the ground it comes as a crack that opens. All of it hangs on the line and the
 * bed the land gives; nothing here is round or ends of itself.
 */

const VERT_PARS = /* glsl */`
attribute vec4 aLine; // metres along as it is carried, metres from the middle, metres from there to this shore, crust
attribute vec4 aEnd; // metres from the head, metres to the mouth, rise over run, spread out over the shore it has built
varying vec4 vLine, vEnd;
varying vec3 vWater;
const vec3 aFx = vec3( 0.0 );
`;
const FRAG_PARS = /* glsl */`
varying vec4 vLine, vEnd;
varying vec3 vWater;
uniform float uTime, uHeat, uNight;
vec3 meltGlow = vec3( 0.0 );
`;
/** Metres a second on the flat. */
const SPEED = 0.34;
const FRAG = /* glsl */`
#include <color_fragment>
{
  // On a face of rock its crust is laid on along the face; from above the picture would be drawn out into hair.
  vec2 p = vEnd.z > 0.7 ? vLine.xy : vWater.xz; float dist = length( vViewPosition ), v = abs( vLine.y ), shore = vLine.z - v;
  // It comes up through a crack that widens, and dies under a crust that closes from the banks.
  float head = 1.0 - smoothstep( 2.0, 26.0, vEnd.x ), tail = 1.0 - smoothstep( 4.0, 60.0, vEnd.y ), open = vEnd.w * smoothstep( 0.62, 0.70, texture2D( uRafts, p / 31.0 + 0.13 ).a );
  float rim = 0.35 + 0.19 * vLine.z + vLine.w * 0.17 * vLine.z + vLine.z * ( 0.42 * head + 0.50 * tail + 0.7 * vEnd.w * ( 1.0 - open ) );
  // Down a face it keeps to the middle of a groove, between walls of its own crust.
  rim += smoothstep( 0.55, 0.95, vEnd.z ) * 0.20 * vLine.z;
  Melt m = melt( p, vec2( vLine.x - uTime * ${SPEED.toFixed(2)}, vLine.y ), shore, rim, clamp( vLine.w + 0.7 * tail - 0.4 * head, 0.0, 1.0 ), vEnd.z, dist );
  float breath = 0.90 + 0.10 * sin( uTime * 0.6 + vLine.x * 0.09 );
  diffuseColor = vec4( m.col, 1.0 );
  meltGlow = m.glow * uHeat * breath * ( 1.0 + 0.25 * uNight );
  sPos = vWater; sSlope = m.slope; sGloss = m.gloss;
}
`;

function createMeltMaterial(): THREE.MeshToonMaterial {
  const m = createWorldMaterial({
    key: 'continent-lava', surfaced: false, pall: false,
    patch: (s) => {
      Object.assign(s.uniforms, groundUniforms, { uHeat: landUniforms.uHeat, uNight: lightUniforms.uNight, uRafts: { value: rafts() } });
      s.vertexShader = s.vertexShader.replace('attribute vec3 aFx;', VERT_PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\nvLine = aLine; vEnd = aEnd; vWater = ( modelMatrix * vec4( position, 1.0 ) ).xyz;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', `${GROUND_GLSL}\n${MELT_GLSL}\n${FRAG_PARS}\nvoid main() {`)
        .replace('#include <color_fragment>', FRAG)
        .replace('#include <opaque_fragment>', 'outgoingLight += meltGlow;\n#include <opaque_fragment>');
    },
  });
  m.vertexColors = false;
  return m;
}

/** Vertices across as shares of the way to the shore; the outermost pair lies in the bank, so many metres further out and lower. */
const ACROSS = [-1, -0.62, -0.22, 0.22, 0.62, 1] as const, SHOULDER = 2.6, SINK = 1.5;
/** Drawn in pieces of about this length, so that what is behind one costs nothing. From this far off every third row is enough. */
const PIECE = 420, PLAIN_M = 700;
/** Where it runs out into the sea it spreads over what it has built there before: metres further on, how wide, how high over the water. */
const FAN = [[5, 1.25, 0.30], [10, 1.55, 0.26], [16, 1.75, 0.05], [22, 1.6, -0.35], [29, 1.1, -1.4]] as const;
/** Where it dies on land its front is as thick as a man is tall, and stands on what lies there. */
const FRONT = [[4, 1.0, 0.1], [8, 0.8, -0.3], [11, 0.5, -1.6]] as const;

interface Row { x: number; z: number; dx: number; dz: number; y: number; left: number; right: number; run: number; at: number; to: number; fall: number; crust: number; /** 0..1: spread out, uneven, all of it crust. */ loose: number; /** It hangs on a face here: every point of it lies on the rock below, whatever the line says. */ cling?: true }
/** `lip`: the row where it comes over the rim of the lake it runs out of; 0 where there is none. */
function rowsOf(f: Flow, land: Pick<Land, 'height' | 'water'>): { rows: Row[]; lip: number } {
  const { left, right } = shoresOf(f, land.height), n = f.n - 1, sea = f.line.mouth === 'fan', out: Row[] = [];
  for (let i = 0; i <= n; i++) out.push({ x: f.x[i]!, z: f.z[i]!, dx: f.dx[i]!, dz: f.dz[i]!, y: f.level[i]! + (sea ? 0.32 * smoothstep(40, 0, f.len - f.at[i]!) : 0), left: left[i]!, right: right[i]!, run: f.run[i]!, at: f.at[i]!, to: f.len - f.at[i]!, fall: 0, crust: f.crust[i]!, loose: 0 });
  // Through a breach it comes over the rim: as far as the lake lies over it, it runs with the lake, and then goes down all at once.
  const over = (i: number): number | null => { const w = land.water(f.x[i]!, f.z[i]!); return w?.kind === 'lava' && !w.flowX && !w.flowZ && w.level > f.level[i]! - 0.1 ? w.level : null; };
  let lip = 0, lake: number | null = null; for (let i = 0, y = over(0); i < n && y !== null; i++, y = over(i)) { lake = y; lip = i; out[i]!.y = y + 0.05; }
  if (lake !== null) for (const k of [0, 1, 2]) { const r = out[lip + k]; if (r) { r.left = r.left * 1.2 + 1; r.right = r.right * 1.2 + 1; } }
  // Nothing so thick bends round a corner: its falls have a brow and a foot.
  for (let pass = 0; pass < 2; pass++) { const y = out.map((r) => r.y); for (let i = Math.max(1, lake === null ? 1 : lip); i < n; i++) out[i]!.y = (y[i - 1]! + 2 * y[i]! + y[i + 1]!) / 4; }
  // And it clings to what it runs down. Where the line only says "up there" and "down here", the ground between the two says how: over the edge, down the face, over every ledge.
  for (let i = 0; i < out.length - 1; i++) {
    const a = out[i]!, b = out[i + 1]!, gap = Math.hypot(b.x - a.x, b.z - a.z), drop = a.y - b.y; if (gap < 1.6 || drop / gap < 0.16) continue;
    const o = out[i - 1] ?? a, c = out[i + 2] ?? b, m = Math.min(48, Math.max(2, Math.ceil(drop / gap > 0.7 ? Math.hypot(gap, drop) / 1.1 : gap / 2))), more: Row[] = [];
    for (let k = 1; k < m; k++) {
      const t = k / m, on = (q: 'x' | 'z' | 'dx' | 'dz' | 'left' | 'right' | 'run' | 'at' | 'to' | 'crust'): number => a[q] + (b[q] - a[q]) * t, x = on('x'), z = on('z'), ground = land.height(x, z), u = t * t, w = u * t;
      const smooth = a.y * (2 * w - 3 * u + 1) + (b.y - o.y) * 0.5 * (w - 2 * u + t) + b.y * (3 * u - 2 * w) + (c.y - a.y) * 0.5 * (w - u), y = drop > 2 ? Math.max(ground + 0.45, Math.min(ground + 1.7, smooth)) : smooth;
      more.push({ x, z, dx: on('dx'), dz: on('dz'), y: Math.max(b.y, Math.min(more[more.length - 1]?.y ?? a.y, y)), left: on('left'), right: on('right'), run: on('run'), at: on('at'), to: on('to'), crust: on('crust'), fall: 0, loose: 0 });
    }
    out.splice(i + 1, 0, ...more); if (i < lip) lip += more.length; i += more.length;
  }
  // On a face of rock it lies on the rock itself, all across, and is narrower than on the flat: from its brow to its foot in one, whatever points the line has in between.
  const hangs = out.map((r, i) => [i - 1, i].some((k) => { const a = out[k], b = out[k + 1]; return a !== undefined && b !== undefined && a.y - b.y > 0.85 * Math.hypot(b.x - a.x, b.z - a.z) && a.y - b.y > 0.25; }) ? 1 : 0);
  const was = out.map((r) => [r.left, r.right] as const);
  out.forEach((r, i) => {
    let near = 9; for (let k = -6; k <= 6; k++) if (hangs[i + k]) near = Math.min(near, Math.abs(k));
    if (near < 3 && i > 1) r.cling = true;
    // As wide as at its narrowest thereabouts: a ledge in the wall is no pond.
    let l = r.left, w = r.right; if (near < 5) for (let k = -5; k <= 5; k++) { const o = was[i + k]; if (o) { l = Math.min(l, o[0]); w = Math.min(w, o[1]); } }
    const slim = near < 3 ? 0.6 : near < 9 ? 0.6 + 0.05 * (near - 2) : 1; r.left = Math.max(1.3, l * slim); r.right = Math.max(1.3, w * slim);
  });
  // Rows no farther apart on the rock than a man is wide, also where it drops sheer between two of them; and the pattern measured along the rock, or it would be drawn out into pleats there.
  const lies = (r: Row): number => (r.cling ? land.height(r.x, r.z) + 1.15 : r.y);
  for (let i = 0; i < out.length - 1; i++) {
    const a = out[i]!, b = out[i + 1]!, n = a.cling || b.cling ? Math.min(12, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z, lies(a) - lies(b)) / 1.3)) : 1, more: Row[] = [];
    for (let k = 1; k < n; k++) { const t = k / n, on = (q: 'x' | 'z' | 'dx' | 'dz' | 'y' | 'left' | 'right' | 'run' | 'at' | 'to' | 'crust'): number => a[q] + (b[q] - a[q]) * t; more.push({ x: on('x'), z: on('z'), dx: on('dx'), dz: on('dz'), y: on('y'), left: on('left'), right: on('right'), run: 0, at: on('at'), to: on('to'), crust: on('crust'), fall: 0, loose: 0, cling: true }); }
    out.splice(i + 1, 0, ...more); if (i < lip) lip += more.length; i += more.length;
  }
  const high = out.map(lies);
  for (let i = 0; i < out.length; i++) { const h = Math.max(0, i - 1), j = Math.min(out.length - 1, i + 1), a = out[h]!, b = out[j]!; out[i]!.fall = Math.max(0, high[h]! - high[j]!) / (Math.hypot(b.x - a.x, b.z - a.z) || 1); }
  for (let i = 1; i < out.length; i++) { const a = out[i - 1]!, b = out[i]!; b.run = a.run + Math.hypot(b.x - a.x, b.z - a.z, high[i]! - high[i - 1]!) / haste((a.fall + b.fall) / 2); }
  // Both ends go into something: back into the rock it comes from, on over the shore it has made.
  const a = out[0]!, b = out[out.length - 1]!, w = (b.left + b.right) / 2;
  if (f.line.head !== 'fork') { out.unshift({ ...a, x: a.x - a.dx * 4, z: a.z - a.dz * 4, y: a.y - (lake === null ? 1.6 : 0.5), run: a.run - 4, at: -4, to: a.to + 4 }); lip++; }
  if (f.line.mouth === 'fan' || f.line.mouth === 'crust') for (const [m, k, up] of sea ? FAN : FRONT) out.push({ ...b, x: b.x + b.dx * m, z: b.z + b.dz * m, y: (sea ? 0 : b.y) + up, left: w * k, right: w * k, run: b.run + m, at: b.at + m, to: 0, fall: 0, crust: 1, loose: 1 });
  return { rows: out, lip };
}

/** How far the rocks at both ends are seen, metres. */
const SEEN_M = 1300;
const BLACK: Paint = { c: (f) => (f.ny > 0.62 ? (f.g % 5 === 1 ? '#4a3f3e' : '#423d40') : f.g % 6 === 2 ? '#382725' : '#201e21'), v: 0.09, top: 0.08, surf: 'stone' };
/**
 * What frames its ends, as rock on rock around `o`: the rim it has broken through, blocks in the fall itself between which it pours, a rampart where it comes
 * straight out of the ground; and out in the sea the edge of what it has built there, with the swell breaking over it.
 */
function* rocksOf(f: Flow, rows: readonly Row[], lip: number, land: Pick<Land, 'height'>, o: THREE.Vector3): Steps<Prop> {
  const out: Poly[] = [], stones: (() => void)[] = [], r = mulberry32(5200 + f.n), first = rows[1]!, lake = lip > 1 || rows[lip]!.y - (rows[lip + 3] ?? first).y > 1.5;
  /** A pile on the ground at x, z that reaches up to `top`; `w` half its width, turned to `yaw`. */
  const pile = (x: number, z: number, top: number, w: number, yaw: number): void => {
    let y = Math.max(top - 7, Math.min(top - 0.4, land.height(x, z) - 0.5));
    for (let k = 0; y < top && k < 7; k++) { const h = 0.42 + r() * 0.42, wide = w * (1.05 - 0.07 * k) * (0.8 + 0.4 * r()), at: V3 = [x - o.x + (r() - 0.5) * w * 0.5, y + h - o.y, z - o.z + (r() - 0.5) * w * 0.5], half: V3 = [wide, h, wide * (0.62 + 0.3 * r())], turn: V3 = [(r() - 0.5) * 0.34, yaw + (r() - 0.5) * 0.8, (r() - 0.5) * 0.34]; stones.push(() => { out.push(slab(r, at, half, turn, 0)); }); y += h * 1.55; }
  };
  const beside = (i: number, d: number, m = 0): [number, number] => { const q = rows[Math.max(0, Math.min(rows.length - 1, i))]!; return [q.x - q.dz * d + q.dx * m, q.z + q.dx * d + q.dz * m]; };
  if (f.line.head !== 'fork') {
    const top = rows[lip]!.y, yaw = Math.atan2(-rows[lip]!.dz, rows[lip]!.dx);
    if (lake) {
      let foot = lip + 1; while (foot + 1 < rows.length && rows[foot]!.fall > 0.12 && foot < lip + 40) foot++;
      for (const s of [-1, 1]) for (let i = lip - 2, was: Row | null = null; i <= foot + 1; i++) { const q = rows[Math.max(0, i)]!, w = s < 0 ? q.left : q.right; if (was && Math.hypot(q.x - was.x, q.y - was.y, q.z - was.z) < 2.3) continue; was = q; for (const [d, up, big] of [[0.1, 0.5, 1.5], [2.3, 1.5, 1.9], [4.6, 0.9, 1.7]] as const) if (r() < 0.8) { const [x, z] = beside(i, s * (w + d + r()), (r() - 0.5) * 2); pile(x, z, Math.min(top + 0.3 + up * r(), q.y + 0.7 + up * (0.5 + r()) + (i <= lip + 1 ? 0.8 : 0)), big * (0.8 + 0.5 * r()), yaw); } }
      // In the fall: what is left of the rim.
      const wide = rows[lip]!.left + rows[lip]!.right; for (let d = -rows[lip]!.left + 0.8; d < rows[lip]!.right - 0.4; d += wide * (0.24 + 0.2 * r())) { // On the brow, not before it: there the ground is gone, and they would stand as towers.
        const [x, z] = beside(lip, d, r() * 1.2 - 1.3), w = 1.1 + 0.9 * r(); pile(x, z, top - 0.1 + 0.55 * r(), w, yaw + 1.57); pile(x + (r() - 0.5) * w * 1.6, z + (r() - 0.5) * w * 1.6, top - 0.7 + 0.5 * r(), w * 0.8, r() * 6); }
      for (let k = 0; k < 4; k++) { const [x, z] = beside(foot, (r() - 0.5) * wide * 0.9, r() * 4); pile(x, z, rows[foot]!.y + 0.2 + 0.5 * r(), 0.7 + 0.7 * r(), yaw + 1); }
    } else for (let k = 0; k < 20; k++) {
      // Heaped highest behind it, and open to the side it leaves by.
      const a = ((k + r()) / 20 - 0.5) * 4.7, back = Math.cos(a), c = -back, s = Math.sin(a), d = (first.left + first.right) / 2 + 0.4 + 1.6 * r(), x = first.x + (c * first.dx - s * first.dz) * d, z = first.z + (c * first.dz + s * first.dx) * d;
      pile(x, z, first.y + 0.5 + Math.max(0, back) * 2.2 * (0.6 + 0.5 * r()), 1.1 + 0.7 * r(), Math.atan2(s, c)); if (r() < 0.6) pile(x + (x - first.x) * 0.35, z + (z - first.z) * 0.35, first.y + 0.2 + back, 0.9 + 0.6 * r(), r() * 6);
    }
  }
  if (f.line.mouth === 'fan' || f.line.mouth === 'crust') for (let i = rows.length - (f.line.mouth === 'fan' ? 5 : 3); i < rows.length; i++) for (const s of [-1, -0.5, 0, 0.5, 1]) {
    const q = rows[i]!, last = i >= rows.length - 2; if ((Math.abs(s) < 0.9 && !last) || r() < 0.22) continue;
    const [x, z] = beside(i, s * (s < 0 ? q.left : q.right) + (r() - 0.5) * 2.4, (r() - 0.5) * 3); pile(x, z, (f.line.mouth === 'fan' ? 0 : q.y) + 0.25 + 0.75 * r(), 0.9 + 0.9 * r(), r() * 6);
  }
  for (const stone of stones) { stone(); yield 0.5; }
  return out.length ? [part(join(...out), BLACK)] : [];
}

export interface Lava {
  readonly object: THREE.Group; readonly flows: readonly Flow[];
  /** Where smoke and steam stand over it, as whoever draws smoke wants it (frontier/puffs.ts). */
  readonly vents: readonly Item[];
  look(eye: THREE.Vector3): void;
  /** Build the rocks at the ends that are near. True while there is more. */
  work(until: number): boolean;
  dispose(): void;
}
export function* lavaSteps(land: Pick<Land, 'rivers' | 'height' | 'water'>): Steps<Lava> {
  const object = new THREE.Group(), mat = createMeltMaterial(), flows = land.rivers.filter((l) => l.kind === 'lava' && l.points.length > 1).map(flowOf), pieces: { mesh: THREE.Mesh; near: THREE.BufferGeometry; far: THREE.BufferGeometry; box: THREE.Box3 }[] = [], vents: Item[] = [], ends: { at: THREE.Vector3; prop(o: THREE.Vector3): Steps<Prop>; mesh: THREE.Mesh | null; near: boolean }[] = [];
  let slice: { e: (typeof ends)[number]; steps: Steps<Prop>; next: (() => THREE.BufferGeometry | null) | null } | null = null;
  object.name = 'lava';
  const wide = ACROSS.length + 2, v = new THREE.Vector3();
  const vent = (x: number, y: number, z: number, size: number, soot: number, tall: number): void => { vents.push({ id: -2 - vents.length, near: 0, far: 0, x, y, z, yaw: 0, sx: 1, sy: 1, sz: 1, gx: 0, gz: 0, lx: 0, lz: 0, lod: 0, hide: 0, plume: { at: [0, 0, 0], size, soot, tall }, key: 'vent', harm: 0, quiet: false }); };
  for (const f of flows) {
    yield 0; const { rows: all, lip } = rowsOf(f, land), last = all.length - 1; yield 0.5;
    for (const end of [0, 1]) { const q = all[end ? last : lip]!, half = end ? all.slice(-12) : all.slice(0, lip + 48), line = { ...f.line, head: end ? 'fork' : f.line.head, mouth: end ? f.line.mouth : 'stream' } as const; ends.push({ at: new THREE.Vector3(q.x, q.y, q.z), prop: (o) => rocksOf({ ...f, line }, half, end ? 0 : lip, land, o), mesh: null, near: false }); }
    if (f.line.head !== 'fork') vent(f.x[0]!, f.level[0]! + 0.5, f.z[0]!, 2.4, 0.75, 1.8);
    if (f.line.mouth === 'fan') for (const [m, s, size, tall] of [[16, -1.2, 1.5, 1], [21, -0.5, 2.6, 1.7], [25, 0.8, 1.8, 1], [27, 0.1, 1.2, 1], [19, 1.4, 2.0, 1.55], [12, -1.5, 1.1, 1]] as const) { const b = all[last]!, w = (f.half[f.n - 1]! + 3) * s; vent(f.x[f.n - 1]! + b.dx * m - b.dz * w, 0.1, f.z[f.n - 1]! + b.dz * m + b.dx * w, size, 0.12, tall); }
    for (let from = 0; from < last;) {
      let to = from + 1; while (to < last && all[to]!.at - all[from]!.at < PIECE) to++; if (all[last]!.at - all[to]!.at < PIECE / 3) to = last;
      const rows = to - from + 1, pos = new Float32Array(rows * wide * 3), nor = new Float32Array(rows * wide * 3), line = new Float32Array(rows * wide * 4), end = new Float32Array(rows * wide * 4), box = new THREE.Box3();
      for (let r = 0; r < rows; r++) {
        const q = all[from + r]!, up = 1 / Math.hypot(1, q.fall), mid = q.cling ? land.height(q.x, q.z) + 0.75 : 0;
        for (let k = 0; k < wide; k++) {
          const o = r * wide + k, rim = k === 0 || k === wide - 1, w = k < wide / 2 ? q.left : q.right, m = rim ? (k ? 1 : -1) * (w + SHOULDER) : ACROSS[k - 1]! * w, lean = rim ? 0.3 * Math.sign(m) : 0;
          // Spread out it lies in heaps and has no even edge.
          const x = q.x - q.dz * m, z = q.z + q.dx * m, rough = q.loose * (noise2(x * 0.21, z * 0.21) - 0.45) * 1.5, y = q.cling ? Math.max(mid - 1.9, Math.min(mid + 1, land.height(x, z) + 0.35 + 0.8 * (1 - Math.min(1, (m / w) ** 2)))) - (rim ? 0.9 : 0) : q.y + (rim ? -SINK : 0.16 * (1 - (m / w) ** 2)) + rough;
          pos.set([x, y, z], o * 3); nor.set([q.dx * q.fall * up - q.dz * lean, up, q.dz * q.fall * up + q.dx * lean], o * 3); line.set([q.run, m, w, q.crust], o * 4); end.set([q.at, q.to, q.fall, q.loose], o * 4); box.expandByPoint(v.set(x, y, z));
        }
      }
      const index = (every: number): number[] => { const out: number[] = []; for (let a = 0; a < rows - 1;) { const b = Math.min(rows - 1, a + every); for (let k = 0; k < wide - 1; k++) { const p = a * wide + k, q = b * wide + k; out.push(p, p + 1, q + 1, p, q + 1, q); } a = b; } return out; };
      const near = new THREE.BufferGeometry(); near.setAttribute('position', new THREE.BufferAttribute(pos, 3)); near.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); near.setAttribute('aLine', new THREE.BufferAttribute(line, 4)); near.setAttribute('aEnd', new THREE.BufferAttribute(end, 4));
      const far = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(near.attributes)) far.setAttribute(k, a);
      near.setIndex(index(1)); far.setIndex(index(3)); near.boundingSphere = far.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      const mesh = new THREE.Mesh(near, mat); mesh.name = 'lava'; mesh.matrixAutoUpdate = false; mesh.receiveShadow = true; object.add(mesh); pieces.push({ mesh, near, far, box });
      from = to;
    }
  }
  return {
    object, flows, vents,
    look(eye) {
      for (const q of pieces) q.mesh.geometry = q.box.distanceToPoint(eye) > PLAIN_M ? q.far : q.near;
      for (const e of ends) { e.near = e.at.distanceToSquared(eye) < SEEN_M * SEEN_M; if (e.mesh) e.mesh.visible = e.near; }
    },
    work(until) {
      for (;;) {
        if (!slice) { const e = ends.find((q) => q.near && !q.mesh); if (!e) return false; e.mesh = new THREE.Mesh(); e.mesh.visible = false; slice = { e, steps: e.prop(e.at), next: null }; }
        if (!slice.next) { const s = slice.steps.next(); if (s.done) { if (s.value.length) slice.next = propGeometrySliced(s.value); else slice = null; } if (performance.now() > until) return true; continue; }
        const geo = slice.next();
        if (geo) { const m = new THREE.Mesh(geo, toonStructureMaterial()); m.position.copy(slice.e.at); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); m.name = 'lava-rocks'; slice.e.mesh = m; object.add(m); slice = null; }
        if (performance.now() > until) return true;
      }
    },
    dispose() { object.removeFromParent(); for (const e of ends) e.mesh?.geometry.dispose(); for (const q of pieces) { q.near.dispose(); q.far.dispose(); } mat.dispose(); },
  };
}
