import * as THREE from 'three';
import { giants } from '@frontier/shared';
import type { Steps } from '../../../steps.ts';
import { clamp01, dice, layerOf, lerp3, mix, smooth, tone, type Skin, type Tone } from './skin.ts';
import { hideOf, ringsOf } from './trunk.ts';

/** The crown: boughs that leave the limbs, and at the end of each a heap of leaves as large as a hill. */
export interface Heap { x: number; y: number; z: number; /** Half as broad and half as high as it is. */ r: number; h: number; /** How much of the light from above gets to it: 1 with nothing over it. */ open: number; id: number }
const TAU = Math.PI * 2;
const PAINT: Readonly<Record<giants.Season, readonly [Tone, Tone, Tone]>> = {
  green: [tone('#1d3d2a'), tone('#456f36'), tone('#8fa94a')], new: [tone('#5a7d2c'), tone('#a3c545'), tone('#dbe579')], gold: [tone('#8a5a1c'), tone('#d99a2a'), tone('#f6cf62')], copper: [tone('#6f2f22'), tone('#b4553a'), tone('#e39a62')],
  silver: [tone('#6f7c74'), tone('#a9b6a9'), tone('#e2e8dc')], violet: [tone('#4a3378'), tone('#8160b8'), tone('#c4a2e0')], bare: [tone('#6f7c74'), tone('#a9b6a9'), tone('#e2e8dc')], half: [tone('#4f6a2f'), tone('#93a045'), tone('#d8c878')], fallen: [tone('#2f5a2a'), tone('#5f9437'), tone('#a5c552')],
};
const WOOD_UP = tone('#a3957f'), WOOD_LOW = tone('#453c42');

export interface Bough { points: { x: number; y: number; z: number; r: number }[] }
/** Where the boughs go and the heaps lie, the same for near and far. */
export function crownOf(f: giants.Form): { heaps: Heap[]; boughs: Bough[] } {
  const heaps: Heap[] = [], boughs: Bough[] = [], v = f.giant.high / 320, { x: X, z: Z } = f.giant; let id = 0;
  /** Without leaves one sees every twig, so there have to be some: three to a bough, and three to each of those. */
  const bare = f.giant.season === 'bare', twigs = (b: Bough, deep: number, n: number): void => { const [a, m, c] = b.points as [Bough['points'][0], Bough['points'][0], Bough['points'][0]]; for (let i = 0; i < 4; i++) { const t = 0.35 + 0.17 * i, u = 1 - t, k = n * 7 + i * 3 + deep * 31, long = Math.hypot(c.x - a.x, c.y - a.y, c.z - a.z) * (0.62 - 0.09 * i), dx = c.x - a.x, dz = c.z - a.z, l = Math.hypot(dx, dz) || 1, w = (i % 2 ? 1 : -1) * (0.6 + 0.5 * dice(k)), ex = (dx * Math.cos(w) + dz * Math.sin(w)) / l, ez = (dz * Math.cos(w) - dx * Math.sin(w)) / l, up = 0.25 + 0.75 * dice(k * 3), o = { x: u * u * a.x + 2 * u * t * m.x + t * t * c.x, y: u * u * a.y + 2 * u * t * m.y + t * t * c.y, z: u * u * a.z + 2 * u * t * m.z + t * t * c.z, r: Math.max(0.12, a.r * u * 0.7) }, q: Bough = { points: [o, { x: o.x + ex * long * 0.5, y: o.y + up * long * 0.22, z: o.z + ez * long * 0.5, r: o.r * 0.55 }, { x: o.x + ex * long, y: o.y + up * long * 0.7, z: o.z + ez * long, r: 0.05 }] }; boughs.push(q); if (deep) twigs(q, deep - 1, k); } };
  const heap = (x: number, y: number, z: number, r: number): void => { if (bare) return; id++; heaps.push({ x, y, z, r: r * v * (0.88 + 0.26 * dice(id * 3.3)), h: r * v * (0.46 + 0.14 * dice(id * 5.9)), open: 1, id }); };
  f.strands.forEach((s, n) => {
    const rings = ringsOf(f, s, s.leaves + 0.4, s.knots.length - 1, 4), l = rings.length - 1, tip = rings[l]!, out = Math.hypot(tip.x - X, tip.z - Z), far = Math.min(1, out / (110 * v));
    heap(tip.x, tip.y + 3, tip.z, 20);
    for (let b = 0; b < 8; b++) {
      const m = mix(0.24, 0.92, (b + 0.5 * dice(n * 7 + b)) / 7.5), q = rings[Math.round(m * l)]!, side = b % 2 ? 1 : -1, turn = side * mix(1.15, 0.6, m) * (0.8 + 0.4 * dice(n * 3 + b * 5)), c = Math.cos(turn), d = Math.sin(turn), lx = q.tx, lz = q.tz, w = Math.hypot(lx, lz) || 1, dx = (lx * c + lz * d) / w, dz = (lz * c - lx * d) / w, long = mix(44, 27, m) * v * (0.8 + 0.45 * dice(n + b * 9)) * mix(0.75, 1, far), rise = mix(0.30, 0.62, dice(n * 5 + b * 2)) * long;
      const ex = q.x + dx * long, ey = q.y + rise, ez = q.z + dz * long, r = Math.min(q.r * 0.62, 2.6 * v);
      boughs.push({ points: [{ x: q.x, y: q.y, z: q.z, r }, { x: q.x + dx * long * 0.45, y: q.y + rise * 0.28, z: q.z + dz * long * 0.45, r: r * 0.66 }, { x: ex, y: ey, z: ez, r: r * 0.2 }] }); if (bare) twigs(boughs[boughs.length - 1]!, 1, n * 20 + b);
      heap(ex, ey + 2, ez, mix(24, 16, m) * (0.72 + 0.5 * dice(n * 13 + b * 7)));
      if (b % 3 === 1) heap(q.x + dx * long * 0.4, q.y + rise * 0.5 + 12 * v, q.z + dz * long * 0.4, 17);
    }
  });
  // What closes her at the top.
  const y = f.y + f.giant.high, lean = f.giant.lean; for (let i = 0; i < 27; i++) { const a = i * 2.4 + 0.4, r = Math.sqrt(i / 27) * 104 * v; heap(X + lean[0] + Math.sin(a) * r, y - 14 * v - r * r * 0.0060 / v - 11 * dice(i * 3.7), Z + lean[1] + Math.cos(a) * r, 15 + 9 * dice(i * 5.1)); }
  for (const a of heaps) { let over = 0; for (const b of heaps) if (b !== a && b.y > a.y + 4) { const d = Math.hypot(a.x - b.x, a.z - b.z); over += clamp01(1 - d / (a.r + b.r) * 1.15); } a.open = Math.exp(-over * 0.62); }
  return { heaps, boughs };
}

/** The boughs belong to the wood of the trunk. */
export function boughSkin(boughs: readonly Bough[], skin: Skin, round: number, season: giants.Season): void {
  const layer = layerOf('bark'), { ridge, wet } = hideOf(season), pale = season === 'bare';
  for (const { points: [a, b, c] } of boughs) {
    // From afar a twig is thinner than a point of the picture, and only flickers.
    if (round < 4 && a!.r < 0.34) continue;
    const rows: number[][] = [], N = round > 5 && a!.r > 0.8 ? 5 : 2, corners = a!.r > 0.8 ? round : 3;
    for (let j = 0; j <= N; j++) {
      const t = j / N, u = 1 - t, x = u * u * a!.x + 2 * u * t * b!.x + t * t * c!.x, y = u * u * a!.y + 2 * u * t * b!.y + t * t * c!.y, z = u * u * a!.z + 2 * u * t * b!.z + t * t * c!.z, r = u * u * a!.r + 2 * u * t * b!.r + t * t * c!.r, tx = c!.x - a!.x, ty = c!.y - a!.y, tz = c!.z - a!.z, l = Math.hypot(tx, ty, tz) || 1, h = Math.hypot(tx, tz) || 1, sx = tz / h, sz = -tx / h, ux = -sz * ty / l, uy = (sz * tx - sx * tz) / l, uz = sx * ty / l, row: number[] = [], k0 = uy < 0 ? -1 : 1;
      for (let i = 0; i <= corners; i++) { const w = ((i % corners) / corners) * TAU, p = Math.cos(w), q = Math.sin(w) * k0; row.push(skin.corner(x + (sx * p + ux * q) * r, y + uy * q * r, z + (sz * p + uz * q) * r, lerp3(pale ? wet : WOOD_LOW, pale ? ridge : WOOD_UP, 0.5 + 0.5 * uy * q), (i / corners) * 3, t * l * 0.5, (i / corners), t * l / 14, 0.4, layer)); }
      skin.seam(row[0]!, row[corners]!); rows.push(row);
    }
    for (let j = 1; j < rows.length; j++) for (let i = 0; i < corners; i++) skin.square(rows[j - 1]![i]!, rows[j - 1]![i + 1]!, rows[j]![i + 1]!, rows[j]![i]!);
  }
}

export interface Foliage { /** Tufts to a heap of middling size, cards to a tuft, how large a card is for its tuft and a tuft for its heap. */ puffs: number; cards: number; size: number; tuft: number; /** Shoots that hang from her. */ hanging: boolean }
export const FOLIAGE: Readonly<Record<'near' | 'lean' | 'far', Foliage>> = { near: { puffs: 13, cards: 13, size: 0.50, tuft: 1.04, hanging: true }, lean: { puffs: 10, cards: 7, size: 0.68, tuft: 1.05, hanging: true }, far: { puffs: 10, cards: 7, size: 0.64, tuft: 1.05, hanging: false } };

export function* leafSteps(f: giants.Form, heaps: readonly Heap[], o: Foliage): Steps<THREE.BufferGeometry> {
  const vines = o.hanging ? hangings(f, heaps) : [], most = heaps.reduce((n, h) => n + Math.max(4, Math.round(o.puffs * (h.r / 20) ** 2)) * o.cards, 0) + vines.reduce((n, v) => n + v.n, 0), pos = new Float32Array(most * 12), nor = new Int8Array(most * 16), col = new Float32Array(most * 12), leaf = new Float32Array(most * 16), idx = new Uint32Array(most * 6), [low, body, light] = PAINT[f.giant.season]; let n = 0;
  const middle = f.y + f.giant.high * 0.66, spread = f.giant.high * 0.42;
  /** One card: its middle, half its size, which way it looks, how it is turned in its plane, and the middle of what it belongs to. */
  const card = (x: number, y: number, z: number, half: number, nx: number, ny: number, nz: number, roll: number, hx: number, hy: number, hz: number, hr: number, hh: number, gx: number, gy: number, gz: number, c: readonly number[], thin: number, tile: number, long = 1): void => {
    let ax = nz, az = -nx; const ay = 0, l = Math.hypot(ax, az); if (l < 1e-3) { ax = 1; az = 0; } else { ax /= l; az /= l; }
    const bx = ny * az - nz * ay, by = nz * ax - nx * az, bz = nx * ay - ny * ax, p = Math.cos(roll), q = Math.sin(roll), i = n * 4;
    for (let k = 0; k < 4; k++) {
      const u = k === 0 || k === 3 ? -1 : 1, w = k < 2 ? -1 : 1, s = (u * p - w * q) * half, t = (u * q + w * p) * half * long, px = x + ax * s + bx * t, py = y + ay * s + by * t, pz = z + az * s + bz * t, j = (i + k) * 3;
      pos[j] = px; pos[j + 1] = py; pos[j + 2] = pz; col[j] = c[0]!; col[j + 1] = c[1]!; col[j + 2] = c[2]!;
      // Lit as the heap it is part of, and a little as the whole crown.
      let ox = (px - hx) / hr, oy = (py - hy) / hh, oz = (pz - hz) / hr; const e = Math.hypot(ox, oy, oz) || 1; ox = ox / e + gx * 0.8 + (hx - f.giant.x) / spread * 0.4; oy = oy / e + gy * 0.8 + (hy - middle) / spread * 0.4 + 0.25; oz = oz / e + gz * 0.8 + (hz - f.giant.z) / spread * 0.4; const g = Math.hypot(ox, oy, oz) || 1, m = (i + k) * 4;
      nor[m] = (ox / g) * 127; nor[m + 1] = (oy / g) * 127; nor[m + 2] = (oz / g) * 127; leaf[m] = (tile + (u + 1) / 2 * 0.98 + 0.01) / 2; leaf[m + 1] = 0.01 + 0.98 * (1 - (w + 1) / 2); leaf[m + 2] = tile; leaf[m + 3] = thin;
    }
    const q6 = n * 6; idx[q6] = i; idx[q6 + 1] = i + 1; idx[q6 + 2] = i + 2; idx[q6 + 3] = i; idx[q6 + 4] = i + 2; idx[q6 + 5] = i + 3; n++;
  };
  for (const h of heaps) {
    const hue = dice(h.id * 4.7), own = 0.84 + 0.32 * dice(h.id * 9.1), puffs = Math.max(4, Math.round(o.puffs * (h.r / 20) ** 2));
    // A heap is a dozen tufts and no ball: what makes a tree large is how small its parts are.
    for (let q = 0; q < puffs; q++) {
      const u = 1 - 1.55 * ((q + 0.5) / puffs), w = Math.sqrt(1 - u * u), a = q * 2.39996 + h.id * 1.7, out = mix(0.62, 0.98, dice(q * 3 + h.id)), px = h.x + Math.sin(a) * w * h.r * out, pz = h.z + Math.cos(a) * w * h.r * out, py = h.y + (u < 0 ? u * 0.7 : u) * h.h * out + (dice(q + h.id * 7) - 0.5) * 3, pr = h.r * mix(0.30, 0.46, dice(q * 7 + h.id * 3)) * o.tuft, ph = pr * 0.72, up = 0.5 + 0.5 * u;
      for (let i = 0; i < o.cards; i++) {
        const k = h.id * 977 + q * 61 + i, e = 1 - 1.8 * ((i + 0.5) / o.cards), c = Math.sqrt(1 - e * e), t = i * 2.39996 + q, deep = mix(0.35, 0.95, Math.sqrt(dice(k * 1.3))), nx = Math.sin(t) * c, nz = Math.cos(t) * c, x = px + nx * deep * pr, z = pz + nz * deep * pr, y = py + e * deep * ph, half = pr * o.size * (0.8 + 0.45 * dice(k * 5.3));
        let vx = nx * 0.7 + (dice(k * 7.1) - 0.5) * 1.2, vy = e * 0.8 + 0.4 + (dice(k * 8.3) - 0.5) * 0.8, vz = nz * 0.7 + (dice(k * 9.7) - 0.5) * 1.2; const l = Math.hypot(vx, vy, vz) || 1; vx /= l; vy /= l; vz /= l;
        const sun = clamp01((0.5 + 0.5 * e) * 0.55 + up * 0.45), tint = lerp3(lerp3(low, body, smooth(0.10, 0.62, sun + (hue - 0.5) * 0.24)), light, smooth(0.60, 1.05, sun + (dice(q * 6.1 + h.id) - 0.5) * 0.34) * 0.8, own * mix(0.46, 1, h.open) * mix(0.62, 1, smooth(0.35, 0.85, deep)) * mix(0.60, 1, up));
        card(x, y, z, half, vx, vy, vz, dice(k * 4.9) * TAU, px, py - ph * 0.3, pz, pr, ph, (px - h.x) / h.r, (py - h.y) / h.h, (pz - h.z) / h.r, tint, mix(0.22, 1, h.open) * mix(0.4, 1, up), 0);
      }
    }
    if (h.id % 6 === 0) yield h.id / heaps.length;
  }
  for (const v of vines) for (let i = 0; i < v.n; i++) { const t = (i + 0.5) / v.n, a = dice(v.id * 3 + i) * TAU, half = mix(4.6, 1.8, t) * v.r; card(v.x + Math.sin(t * 5 + v.id) * 1.4, v.y - t * v.long, v.z + Math.cos(t * 4 + v.id) * 1.4, half, Math.sin(a), 0.12, Math.cos(a), 0, v.x, v.y - t * v.long, v.z, 6, 6, 0, 0, 0, lerp3(low, body, 0.5 + 0.5 * dice(i + v.id * 7), mix(0.7, 1, t)), 0.8, 1, 1.5); }
  yield 1;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos.slice(0, n * 12), 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor.slice(0, n * 16), 4, true)); g.setAttribute('color', new THREE.BufferAttribute(col.slice(0, n * 12), 3)); g.setAttribute('aLeaf', new THREE.BufferAttribute(leaf.slice(0, n * 16), 4)); g.setIndex(new THREE.BufferAttribute(idx.slice(0, n * 6), 1)); g.computeBoundingSphere();
  return g;
}

/** Shoots as long as a church is high, hanging out of the lower heaps into the light under her. */
function hangings(f: giants.Form, heaps: readonly Heap[]): { x: number; y: number; z: number; long: number; n: number; r: number; id: number }[] {
  const v = f.giant.high / 320, low = heaps.filter((h) => h.y < f.y + f.giant.high * 0.68 && Math.hypot(h.x - f.giant.x, h.z - f.giant.z) > 34 * v).sort((a, b) => dice(a.id) - dice(b.id)).slice(0, 30);
  return low.map((h, i) => { const long = mix(26, 78, dice(i * 7.3) ** 1.6) * v; return { x: h.x + (dice(i) - 0.5) * h.r, y: h.y - h.h * 0.3, z: h.z + (dice(i * 3) - 0.5) * h.r, long, n: Math.round(long / 4.2), r: 0.8 + 0.5 * dice(i * 5), id: i }; });
}
