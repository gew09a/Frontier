import { NEAR_ON } from '@frontier/shared';
import { grownOver } from '@frontier/shared/frontline';
import * as THREE from 'three';
import type { Steps } from '../../../steps.ts';
import type { RoadLine, Site } from '@frontier/shared';
import { block, join, xf, type Paint, type Poly } from '../../materials/geo/index.ts';
import { toonStructureMaterial } from '../../materials/index.ts';
import { part, propGeometrySliced, type Prop } from '../kit/prop.ts';
import { PAL } from '../kit/palette.ts';

/**
 * Bridges over the strip of ground the land raises under a road: walls of masonry on both sides with
 * arches in them, a coping, a parapet, and piers that break the water. Between the walls the ground
 * carries one, under worn slabs. At both ends the masonry goes down (or up) with the road, so that no
 * coping hangs in the air. One geometry per bridge, made when somebody comes near.
 */
const SEEN_M = 1500, SPAN_M = 9;
const masonry: Paint = { surf: 'brick', v: 0.05, top: 0.12, c: (f) => (f.g % 5 === 0 ? PAL.stoneShade : PAL.stone), fade: [-9, -1, 0.5] };
/** What closes an arch in the back. Under a low bridge over a brook it is simply dark. A high one over a gorge stands on ground as well (the land is raised under the road), so nobody can see through: there it is a wall with blind arches, darker towards the crown. Black sheets of fifty metres are not (the owner, 2 January). */
const HIGH_M = 6, /** So far above the bed the lower arches of a high one end. */ LOW_M = 13, blind: Paint = { surf: 'brick', v: 0.05, top: 0, c: (f) => (f.g % 4 === 0 ? '#3f3a32' : '#494339') }, shade: Paint = { surf: 'brick', v: 0.04, top: 0, c: () => '#1b1917' }, black: Paint = { c: '#0b0c0e', surf: 'none', v: 0, top: 0 };
const ashlar: Paint = { surf: 'stone', v: 0.07, top: 0.16, c: (f) => (f.g % 4 === 0 ? PAL.stoneShade : '#857d6b') };

/** `half`: from the middle of the road to the outer face; the deck is at 0, the arches go down to `deep`. */
export function bridgeProp(length: number, half: number, road: number, deep: number): Prop {
  const n = Math.max(1, Math.round(length / SPAN_M)), span = length / n, wall: Poly[] = [], ring: Poly[] = [], dark: Poly[] = [], under: Poly[] = [], top: Poly[] = [], R = Math.min(span * 0.38, 3.6), crown = -1.0, spring = crown - R, steps = 10;
  for (const side of [-1, 1]) {
    const face = side * half, back = side * (half - (deep > HIGH_M ? /* The steep ground beside the road comes out as far as this. */ 0.45 : 1.5));
    for (let i = 0; i < n; i++) {
      const z = (i + 0.5) * span - length / 2, p: number[] = [], f: number[] = [], g: number[] = [];
      // The wall around one arch: from the curve up to the deck, and the piers beside it.
      const quad = (a: number[], b: number[], c: number[], d: number[], k: number): void => { const o = p.length / 3; p.push(...a, ...b, ...c, ...d); if (side > 0) f.push(o, o + 1, o + 2, o, o + 2, o + 3); else f.push(o, o + 2, o + 1, o, o + 3, o + 2); g.push(k, k); };
      const at = (k: number): [number, number] => { const a = Math.PI * (1 - k / steps); return [z + Math.cos(a) * R, spring + Math.sin(a) * R]; };
      for (let k = 0; k < steps; k++) { const [z0, y0] = at(k), [z1, y1] = at(k + 1); quad([face, y0, z0], [face, 0, z0], [face, 0, z1], [face, y1, z1], k); quad([face, y0, z0], [face, y1, z1], [back, y1, z1], [back, y0, z0], 20 + k); }
      quad([face, -deep, z - span / 2], [face, 0, z - span / 2], [face, 0, z - R], [face, -deep, z - R], 40); quad([face, -deep, z + R], [face, 0, z + R], [face, 0, z + span / 2], [face, -deep, z + span / 2], 41);
      quad([face, -deep, z - R], [face, spring, z - R], [back, spring, z - R], [back, -deep, z - R], 42); quad([back, -deep, z + R], [back, spring, z + R], [face, spring, z + R], [face, -deep, z + R], 43);
      // A high one has a lower row of arches, level with the piers, and the river comes out of their shade.
      if (deep > HIGH_M * 3) {
        const foot = LOW_M - R - deep, cap = LOW_M + 1.3 - deep, inner = side * (half - 0.5), low = (k: number): [number, number] => { const b = Math.PI * (1 - k / steps); return [z + Math.cos(b) * R, foot + Math.sin(b) * R]; };
        for (let k = 0; k < steps; k++) { const [z0, y0] = low(k), [z1, y1] = low(k + 1); quad([face, y0, z0], [face, cap, z0], [face, cap, z1], [face, y1, z1], 50 + k); quad([face, y0, z0], [face, y1, z1], [inner, y1, z1], [inner, y0, z0], 70 + k); }
        under.push(xf(block(0.06, LOW_M + 0.1, R * 2 + 0.1, { bev: 0, y0: 0 }), { p: [inner, -deep, z] })); ring.push(xf(block(1.9, 0.4, R * 2 + 0.3, { bev: 0.08, y0: 0 }), { p: [side * (half - 0.8), cap - 0.1, z] }));
        for (let k = 0; k <= 8; k++) { const b = (Math.PI * k) / 8; ring.push(xf(block(0.34, 0.62, 0.72 * (R / 3), { bev: 0.05, y0: -0.31 }), { p: [face, foot + Math.sin(b) * (R + 0.22), z - Math.cos(b) * (R + 0.22)], r: [b - Math.PI / 2, 0, 0] })); }
      }
      wall.push({ p, f, g });
      // It is dark in there.
      const up = deep > HIGH_M * 3 ? LOW_M + 1.2 : 0; dark.push(xf(block(0.06, deep + crown + 0.2 - up, R * 2 + 0.2, { bev: 0, y0: 0 }), { p: [back, up - deep, z] }));
      // Wedge stones round the arch, each a little out of line.
      for (let k = 0; k <= 8; k++) { const a = (Math.PI * k) / 8; ring.push(xf(block(0.34, 0.62, 0.72 * (R / 3), { bev: 0.05, y0: -0.31 }), { p: [face, spring + Math.sin(a) * (R + 0.22), z - Math.cos(a) * (R + 0.22)], r: [a - Math.PI / 2, 0, 0] })); }
      // Breakwaters up- and downstream of every pier.
      if (i > 0) ring.push(xf(block(1.7, deep - 1.6, 1.7, { bev: 0.12, tx: 0.8, tz: 0.8 }), { p: [side * (half + 0.15), -deep, z - span / 2], r: [0, Math.PI / 4, 0] }));
    }
    top.push(xf(block(half - road + 0.5, 0.34, length - 2.8, { bev: 0.1, y0: -0.31 }), { p: [side * ((half + road) / 2 + 0.05), 0, 0] }), xf(block(0.5, 0.24, length + 0.8, { bev: 0.05, y0: 0 }), { p: [side * (half - 0.1), 0.92, 0] }));
    for (let k = 0, m = Math.round(length / 1.5); k < m; k++) top.push(xf(block(0.36, 0.92, length / m - 0.04, { bev: 0.03 }), { p: [side * (half - 0.1), 0, ((k + 0.5) / m - 0.5) * length] }));
    // Posts where the bridge begins and ends.
    for (const e of [-1, 1]) top.push(xf(block(0.9, 1.6, 0.9, { bev: 0.07, tx: 0.88, tz: 0.88 }), { p: [side * (half - 0.05), -0.3, (e * length) / 2] }), xf(block(1.1, 0.26, 1.1, { bev: 0.08, tx: 0.6, tz: 0.6 }), { p: [side * (half - 0.05), 1.28, (e * length) / 2] }));
  }
  // The slabs one walks on, three in a row and no joint in line with the next. Towards both ends more and more of them are gone, and the last lie singly in the earth of the road.
  for (let k = 0, m = Math.round(length / 1.3), w = road * 2; k < m; k++) {
    const a = -road + w * (0.3 + ((k * 7) % 5) * 0.035), b = a + w * (0.32 + ((k * 3) % 4) * 0.03), l = length / m, end = Math.min(k, m - 1 - k);
    [[-road, a], [a, b], [b, road]].forEach(([x0, x1], q) => {
      const wide = x1! - x0! - 0.04, mid = (x0! + x1!) / 2, z = ((k + 0.5) / m - 0.5) * length, low = ((k * 5 + (x0! > 0 ? 2 : 0)) % 4) * 0.007;
      if (end > 2) { top.push(xf(block(wide, 0.2, l - 0.04, { bev: 0.035, y0: -0.2 }), { p: [mid, 0.035 - low, z] })); return; }
      // The last three rows: pieces of slabs, hardly out of the ground, and none at the side, where the earth of the road is lower.
      if (q !== 1 && end < 2) return;
      const part_ = 0.42 + 0.12 * end + 0.1 * ((k + q) % 2); if ((k * 7 + q * 5) % 5 > end + 1) return;
      top.push(xf(block(wide * part_, 0.2, l * (0.5 + 0.12 * end), { bev: 0.07, y0: -0.2 }), { p: [mid + (((k * 3 + q) % 3) - 1) * wide * 0.16, 0.012 + 0.006 * end, z], r: [0, (((k * 5 + q * 2) % 5) - 2) * 0.16, 0] }));
    });
  }
  for (const e of [-1, 1]) for (let q = 0; q < 6; q++) { const t = (q * 0.37 + (e > 0 ? 0.13 : 0.5)) % 1; top.push(xf(block(0.42 + 0.4 * t, 0.2, 0.36 + 0.3 * ((q * 0.61) % 1), { bev: 0.07, y0: -0.2 }), { p: [(((q * 0.618 + (e > 0 ? 0.2 : 0)) % 1) - 0.5) * road, 0.012 - 0.004 * q, e * (length / 2 - 0.4 + q * 0.7)], r: [0, t * 1.2 - 0.6, 0] })); }
  return [part(join(...wall), masonry), part(join(...ring, ...top), ashlar), part(join(...dark), deep > HIGH_M ? blind : black), ...(under.length ? [part(join(...under), shade)] : [])];
}

export interface Bridges { readonly object: THREE.Group; look(eye: THREE.Vector3): void; work(until: number): boolean; dispose(): void }

export function createBridges(sites: readonly Site[], roads: readonly RoadLine[], height: (x: number, z: number) => number): Bridges {
  const object = new THREE.Group(), bridges = sites.filter((s) => s.kind === 'bridge' && !(NEAR_ON && grownOver(s.x, s.z))), off = (s: Site): number => (s.level === undefined ? 0 : Math.abs(s.level - height(s.x, s.z)));
  // Where two roads come together at a river each of them asks for a bridge: the one stands that the ground belongs to.
  const all = bridges.filter((s, i) => !bridges.some((o, k) => o !== s && Math.hypot(o.x - s.x, o.z - s.z) < 9 && (off(o) < off(s) - 0.02 || (Math.abs(off(o) - off(s)) <= 0.02 && k < i)))).map((s) => ({ s, mesh: null as THREE.Mesh | null, near: false }));
  object.name = 'bridges';
  const halfOf = (s: Site): number => { let best = 1e9, half = 2.5; for (const r of roads) for (const p of r.points) { const d = (p.x - s.x) ** 2 + (p.z - s.z) ** 2; if (d < best) { best = d; half = r.half; } } return half; };
  let job: Steps<void> | null = null;
  function* raise(b: (typeof all)[number]): Steps<void> {
    const { s } = b, y = s.level ?? height(s.x, s.z), half = halfOf(s), sx = Math.cos(s.yaw), sz = -Math.sin(s.yaw);
    // Down into the bed, whatever that is on either side.
    let bed = y - 3; for (const k of [-1, 1]) for (const t of [-0.5, -0.25, 0, 0.25, 0.5]) bed = Math.min(bed, height(s.x + sx * k * (half + 6) + Math.sin(s.yaw) * t * 2 * s.r, s.z + sz * k * (half + 6) + Math.cos(s.yaw) * t * 2 * s.r));
    const prop = bridgeProp(s.r * 2 + 3, half + 2.9, half + 0.35, y - bed + 1);
    yield 0.2;
    const slice = propGeometrySliced(prop);
    let geo = slice();
    while (!geo) { yield 0.5; geo = slice(); }
    // As the road goes on beyond the river, so does what is built along it; and where the bank is higher beside it, the slabs lie on the bank.
    const at = geo.getAttribute('position') as THREE.BufferAttribute, n = Math.ceil(s.r + 3), W = Math.ceil((half + 3.4) * 2), row = W * 2 + 1, sn = Math.sin(s.yaw), cs = Math.cos(s.yaw), rise = new Float32Array((n * 2 + 1) * row);
    for (let i = 0; i <= n * 2; i++) { const t = i - n, mid = Math.max(-3, Math.min(3, height(s.x + sn * t, s.z + cs * t) - y)); for (let k = 0; k < row; k++) { const u = (k - W) / 2, there = height(s.x + sn * t + cs * u, s.z + cs * t - sn * u) - y; rise[i * row + k] = Math.max(mid, Math.min(mid + 0.9, there)); } yield 0.05; }
    for (let i = 0; i < at.count; i++) { const t = Math.max(0, Math.min(n * 2 - 0.001, at.getZ(i) + n)), u = Math.max(0, Math.min(row - 1.001, at.getX(i) * 2 + W)), a = Math.floor(t), b = Math.floor(u), f = t - a, g = u - b, o = a * row + b; at.setY(i, at.getY(i) + (rise[o]! * (1 - g) + rise[o + 1]! * g) * (1 - f) + (rise[o + row]! * (1 - g) + rise[o + row + 1]! * g) * f); }
    const m = new THREE.Mesh(geo, toonStructureMaterial());
    m.position.set(s.x, y, s.z); m.rotation.y = s.yaw; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); m.name = 'bridge';
    b.mesh = m; object.add(m);
  }
  return {
    object,
    look(eye) { for (const b of all) { b.near = (b.s.x - eye.x) ** 2 + (b.s.z - eye.z) ** 2 < SEEN_M * SEEN_M; if (b.mesh) b.mesh.visible = b.near; } },
    work(until) {
      for (;;) {
        if (!job) { const b = all.find((o) => o.near && !o.mesh); if (!b) return false; job = raise(b); }
        if (job.next().done) job = null;
        if (performance.now() > until) return true;
      }
    },
    dispose() { object.removeFromParent(); for (const b of all) b.mesh?.geometry.dispose(); },
  };
}
