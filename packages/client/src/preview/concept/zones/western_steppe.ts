import * as THREE from 'three';
import type { Concept } from '../index.ts';
import { at, crest, dice, fbm, paint, placed, smooth, soft, type P3, type Put } from '../kit.ts';
import { body, box, cloth, crowd, field, halos, inShot, joined, lamp, limb2, moved, puffs, rad, repeated, ropes, strewn, turned, welded, type Puff, type Who } from '../more.ts';

/** Western Steppe: a sea of silver grass, and a city on wheels that crosses it behind its mammoths. */
const h = (x: number, z: number): number => 1.9 * smooth(17, 27, z) * smooth(80, 45, z) * smooth(140, 70, Math.abs(x)) + 2.6 * fbm(x / 130, 1, z / 130, 3) + 7 * fbm(x / 700, 7, z / 700, 2) * smooth(120, 900, Math.hypot(x, z)) - 1.4 * smooth(40, 0, Math.hypot(x, z)) + 1.2 + 150 * smooth(2600, 6200, Math.hypot(x, z)) * crest(x / 1900, 3, z / 1900, 3);
const SILVER = new THREE.Color('#d3cba2'), GOLD = new THREE.Color('#a68c4e'), GREEN = new THREE.Color('#83874c');
const grassy = (p: THREE.Vector3, _n: THREE.Vector3, out: THREE.Color): void => { const w = Math.sin(p.x / 13 + p.z / 21 + 5 * fbm(p.x / 60, 3, p.z / 60, 3)), b = fbm(p.x / 90, 9, p.z / 90, 3); out.copy(GOLD).lerp(GREEN, smooth(-0.1, 0.5, b) * 0.6).lerp(SILVER, 0.62 * smooth(0.1, 0.95, w + 0.6 * soft(p.x / 5, 2, p.z / 9))); };
const wheel = (r: number): THREE.BufferGeometry => { const parts: THREE.BufferGeometry[] = [new THREE.TorusGeometry(r * 0.9, r * 0.1, 6, 26), new THREE.CylinderGeometry(r * 0.18, r * 0.18, r * 0.5, 10).rotateX(Math.PI / 2)]; for (let i = 0; i < 5; i++) { const b = new THREE.BoxGeometry(r * 1.76, r * 0.13, r * 0.12); b.rotateZ((i / 5) * Math.PI); parts.push(b); } return joined(parts); };
const wood = paint('#7a5636', '#573a26', { size: 5 }), dark = paint('#4d3524', '#382619', { size: 4 }), red = '#a8322a', blue = '#2f5f8e', cream = '#e6d6b0';
/** A wagon as large as a street corner. Its front looks to +z. */
function wagon(L: number, W: number, floors: number, seed: number, rich = false): THREE.Group {
  const g = new THREE.Group(), r = dice(seed), R = rich ? 4.2 : 2.7 + r() * 0.6, deck = R * 1.7, n = Math.max(3, Math.round(L / (R * 2.25))), wheels: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) wheels.push(wheel(R).rotateY(Math.PI / 2).translate(s * (W / 2 + 0.6), R, (i - (n - 1) / 2) * R * 2.2));
  g.add(body(joined(wheels), dark, { surf: 'timber', grain: 2, wear: 0.5 }));
  const frame: THREE.BufferGeometry[] = [box(W + 1.4, 1.1, L, 0, deck, 0, 2), box(W * 0.7, 1.4, L * 0.96, 0, deck - 1.1, 0, 3)]; for (let i = 0; i < n + 1; i++) frame.push(box(W + 3.4, 0.7, 0.7, 0, deck - 0.8, (i - n / 2) * R * 2.2, 2));
  // A palisade of planks round the edge, open here and there.
  for (const s of [-1, 1]) for (let z = -L / 2 + 0.6; z < L / 2; z += 1.1) if (r() > 0.12) frame.push(box(0.24, 1.5 + r() * 0.5, 0.92, s * (W / 2 + 0.55), deck + 1.2, z, 2));
  for (const s of [-1, 1]) frame.push(limb2([[s * W * 0.2, deck - 1, L / 2], [s * W * 0.18, deck - 2, L / 2 + 7], [s * W * 0.16, deck - 2.6, L / 2 + 15]], 0.36));
  let top = deck + 0.6; const things: Put[] = [];
  for (let f = 1; f < floors; f++) { const w = W * (1 - f * 0.13), l = L * (1 - f * 0.2), hi = rich ? 6.2 : 4.6; for (const sx of [-1, 1]) for (let i = 0; i <= 4; i++) frame.push(box(0.55, hi, 0.55, sx * w * 0.46, top + hi / 2, (i / 4 - 0.5) * l * 0.94 - L * 0.03, 2)); frame.push(box(w + 1.2, 0.7, l, 0, top + hi, -L * 0.03, 2), box(w * 0.78, hi, l * 0.86, 0, top + hi / 2, -L * 0.03, 2)); for (const s of [-1, 1]) for (let z = -l / 2; z < l / 2; z += 1.3) frame.push(box(0.16, 1.2, 0.2, s * (w / 2 + 0.5), top + hi + 0.9, z - L * 0.03, 2)); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) things.push({ kind: 'steppe.market', at: [s * (w * 0.39 + 1.3), top - 0.1, (i - 1.5) * l * 0.22], yaw: s * Math.PI / 2, look: i + f, s: 0.8 }); top += hi + 0.35; }
  g.add(body(joined(frame), wood, { surf: 'timber', grain: 2.4, wear: 0.6 }));
  const l2 = L * (1 - (floors - 1) * 0.2), rows = Math.max(1, Math.round(l2 / 8.4));
  if (rich) { things.push({ kind: 'yurt', at: [0, top, -1], s: 2.3, look: 0 }, { kind: 'watchtower', at: [W * 0.3, deck + 0.6, -L * 0.42], s: 1.5 }, { kind: 'watchtower', at: [-W * 0.3, deck + 0.6, -L * 0.42], s: 1.5 }); for (const s of [-1, 1]) things.push({ kind: 'yurt', at: [s * W * 0.26, deck + 0.6, L * 0.4], s: 1.05, look: 2, yaw: 0 }); }
  else for (let i = 0; i < rows; i++) { const z = (i - (rows - 1) / 2) * 8.2, k = r(); if (k < 0.62) things.push({ kind: 'yurt', at: [(r() - 0.5) * W * 0.2, top, z], s: 1.05 + r() * 0.4, look: Math.floor(r() * 4), yaw: (r() < 0.5 ? 1 : -1) * Math.PI / 2 }); else if (k < 0.8) things.push({ kind: 'steppe.cottage', at: [0, top, z], s: 1.15, look: i, yaw: Math.PI / 2 }); else things.push({ kind: 'watchtower', at: [0, top, z], s: 0.95 }, { kind: 'rider_tent', at: [W * 0.2, top, z + 3], s: 0.9, look: i }); }
  for (let i = 0; i < 5; i++) things.push({ kind: r() < 0.5 ? 'barrels' : 'sack_heap', at: [(r() - 0.5) * W * 0.8, deck + 0.6, (r() - 0.5) * L * 0.9], yaw: r() * 6, s: 1.3, look: i });
  g.add(placed(things));
  // Flags and long pennants, all blown to one side.
  const poles: THREE.BufferGeometry[] = []; const flags = rich ? 9 : 3; for (let i = 0; i < flags; i++) { const x = (r() - 0.5) * W * 0.8, z = (r() - 0.5) * L * 0.8, hi = (rich ? 15 : 9) + r() * 6, y = top; poles.push(new THREE.CylinderGeometry(0.1, 0.16, hi, 6).translate(x, y + hi / 2, z)); const c = new THREE.Color([red, blue, '#d9a63a', cream][Math.floor(r() * 4)]!), c2 = new THREE.Color(cream), len = 5 + r() * 4; g.add(cloth([[x, y + hi, z], [x + 0.6, y + hi + 0.6, z - len], [x, y + hi - 2.6, z], [x + 0.9, y + hi - 0.9, z - len * 0.96]], [0.9, 0.3, 0], (u, v, out) => { out.copy(Math.abs(v - 0.5) < 0.16 || u < 0.08 ? c2 : c); }, { n: 10, wave: 0.7, seed: i })); }
  g.add(body(joined(poles), dark, { surf: 'timber' })); return g;
}
/** Where the city goes: from the horizon on the left past the eye. */
const way = new THREE.CatmullRomCurve3(([[1500, 3300], [980, 2000], [560, 1150], [250, 620], [70, 370], [-80, 262], [-250, 190]] as const).map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
const onWay = (t: number, side: number): { x: number; z: number; yaw: number } => { const p = way.getPointAt(Math.min(0.999, Math.max(0, t))), d = way.getTangentAt(Math.min(0.999, Math.max(0, t))); return { x: p.x + d.z * side, z: p.z - d.x * side, yaw: Math.atan2(d.x, d.z) }; };
const RIDERS = ['ranger@mount_horse_brown', 'ranger@mount_horse_black', 'ranger@mount_horse_grey'] as const;
/** A stone for a great rider, with ribbons in the wind. */
function skyStone(x: number, z: number, hi: number, seed: number): THREE.Group {
  const g = new THREE.Group(), r = dice(seed), y = h(x, z) - 0.6; g.add(body(turned([[0, hi * 0.2, hi * 0.15, 3], [hi * 0.3, hi * 0.19, hi * 0.13, 3], [hi * 0.7, hi * 0.15, hi * 0.1, 3], [hi * 0.95, hi * 0.1, hi * 0.07, 2.6], [hi, hi * 0.05, hi * 0.04]], 26, 8), paint('#9a9384', '#7b766c', { size: 3, up: '#8f9a56', from: 0.4 }), { bump: [hi * 0.02, hi * 0.16], crests: true, seed, grain: 1.6 }));
  const cs = [red, blue, '#e0b040', cream, '#3f8a72'].map((c) => new THREE.Color(c));
  for (let i = 0; i < 14; i++) { const a = r() * 6.28, yy = hi * (0.45 + r() * 0.45), l = hi * (0.35 + r() * 0.4), c = cs[i % 5]!, rx = Math.sin(a) * hi * 0.15, rz = Math.cos(a) * hi * 0.1; g.add(cloth([[rx, yy, rz], [rx, yy - 0.28, rz], [rx - l, yy - l * (0.25 + r() * 0.3), rz + l * 0.2], [rx - l, yy - l * 0.3 - 0.5, rz + l * 0.2]], [0, 0.4 * r(), 0.6], (_u, _v, out) => { out.copy(c); }, { n: 10, wave: 0.5, seed: i })); }
  for (const f of [0.52, 0.66]) g.add(at(body(new THREE.TorusGeometry(1, 0.045, 6, 30).rotateX(Math.PI / 2).scale(hi * 0.17, hi * 0.2, hi * 0.125), paint('#8c5a34'), { surf: 'cloth' }), 0, hi * f, 0)); g.position.set(x, y, z); g.rotation.y = r() * 1.2 - 0.6; return g;
}
const concept: Concept = {
  land: { x: -5200, z: 5200, yaw: -106 }, sea: true, void: true, sight: 9000, shade: { x: 0, z: 230, half: 330 }, unit: 5,
  mood: { haze: '#dcd3b4', mid: '#a9c3cf', high: '#4b84b4', cloud: '#fff1d6', under: '#a8a0a4', sun: '#ffd89a', sky: '#c4cfdb', soil: '#a08a55', sunI: 3.9, hemiI: 2.3, cover: 0.36, sight: 5200, mist: 2600, mistTop: 26, keep: 1, tint: '#fbf3e2', motes: 0.2, gold: 1, wind: 1.2 },
  build: () => {
    const out: THREE.Object3D[] = [], r = dice(11);
    out.push(body(field({ x: 0, z: -14, half: 78, near: 2, far: 7000, rings: 300, spokes: 320, h }), grassy, { surf: 'turf', grain: 3, wear: 0 }));
    // Grass one can count.
    const tufts: Put[] = [], short: Put[] = []; for (let i = 0; i < 24000; i++) { const far = i > 14000, a = rad((r() - 0.5) * (far ? 84 : 116)), d = far ? 95 + 230 * r() ** 0.9 : 3 + 125 * r() ** 1.55, x = Math.sin(a) * d, z = Math.cos(a) * d - 8; if (Math.hypot(x, z) < 2.4) continue; const g = 0.7 + 0.7 * smooth(-0.4, 0.4, fbm(x / 22, 5, z / 22, 2)); tufts.push({ kind: 'tussock', at: [x, h(x, z) - 0.08, z], yaw: r() * 6.28, s: (far ? 1.5 + r() * 1.3 : 1 + r() * 1.05) * g, look: i % 8, tilt: [0.1, -0.24] }); if (!far && r() < 0.8) short.push({ kind: 'tussock', at: [x, h(x, z) - 0.1, z], yaw: r() * 6.28, s: 0.34 + r() * 0.3, look: i % 8 }); }
    out.push(inShot(strewn(tufts, { dye: ['#cbc394', '#ab965a', '#d9d2ae', '#8f8d52'], all: true, shadow: false, lightest: 1.45 }), 'hero', 'three'), inShot(strewn(short, { dye: ['#a89f6c', '#8f7f4a', '#6f7340'], all: true, shadow: false, lightest: 1.4 }), 'two'));

    // ── The walking city ──
    const city = new THREE.Group(), dust: Puff[] = [], herd: Who[] = [], reins: [P3, P3, number, number][] = [], smoke: Puff[] = [], q = dice(23);
    const team = (x: number, z: number, yaw: number, front: number, n: number, s: number, hitch: number): void => { for (let i = 0; i < n; i++) { const row = Math.floor(i / 2), side = (i % 2 ? 1 : -1) * (n > 1 ? 3.1 * s * 0.5 : 0), f = front + 6 * s * 0.55 + row * 6.6 * s * 0.62, X = x + Math.sin(yaw) * f + Math.cos(yaw) * side, Z = z + Math.cos(yaw) * f - Math.sin(yaw) * side; herd.push({ at: [X, h(X, Z) - 0.1, Z], yaw: yaw + (q() - 0.5) * 0.12, s: s * (0.94 + q() * 0.12) }); reins.push([[x + Math.sin(yaw) * front, h(x, z) + hitch, z + Math.cos(yaw) * front], [X, h(X, Z) + 2.7 * s, Z], 0.6, 0.12]); } };
    const kinds = Array.from({ length: 6 }, (_, i) => ({ L: 20 + (i % 3) * 6, W: 9.5 + (i % 2) * 2, g: wagon(20 + (i % 3) * 6, 9.5 + (i % 2) * 2, i % 3 === 1 ? 2 : 1, 40 + i) }));
    const khan = wagon(46, 21, 3, 7, true), kw = onWay(0.915, 6); at(khan, kw.x, h(kw.x, kw.z) - 0.2, kw.z, kw.yaw); city.add(khan); team(kw.x, kw.z, kw.yaw, 23 + 13, 6, 2.6, 5);
    const wagons: Who[][] = kinds.map(() => []), spots: [number, number][] = [[0.965, 36], [0.955, -34], [0.878, 44], [0.862, -22], [0.838, 12], [0.822, -52], [0.812, 46], [0.785, -12], [0.768, 28], [0.752, -44], [0.735, 4]]; for (let t = 0.72; t > 0.02; t -= 0.0085 + 0.004 * q()) for (let k = 0; k < 6; k++) spots.push([t + q() * 0.01, (k - 2.5) * 46 + (q() - 0.5) * 26]);
    spots.forEach(([t, side], i) => { const w = onWay(t, side), k = kinds[i % 6]!, s = 0.92 + q() * 0.3, yaw = w.yaw + (q() - 0.5) * 0.1; if (w.x > -250) wagons[i % 6]!.push({ at: [w.x, h(w.x, w.z) - 0.1, w.z], yaw, s }); if (t > 0.25) team(w.x, w.z, w.yaw, (k.L / 2 + 9) * s, i % 3 === 0 ? 4 : 2, 1.75, 4); for (let d = 0; d < (t > 0.6 ? 7 : t > 0.3 ? 2 : 1); d++) { const b = q() * 34, X = w.x - Math.sin(w.yaw) * b + (q() - 0.5) * 22, Z = w.z - Math.cos(w.yaw) * b + (q() - 0.5) * 22; dust.push({ at: [X, h(X, Z) + 3 + q() * 7, Z], w: 13 + q() * 20, h: 7 + q() * 11, o: 0.10 + 0.13 * q() }); } if (i % 3 === 0) for (let d = 0; d < 7; d++) smoke.push({ at: [w.x - Math.sin(w.yaw) * d * 5 + 2, 20 + d * 5 + q() * 3, w.z - Math.cos(w.yaw) * d * 5], w: 2.5 + d * 1.9, o: 0.34 * (1 - d / 8) }); });
    for (let i = 0; i < 26; i++) { const b = i * 1.6, X = kw.x - Math.sin(kw.yaw) * b + (q() - 0.5) * 34, Z = kw.z - Math.cos(kw.yaw) * b + (q() - 0.5) * 30; dust.push({ at: [X, h(X, Z) + 2 + q() * 5, Z], w: 14 + q() * 14, h: 6 + q() * 7, o: 0.12 + 0.1 * q() }); }
    kinds.forEach((k, i) => city.add(repeated(k.g, wagons[i]!)));
    // The dust the whole of it leaves hangs over the way it came.
    for (let i = 0; i < 150; i++) { const t = 0.8 * (1 - q() ** 1.6), w = onWay(t, (q() - 0.5) * 220), k = 1 + (1 - t) * 3; dust.push({ at: [w.x, 8 + q() * 20 * k, w.z], w: 34 * k + q() * 40, h: 14 * k + q() * 14, o: 0.07 + 0.09 * q() }); }
    city.add(crowd('amberveldt:unled_mammoth', [['walk', 0.1], ['walk', 0.5], ['walk', 0.9]], herd), ropes(reins, '#3f2f20'));
    // Riders everywhere round it, and people on foot by the wheels.
    const ride: Who[] = []; for (let i = 0; i < 300; i++) { const t = 0.3 + 0.69 * q() ** 0.6, w = onWay(t, (q() < 0.5 ? -1 : 1) * (22 + q() * 95)); ride.push({ at: [w.x, h(w.x, w.z), w.z], yaw: w.yaw + (q() - 0.5) * 0.5, s: 1.15 }); } for (let i = 0; i < 14; i++) { const x = -20 - i * 5 + q() * 6, z = 74 + i * 3 + q() * 14; ride.push({ at: [x, h(x, z), z], yaw: rad(-118 + q() * 14), s: 1.15 }); }
    RIDERS.forEach((u, k) => city.add(crowd(u, [['run', 0.1 + k * 0.1], ['run', 0.35], ['run', 0.6]], ride.filter((_, i) => i % 3 === k))));
    const walk: Who[] = []; for (let i = 0; i < 90; i++) { const w = onWay(0.7 + 0.29 * q(), (q() - 0.5) * 90); walk.push({ at: [w.x, h(w.x, w.z), w.z], yaw: w.yaw + (q() - 0.5) * 0.4, s: 1.1 }); } city.add(crowd('pilgrim_porter', ['walk'], walk.filter((_, i) => i % 3 === 0)), crowd('folk_carter', ['walk'], walk.filter((_, i) => i % 3 === 1)), crowd('folk_farmwife', ['walk'], walk.filter((_, i) => i % 3 === 2)));
    city.add(puffs(dust, '#ffe0a4', '#b98f5e', { sun: [0.75, 0.55, -0.2], soft: 1 }), puffs(smoke, '#f0e2cc', '#8f8478', { sun: [0.7, 0.6, 0], soft: 0.8 }));
    out.push(inShot(city, 'hero'));
    // One who looks at it: he and his eagle are where the picture begins.
    const watcher = new THREE.Group(); watcher.add(crowd('ranger@mount_horse_grey', [['idle', 0.4]], [{ at: [11.5, h(11.5, 33) - 0.05, 33], yaw: rad(-38), s: 1.15 }]), crowd('ranger@mount_horse_black', [['idle', 1.1]], [{ at: [15.4, h(15.4, 36) - 0.05, 36], yaw: rad(-14), s: 1.15 }]), skyStone(25.5, 50, 12, 3), skyStone(33, 82, 8.5, 5)); out.push(inShot(watcher, 'hero'));
    const birds: Who[] = [{ at: [5.5, 15.5, 43], yaw: rad(-70), s: 0.62, roll: 0.35 }, { at: [40, 52, 160], yaw: rad(-110), s: 0.8, roll: -0.3 }, { at: [-70, 60, 230], yaw: rad(-60), s: 0.9, roll: 0.2 }, { at: [110, 86, 330], yaw: rad(-130), s: 0.9, roll: -0.2 }, { at: [-120, 78, 330], yaw: rad(-100), s: 0.9, roll: 0.3 }]; out.push(inShot(crowd('stormcrown:roc', [['fly', 0.1], ['cruise', 0.6], ['fly', 0.45]], birds), 'hero'));
    // Kites on long lines over the wagons.
    const kites = new THREE.Group(), lines: [P3, P3, number, number][] = []; for (let i = 0; i < 12; i++) { const w = onWay(0.66 + 0.3 * q(), (q() - 0.5) * 70), X = w.x + 30 + q() * 40, Y = 54 + q() * 42, Z = w.z + 25 * q(), s = 3 + q() * 3, c = new THREE.Color([red, blue, '#e2b13c'][i % 3]!), c2 = new THREE.Color(cream); kites.add(cloth([[X, Y + s, Z], [X + s, Y, Z + 1], [X - s, Y, Z + 1], [X, Y - s * 1.6, Z]], [0, 0, -0.8], (u, v, o) => { o.copy((u < 0.5) === (v < 0.5) ? c : c2); }, { n: 6 })); lines.push([[X, Y, Z], [w.x, 14, w.z], 5, 0.07], [[X, Y - s * 1.5, Z], [X + 7, Y - s * 1.5 - 8, Z + 3], 1.5, 0.18]); } kites.add(ropes(lines, '#7a3a30')); out.push(inShot(kites, 'hero'));

    // ── Evening in the Long Camp ──
    const camp = new THREE.Group(), y = (x: number, z: number): number => h(x, z), c = dice(77), fire: Puff[] = [], glow: Puff[] = [], fumes: Puff[] = [], cs = new THREE.Group();
    const put = (o: THREE.Object3D, x: number, z: number, yaw: number, s = 1): void => { cs.add(at(o, x, y(x, z) - 0.15, z, yaw, s)); };
    put(wagon(30, 11, 2, 61), 25, 40, rad(12)); put(wagon(26, 10, 1, 62), -27, 38, rad(-16)); put(kinds[1]!.g.clone(true), -6, 78, rad(82)); put(kinds[2]!.g.clone(true), 42, 88, rad(60)); put(kinds[4]!.g.clone(true), -52, 84, rad(-50)); put(khan.clone(true), 4, 150, rad(70)); for (let i = 0; i < 16; i++) put(kinds[i % 6]!.g.clone(true), (i - 8) * 34 + c() * 12, 190 + c() * 160, c() * 6.28);
    const fires: [number, number, number][] = [[4.2, 22, 1.5], [-9, 33, 1.2], [13, 57, 1.3], [-22, 60, 1.2], [30, 66, 1.2], [-3, 104, 1.6], [-44, 110, 1.4], [52, 120, 1.4]];
    const bits: Put[] = []; for (const [x, z, s] of fires) { bits.push({ kind: 'campfire', at: [x, y(x, z), z], s: s * 1.35 }); glow.push({ at: [x, y(x, z) + 1.2, z], w: 11 * s, o: 0.55 }, { at: [x, y(x, z) + 0.9, z], w: 3.4 * s, o: 0.8 }); for (let k = 0; k < 9; k++) { fumes.push({ at: [x + k * 0.5 + c(), y(x, z) + 2 + k * 2.1, z + k * 0.35], w: 0.9 + k * 0.62, o: 0.22 * (1 - k / 10) }); fire.push({ at: [x + (c() - 0.5) * 3, y(x, z) + 1.5 + c() * 7, z + (c() - 0.5) * 3], w: 0.16, o: 0.9 }); } }
    bits.push({ kind: 'rider_tent', at: [-13.5, y(-13.5, 24), 24], yaw: rad(120), look: 0, s: 1.15 }, { kind: 'rider_tent', at: [13, y(13, 30), 30], yaw: rad(-105), look: 1, s: 1.15 }, { kind: 'horse_line', at: [-16, y(-16, 44), 44], yaw: 1 }, { kind: 'spirit_poles', at: [9.5, y(9.5, 26), 26], s: 1.2 }, { kind: 'barrels', at: [10.2, y(10.2, 20), 20], s: 1.1 }, { kind: 'steppe.market', at: [-7.6, y(-7.6, 19.5), 19.5], yaw: rad(60), look: 1 });
    for (let i = 0; i < 9; i++) bits.push({ kind: 'yurt', at: [(i - 4) * 19 + c() * 7, y(0, 0), 118 + c() * 26], look: i, s: 1.3, yaw: Math.PI + (c() - 0.5) });
    cs.add(placed(bits));
    // The forge on a wagon: an anvil, a hearth, sparks.
    const fx = 13.6, fz = 40.5; cs.add(at(body(joined([box(3.2, 2.4, 2.4, 0, 1.2, 0, 1), new THREE.CylinderGeometry(0.5, 1.2, 5.5, 8).translate(0, 5, 0)]), paint('#6a5a50', '#4a3f3c', { size: 2 }), { surf: 'stone', lit: (p, _n, o) => { o.set('#ff8a30'); return p.y > 1.4 && p.y < 2.3 && Math.abs(p.x) < 1.1 && p.z < -1 ? 1 : 0; } }), fx, y(fx, fz) + 4.8, fz, rad(12)), at(placed([{ kind: 'anvil_block', at: [0, 0, 0], s: 1.5 }]), fx - 3.2, y(fx, fz) + 5.1, fz - 2)); glow.push({ at: [fx, y(fx, fz) + 6.7, fz - 2], w: 13, o: 0.6 }); for (let i = 0; i < 40; i++) fire.push({ at: [fx - 3.2 + (c() - 0.5) * 4, y(fx, fz) + 6.6 + c() * 3.4, fz - 2 + (c() - 0.5) * 3], w: 0.2, o: 1 });
    cs.add(crowd('folk_smith', [['attack', 0.35]], [{ at: [fx - 3.4, y(fx, fz) + 5.1, fz - 0.6], yaw: Math.PI, s: 1.2 }]));
    // Those who sit and stand round the fires; eagles on their poles.
    const sit: Who[] = [], stand: Who[] = [], stand2: Who[] = []; for (const [x, z, s] of fires) for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28 + c() * 0.4, d = 2.3 * s + c() * 1.4; if (z < 25 && Math.cos(a) < -0.55 && Math.abs(Math.sin(a)) < 0.5) continue; const X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; (i % 3 === 0 ? sit : i % 3 === 1 ? stand : stand2).push({ at: [X, y(X, Z), Z], yaw: a + Math.PI, s: 1.1 }); }
    cs.add(crowd('ranger', ['idle', ['do:sit', 0.5]], sit), crowd('folk_farmwife', ['idle', ['idle', 1.3]], stand), crowd('folk_trapper', ['idle', ['do:sit', 0.8]], stand2), crowd('amberveldt:unled_mammoth', [['idle', 0.4], ['do:graze', 1]], [{ at: [-46, y(-46, 60), 60], yaw: 1.2, s: 1.9 }, { at: [-60, y(-60, 72), 72], yaw: 0.6, s: 1.8 }, { at: [58, y(58, 60), 60], yaw: -1.4, s: 1.9 }, { at: [74, y(74, 76), 76], yaw: -0.8, s: 1.7 }]), crowd('ranger@mount_horse_brown', [['walk', 0.3]], [{ at: [-1.5, y(-1.5, 46), 46], yaw: rad(160), s: 1.1 }]));
    const perch: THREE.BufferGeometry[] = [], eagles: Who[] = []; for (const [x, z, a] of [[-4.4, 13.5, 150], [-6.2, 14.6, 110]] as const) { perch.push(new THREE.CylinderGeometry(0.07, 0.09, 2.3, 7).translate(x, y(x, z) + 1.1, z), new THREE.CylinderGeometry(0.06, 0.06, 1.1, 6).rotateZ(Math.PI / 2).translate(x, y(x, z) + 2.25, z)); eagles.push({ at: [x, y(x, z) + 2.27, z], yaw: rad(a), s: 0.55 }); } cs.add(body(joined(perch), dark, { surf: 'timber' }), crowd('stormcrown:roc', [['idle', 0.3], ['idle', 0.9]], eagles));
    camp.add(cs, halos(glow, '#ff8a3a', 0.42), halos(fire, '#ffb45a', 1), puffs(fumes, '#c9a48e', '#4c4a5c', { sun: [0, -1, 0.3], soft: 0.9 }));
    for (const [x, z, s] of fires.slice(0, 4)) camp.add(lamp('#ff8f40', 34 * s, 46, x, y(x, z) + 2.2, z)); camp.add(lamp('#ff9a48', 46, 40, fx - 1, y(fx, fz) + 7.4, fz - 3.4));
    out.push(inShot(camp, 'two'));

    // ── The race ──
    const race = new THREE.Group(), run: Who[] = [], spray: Puff[] = [], e = dice(5); for (let i = 0; i < 420; i++) { const lead = e() ** 1.7, x = -44 + lead * 300 + (e() - 0.5) * 5, z = 34 + (e() - 0.5) * 16 + lead * 40; if (i < 7) continue; run.push({ at: [x, h(x, z), z], yaw: rad(-90 + (e() - 0.5) * 12), s: 1.15 }); if (e() < 0.75) spray.push({ at: [x + 3 + e() * 6, h(x, z) + 1 + e() * 3.4 * (1 + lead), z + (e() - 0.5) * 4], w: 3.4 + e() * 7 * (1 + lead), h: 2 + e() * 5 * (1 + lead), o: 0.16 + e() * 0.2 }); }
    [[-34, 29], [-29, 33], [-25, 27.5], [-19, 31], [-14, 28], [-9, 32]].forEach(([x, z]) => run.push({ at: [x!, h(x!, z!), z!], yaw: rad(-90), s: 1.15 }));
    RIDERS.forEach((u, k) => race.add(crowd(u, [['run', 0.1 + k * 0.07], ['run', 0.32], ['run', 0.55]], run.filter((_, i) => i % 3 === k), k === 1 ? { tint: '#ffb0a0' } : k === 2 ? { tint: '#b4d0ff' } : {})));
    race.add(puffs(spray, '#ffe3ae', '#b58d60', { sun: [0.7, 0.6, -0.1], soft: 1 }), skyStone(8.4, 15, 9.5, 3), skyStone(-8.6, 21, 7.5, 9), skyStone(17, 26, 8, 12), skyStone(-22, 31, 8.5, 15), skyStone(-37, 60, 9, 21), skyStone(40, 62, 9.5, 22), skyStone(3, 74, 9, 25)); const watch: Who[] = [[3.2, 13, 20], [2.1, 13.6, -15], [-2.2, 14.2, -30]].map(([x, z, a]) => ({ at: [x!, h(x!, z!), z!] as P3, yaw: rad(a!), s: 1.1 })); race.add(crowd('folk_farmwife', [['idle', 0.3]], watch.slice(0, 1)), crowd('folk_child', [['idle', 0.8]], watch.slice(1, 2)), crowd('ranger', [['idle', 0.6]], watch.slice(2)));
    race.add(crowd('stormcrown:roc', [['fly', 0.1], ['cruise', 0.5]], [{ at: [-14, 21, 52], yaw: rad(-95), s: 1, roll: 0.3 }, { at: [34, 30, 90], yaw: rad(-85), s: 1.1, roll: -0.2 }, { at: [70, 26, 110], yaw: rad(-80), s: 1.1 }])); out.push(inShot(race, 'three'));
    return out;
  },
  shots: {
    hero: { x: 0, y: 9.4, z: 0, pitch: 4.6, fov: 28, t: 0.77 },
    two: { x: 0, y: 3.4, z: 4, pitch: 3, fov: 56, t: 0.842, shade: { x: 0, z: 60, half: 150 }, unit: 1.6, bloom: 1.6, mood: { cover: 0.3 } },
    three: { x: 0, y: 3.5, z: 1, pitch: 5.5, fov: 50, t: 0.765, shade: { x: -10, z: 50, half: 170 }, unit: 1.6 },
  },
};
export default concept;
