import * as THREE from 'three';
import { footTrees, type TreeForm } from '@frontier/shared/frontline';
import { leafSteps, type Bough, type Foliage, type Heap } from '../../../env/giants/crown.ts';
import { fern } from '../../../env/giants/houses.ts';
import { clamp01, dice, layerOf, lerp3, mix, patches, smooth, tone, type Skin } from '../../../env/giants/skin.ts';
import { ringsOf, type Ring } from '../../../env/giants/trunk.ts';
import type { Steps } from '../../../../steps.ts';

/**
 * What tells how thick a tree of the Giant Forest is: things whose size everybody knows, on her and beside her. Shelves of fungus one could stand on go up her legs like a stair, whole small trees have taken root in her forks and on the backs of her
 * roots, ferns hang there as long as a man, moss goes up her in tongues; and at her foot stand ordinary trees of fifteen metres, which do not reach to her knee (those are the same on both sides of the wire: footTrees, shared near/forest/foot.ts).
 */
const RUST = tone('#7a4526'), OCHRE = tone('#bd7a3c'), RIM = tone('#ecd6a4'), LIP = tone('#f0e4c0'), GILLS = tone('#c9b189'), ROOT = tone('#80694e'), MOSS = tone('#6d8a3a');
const TAU = Math.PI * 2, night = (): number => 0;

/** One shelf: what one could stand on, its thick pale lip, and the gills under it that run back into the bark. `n`: outwards from the bark, level. */
function shelf(skin: Skin, x: number, y: number, z: number, nx: number, nz: number, R: number, k: number, N: number): void {
  const layer = layerOf('timber'), rows: number[][] = [], rot = dice(k), old = dice(k * 3) > 0.6;
  for (const [out, up, c, tint] of [[0.02, 0.16, RUST, 0.8], [0.42, 0.13, OCHRE, 0.92], [0.78, 0.05, OCHRE, 1.1], [1, -0.03, RIM, 1], [0.97, -0.15, LIP, 1], [0.55, -0.26, GILLS, 0.72], [0.02, -0.66, ROOT, 0.5]] as const) {
    const row: number[] = []; for (let i = 0; i <= N; i++) { const a = (i / N - 0.5) * 3.5, r = R * out * (1 + 0.09 * Math.sin(a * 3 + k) * out) * (1 - 0.12 * Math.abs(a) * out), s = Math.sin(a), t = Math.cos(a), ring = out === 0.42 && old ? lerp3(c, MOSS, 0.75, tint) : lerp3(c, RUST, 0.25 * rot, tint * (0.92 + 0.16 * dice(k + i))); row.push(skin.corner(x + (nx * t + nz * s) * r, y + up * R + 0.05 * R * Math.sin(a * 2 + k * 2), z + (nz * t - nx * s) * r, ring, out * R * 0.7, a * R * 0.5, 0, 0, 0, layer)); } rows.push(row);
  }
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < N; i++) skin.square(rows[j - 1]![i]!, rows[j]![i]!, rows[j]![i + 1]!, rows[j - 1]![i + 1]!);
}
/** The upper side of a strand at a ring: where something can take root. */
const back = (q: Ring, side: number): { x: number; y: number; z: number } => { const l = Math.sqrt(Math.max(1e-4, 1 - q.ty * q.ty)), ux = -q.tx * q.ty / l, uy = (1 - q.ty * q.ty) / l, uz = -q.tz * q.ty / l, sx = q.ty * uz - q.tz * uy, sy = q.tz * ux - q.tx * uz, sz = q.tx * uy - q.ty * ux, c = Math.cos(side), s = Math.sin(side), r = q.r * 0.96; return { x: q.x + (ux * c + sx * s) * r, y: q.y + (uy * c + sy * s) * r, z: q.z + (uz * c + sz * s) * r }; };

export interface Dressing { readonly leaves: () => Steps<THREE.BufferGeometry> }
/** Puts the fungus and the small trunks into the skin of her wood, and gives back what makes the leaves of the small trees. `green`: for the ferns, where anybody can see them. */
export function dress(f: TreeForm, skin: Skin, green: Skin | null, grade: 'near' | 'lean' | 'far', boughs: Bough[], o: Foliage): Dressing {
  const heaps: Heap[] = [], { x: X, z: Z, thick } = f.giant, near = grade === 'near', k = thick / 57; let id = 0;
  const tree = (x: number, y: number, z: number, high: number, seed: number): void => {
    const lean = (dice(seed) - 0.5) * 0.16 * high, side = (dice(seed * 3) - 0.5) * 0.16 * high, r = 0.032 * high, top = { x: x + lean, y: y + high * 0.7, z: z + side }; boughs.push({ points: [{ x, y: y - 0.6, z, r: Math.max(r, 0.35) }, { x: x + lean * 0.2, y: y + high * 0.35, z: z + side * 0.2, r: Math.max(r * 0.8, 0.35) }, { ...top, r: r * 0.35 }] });
    const n = grade === 'far' ? 2 : 6; for (let i = 0; i < n; i++) { const a = i * 2.4 + seed, t = (i + 0.5) / n, out = high * 0.24 * Math.sqrt(t) * (grade === 'far' ? 0.4 : 1), w = high * (grade === 'far' ? 0.3 : mix(0.2, 0.28, dice(seed + i * 7))); heaps.push({ x: top.x + Math.sin(a) * out, y: y + high * mix(0.92, 0.46, t), z: top.z + Math.cos(a) * out, r: w, h: w * 0.78, open: mix(1, 0.6, t), id: ++id + Math.floor(seed), roof: false }); }
  };
  for (const q of footTrees(f.tree)) tree(q.x, q.y, q.z, q.high, q.x * 0.1 + q.z);
  if (grade !== 'far') f.strands.forEach((s, n) => {
    const seed = n * 17 + X * 0.1, rings = ringsOf(f, s, 0.4, Math.min(s.knots.length - 1, s.leaves + 2.2), 3), low = rings.filter((q) => q.t > 1 && q.t < s.closes && Math.abs(q.ty) < 0.9 && q.r > 2), limb = rings.filter((q) => q.t > s.leaves + 0.7 && Math.abs(q.ty) < 0.88);
    for (const [list, many, tall] of [[low, 2, 9], [limb, 2, 13]] as const) for (let i = 0; i < many; i++) { const q = list[Math.floor(dice(seed + i * 5 + tall) * list.length)]; if (!q) continue; const p = back(q, (dice(seed * 3 + i) - 0.5) * 0.8); tree(p.x, p.y, p.z, tall * (0.6 + 0.7 * dice(seed * 7 + i)), seed + i * 3 + tall); }
    // Up every leg and on up the trunk, in two or three flights, now to the left and now to the right.
    const wall = rings.filter((q) => q.t < s.leaves && Math.abs(q.ty) > 0.45 && q.y - f.y > 3 && q.y - f.y < 130 * k);
    if (wall.length) for (let c = 0; c < 3; c++) {
      if (dice(seed * 11 + c) < 0.25) continue; let at = Math.floor(dice(seed * 13 + c) ** 1.5 * wall.length * 0.8), w = (dice(seed * 19 + c) - 0.5) * 1.5; const m = 3 + Math.floor(dice(seed * 23 + c) * 5), big = mix(1.3, 4.4, dice(seed * 29 + c) ** 1.3);
      for (let i = 0; i < m; i++) { const q = wall[Math.min(wall.length - 1, at)]!, R = big * mix(1, 0.45, i / m) * (0.8 + 0.4 * dice(seed + i * 31 + c)), cw = Math.cos(w), sw = Math.sin(w); let nx = q.ox * cw + q.bx * sw, nz = q.oz * cw + q.bz * sw; const ny = q.oy * cw + q.by * sw, l = Math.hypot(nx, nz); if (l < 0.35) break; const px = q.x + nx * q.r * 0.9, py = q.y + ny * q.r * 0.9, pz = q.z + nz * q.r * 0.9; nx /= l; nz /= l; shelf(skin, px, py + dice(i + c) * 1.5, pz, nx, nz, R + 0.9, seed + i + c * 7, near ? 9 : 5); at += 1 + (R > 2.4 ? 1 : 0); w += (dice(seed * 37 + i) - 0.5) * 0.34 + 0.06; }
    }
    if (green) for (let i = 0; i < 9; i++) { const q = low[Math.floor(dice(seed * 41 + i) * low.length)]; if (!q) continue; const p = back(q, (dice(seed * 43 + i) - 0.5) * 1.5); fern(green, p.x, p.y - 0.1, p.z, 1.1 + 1.3 * dice(seed * 47 + i), seed + i, night); }
  });
  const small = { ...f, giant: { ...f.giant, high: 40, season: 'new' as const } }; return { leaves: () => leafSteps(small, heaps, [], { ...o, hanging: false, least: grade === 'far' ? 2 : near ? 4 : 3 }) };
}

/** Moss that goes up her in tongues, some to a man's height and some as high as a tower, and streaks of pale lichen where the rain runs down. Over the colour the bark has. */
export function mossed(g: THREE.BufferGeometry, f: TreeForm): void {
  const pos = g.getAttribute('position') as THREE.BufferAttribute, col = (g.getAttribute('color') as THREE.BufferAttribute).array as Float32Array, bark = g.getAttribute('aBark') as THREE.BufferAttribute, { x: X, z: Z } = f.giant, seed = dice(X + Z) * 40;
  for (let i = 0; i < pos.count; i++) {
    if (bark.getZ(i) <= 0) continue; const dx = pos.getX(i) - X, dz = pos.getZ(i) - Z, up = pos.getY(i) - f.y, a = Math.atan2(dx, dz) / TAU + 0.5, out = Math.hypot(dx, dz); if (out > 46 || up > 210) continue;
    // All the way round without a seam: the angle as a walk on a circle.
    const u = Math.sin(a * TAU) * 7 + seed, v = Math.cos(a * TAU) * 7 + seed, tongue = patches(u * 1.3, v * 1.3) * 0.7 + patches(u * 3.1, v * 3.1) * 0.3, high = 7 + 95 * smooth(0.34, 0.86, tongue), m = (1 - smooth(0.72, 1.02, up / high + 0.2 * (patches(u * 4, up * 0.14) - 0.5))) * (0.5 + 0.5 * patches(u * 2.4 + up * 0.05, up * 0.09)), pale = smooth(0.66, 0.84, patches(u * 3.3 + 20, v * 3.3)) * smooth(30, 70, up) * (1 - smooth(150, 205, up)) * clamp01(1 - m * 2);
    const k = mix(1, 1.16, pale); col[i * 3] = col[i * 3]! * mix(k, 0.56, m); col[i * 3 + 1] = col[i * 3 + 1]! * mix(k, 0.98, m); col[i * 3 + 2] = col[i * 3 + 2]! * mix(k * 0.97, 0.42, m);
  }
}
/** Two lots of leaves in one: one call. */
export function joined(a: THREE.BufferGeometry, b: THREE.BufferGeometry): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry(), n = a.getAttribute('position').count, i = new Uint32Array(a.index!.count + b.index!.count); for (const key of Object.keys(a.attributes)) { const p = a.getAttribute(key) as THREE.BufferAttribute, q = b.getAttribute(key) as THREE.BufferAttribute, all = new (p.array.constructor as new (m: number) => THREE.TypedArray)(p.array.length + q.array.length); all.set(p.array as never); all.set(q.array as never, p.array.length); out.setAttribute(key, new THREE.BufferAttribute(all, p.itemSize, p.normalized)); }
  for (let k = 0; k < a.index!.count; k++) i[k] = a.index!.getX(k); for (let k = 0; k < b.index!.count; k++) i[a.index!.count + k] = b.index!.getX(k) + n; out.setIndex(new THREE.BufferAttribute(i, 1)); out.computeBoundingSphere(); a.dispose(); b.dispose(); return out;
}
