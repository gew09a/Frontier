import * as THREE from 'three';
import type { Concept } from '../index.ts';
import { birds, halos, mist, type Shine } from '../effects.ts';
import { country, growing, sitterHead, statue, type Build, type Hide, type Statue } from '../figures.ts';
import type { Wear } from '../mass.ts';
import { at, dice, fbm, grove, limb, mix, paint, shining, smooth, soft, solid, sunAt, tufts, type P3, type Plant, type Stand } from '../kit.ts';
import { crowd, lamp, puffs, type Puff, type Who } from '../more.ts';
import { POSES } from '../poses.ts';

/** Western Moors: heather to the edge of the sky, wind, wild horses, and stone giants that sit in the ground to the waist. */
type Unit = NonNullable<Concept['units']>[number];
const OLD: Hide = { rock: '#b0aaa2', rock2: '#8b8784', rock3: '#d2c6ac', moss: '#8f9450', moss2: '#96708e', green: 0.26, tex: 5, bands: 9 };
const STONE: Build = { thick: 1, noLegs: true, step: 0.9, rough: [0.5, 15], beds: 0.5, blocks: [1.25, 15], hand: 1.2 };
const C = (h: string): THREE.Color => new THREE.Color(h), P1 = C('#77508a'), P2 = C('#93699a'), P3_ = C('#5e3d62'), RUST = C('#a0623c'), SILVER = C('#b9b288'), GREEN = C('#76864a'), PATH = C('#b59a78'), GREY = C('#9a9690');
/** Heather in two purples, bracken where it is dry, silver grass where the wind lies: patches as large as fields. */
const moor = (o: { path?: (x: number, z: number) => number; trod?: (x: number, z: number) => number } = {}): Wear => (p, n, c) => { const a = fbm(p.x / 95, 3, p.z / 95, 4), b = fbm(p.x / 31 + 7, 5, p.z / 31, 3), f = soft(p.x / 5, 2, p.z / 5), far = smooth(700, 2600, Math.hypot(p.x, p.z)); c.copy(P1).lerp(P2, smooth(-0.3, 0.3, b + 0.2 * f)).lerp(P3_, 0.6 * smooth(0.1, -0.4, b)).lerp(SILVER, 0.92 * smooth(0.06, 0.26, a + 0.25 * b)).lerp(RUST, 0.85 * smooth(-0.10, -0.30, a - 0.2 * b)).lerp(GREEN, 0.45 * smooth(0.14, 0.3, b - 0.3 * a) + 0.25 * far); if (n.y < 0.80) { c.lerp(GREY, smooth(0.80, 0.62, n.y)); } c.multiplyScalar(0.92 + 0.16 * f); const q = o.trod?.(p.x, p.z) ?? 0; if (q > 0) c.lerp(SILVER, q * (0.5 + 0.3 * f)).multiplyScalar(1 - 0.12 * q); const w = o.path?.(p.x, p.z) ?? 0; if (w > 0) { c.lerp(PATH, w); if (w > 0.5) return 'earth'; } return n.y < 0.66 ? 'stone' : 'turf'; };
const ridge = (x: number, z: number): number => { const d = Math.hypot(x, z), far = smooth(700, 4200, d); return 12 + 15 * fbm(x / 300 + 1.7, 2, z / 300, 3) + 4.5 * fbm(x / 64, 6, z / 64, 3) + far * (190 + 560 * fbm(x / 1700 + 0.6, 9, z / 1700, 5) + 330 * smooth(200, 2600, Math.abs(x))); };
/** What grows on it near the eye. */
function growth(high: (x: number, z: number) => number, n: number, r1: number, seed: number, wide: number, ok: (x: number, z: number) => boolean = () => true, x0 = 0, z0 = 0): THREE.Object3D[] {
  const r = dice(seed), heath: Stand[] = [], heath2: Stand[] = [], grass: Stand[] = [], bush: Plant[] = [], W = (wide * Math.PI) / 180; for (let i = 0; i < n; i++) { const d = 3 + (r1 - 3) * r() ** 1.7, w = mix(-W, W, r()), x = x0 + Math.sin(w) * d, z = z0 + Math.cos(w) * d, k = r(); if (!ok(x, z)) continue; const a = fbm(x / 95, 3, z / 95, 4), b = fbm(x / 31 + 7, 5, z / 31, 3), y = high(x, z) - 0.06, s = (0.5 + 0.35 * k) * (1 + d / 150); if (a + 0.25 * b > 0.10) grass.push({ at: [x, y, z], yaw: k * 60, s: s * 1.15, tint: k < 0.5 ? '#d8d0a2' : '#b9b47c' }); else (k < 0.55 ? heath : heath2).push({ at: [x, y, z], yaw: k * 60, s: s * 1.2, tint: k < 0.3 ? '#8f7f5c' : '#7f8a58' }); if (k > 0.965) bush.push({ kind: k > 0.99 ? 'mossstones' : 'heatherbush', look: i, at: [x, y, z], yaw: k * 99, s: 0.6 + 0.7 * r() }); }
  return [tufts('heather', '#b76fd0', heath), tufts('heather', '#d79ad8', heath2), tufts('tallgrass', '#e8e0b8', grass.filter((_, i) => i % 2 === 0)), tufts('grass', '#e8e0b8', grass.filter((_, i) => i % 2 === 1)), grove(bush)];
}
/** One of the Sitters in his place, with what has grown on him. */
function sitter(pose: keyof typeof POSES, seed: number, p: P3, yaw: number, s: number, o: Build = {}, size = 17): { objects: THREE.Object3D[]; st: Statue } {
  const st = statue(POSES[pose], sitterHead({ seed, crown: 6 + (seed % 3), step: 0.036 }), size, OLD, { ...STONE, seed, ...o }), l = growing(st.skins, 260, seed, { at: p, yaw, s, up: 0.76, ok: (_x, y) => y > p[1] + 6 * s });
  return { st, objects: [at(st.group, ...p, yaw, s), grove(l.filter((_, i) => i % 3 === 0).map((q, i) => ({ kind: i % 9 === 0 ? 'gorse' : 'heatherbush', look: i, at: q.at, yaw: i, s: 0.9 + 1.5 * q.k }))), tufts('tallgrass', '#e8e0b8', l.filter((_, i) => i % 3 === 1).map((q, i) => ({ at: q.at, yaw: i, s: 1.1 + 1.2 * q.k, tint: '#b9b06c' }))), tufts('heather', '#c07ad4', l.filter((_, i) => i % 3 === 2).map((q, i) => ({ at: q.at, yaw: i, s: 1.2 + 1.2 * q.k, tint: '#7f8a58' })))] };
}
const COATS = ['wild_horse_bay', 'wild_horse_dun', 'wild_horse_white', 'wild_horse_grey', 'wild_horse_black', 'wild_horse_red'];
/** A herd along a line, each where it likes, all the same way. */
function herd(line: readonly P3[], n: number, wide: number, seed: number, high: (x: number, z: number) => number, s = 1.2, gather = 1): { objects: THREE.Object3D[]; list: Who[] } {
  const c = new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...p))), r = dice(seed), by: Who[][] = COATS.map(() => []), T = new THREE.Vector3(), P = new THREE.Vector3(), taken: [number, number][] = [], list: Who[] = [];
  for (let i = 0; i < n * 20 && list.length < n; i++) { const t = r() ** gather; c.getPointAt(t, P); c.getTangentAt(t, T); const side = (r() - 0.5) * 2 * wide * (0.6 + 0.4 * r()), l = Math.hypot(T.x, T.z), x = P.x + (T.z / l) * side, z = P.z - (T.x / l) * side; if (taken.some(([a, b]) => Math.hypot(a - x, b - z) < 3.4)) continue; taken.push([x, z]); const w: Who = { at: [x, high(x, z) + 0.05 + 0.25 * r(), z], yaw: Math.atan2(T.x, T.z) + (r() - 0.5) * 0.28, s: s * (0.88 + 0.24 * r()), pitch: (r() - 0.5) * 0.1 }; list.push(w); by[Math.floor(r() ** 1.1 * COATS.length)]!.push(w); }
  return { objects: by.flatMap((l, i) => (l.length ? [crowd(COATS[i]!, [['run', 0.05 + i * 0.03], ['run', 0.21 + i * 0.03], ['run', 0.36 + i * 0.02]], l)] : [])), list };
}
/** Within how much of a line one is: 1 on it, 0 further off than `wide`. */
const near = (line: readonly P3[], wide: number) => { const pts = new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...p))).getSpacedPoints(60); return (x: number, z: number): number => { let d = 1e9; for (const p of pts) d = Math.min(d, Math.hypot(p.x - x, p.z - z)); return smooth(wide, wide * 0.55, d); }; };
const dust = (l: readonly Who[], seed: number, tint: string, o = 0.3): Puff[] => { const r = dice(seed); return l.flatMap((w) => Array.from({ length: 3 }, (_, i): Puff => ({ at: [w.at[0] - Math.sin(w.yaw ?? 0) * (2 + i * 3.4) + r() - 0.5, w.at[1] + 0.5 + i * 0.5, w.at[2] - Math.cos(w.yaw ?? 0) * (2 + i * 3.4) + r() - 0.5], w: 1.9 + i * 1.5, h: 1.2 + i * 0.9, o: o * (1 - i / 4), c: tint }))); };
const DAY = { haze: '#c4b4ae', mid: '#7f8ea6', high: '#33496c', cloud: '#e8d8c8', under: '#4c4c60', sun: '#ffd596', sky: '#a8b8d4', soil: '#86707c', sunI: 11, hemiI: 2.2, cover: 0.86, sight: 5200, mist: 0, mistTop: 20, keep: 1, tint: '#ffffff', motes: 0, beams: 0, rain: 0, wind: 1.6, gold: 0.4, aurora: 0 };

const LINE: P3[] = [[-150, 0, 330], [-78, 0, 210], [-46, 0, 130], [-26, 0, 78], [4, 0, 44], [44, 0, 30], [78, 0, 30]];
function hero(): Concept {
  const t0 = 0.275, yaw = 16, units: Unit[] = [], seats: [number, number, number][] = [[56, 176, 62], [-128, 262, 66], [-14, 430, 74], [330, 700, 74], [-430, 720, 80]];
  const high = (x: number, z: number): number => { let y = ridge(x, z); for (const [a, b, r] of seats) { const d = Math.hypot(x - a, z - b) / r; if (d < 1.4) y = mix(y, ridge(a, b) + 5 - 5 * d * d, smooth(1.4, 0.5, d)); } return y; };
  return { land: { x: 5000, z: 4950, yaw, y: 0 }, sight: 14000, shade: 330, shadeAt: { x: 0, y: 20, z: 190 }, unit: 4, clouds: 0.85, mood: DAY, units,
    build: () => {
      const out: THREE.Object3D[] = [country(high, moor({ trod: near(LINE, 13) }), { near: 1.2, far: 9000, wide: 64, rings: 520, rays: 420, tex: 2.2 })], r = dice(3);
      const S: [keyof typeof POSES, number, number, number, number][] = [['sitting', 1, 0, 192, 0.96], ['asking', 5, 1, 150, 0.98], ['sunk', 3, 2, 176, 1.05], ['sitting', 7, 3, 215, 1.0], ['asking', 9, 4, 150, 1.0]]; for (const [pose, seed, i, a, s] of S) { const [x, z] = seats[i]!, q = sitter(pose, seed, [x, ridge(x, z) + 3, z], a * Math.PI / 180, s, { step: i < 2 ? 0.75 : 1.3 }); out.push(...(i < 2 ? q.objects : q.objects.slice(0, 1))); }
      // The herd comes through between the first two, and somebody rides with it who has nothing on his horse either.
      const h = herd(LINE, 96, 11, 5, high, 1.5, 0.55); out.push(...h.objects, puffs(dust(h.list, 4, '#fff6ea', 0.26), '#fff3e2', '#c3a9bc', { sun: [-0.7, 0.5, 0], soft: 0.9 })); units.push({ unit: 'folk_huntress@wild_horse_white', x: 7, z: 29, y: high(7, 29), aloft: true, yaw: 104, anim: 'run', s: 1.5 });
      { const t = near(LINE, 14); out.push(...growth(high, 17000, 210, 7, 50, (x, z) => t(x, z) < 0.35)); }
      const st: Plant[] = []; for (let i = 0; i < 60; i++) { const z = 30 + 620 * r(), x = (r() - 0.5) * (60 + z * 1.6); if (seats.some(([a, b, q]) => Math.hypot(x - a, z - b) < q * 0.8) || h.list.some((w) => Math.hypot(w.at[0] - x, w.at[2] - z) < 7)) continue; st.push({ kind: (['tor', 'menhir', 'mossstones', 'crag', 'menhir'] as const)[i % 5]!, look: i, at: [x, high(x, z) - 0.3, z], yaw: r() * 6, s: 1.2 + 1.8 * r() }); } out.push(grove(st));
      // A house of the clans in the crook of the second one's arm, for the size of it.
      { const homes: Plant[] = [], sm: Puff[] = [], [a, b] = seats[1]!; for (const [i, [x, z, y]] of ([[14, -44, 0.3], [30, -36, -0.4], [24, -56, 1.4], [44, -50, 0.1], [6, -60, 1.2]] as const).entries()) { const px = a + x, pz = b + z; homes.push({ kind: i % 2 ? 'highland.cottage' : 'highland.longhouse', look: i, at: [px, high(px, pz) - 0.2, pz], yaw: y, s: 1.05 }); for (let k = 0; k < 8; k++) sm.push({ at: [px + k * k * 0.5, high(px, pz) + 8 + k * 2.6, pz + k * 0.4], w: 2 + k * 1.3, o: 0.6 * (1 - k / 9), c: '#f2f0ee' }); } out.push(grove(homes), puffs(sm, '#ffffff', '#a8a8b8', { sun: [-0.6, 0.5, 0], soft: 0.9 })); }
      const d = dice(8); out.push(birds(Array.from({ length: 30 }, () => ({ at: [mix(70, -120, d()), 70 + 60 * d(), 150 + 90 * d()] as P3, yaw: -1.2 + 0.8 * d(), s: 3.4 + 2 * d(), tilt: [0, 0.5 * (d() - 0.5)] as const })), '#ffffff', '#4c4a58'));
      out.push(mist([[-200, 30, 900, 500, 60], [300, 40, 1300, 700, 90], [0, 60, 2000, 1200, 140]].map(([x, y, z, a, b]) => ({ at: [x!, y!, z!] as P3, wide: a!, high: b! })), '#e4eaf4', 0.35));
      return out;
    },
    shots: { hero: { x: 6, y: high(6, -6) + 6.5, z: -6, yaw: 0, pitch: 8.5, fov: 42, t: t0 } } };
}
/** Highmoor: fourteen houses in the shelter of an arm. */
function two(): Concept {
  const t0 = 0.765, yaw = 236, units: Unit[] = [], G: P3 = [-6, 9, 150], S = 1.34, road = (z: number): number => -16 - 10 * Math.sin(z / 34) - 0.10 * z, high = (x: number, z: number): number => mix(12, ridge(x, z), smooth(90, 240, Math.hypot(x + 20, z - 90))) + 0.9 * fbm(x / 24, 1, z / 24, 3) + 3 * smooth(100, 135, z) - 2.4 * smooth(22, 0, Math.abs(x + 40)) * smooth(30, 0, z);
  return { land: { x: -4900, z: -4700, yaw, y: 0 }, sight: 12000, shade: 190, shadeAt: { x: -10, y: 20, z: 105 }, unit: 3, clouds: 0.3, mood: { ...DAY, haze: '#c89c84', mid: '#8a7c90', high: '#33405f', cloud: '#e8b890', under: '#54485a', sun: '#ffb468', sky: '#aab0d0', soil: '#8a6a70', sunI: 8.5, hemiI: 2.4, cover: 0.72, gold: 0.7 }, units,
    build: () => {
      const w = (x: number, z: number): number => smooth(3.4, 2.0, Math.abs(x - road(z))) * smooth(118, 106, z), out: THREE.Object3D[] = [country(high, moor({ path: w }), { near: 1.0, far: 7000, wide: 66, rings: 460, rays: 400, tex: 2 })], r = dice(6), lights: Shine[] = [];
      const q = sitter('guarding', 5, G, Math.PI, S, { step: 0.62 }, 18); out.push(...q.objects); const far = sitter('sitting', 8, [250, ridge(250, 560), 560], 2.7, 0.9, { step: 1.3 }); out.push(far.objects[0]!);
      const homes: Plant[] = [], sm: Puff[] = [], spots: [number, number, number, string][] = [[-30, 62, 0.15, 'highland.longhouse'], [-40, 82, 0.3, 'highland.longhouse'], [-52, 60, 1.5, 'highland.longhouse'], [-58, 84, 0.1, 'highland.cottage'], [-36, 102, 0.2, 'highland.longhouse'], [-56, 104, 1.4, 'highland.longhouse'], [-8, 74, -0.2, 'highland.longhouse'], [-12, 95, -0.1, 'highland.cottage'], [6, 88, 1.3, 'highland.longhouse'], [10, 106, -0.3, 'highland.longhouse'], [-4, 54, 1.7, 'highland.byre'], [12, 62, 0.4, 'highland.longhouse'], [26, 80, 1.2, 'highland.cottage'], [28, 100, 0.1, 'highland.longhouse']];
      for (const [i, [x, z, y, k]] of spots.entries()) { homes.push({ kind: k as Plant['kind'], look: i, at: [x, high(x, z) - 0.15, z], yaw: y, s: 1.0 }); lights.push({ at: [x + 1.4, high(x, z) + 1.9, z - 4.4], r: 2.4, much: 0.75 }); if (i % 3 !== 2) for (let e = 0; e < 11; e++) sm.push({ at: [x - e * e * 0.16, high(x, z) + 7.5 + e * 2.4, z + e * 0.5], w: 1.8 + e * 1.0, o: 0.62 * (1 - e / 12), c: '#fff0e2' }); }
      out.push(grove(homes), puffs(sm, '#ffe9cf', '#9a93ac', { sun: [0.7, 0.4, 0], soft: 0.9 }));
      // Dry walls, and horses behind them that belong to somebody.
      const wall: Plant[] = [], pen: [number, number, number, number][] = [[14, 36, 15, 9], [-44, 34, 12, 9]]; for (const [cx, cz, a, b] of pen) for (let i = 0; i < 40; i++) { const u = (i / 40) * Math.PI * 2, x = cx + Math.sign(Math.sin(u)) * Math.abs(Math.sin(u)) ** 0.6 * a, z = cz + Math.sign(Math.cos(u)) * Math.abs(Math.cos(u)) ** 0.6 * b, u2 = u + 0.05, x2 = cx + Math.sign(Math.sin(u2)) * Math.abs(Math.sin(u2)) ** 0.6 * a, z2 = cz + Math.sign(Math.cos(u2)) * Math.abs(Math.cos(u2)) ** 0.6 * b; wall.push({ kind: 'drystone', look: i, at: [x, high(x, z) - 0.1, z], yaw: Math.atan2(x2 - x, z2 - z) + Math.PI / 2, s: 0.9 }); } out.push(grove(wall));
      const tame: Who[][] = COATS.map(() => []); for (let i = 0; i < 13; i++) { const [cx, cz, a, b] = pen[i % 2]!, x = cx + (r() - 0.5) * a * 1.5, z = cz + (r() - 0.5) * b * 1.4; tame[i % 6]!.push({ at: [x, high(x, z), z], yaw: r() * 6.28, s: 1.05 + 0.2 * r() }); } tame.forEach((l, i) => { if (l.length) out.push(crowd(COATS[i]!, [['do:graze', 1 + i * 0.3], ['idle', i * 0.4]], l)); });
      const folk = ['folk_farmer', 'folk_farmwife', 'folk_child', 'folk_peddler', 'folk_trapper', 'ranger', 'folk_smith']; for (let i = 0; i < 17; i++) { const z = 14 + 88 * ((i + 0.4 * r()) / 17), x = road(z) + (r() - 0.5) * 4.4; units.push({ unit: folk[i % 7]!, x, z, y: high(x, z), aloft: true, yaw: i % 3 === 0 ? 180 : 10, anim: i % 4 ? 'walk' : 'idle', time: r() * 2, s: 1.05 }); } units.push({ unit: 'warrior@mount_horse_grey', x: road(24), z: 24, y: high(road(24), 24), aloft: true, yaw: 8, anim: 'walk', s: 1.12 });
      // The door in the open hand, and the light that has come out of it since somebody dug it free.
      { const lx = -32.5, lz = 52, ly = q.st.body.top(lx, lz) ?? 8, p: P3 = [G[0] - lx * S, G[1] + ly * S + 4, G[2] - lz * S]; out.push(grove([{ kind: 'barrow_door', at: [p[0], p[1] - 4.2, p[2] + 1], yaw: Math.PI + 0.3, s: 1.0 }])); lights.push({ at: [p[0], p[1] - 1.4, p[2] - 2], r: 7, much: 0.9, tint: '#8fe6ff' }); for (let i = 0; i < 3; i++) units.push({ unit: ['mage', 'warrior', 'ranger'][i]!, x: p[0] - 3 + i * 3, z: p[2] - 4 - i, y: G[1] + (q.st.body.top(lx + (3 - i * 3) / S, lz + (4 + i) / S) ?? ly) * S, aloft: true, yaw: 10 }); }
      out.push(halos(lights, '#ffb050', 2, 0.9), lamp('#ffa850', 60, 40, -30, 18, 74), ...growth(high, 11000, 150, 9, 56, (x, z) => w(x, z) < 0.05 && spots.every(([a, b]) => Math.hypot(a - x, b - z) > 7.5)));
      const st: Plant[] = []; for (let i = 0; i < 26; i++) { const z = 8 + 40 * r(), x = road(z) + (r() < 0.5 ? -1 : 1) * (5 + 26 * r()); st.push({ kind: (['mossstones', 'menhir', 'tor'] as const)[i % 3]!, look: i, at: [x, high(x, z) - 0.2, z], yaw: r() * 6, s: 0.8 + r() }); } out.push(grove(st.filter((p) => pen.every(([a, b, c, d]) => Math.hypot((p.at[0] - a) / c, (p.at[2] - b) / d) > 1.3))));
      const d = dice(8); out.push(birds(Array.from({ length: 24 }, () => ({ at: [mix(60, -70, d()), 84 + 50 * d(), 120 + 60 * d()] as P3, yaw: 1.2 + 0.8 * d(), s: 2.4 + 1.4 * d(), tilt: [0, 0.5 * (d() - 0.5)] as const })), '#fff6ea', '#4c4a58'));
      return out;
    },
    shots: { two: { x: -12, y: 30, z: -22, yaw: 1, pitch: 11, fov: 58, t: t0 } } };
}
/** The Eighth, that stood up. It crosses the moors once a week; whoever has four legs goes somewhere else. */
const RUN: P3[] = [[70, 0, 330], [38, 0, 190], [12, 0, 100], [3, 0, 52], [-2, 0, 30], [-13, 0, 15]];
function three(): Concept {
  const t0 = 0.787, yaw = 305, sun = sunAt(t0, yaw), units: Unit[] = [], high = (x: number, z: number): number => ridge(x, z) - 3 * smooth(120, 30, Math.hypot(x, z)) + 12 * smooth(260, 430, z) * smooth(900, 520, z);
  return { land: { x: -4900, z: -4700, yaw, y: 0 }, sight: 14000, shade: 420, shadeAt: { x: 0, y: 40, z: 260 }, unit: 4, clouds: 0, bloom: 1, mood: { ...DAY, haze: '#ffc08c', mid: '#c98fae', high: '#4a5a9c', cloud: '#ffd0a8', under: '#8a6a98', sun: '#ffb060', sky: '#c8b4e0', soil: '#a07090', sunI: 7, hemiI: 2.3, cover: 0.34, sight: 3600, mist: 1500, mistTop: 40, gold: 0.8 }, units,
    build: () => {
      const out: THREE.Object3D[] = [country(high, moor({ trod: near(RUN, 14) }), { near: 1.0, far: 9000, wide: 64, rings: 480, rays: 400, tex: 2.2 })], S = 1.6, p: P3 = [40, high(40, 430) - 3, 430], yawG = -2.0;
      const st = statue(POSES.walking, sitterHead({ seed: 11, crown: 8, step: 0.036 }), 14.5, OLD, { ...STONE, noLegs: false, step: 1.0, thick: 0.95, leg: 1.05, seed: 4 }); out.push(at(st.group, ...p, yawG, S)); out.push(grove(growing(st.skins, 160, 4, { at: p, yaw: yawG, s: S, up: 0.78, ok: (_x, y) => y > p[1] + 60 }).map((q, i) => ({ kind: i % 4 ? 'heatherbush' : 'gorse', look: i, at: q.at, yaw: i, s: 2 + 3 * q.k }))));
      // Earth still falls from it, and where it has put its feet there is dust.
      const r = dice(5), bits: Plant[] = [], f: Puff[] = []; for (let i = 0; i < 90; i++) { const a = r() * 6.28, k = r(); bits.push({ kind: i % 3 ? 'stones' : 'mossstones', look: i, at: [p[0] + Math.sin(a) * 50 * r() + 20 * (r() - 0.5), p[1] + 16 + 150 * k, p[2] + Math.cos(a) * 34 * r()], yaw: a, s: 1.4 + 3.2 * r() }); } out.push(grove(bits)); for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = 20 + 90 * r(); f.push({ at: [p[0] + Math.sin(a) * d, p[1] + 12 + 22 * r(), p[2] + Math.cos(a) * d * 0.7 - 30], w: 12 + 26 * r(), h: 8 + 15 * r(), o: 0.30, c: '#ffd9b4' }); } out.push(puffs(f, '#ffd8a8', '#a06a78', { sun: [0.5, 0.5, -0.4], soft: 1 }));
      const h = herd(RUN, 84, 12, 9, high, 1.5, 0.55); out.push(...h.objects, puffs(dust(h.list, 4, '#ffe0c0', 0.32), '#ffd9a8', '#a4707e', { sun: [0.4, 0.6, -0.3], soft: 0.9 }));
      units.push({ unit: 'ranger@wild_horse_grey', x: 8.5, z: 21, y: high(8.5, 21), aloft: true, yaw: 200, anim: 'run', s: 1.5 }); const other = sitter('sunk', 3, [-300, high(-300, 760), 760], 2.6, 1.0, { step: 1.4 }); out.push(other.objects[0]!);
      { const t = near(RUN, 15); out.push(...growth(high, 14000, 190, 7, 52, (x, z) => t(x, z) < 0.35)); } out.push(mist([[60, 30, 640, 420, 80], [-240, 30, 760, 420, 70], [200, 40, 1200, 700, 130]].map(([x, y, z, a, b]) => ({ at: [x!, y!, z!] as P3, wide: a!, high: b! })), '#ffcaa0', 0.5));
      const g: Plant[] = []; for (let i = 0; i < 26; i++) { const z = 14 + 260 * r(), x = (r() - 0.5) * (40 + z * 1.4); if (!h.list.some((w) => Math.hypot(w.at[0] - x, w.at[2] - z) < 7)) g.push({ kind: (['menhir', 'tor', 'mossstones'] as const)[i % 3]!, look: i, at: [x, high(x, z) - 0.2, z], yaw: r() * 6, s: 1 + 1.4 * r() }); } out.push(grove(g)); void sun;
      const d = dice(8); out.push(birds(Array.from({ length: 40 }, () => ({ at: [mix(150, -60, d()), 120 + 120 * d(), 380 + 120 * d()] as P3, yaw: 2.6 + 0.9 * d(), s: 5 + 3 * d(), tilt: [0, 0.5 * (d() - 0.5)] as const })), '#5a4658', '#3a2c40'));
      return out;
    },
    shots: { three: { x: 2, y: high(2, -6) + 4.4, z: -6, yaw: 2, pitch: 10, fov: 48, t: t0 } } };
}
void limb; void paint; void shining; void solid;
const zone = (shot: string): Concept => (shot === 'two' ? two() : shot === 'three' ? three() : hero());
export default zone;
