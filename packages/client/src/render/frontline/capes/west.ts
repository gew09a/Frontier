import type * as THREE from 'three';
import { biomeAt, contHeight, theLand } from '@frontier/shared';
import { capes, nearAt } from '@frontier/shared/frontline';
import { mirrorMaterial } from './mirror.ts';
import { createMoving, type Mover } from './moving.ts';
import { COATS, drift, hull, rig, SHIPS, strewnAbout, WAR, WHOLE, type Hurt, type ShipKind } from './ships.ts';
import { gull, poleLamp } from './southModels.ts';
import { bit, createStage, type Bit, type Level, type Piece } from './stage.ts';
import { rnd, xf, type Prop, type V3 } from './tools.ts';
import { flock, horn, hullHouse, pier, wayMast } from './westModels.ts';

/** The Western Cape as one sees it: a hundred ships on the sand, a port of hulls turned over, flocks on the hills. Where all of it is, the shared side says (shared/frontline/near/capes/west.ts). */
const [OX, OZ] = capes.WEST_AT;
/** One half of her, or all, laid down as it has come to lie: round the middle of that half, on its keel. */
const laid = (p: Prop, part: capes.Part, L: number, size: number, over: boolean, D: number): Prop => { const mid = ((part.from + part.to) / 2 - 0.5) * L; return p.map((q) => ({ poly: xf(xf(q.poly, over ? { p: [0, -D, -mid] } : { p: [0, 0, -mid] }), { s: size, r: [over ? part.pitch : -part.pitch, 0, part.heel + (over ? Math.PI : 0)] }), paint: q.paint })); };
function wreck(w: capes.Wreck): Piece {
  const s = SHIPS[w.kind], L = s.L * w.size, coat = COATS[w.seed % 4]!, y = Math.min(...w.parts.map((p) => p.y)), big = L > 30;
  return { id: `wreck ${w.id}`, x: w.x, y, z: w.z, reach: L * 0.6, near: big ? 75 : 50, mid: big ? 420 : 240, bits(l: Level): readonly Bit[] {
    return [...(l === 2 || L < 10 ? [] : [bit(() => strewnAbout(L, s.B * w.size, coat, w.seed, (a, b) => contHeight(w.x + a * Math.cos(w.parts[0]!.yaw) + b * Math.sin(w.parts[0]!.yaw), w.z - a * Math.sin(w.parts[0]!.yaw) + b * Math.cos(w.parts[0]!.yaw)) - y, l), 0, 0, 0, w.parts[0]!.yaw)]), ...w.parts.flatMap((p, i): Bit[] => { const h: Hurt = { from: p.from, to: p.to, strip: w.strip, holes: w.holes, rig: w.rig }, at = [p.x - w.x, p.y - y, p.z - w.z, p.yaw] as const, out = [bit(() => baked(() => hull(w.kind, h, coat, w.seed, l), p, s.L, w.size, w.over, s.D), ...at)]; if (w.rig > 0 && s.masts.length) out.push(bit(() => baked(() => rig(w.kind, h, coat, w.seed + i, l), p, s.L, w.size, w.over, s.D), ...at)); if (l < 2 || big) out.push(bit(() => drift(L * (p.to - p.from), s.B * w.size, w.seed + i, l), p.x - w.x, contHeight(p.x, p.z) - y, p.z - w.z, p.yaw)); return out; })];
  } };
}
/** Painted as she was built, and then laid down: colours go by how high a plank sits on her, not over the sand. */
function baked(make: () => Prop, p: capes.Part, L: number, size: number, over: boolean, D: number): Prop {
  return make().map((q) => { const { c, fade, ...rest } = q.paint; void fade; if (typeof c !== 'function') return laid([{ poly: q.poly, paint: { ...rest, c } }], p, L, size, over, D)[0]!; const at = new Map<number, string>(), { p: v, f, g } = q.poly, sum = new Map<number, number[]>(); for (let t = 0; t < g.length; t++) { const a = f[t * 3]! * 3, b = f[t * 3 + 1]! * 3, e = f[t * 3 + 2]! * 3, m = sum.get(g[t]!) ?? [0, 0, 0, 0]; m[0]! += (v[a]! + v[b]! + v[e]!) / 3; m[1]! += (v[a + 1]! + v[b + 1]! + v[e + 1]!) / 3; m[2]! += (v[a + 2]! + v[b + 2]! + v[e + 2]!) / 3; m[3]!++; sum.set(g[t]!, m); } for (const [k, m] of sum) at.set(k, c({ g: k, x: m[0]! / m[3]!, y: m[1]! / m[3]!, z: m[2]! / m[3]!, nx: 0, ny: 0, nz: 0 } as never)); return laid([{ poly: q.poly, paint: { ...rest, c: (o) => at.get(o.g) ?? '#6b5f50' } }], p, L, size, over, D)[0]!; });
}
function pieces(): readonly Piece[] {
  const { houses, lamps } = capes.capePort(), out: Piece[] = capes.capeWrecks().map(wreck); if (out.length === 0) return out;
  // The port in lots of half a dozen houses each.
  const lots = new Map<string, capes.HullHouse[]>(); for (const h of houses) { const k = `${Math.floor(h.x / 90)} ${Math.floor(h.z / 90)}`, l = lots.get(k) ?? []; lots.set(k, l); l.push(h); }
  for (const [k, l] of lots) { const x = l.reduce((n, h) => n + h.x, 0) / l.length, z = l.reduce((n, h) => n + h.z, 0) / l.length, y = contHeight(x, z), near = lamps.filter((q) => Math.floor(q[0] / 90) === Math.floor(l[0]!.x / 90) && Math.floor(q[2] / 90) === Math.floor(l[0]!.z / 90)); out.push({ id: `port ${k}`, x, y, z, reach: Math.max(...l.map((h) => Math.hypot(h.x - x, h.z - z))) + 14, near: 60, mid: 480, bits: (v) => [...l.map((h) => { const [L, B] = capes.HULL_ROOF[h.big ? 'big' : 'small']; return bit(() => hullHouse(L, B, h.seed, h.foot, v), h.x - x, h.y - y, h.z - z, h.yaw, h.size); }), ...(v === 2 ? [] : near.map((q) => bit(() => poleLamp(v), q[0] - x, q[1] - y, q[2] - z, (q[0] * 3) % 6)))] }); }
  const hx = capes.HORN.x + OX, hz = capes.HORN.z + OZ; out.push({ id: 'horn', x: hx, y: contHeight(hx, hz), z: hz, reach: 13, near: 110, mid: 700, bits: (l) => [bit(() => horn(l), 0, 0, 0, capes.HORN.yaw, 1.6)] });
  const q = capes.PIER, px = q.x + OX, pz = q.z + OZ, land = contHeight(px - Math.sin(q.yaw) * 9, pz - Math.cos(q.yaw) * 9); out.push({ id: 'pier', x: px, y: 0, z: pz, reach: q.long / 2, near: 90, mid: 420, bits: (l) => [bit(() => pier(q.long, q.half, q.up, 9, land - 0.05, l), 0, 0, 0, q.yaw)] });
  for (const [i, [x, z, yaw]] of capes.OFF_SHORE.entries()) out.push({ id: `war ${i}`, x: x + OX, y: -3.2, z: z + OZ, reach: 30, near: 100, mid: 800, bits: (l) => [bit(() => hull('war' as ShipKind, WHOLE, WAR, i, l), 0, 0, 0, yaw, 1.3), bit(() => rig('war', WHOLE, WAR, i, l), 0, 0, 0, yaw, 1.3)] });
  for (const road of theLand().roads) { let gone = 0, side = 1; for (let i = 1; i < road.points.length; i++) { const a = road.points[i - 1]!, b = road.points[i]!, d = Math.hypot(b.x - a.x, b.z - a.z); gone += d; if (gone < capes.WAY_MASTS.apart || d < 0.1 || nearAt(b.x, b.z)?.id !== 'westcape') continue; gone = 0; side = -side; const off = capes.WAY_MASTS.off * side, x = b.x - ((b.z - a.z) / d) * off, z = b.z + ((b.x - a.x) / d) * off, y = contHeight(x, z), k = i; if (y > 290) continue; out.push({ id: `mast ${x.toFixed(0)}`, x, y, z, reach: 4, near: 45, mid: 200, bits: (l) => [bit(() => wayMast(capes.WAY_MASTS.high, k, l))] }); } }
  // Flocks on the hills.
  const r = rnd(41); for (let n = 0, tries = 0; n < 34 && tries < 900; tries++) { const x = OX - 2050 + r() * 3000, z = OZ - 2700 + r() * 5300, y = contHeight(x, z); if (y < 9 || y > 210 || biomeAt(x, z) !== 'sheepdown' || Math.abs(contHeight(x + 12, z) - contHeight(x - 12, z)) > 9 || Math.abs(contHeight(x, z + 12) - contHeight(x, z - 12)) > 9 || Math.hypot(x - capes.PORT.x - OX, z - capes.PORT.z - OZ) < 170) continue; n++; const many_ = 12 + Math.floor(r() * 16); out.push({ id: `flock ${n}`, x, y, z, reach: 22, near: 45, mid: 260, bits: (l) => [bit(() => flock(many_, n, (a, b) => contHeight(x + a, z + b) - y, l))] }); }
  return out;
}
function moving(): THREE.Object3D {
  const r = rnd(78), list: Mover[] = [], round = (x: number, z: number, y: number, n: number): void => { for (let i = 0; i < n; i++) { const R = 14 + r() * 46, a = r() * 6.28, at: V3 = [x, y + r() * 34, z], way = r() < 0.5 ? -1 : 1; list.push({ prop: gull(1.5), at: { p: [at[0] + Math.sin(a) * R, at[1], at[2] + Math.cos(a) * R], yaw: a + (way * Math.PI) / 2, tilt: [0, way * -0.35] }, motion: { how: 'wheel', at, speed: (way * (7 + r() * 4)) / R, phase: 0 } }); } };
  capes.capeWrecks().filter((w) => w.kind === 'great' || (w.kind === 'brig' && w.id % 3 === 0)).forEach((w) => { round(w.x, w.z, 16, 5); }); round(capes.PORT.x + OX, capes.PORT.z + OZ, 24, 12); return createMoving(list, [OX, 0, OZ]);
}
export const westStage = (): ReturnType<typeof createStage> => createStage('westcape', pieces, moving, mirrorMaterial());
