import * as THREE from 'three';
import { giants } from '@frontier/shared';
import type { Steps } from '../../../steps.ts';
import { clamp01, dice, layerOf, lerp3, mix, smooth, tone, type Skin, type Tone } from './skin.ts';
import { ringsOf } from './trunk.ts';

/** The crown: boughs that leave the limbs, and at the end of each a heap of leaves as large as a hill. */
export interface Heap { x: number; y: number; z: number; /** Half as broad and half as high as it is. */ r: number; h: number; /** How much of the light from above gets to it: 1 with nothing over it. */ open: number; id: number }
const TAU = Math.PI * 2;
const PAINT: Readonly<Record<giants.Season, readonly [Tone, Tone, Tone]>> = {
  green: [tone('#2f5a2a'), tone('#5f9437'), tone('#a5c552')], new: [tone('#5a7d2c'), tone('#a3c545'), tone('#dbe579')], gold: [tone('#8a5a1c'), tone('#d99a2a'), tone('#f6cf62')], copper: [tone('#6f2f22'), tone('#b4553a'), tone('#e39a62')],
  silver: [tone('#6f7c74'), tone('#a9b6a9'), tone('#e2e8dc')], violet: [tone('#4a3378'), tone('#8160b8'), tone('#c4a2e0')], bare: [tone('#6f7c74'), tone('#a9b6a9'), tone('#e2e8dc')], half: [tone('#4f6a2f'), tone('#93a045'), tone('#d8c878')], fallen: [tone('#2f5a2a'), tone('#5f9437'), tone('#a5c552')],
};
const WOOD = tone('#7d6f64'), WOOD_UP = tone('#a3957f'), WOOD_LOW = tone('#453c42');

export interface Bough { points: { x: number; y: number; z: number; r: number }[] }
/** Where the boughs go and the heaps lie, the same for near and far. */
export function crownOf(f: giants.Form): { heaps: Heap[]; boughs: Bough[] } {
  const heaps: Heap[] = [], boughs: Bough[] = [], v = f.giant.high / 320, { x: X, z: Z } = f.giant; let id = 0;
  if (f.giant.season === 'bare') return { heaps, boughs };
  const heap = (x: number, y: number, z: number, r: number): void => { id++; heaps.push({ x, y, z, r: r * v * (0.88 + 0.26 * dice(id * 3.3)), h: r * v * (0.46 + 0.14 * dice(id * 5.9)), open: 1, id }); };
  f.strands.forEach((s, n) => {
    const rings = ringsOf(f, s, s.leaves + 0.4, s.knots.length - 1, 4), l = rings.length - 1, tip = rings[l]!, out = Math.hypot(tip.x - X, tip.z - Z), far = Math.min(1, out / (110 * v));
    heap(tip.x, tip.y + 3, tip.z, 22);
    for (let b = 0; b < 6; b++) {
      const m = mix(0.30, 0.90, (b + 0.5 * dice(n * 7 + b)) / 5.5), q = rings[Math.round(m * l)]!, side = b % 2 ? 1 : -1, turn = side * mix(1.15, 0.6, m) * (0.8 + 0.4 * dice(n * 3 + b * 5)), c = Math.cos(turn), d = Math.sin(turn), lx = q.tx, lz = q.tz, w = Math.hypot(lx, lz) || 1, dx = (lx * c + lz * d) / w, dz = (lz * c - lx * d) / w, long = mix(44, 27, m) * v * (0.8 + 0.45 * dice(n + b * 9)) * mix(0.75, 1, far), rise = mix(0.30, 0.62, dice(n * 5 + b * 2)) * long;
      const ex = q.x + dx * long, ey = q.y + rise, ez = q.z + dz * long, r = Math.min(q.r * 0.62, 2.6 * v);
      boughs.push({ points: [{ x: q.x, y: q.y, z: q.z, r }, { x: q.x + dx * long * 0.45, y: q.y + rise * 0.28, z: q.z + dz * long * 0.45, r: r * 0.66 }, { x: ex, y: ey, z: ez, r: r * 0.2 }] });
      heap(ex, ey + 2, ez, mix(24, 19, m));
      if (b % 3 === 1) heap(q.x + dx * long * 0.4, q.y + rise * 0.5 + 12 * v, q.z + dz * long * 0.4, 17);
    }
  });
  // What closes her at the top.
  const y = f.y + f.giant.high, lean = f.giant.lean; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = Math.sqrt(i / 9) * 46 * v; heap(X + lean[0] + Math.sin(a) * r, y - 15 * v - r * 0.42, Z + lean[1] + Math.cos(a) * r, 22); }
  for (const a of heaps) { let over = 0; for (const b of heaps) if (b !== a && b.y > a.y + 4) { const d = Math.hypot(a.x - b.x, a.z - b.z); over += clamp01(1 - d / (a.r + b.r) * 1.15); } a.open = Math.exp(-over * 0.62); }
  return { heaps, boughs };
}

/** The boughs belong to the wood of the trunk. */
export function boughSkin(boughs: readonly Bough[], skin: Skin, round: number): void {
  const layer = layerOf('bark');
  for (const { points: [a, b, c] } of boughs) {
    const rows: number[][] = [], N = round > 5 ? 5 : 2;
    for (let j = 0; j <= N; j++) {
      const t = j / N, u = 1 - t, x = u * u * a!.x + 2 * u * t * b!.x + t * t * c!.x, y = u * u * a!.y + 2 * u * t * b!.y + t * t * c!.y, z = u * u * a!.z + 2 * u * t * b!.z + t * t * c!.z, r = u * u * a!.r + 2 * u * t * b!.r + t * t * c!.r, tx = c!.x - a!.x, ty = c!.y - a!.y, tz = c!.z - a!.z, l = Math.hypot(tx, ty, tz) || 1, h = Math.hypot(tx, tz) || 1, sx = tz / h, sz = -tx / h, ux = -sz * ty / l, uy = (sz * tx - sx * tz) / l, uz = sx * ty / l, row: number[] = [], k0 = uy < 0 ? -1 : 1;
      for (let i = 0; i <= round; i++) { const w = ((i % round) / round) * TAU, p = Math.cos(w), q = Math.sin(w) * k0; row.push(skin.corner(x + (sx * p + ux * q) * r, y + uy * q * r, z + (sz * p + uz * q) * r, lerp3(WOOD_LOW, WOOD_UP, 0.5 + 0.5 * uy * q), (i / round) * 3, t * l * 0.5, (i / round), t * l / 14, 0.4, layer)); }
      rows.push(row);
    }
    for (let j = 1; j < rows.length; j++) for (let i = 0; i < round; i++) skin.square(rows[j - 1]![i]!, rows[j]![i]!, rows[j]![i + 1]!, rows[j - 1]![i + 1]!);
  }
  void WOOD;
}

/** So many cards to a heap, and how large they are for its size. */
export interface Foliage { cards: number; size: number; /** Shoots that hang from her. */ hanging: boolean }
export const FOLIAGE: Readonly<Record<'near' | 'far', Foliage>> = { near: { cards: 120, size: 0.40, hanging: true }, far: { cards: 30, size: 0.72, hanging: false } };

export function* leafSteps(f: giants.Form, heaps: readonly Heap[], o: Foliage): Steps<THREE.BufferGeometry> {
  const vines = o.hanging ? hangings(f, heaps) : [], most = heaps.length * o.cards + vines.reduce((n, v) => n + v.n, 0), pos = new Float32Array(most * 12), nor = new Int8Array(most * 16), col = new Float32Array(most * 12), leaf = new Float32Array(most * 16), idx = new Uint32Array(most * 6), [low, body, light] = PAINT[f.giant.season]; let n = 0;
  const middle = f.y + f.giant.high * 0.66, spread = f.giant.high * 0.42;
  /** One card: its middle, half its size, which way it looks, how it is turned in its plane, and the middle of what it belongs to. */
  const card = (x: number, y: number, z: number, half: number, nx: number, ny: number, nz: number, roll: number, hx: number, hy: number, hz: number, hr: number, hh: number, c: readonly number[], thin: number, tile: number, long = 1): void => {
    let ax = nz, az = -nx; const ay = 0, l = Math.hypot(ax, az); if (l < 1e-3) { ax = 1; az = 0; } else { ax /= l; az /= l; }
    const bx = ny * az - nz * ay, by = nz * ax - nx * az, bz = nx * ay - ny * ax, p = Math.cos(roll), q = Math.sin(roll), i = n * 4;
    for (let k = 0; k < 4; k++) {
      const u = k === 0 || k === 3 ? -1 : 1, w = k < 2 ? -1 : 1, s = (u * p - w * q) * half, t = (u * q + w * p) * half * long, px = x + ax * s + bx * t, py = y + ay * s + by * t, pz = z + az * s + bz * t, j = (i + k) * 3;
      pos[j] = px; pos[j + 1] = py; pos[j + 2] = pz; col[j] = c[0]!; col[j + 1] = c[1]!; col[j + 2] = c[2]!;
      // Lit as the heap it is part of, and a little as the whole crown.
      let ox = (px - hx) / hr, oy = (py - hy) / hh, oz = (pz - hz) / hr; const e = Math.hypot(ox, oy, oz) || 1; ox = ox / e + (hx - f.giant.x) / spread * 0.5; oy = oy / e + (hy - middle) / spread * 0.4; oz = oz / e + (hz - f.giant.z) / spread * 0.5; const g = Math.hypot(ox, oy, oz) || 1, m = (i + k) * 4;
      nor[m] = (ox / g) * 127; nor[m + 1] = (oy / g) * 127; nor[m + 2] = (oz / g) * 127; leaf[m] = (tile + (u + 1) / 2 * 0.98 + 0.01) / 2; leaf[m + 1] = 0.01 + 0.98 * (1 - (w + 1) / 2); leaf[m + 2] = tile; leaf[m + 3] = thin;
    }
    const q6 = n * 6; idx[q6] = i; idx[q6 + 1] = i + 1; idx[q6 + 2] = i + 2; idx[q6 + 3] = i; idx[q6 + 4] = i + 2; idx[q6 + 5] = i + 3; n++;
  };
  for (const h of heaps) {
    const hue = dice(h.id * 4.7), own = 0.86 + 0.28 * dice(h.id * 9.1);
    for (let i = 0; i < o.cards; i++) {
      const k = h.id * 131 + i, up = 1 - 2 * ((i + 0.5) / o.cards), a = i * 2.39996 + h.id, w = Math.sqrt(1 - up * up), deep = mix(0.52, 1.0, Math.sqrt(dice(k * 1.3))), jx = (dice(k * 2.1) - 0.5) * 0.24, jz = (dice(k * 3.7) - 0.5) * 0.24, nx = Math.sin(a) * w, nz = Math.cos(a) * w;
      // Flat below, heaped above, as leaves lie on a bough.
      const y = up < 0 ? up * 0.62 : up, x = h.x + (nx * deep + jx) * h.r, z = h.z + (nz * deep + jz) * h.r, yy = h.y + y * deep * h.h, half = h.r * o.size * (0.8 + 0.45 * dice(k * 5.3));
      let vx = nx * 0.8 + (dice(k * 7.1) - 0.5) * 1.1, vy = up * 0.9 + 0.35 + (dice(k * 8.3) - 0.5) * 0.7, vz = nz * 0.8 + (dice(k * 9.7) - 0.5) * 1.1; const l = Math.hypot(vx, vy, vz) || 1; vx /= l; vy /= l; vz /= l;
      const top = 0.5 + 0.5 * y, sun = clamp01(top * 0.75 + (deep - 0.6) * 0.6), c = lerp3(lerp3(low, body, smooth(0.05, 0.62, sun + hue * 0.18)), light, smooth(0.62, 1.08, sun + (dice(k * 6.1) - 0.5) * 0.3) * 0.72, own * mix(0.50, 1, h.open) * mix(0.55, 1, smooth(0.5, 0.95, deep)) * mix(0.72, 1, top));
      card(x, yy, z, half, vx, vy, vz, dice(k * 4.9) * TAU, h.x, h.y - h.h * 0.35, h.z, h.r, h.h, c, mix(0.25, 1, h.open) * mix(0.35, 1, smooth(0.6, 1, deep)), 0);
    }
    if (h.id % 6 === 0) yield h.id / heaps.length;
  }
  for (const v of vines) for (let i = 0; i < v.n; i++) { const t = (i + 0.5) / v.n, a = dice(v.id * 3 + i) * TAU, half = mix(4.6, 1.8, t) * v.r; card(v.x + Math.sin(t * 5 + v.id) * 1.4, v.y - t * v.long, v.z + Math.cos(t * 4 + v.id) * 1.4, half, Math.sin(a), 0.12, Math.cos(a), 0, v.x, v.y - t * v.long, v.z, 6, 6, lerp3(low, body, 0.5 + 0.5 * dice(i + v.id * 7), mix(0.7, 1, t)), 0.8, 1, 1.5); }
  yield 1;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, n * 12), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor.slice(0, n * 16), 4, true)); g.setAttribute('color', new THREE.BufferAttribute(col.slice(0, n * 12), 3)); g.setAttribute('aLeaf', new THREE.BufferAttribute(leaf.slice(0, n * 16), 4)); g.setIndex(new THREE.BufferAttribute(idx.slice(0, n * 6), 1)); g.computeBoundingSphere();
  return g;
}

/** Shoots as long as a church is high, hanging out of the lower heaps into the light under her. */
function hangings(f: giants.Form, heaps: readonly Heap[]): { x: number; y: number; z: number; long: number; n: number; r: number; id: number }[] {
  const v = f.giant.high / 320, low = heaps.filter((h) => h.y < f.y + f.giant.high * 0.68 && Math.hypot(h.x - f.giant.x, h.z - f.giant.z) > 34 * v).sort((a, b) => dice(a.id) - dice(b.id)).slice(0, 30);
  return low.map((h, i) => { const long = mix(26, 78, dice(i * 7.3) ** 1.6) * v; return { x: h.x + (dice(i) - 0.5) * h.r, y: h.y - h.h * 0.3, z: h.z + (dice(i * 3) - 0.5) * h.r, long, n: Math.round(long / 4.2), r: 0.8 + 0.5 * dice(i * 5), id: i }; });
}
