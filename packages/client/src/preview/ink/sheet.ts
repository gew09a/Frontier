import * as THREE from 'three';
import { simulate, spawnUnit } from '../simulate.ts';
import { propGeometry } from '../../render/env/kit/prop.ts';
import { KIT, type KitId } from '../../render/env/kit/structures.ts';
import { draw, picture, posed, standing, type Picture, type Posed } from './raster.ts';

/**
 * One contact sheet out of rows. A row is `unit: pose, pose, …`; a pose is `anim@seconds/yaw/pitch`
 * with everything but the name optional. Two rows are special: `line: a, b, c` stands units side by
 * side at their true size, `far: a, b, c` shows them as they are seen in the game at 22 m. And
 * `kit: well:0/yaw/pitch/half/up/side, …` are models of the kit: half the height of the picture in metres,
 * the height it looks at, how far beside the middle, and the steepness of the ground in degrees; a + after the number is the far version.
 */
export interface Tile { label: string; pic: Picture }
const SS = 2, FOV = 24, rad = Math.PI / 180;

const box = (m: Posed): THREE.Box3 => { const b = new THREE.Box3(), v = new THREE.Vector3(); for (let i = 0; i < m.pos.length; i += 3) b.expandByPoint(v.set(m.pos[i]!, m.pos[i + 1]!, m.pos[i + 2]!)); return b; };
interface Pose { anim: string; t: number; yaw: number; pitch: number; sil: boolean }
const pose = (s: string): Pose => {
  const [a, yaw, pitch] = s.trim().split('/'), [name, t] = a!.split('@'), sil = name!.startsWith('*');
  return { anim: sil ? name!.slice(1) : name!, t: Number(t ?? 0), yaw: Number(yaw ?? 32), pitch: Number(pitch ?? 8), sil };
};
const look = (at: THREE.Vector3, d: number, yaw: number, pitch: number): THREE.Vector3 => new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(d).add(at);

export function row(text: string, w: number, h: number): Tile[] {
  const cut = text.indexOf(':'), head = text.slice(0, cut).trim(), rest = text.slice(cut + 1).split(',').map((s) => s.trim()).filter(Boolean);
  if (head === 'line' || head === 'far') {
    const W = head === 'line' ? w * 5 : w * rest.length / 2, pic = picture(W * SS, h * SS), list: Posed[] = [], far = head === 'far';
    let x = 0;
    const got = rest.map((u) => { const [unit, p] = u.split('|'), v = spawnUnit(unit!), q = pose(p ?? 'ready'); simulate(v, unit!, q.anim, q.t); v.object.rotation.y = 0.5; const b = box(posed(v)); return { v, b }; });
    for (const { v, b } of got) { x += far ? 1.6 : -b.min.x + 0.35; v.object.position.x = x; x += far ? 1.6 : b.max.x + 0.35; list.push(posed(v)); }
    const top = Math.max(...got.map((g) => g.b.max.y));
    const cam = new THREE.Vector3(), at = new THREE.Vector3(x / 2, far ? 1 : top * 0.48, 0), t = Math.tan((FOV * rad) / 2), d = Math.max((x / 2) / (t * W / h), (top * 0.56) / t);
    // At 22 m through the game's lens, at 1080 lines.
    if (far) draw(pic, list, { cam: cam.set(at.x, 4.4, 22), at, fov: (2 * Math.atan((h / 1080) * Math.tan((55 * rad) / 2))) / rad, part: 1080 / h });
    else draw(pic, list, { cam: look(at, d, 0, 5 * rad), at, fov: FOV });
    return [{ label: `${head}: ${rest.map((u) => u.split('|')[0]).join('  ')}`, pic }];
  }
  if (head === 'kit') return rest.map((q) => {
    const [name = '', yaw = '35', pitch = '14', half, up, side = '0', hill] = q.split('/'), lie = hill ? { gx: 0, gz: -Math.tan(Number(hill) * rad) } : undefined, far = name.endsWith('+'), [kind, v] = (far ? name.slice(0, -1) : name).split(':'), m = standing(propGeometry(KIT[kind as KitId].build(Number(v ?? 0), far ? 1 : 0)), lie);
    const b = box(m), a = Number(yaw) * rad, h2 = half ? Number(half) : Math.max(b.max.y * 0.58, Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) * 0.42), at = new THREE.Vector3(Math.cos(a) * Number(side), up ? Number(up) : b.max.y * 0.48, -Math.sin(a) * Number(side)), pic = picture(w * SS, h * SS);
    draw(pic, [m], { cam: look(at, h2 / Math.tan((FOV * rad) / 2), a, Number(pitch) * rad), at, fov: FOV, soft: true, lie });
    return { label: `${name} ${m.idx.length / 3}t`, pic };
  });
  const [unit, zoom, up] = head.split('~') as [string, string | undefined, string | undefined];
  const poses = rest.map(pose), got = poses.map((p) => { const v = spawnUnit(unit); simulate(v, unit, p.anim, p.t); return { m: posed(v), tri: v.triangles }; });
  // Framed on the first pose, so that one leap or one thrown arm does not make a dwarf of the rest.
  const all = box(got[0]!.m);
  const size = all.getSize(new THREE.Vector3()), at = all.getCenter(new THREE.Vector3()), t = Math.tan((FOV * rad) / 2), half = 1.12 * Math.max(size.y * 0.54, (Math.hypot(size.x, size.z) * 0.46) / (w / h)) / Number(zoom ?? 1);
  // `villager~6~1.62`: six times as near, looking at that height; for faces.
  if (up) { at.y = Number(up); at.x = at.z = 0; }
  return poses.map((p, i) => {
    const pic = picture(w * SS, h * SS);
    draw(pic, [got[i]!.m], { cam: look(at, half / t, p.yaw * rad, p.pitch * rad), at, fov: FOV, sil: p.sil });
    return { label: `${i === 0 ? `${unit} ${got[i]!.tri}t ` : ''}${p.anim}${p.t ? `@${p.t}` : ''}`, pic };
  });
}

/** 3×5 letters, enough for labels. */
const FONT: Record<string, string> = { a: '757', b: '', ' ': '' };
void FONT;
const GLYPHS = 'abcdefghijklmnopqrstuvwxyz0123456789_.@:-+/ ';
const BITS = [0x2bed, 0x6bae, 0x3923, 0x6b6e, 0x79a7, 0x79a4, 0x396b, 0x5bed, 0x7497, 0x126a, 0x5bad, 0x4927, 0x5fed, 0x6b6d, 0x2b6a, 0x6ba4, 0x2b7b, 0x6bad, 0x388e, 0x7492, 0x5b6f, 0x5b6a, 0x5bfd, 0x5aad, 0x5a92, 0x72a7, 0x7b6f, 0x2c97, 0x73e7, 0x72cf, 0x5bc9, 0x79cf, 0x79ef, 0x7292, 0x7bef, 0x7bcf, 0x0007, 0x0002, 0x2f63, 0x0410, 0x01c0, 0x05d0, 0x12a4, 0];
export function label(rgb: Uint8Array, W: number, H: number, x0: number, y0: number, text: string): void {
  let x = x0;
  for (const ch of text.toLowerCase()) {
    const b = BITS[GLYPHS.indexOf(ch)] ?? 0;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if ((b >> (14 - r * 3 - c)) & 1) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const px = x + c * 2 + i, py = y0 + r * 2 + j, o = (py * W + px) * 3;
      if (px < W && py < H) { rgb[o] = 20; rgb[o + 1] = 16; rgb[o + 2] = 24; }
    }
    x += 8;
  }
}

const srgb = (x: number): number => Math.round(255 * (x <= 0.0031308 ? Math.max(0, x) * 12.92 : 1.055 * Math.min(1, x) ** (1 / 2.4) - 0.055));
export function sheet(rows: readonly string[], w: number, h: number): { w: number; h: number; rgb: Uint8Array } {
  const grid = rows.map((r) => row(r, w, h)), W = Math.max(...grid.map((g) => g.reduce((a, t) => a + t.pic.w / SS + 2, 0))), H = grid.length * (h + 2), out = new Uint8Array(W * H * 3).fill(30);
  grid.forEach((g, j) => {
    let x0 = 0;
    for (const { pic, label: text } of g) {
      const tw = pic.w / SS;
      for (let y = 0; y < h; y++) for (let x = 0; x < tw; x++) {
        const o = ((j * (h + 2) + y) * W + x0 + x) * 3;
        for (let e = 0; e < 3; e++) { let s = 0; for (let a = 0; a < SS; a++) for (let b = 0; b < SS; b++) s += Math.min(1, pic.rgb[((y * SS + a) * pic.w + x * SS + b) * 3 + e]!); out[o + e] = srgb(s / (SS * SS)); }
      }
      label(out, W, H, x0 + 5, j * (h + 2) + 5, text);
      x0 += tw + 2;
    }
  });
  return { w: W, h: H, rgb: out };
}
