import * as THREE from 'three';
import { SUN_DIR } from '../../render/env/lights.ts';
import { CARD_LAYER } from '../../render/materials/surfaces.ts';
import type { FrontierCharacter } from '../../render/characters/index.ts';

/**
 * Draws characters without a graphics card or a browser: a small rasteriser that follows toon.ts and
 * outline.ts closely enough to judge shape, colour and motion. For looking at fifty poses in a few
 * seconds while a body is being made. The last word has the real preview page.
 */
export interface Picture { w: number; h: number; rgb: Float32Array; z: Float32Array }
export const picture = (w: number, h: number): Picture => ({ w, h, rgb: new Float32Array(w * h * 3), z: new Float32Array(w * h).fill(Infinity) });

export interface Posed { pos: Float32Array; nor: Float32Array; smo: Float32Array; col: Float32Array; fx: Float32Array; idx: ArrayLike<number>; state: Float32Array; /** Foliage: u, v and picture per corner, and whether it is a card at all. */ card?: { uv: Float32Array; is: Uint8Array } }
/** Cover and brightness of the foliage pictures, 128 pixels wide, one below the other: ink.mjs reads them from the file named in CARDS. Without it cards are left out. */
const sheet = (): Uint8Array | undefined => (globalThis as { __cards?: Uint8Array }).__cards;

/** Skins the body on the CPU, in world space. */
export function posed(v: FrontierCharacter): Posed {
  v.object.updateMatrixWorld(true);
  let mesh: THREE.SkinnedMesh | null = null;
  v.object.traverse((o) => { if (!mesh && o instanceof THREE.SkinnedMesh) mesh = o; });
  const m = mesh! as THREE.SkinnedMesh, g = m.geometry, B = m.skeleton.boneMatrices as Float32Array, W = m.parent!.matrixWorld.elements;
  // What people wear is packed small; here everything is a plain number again.
  const open = (name: string, k: number): Float32Array => { const a = g.getAttribute(name) as THREE.BufferAttribute; if (a.array instanceof Float32Array && a.itemSize === k) return a.array; const o = new Float32Array(a.count * k); for (let i = 0; i < a.count; i++) for (let e = 0; e < k; e++) o[i * k + e] = a.getComponent(i, e); return o; };
  const p = open('position', 3), n = open('normal', 3), s = open('aSmooth', 3), si = open('skinIndex', 4), sw = open('skinWeight', 4), N = p.length / 3;
  const pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), smo = new Float32Array(N * 3), k = new Float32Array(12);
  for (let i = 0; i < N; i++) {
    k.fill(0);
    for (let j = 0; j < 4; j++) { const w = sw[i * 4 + j]!; if (w === 0) continue; const o = si[i * 4 + j]! * 16; for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) k[c * 3 + r] = k[c * 3 + r]! + B[o + c * 4 + r]! * w; }
    const put = (src: Float32Array, dst: Float32Array, w: number) => {
      const x = src[i * 3]!, y = src[i * 3 + 1]!, z = src[i * 3 + 2]!;
      const a = k[0]! * x + k[3]! * y + k[6]! * z + k[9]! * w, b = k[1]! * x + k[4]! * y + k[7]! * z + k[10]! * w, c = k[2]! * x + k[5]! * y + k[8]! * z + k[11]! * w;
      let u = W[0]! * a + W[4]! * b + W[8]! * c + W[12]! * w, t = W[1]! * a + W[5]! * b + W[9]! * c + W[13]! * w, q = W[2]! * a + W[6]! * b + W[10]! * c + W[14]! * w;
      if (w === 0) { const l = Math.hypot(u, t, q) || 1; u /= l; t /= l; q /= l; }
      dst[i * 3] = u; dst[i * 3 + 1] = t; dst[i * 3 + 2] = q;
    };
    put(p, pos, 1); put(n, nor, 0); put(s, smo, 0);
  }
  return { pos, nor, smo, col: open('color', 3), fx: open('aFx', 4), idx: g.index!.array, state: B.slice(0, 16) };
}

const lin = (hex: string): [number, number, number] => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const SUN = lin('#ffe7c4').map((x) => (x * 2.6) / Math.PI), SKY = lin('#b3bde2').map((x) => (x * 1.7) / Math.PI), EARTH = lin('#a07f6c').map((x) => (x * 1.7) / Math.PI);
const clamp = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x), step = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

const SH = 512;
interface Shade { d: Float32Array; u: THREE.Vector3; v: THREE.Vector3; c: THREE.Vector3; half: number }
function shadowMap(list: readonly Posed[], c: THREE.Vector3, half: number): Shade {
  const u = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN_DIR).normalize(), v = new THREE.Vector3().crossVectors(SUN_DIR, u), d = new Float32Array(SH * SH).fill(-Infinity), s: Shade = { d, u, v, c, half };
  const q = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (const m of list) for (let t = 0; t < m.idx.length; t += 3) {
    for (let e = 0; e < 3; e++) { const i = m.idx[t + e]! * 3, x = m.pos[i]! - c.x, y = m.pos[i + 1]! - c.y, z = m.pos[i + 2]! - c.z; q[e * 3] = ((x * u.x + y * u.y + z * u.z) / half * 0.5 + 0.5) * SH; q[e * 3 + 1] = ((x * v.x + y * v.y + z * v.z) / half * 0.5 + 0.5) * SH; q[e * 3 + 2] = x * SUN_DIR.x + y * SUN_DIR.y + z * SUN_DIR.z; }
    fill(q, SH, SH, (px, a, b, g) => { const z = a * q[2]! + b * q[5]! + g * q[8]!; if (z > d[px]!) d[px] = z; });
  }
  return s;
}
const lit = (s: Shade, x: number, y: number, z: number): number => {
  x -= s.c.x; y -= s.c.y; z -= s.c.z;
  const a = ((x * s.u.x + y * s.u.y + z * s.u.z) / s.half * 0.5 + 0.5) * SH, b = ((x * s.v.x + y * s.v.y + z * s.v.z) / s.half * 0.5 + 0.5) * SH, d = x * SUN_DIR.x + y * SUN_DIR.y + z * SUN_DIR.z, bias = s.half * 0.018;
  let n = 0;
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) { const X = Math.floor(a - 0.5) + i, Y = Math.floor(b - 0.5) + j; if (X < 0 || Y < 0 || X >= SH || Y >= SH || s.d[Y * SH + X]! < d + bias) n++; }
  return n / 4;
};

/** Calls back for every pixel inside a triangle given as x, y, _ per corner, with its barycentric weights. */
function fill(q: readonly number[], w: number, h: number, put: (px: number, a: number, b: number, c: number) => void): void {
  const ax = q[0]!, ay = q[1]!, bx = q[3]!, by = q[4]!, cx = q[6]!, cy = q[7]!, area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  if (Math.abs(area) < 1e-9 || !Number.isFinite(area)) return;
  const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx))), x1 = Math.min(w - 1, Math.ceil(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.floor(Math.min(ay, by, cy))), y1 = Math.min(h - 1, Math.ceil(Math.max(ay, by, cy)));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const px = x + 0.5, py = y + 0.5, b = ((px - ax) * (cy - ay) - (py - ay) * (cx - ax)) / area, c = ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / area, a = 1 - b - c;
    if (a >= 0 && b >= 0 && c >= 0) put(y * w + x, a, b, c);
  }
}

/** A model of the kit as it stands, for the same eye. */
export function standing(g: THREE.BufferGeometry, lie?: { gx: number; gz: number }): Posed {
  const of = (n: string): Float32Array => g.getAttribute(n).array as Float32Array, pos = of('position'), nor = of('normal'), f3 = of('aFx'), n = pos.length / 3, fx = new Float32Array(n * 4), state = new Float32Array(16);
  for (let i = 0; i < n; i++) { fx[i * 4] = f3[i * 3]!; fx[i * 4 + 2] = 1; }
  state[13] = 1;
  if (lie) for (let i = 0; i < n; i++) { const k = Math.min(1, f3[i * 3 + 2]!), rise = (pos[i * 3]! * lie.gx + pos[i * 3 + 2]! * lie.gz) * k; pos[i * 3 + 1]! += rise; nor[i * 3]! -= lie.gx * k * nor[i * 3 + 1]!; nor[i * 3 + 2]! -= lie.gz * k * nor[i * 3 + 1]!; }
  const what = g.getAttribute('aTexN').array, is = new Uint8Array(n); for (let i = 0; i < n; i++) is[i] = what[i * 4 + 3]! >= CARD_LAYER ? 1 : 0;
  return { card: { uv: of('aTex'), is }, pos, nor, smo: nor, col: of('color'), fx, idx: g.index!.array, state };
}

export interface View { cam: THREE.Vector3; at: THREE.Vector3; fov: number; /** Things, not people: light rolls round them, and there is no ink. */ soft?: boolean; /** How the ground rises towards +x and +z. */ lie?: { gx: number; gz: number }; /** Flat dark figure on a pale ground. */ sil?: boolean; /** Picture height the ink is measured against: 1 = this picture is the whole screen. */ part?: number }

export function draw(pic: Picture, list: readonly Posed[], view: View): void {
  const { w, h, rgb, z: zb } = pic, cam = new THREE.PerspectiveCamera(view.fov, w / h, 0.1, 500);
  cam.position.copy(view.cam); cam.lookAt(view.at); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const V = cam.matrixWorldInverse.elements, f = cam.projectionMatrix.elements[5]!, asp = w / h, part = view.part ?? 1;
  let R = 1; const mid = new THREE.Vector3();
  { const b = new THREE.Box3(), t = new THREE.Vector3(); for (const m of list) for (let i = 0; i < m.pos.length; i += 9) b.expandByPoint(t.set(m.pos[i]!, m.pos[i + 1]!, m.pos[i + 2]!)); if (!b.isEmpty()) { b.getCenter(mid); R = b.getSize(t).length() * 0.52 + 0.2; } }
  const sh = shadowMap(list, mid, R);

  // Ground and sky, as in the studio of the preview page.
  const bg = lin(view.sil ? '#e8e2d2' : '#9aa38c'), ground = lin('#8b9058'), dir = new THREE.Vector3();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 3;
    let c = bg;
    if (!view.sil) {
      dir.set((((x + 0.5) / w) * 2 - 1) * asp / f, (1 - ((y + 0.5) / h) * 2) / f, -1).transformDirection(cam.matrixWorld);
      const gx0 = view.lie?.gx ?? 0, gz0 = view.lie?.gz ?? 0, down = dir.y - gx0 * dir.x - gz0 * dir.z;
      if (down < -1e-3) {
        const t = -(cam.position.y - gx0 * cam.position.x - gz0 * cam.position.z) / down, gx = cam.position.x + dir.x * t, gz = cam.position.z + dir.z * t, s = step(0.3, 0.62, lit(sh, gx, gx0 * gx + gz0 * gz, gz)), up = SUN_DIR.y, r = (0.6 + 0.34 + 0.1 * up) * (0.15 + 0.85 * s);
        c = [0, 1, 2].map((k) => ground[k]! * (r * SUN[k]! + SKY[k]!)) as [number, number, number];
        zb[y * w + x] = t * -(V[2]! * dir.x + V[6]! * dir.y + V[10]! * dir.z);
      }
    }
    rgb[i] = c[0]; rgb[i + 1] = c[1]; rgb[i + 2] = c[2];
  }

  for (const m of list) {
    const N = m.pos.length / 3, st = m.state;
    const X = new Float32Array(N), Y = new Float32Array(N), Z = new Float32Array(N), IX = new Float32Array(N), IY = new Float32Array(N), IZ = new Float32Array(N);
    const proj = (x: number, y: number, z: number, i: number, ox: Float32Array, oy: Float32Array, oz: Float32Array) => { ox[i] = ((x * f / asp) / z * 0.5 + 0.5) * w; oy[i] = (0.5 - (y * f) / z * 0.5) * h; oz[i] = z; };
    for (let i = 0; i < N; i++) {
      const x = m.pos[i * 3]!, y = m.pos[i * 3 + 1]!, z = m.pos[i * 3 + 2]!, vx = V[0]! * x + V[4]! * y + V[8]! * z + V[12]!, vy = V[1]! * x + V[5]! * y + V[9]! * z + V[13]!, vz = -(V[2]! * x + V[6]! * y + V[10]! * z + V[14]!);
      proj(vx, vy, vz, i, X, Y, Z);
      const a = m.smo[i * 3]!, b = m.smo[i * 3 + 1]!, c = m.smo[i * 3 + 2]!, nx = V[0]! * a + V[4]! * b + V[8]! * c, ny = V[1]! * a + V[5]! * b + V[9]! * c, nz = -(V[2]! * a + V[6]! * b + V[10]! * c);
      const d = Math.max(vz, 0.1), wd = Math.min((d / f) * part * 0.0052 * (1 - 0.55 * step(12, 45, d)), 0.045) * m.fx[i * 4 + 2]!;
      proj(vx + nx * wd, vy + ny * wd, vz + nz * wd + wd * 0.9, i, IX, IY, IZ);
    }
    const q = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    const each = (sx: Float32Array, sy: Float32Array, sz: Float32Array, front: boolean, paint: (px: number, i: number, j: number, k: number, a: number, b: number, c: number, z: number) => void) => {
      const leaf = sheet();
      for (let t = 0; t < m.idx.length; t += 3) {
        const i = m.idx[t]!, j = m.idx[t + 1]!, k = m.idx[t + 2]!;
        if (sz[i]! < 0.1 || sz[j]! < 0.1 || sz[k]! < 0.1) continue;
        q[0] = sx[i]!; q[1] = sy[i]!; q[3] = sx[j]!; q[4] = sy[j]!; q[6] = sx[k]!; q[7] = sy[k]!;
        const area = (q[3]! - q[0]!) * (q[7]! - q[1]!) - (q[4]! - q[1]!) * (q[6]! - q[0]!);
        if (front ? area >= 0 : area <= 0) continue;
        const card = m.card?.is[i] === 1; if (card && !leaf) continue;
        const iz = 1 / sz[i]!, jz = 1 / sz[j]!, kz = 1 / sz[k]!;
        fill(q, w, h, (px, a, b, c) => { const zi = a * iz + b * jz + c * kz, z = 1 / zi; if (z < zb[px]!) { if (card) { const u = m.card!.uv, A = a * iz * z, B = b * jz * z, C = c * kz * z, x = Math.min(127, Math.max(0, Math.floor((u[i * 3]! * A + u[j * 3]! * B + u[k * 3]! * C) * 128))), y = Math.min(127, Math.max(0, Math.floor((u[i * 3 + 1]! * A + u[j * 3 + 1]! * B + u[k * 3 + 1]! * C) * 128))); if (leaf![((u[i * 3 + 2]! * 128 + y) * 128 + x) * 2]! < 110) return; } zb[px] = z; paint(px, i, j, k, (a * iz) * z, (b * jz) * z, (c * kz) * z, z); } });
      }
    };
    each(X, Y, Z, true, (px, i, j, k, a, b, c) => {
      const o = px * 3;
      if (view.sil) { rgb[o] = 0.007; rgb[o + 1] = 0.006; rgb[o + 2] = 0.011; return; }
      const mix = (s: Float32Array, n: number, e: number) => a * s[i * n + e]! + b * s[j * n + e]! + c * s[k * n + e]!;
      let nx = mix(m.nor, 3, 0), ny = mix(m.nor, 3, 1), nz = mix(m.nor, 3, 2); const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
      const wx = mix(m.pos, 3, 0), wy = mix(m.pos, 3, 1), wz = mix(m.pos, 3, 2);
      let ex = cam.position.x - wx, ey = cam.position.y - wy, ez = cam.position.z - wz; const el = Math.hypot(ex, ey, ez); ex /= el; ey /= el; ez /= el;
      const cast = m.fx[i * 4 + 1]!, col = [0, 1, 2].map((e) => { const p = mix(m.col, 3, e); return p + (st[e]! - p) * cast; });
      const t = nx * SUN_DIR.x + ny * SUN_DIR.y + nz * SUN_DIR.z, ramp = view.soft ? Math.max(t, 0) * 0.45 + step(-0.18, 0.95, t) * 0.55 : Math.max(0, step(-0.06, 0.02, t) * 0.6 + step(0.48, 0.56, t) * 0.34 + 0.1 * Math.max(-0.4, Math.min(1, t)));
      const s = 1 - step(0.1, 0.4, t) * (1 - (view.soft ? lit(sh, wx, wy, wz) : step(0.3, 0.62, lit(sh, wx, wy, wz)))) * 0.85, hemi = ny * 0.5 + 0.5;
      const glow = clamp(Math.max(m.fx[i * 4]! * st[13]!, cast * st[3]!)), face = Math.max(0, nx * ex + ny * ey + nz * ez);
      let sx = mix(m.smo, 3, 0), sy = mix(m.smo, 3, 1), sz2 = mix(m.smo, 3, 2); const sl = Math.hypot(sx, sy, sz2) || 1; sx /= sl; sy /= sl; sz2 /= sl;
      const rimF = step(0.63, 0.69, 1 - Math.abs(sx * ex + sy * ey + sz2 * ez)) * (0.55 + 0.45 * sy) * (1 - glow) * st[7]!;
      for (let e = 0; e < 3; e++) {
        let v = col[e]! * (ramp * s * SUN[e]! + EARTH[e]! + (SKY[e]! - EARTH[e]!) * hemi);
        v += (col[e]! * (0.78 + 0.42 * face + glow * 0.3) - v) * glow;
        v += st[4 + e]! * rimF * (0.22 + col[e]!);
        rgb[o + e] = v;
      }
    });
    if (!view.sil && !view.soft) each(IX, IY, IZ, false, (px, i) => { const o = px * 3; rgb[o] = 0.018 + m.col[i * 3]! * 0.1; rgb[o + 1] = 0.012 + m.col[i * 3 + 1]! * 0.1; rgb[o + 2] = 0.028 + m.col[i * 3 + 2]! * 0.1; });
  }
}
