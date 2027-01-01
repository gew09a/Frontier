import type * as THREE from 'three';
import { contHeight, FOOTPRINTS, theLand } from '@frontier/shared';
import { capes, nearAt } from '@frontier/shared/frontline';
import type { KitId } from '../../env/kit/structures.ts';
import { createMoving, type Mover } from './moving.ts';
import { arch, bridgeGate, bridgeLength, gull, hoist, kite, lighthouse, mill, mast, MILL_H, poleLamp, redCloth, sails, standard, struts } from './southModels.ts';
import { hull, rig, TRADE, WAR, WHOLE, type ShipKind } from './ships.ts';
import { burntOf } from './oldHouses.ts';
import { bit, createStage, type Bit, type Level, type Piece } from './stage.ts';
import { along, block, detailOf, distant, house, join, part, pennants, pole, rnd, slung, xf, type Prop, type V3 } from './tools.ts';

/** The Southwest Cape as one sees it: villages on the rocks in the sea, the bridges between them, seven lights, mills, kites and arches. Where all of it stands is the shared side's affair (shared/frontline/near/capes). */
const [OX, OZ] = capes.SOUTH_AT, WALLS = ['#d2c9b6', '#c6bba4', '#d6cebd', '#bbb09a'], ROOFS = ['#87432f', '#7c4a38', '#8d4a36', '#6a5546'];
const rim = (x: number, z: number, a: number, most = 90): { x: number; y: number; z: number } => { const top = contHeight(x, z); let d = 0; while (d < most && contHeight(x + Math.sin(a) * (d + 1), z + Math.cos(a) * (d + 1)) > top - 14) d++; d = Math.max(0, d - 3); return { x: x + Math.sin(a) * d, y: contHeight(x + Math.sin(a) * d, z + Math.cos(a) * d), z: z + Math.cos(a) * d }; };

/** A village in lots of a few houses each: only those one stands between are there with every beam. */
const LOT = 34;
function village(v: capes.Village): readonly Piece[] {
  const strings = v.houses.flatMap((a, i) => v.houses.slice(i + 1).filter((b) => { const d = Math.hypot(a.x - b.x, a.z - b.z); return d > 11 && d < 24 && (a.seed * 7 + b.seed) % 5 < 2; }).slice(0, 1).map((b): [V3, V3] => [[a.x, a.y + 6.2, a.z], [b.x, b.y + 6.2, b.z]]));
  const key = (x: number, z: number): string => `${Math.floor((x - v.x) / LOT + 0.5)} ${Math.floor((z - v.z) / LOT + 0.5)}`, lots = new Map<string, capes.House[]>(); for (const h of v.houses) { const k = key(h.x, h.z), l = lots.get(k) ?? []; lots.set(k, l); l.push(h); }
  const spare = [...lots.keys()][0];
  return [...lots].map(([k, houses]): Piece => {
    const x = houses.reduce((n, h) => n + h.x, 0) / houses.length, z = houses.reduce((n, h) => n + h.z, 0) / houses.length, y = v.y, mine = (a: number, b: number): boolean => { const q = key(a, b); return q === k || (k === spare && !lots.has(q)); }, lamps = v.lamps.filter((q) => mine(q[0], q[2])), lines = strings.filter(([a]) => mine(a[0], a[2]));
    return {
      id: `village ${v.id} ${k}`, x, y, z, reach: Math.max(...houses.map((h) => Math.hypot(h.x - x, h.z - z))) + 5, near: 48, mid: 620,
      bits(l: Level): readonly Bit[] {
        const out: Bit[] = houses.flatMap((h): Bit[] => {
          const f = FOOTPRINTS[h.kind], [hx, hz, tall] = f.k === 'box' ? [f.hx, f.hz, f.h] : [3, 3, 6], at = [h.x - x, h.y - y, h.z - z] as const;
          const foot: Prop = [part(xf(block(hx * 2 + 0.7, h.foot + 0.2, hz * 2 + 0.7, l ? {} : { bev: 0.08 }), { p: [0, -h.foot / 2 + 0.02, 0] }), { c: (q) => (q.g % 2 ? '#c4b99f' : '#b3a78d'), surf: 'brick' })];
          return [bit(() => (l === 2 ? (burntOf(h.seed, v.high) ? distant(hx * 2, tall * 0.8, hz * 2, '#7d7264', '#2b2422') : distant(hx * 2, tall * 1.06, hz * 2, WALLS[h.seed % 4]!, ROOFS[(h.seed >> 4) % 4]!)) : house(h.kind as KitId, h.seed, detailOf(l), h.perch ? 0 : burntOf(h.seed, v.high))), ...at, h.yaw), ...(h.perch ? [bit(() => struts(hx, hz, 11 + (h.seed % 5), l), ...at, h.yaw)] : l < 2 || h.foot > 2.4 ? [bit(() => foot, ...at, h.yaw)] : []), ...(h.seed % 9 === 4 && v.high && !h.perch && l < 2 ? [bit(() => house('dovecote' as KitId, h.seed, detailOf(l)), at[0] + Math.sin(h.yaw) * (hz + 4), at[1], at[2] + Math.cos(h.yaw) * (hz + 4), h.yaw)] : [])];
        });
        if (l === 2) return out;
        for (const q of lamps) out.push(bit(() => poleLamp(l), q[0] - x, q[1] - y, q[2] - z, (q[0] * 7 + q[2]) % 6));
        for (const [i, [p, q]] of lines.entries()) { const a: V3 = [p[0] - x, p[1] - y, p[2] - z], b: V3 = [q[0] - x, q[1] - y, q[2] - z]; out.push(bit(() => [part(along(slung(a, b, 1.5), l ? 0.05 : 0.03, 6, 3), { c: '#b39a68', surf: 'none' }), ...pennants(slung(a, b, 1.5), Math.round(Math.hypot(a[0] - b[0], a[2] - b[2]) / (l ? 2 : 1)), l ? 1 : 0.62, i)])); }
        return out;
      },
    };
  });
}
const CLOTH = ['#b03327', '#2c6f9e', '#d0922c', '#3d7f63'];
function bridge(b: capes.Bridge, k: number): Piece {
  const mid: V3 = [(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2, (b.a[2] + b.b[2]) / 2], y = (t: number): number => capes.hangs(b, t) - b.a[1], from: V3 = [b.a[0] - mid[0], b.a[1] - mid[1], b.a[2] - mid[2]], to: V3 = [b.b[0] - mid[0], b.b[1] - mid[1], b.b[2] - mid[2]], half = capes.BOARD_HALF;
  return {
    id: `bridge ${b.id}`, x: mid[0], y: mid[1], z: mid[2], reach: b.length / 2 + 6, near: 80, mid: 560,
    bits(l: Level): readonly Bit[] {
      const n = l === 0 ? Math.ceil(b.length / 14) : 1, out: Bit[] = Array.from({ length: n }, (_, i) => bit(() => bridgeLength(b.length, y, i / n, (i + 1) / n, half, k * 31 + 7, l), ...from, b.yaw));
      for (const [e, turned, down] of [[from, 0, b.down[0]], [to, Math.PI, b.down[1]]] as const) {
        out.push(bit(() => bridgeGate(half, k * 5 + (turned ? 1 : 2), l, CLOTH[(k + (turned ? 1 : 0)) % 4]!), ...e, b.yaw + turned));
        if (l < 2) out.push(bit(() => landing(l, down), ...e, b.yaw + turned));
      }
      return out;
    },
  };
}
/** The boards on solid ground before a bridge, on beams that reach into it, and the last of them down to the grass. */
function landing(l: Level, [R, drop]: readonly [number, number]): Prop {
  const w = capes.BOARD_HALF * 2 + 1.8, L = capes.LANDING_M, n = l ? 4 : 11, r = rnd(5), deck = Array.from({ length: n }, (_, i) => xf(block(w * (0.96 + r() * 0.05), 0.12, (L / n) * 0.94), { p: [0, -0.06, -((i + 0.5) * L) / n], r: [0, (r() - 0.5) * 0.02, 0] })), m = Math.round(R * (l ? 0.7 : 2.2));
  return [part(join(...deck, ...Array.from({ length: m }, (_, i) => xf(block(w * (0.92 + r() * 0.05), 0.12, (R / m) * 0.94), { p: [0, -0.06 - ((i + 0.5) / m) * drop, -L - ((i + 0.5) * R) / m], r: [-Math.atan2(drop, R), 0, 0] }))), { c: (f) => (f.g % 3 ? '#8a7459' : '#776249'), surf: 'timber' }), part(join(...[-1, 1].map((s) => xf(block(0.5, 2.6, L + 1.5), { p: [s * (w / 2 - 0.5), -1.45, -L / 2 + 1.2] }))), { c: '#5f4633', surf: 'timber' })];
}

function pieces(): readonly Piece[] {
  const villages = capes.capeVillages(), bridges = capes.capeBridges(), out: Piece[] = [...villages.flatMap((v) => village(v)), ...bridges.map(bridge)], one = (id: string, x: number, z: number, y: number, reach: number, near: number, mid: number, make: (l: Level) => Prop, yaw: number, scale = 1): void => { out.push({ id, x, y, z, reach, near, mid, bits: (l) => [bit(() => make(l), 0, 0, 0, yaw, scale)] }); };
  capes.LIGHTS.forEach((t, i) => one(`light ${t.id}`, t.x + OX, t.z + OZ, contHeight(t.x + OX, t.z + OZ), 8, 130, 900, (l) => lighthouse(t.high, t.dark === true, i, l), t.yaw));
  capes.MILLS.forEach(([x, z, s], i) => one(`mill ${i}`, x + OX, z + OZ, contHeight(x + OX, z + OZ), 6, 90, 620, (l) => mill(i, l), WIND, s));
  capes.ARCHES.forEach(([x, z, w, h], i, all) => { const a = all[Math.max(0, i - 1)]!, b = all[Math.min(all.length - 1, i + 1)]!; one(`arch ${i}`, x + OX, z + OZ, 0, w / 2, 240, 1300, (l) => arch(w, h, 40 + i, l), Math.atan2(b[0] - a[0], b[1] - a[1]) - Math.PI / 2); });
  // Masts along the roads: a dozen together are one thing.
  const row: [number, number][] = []; for (const road of theLand().roads) { let gone = 0; for (let i = 1, side = 1; i < road.points.length; i++) { const a = road.points[i - 1]!, b = road.points[i]!, d = Math.hypot(b.x - a.x, b.z - a.z); gone += d; if (gone < capes.MASTS.apart || d < 0.1 || nearAt(b.x, b.z)?.id !== 'southcape') continue; gone = 0; side = -side; const off = capes.MASTS.off * side, x = b.x - ((b.z - a.z) / d) * off, z = b.z + ((b.x - a.x) / d) * off; if (contHeight(x, z) < 3 || villages.some((v) => Math.hypot(v.x - x, v.z - z) < v.reach * 0.8) || row.some((q) => Math.hypot(q[0] - x, q[1] - z) < 40)) continue; row.push([x, z]); } }
  const lots = new Map<string, [number, number][]>(); for (const q of row) { const k = `${Math.floor(q[0] / 420)} ${Math.floor(q[1] / 420)}`, l = lots.get(k) ?? []; lots.set(k, l); l.push(q); }
  for (const [k, l] of lots) { const x = l.reduce((n, q) => n + q[0], 0) / l.length, z = l.reduce((n, q) => n + q[1], 0) / l.length, y = contHeight(x, z); out.push({ id: `masts ${k}`, x, y, z, reach: Math.max(...l.map((q) => Math.hypot(q[0] - x, q[1] - z))) + 6, near: 40, mid: 420, bits: (v) => l.map((q, i) => bit(() => mast(capes.MASTS.high, i * 7 + Math.round(q[0]), v), q[0] - x, contHeight(q[0], q[1]) - y, q[1] - z, WIND + Math.PI)) }); }
  for (const q of capes.ROCKS) {
    const x = q.x + OX, z = q.z + OZ, ways = bridges.flatMap((b) => [[b.a, b.b], [b.b, b.a]] as const).filter(([e]) => Math.hypot(e[0] - x, e[2] - z) < 95).map(([e, o]) => Math.atan2(o[0] - e[0], o[2] - e[2]));
    if (q.red !== undefined) { const a = (q.red * Math.PI) / 180, e = rim(x, z, a); one(`cloth ${q.id}`, e.x, e.z, e.y, 6, 200, 1000, (l) => redCloth(9, 34, l), a); }
    if (q.has === 'village') { let best = 0, far = -1; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832, d = Math.min(...[...ways, ...(q.red === undefined ? [] : [(q.red * Math.PI) / 180])].map((w) => Math.abs(Math.atan2(Math.sin(a - w), Math.cos(a - w))))); if (d > far) { far = d; best = a; } } const e = rim(x, z, best); one(`hoist ${q.id}`, e.x, e.z, e.y, 5, 110, 420, (l) => hoist(e.y, l), best); }
  }
  for (const [i, [x, z, yaw]] of capes.STANDARDS.entries()) one(`standard ${i}`, x + OX, z + OZ, contHeight(x + OX, z + OZ), 4, 90, 500, (l) => standard(i, l), yaw);
  for (const [i, [x, z, kind, yaw]] of capes.AT_ANCHOR.entries()) { const war = kind === 'war', deep = war ? 3.2 : kind === 'smack' ? 0.7 : 1.9; out.push({ id: `ship ${i}`, x: x + OX, y: -deep, z: z + OZ, reach: war ? 26 : 10, near: war ? 130 : 70, mid: war ? 900 : 420, bits: (l) => [bit(() => hull(kind as ShipKind, WHOLE, war ? WAR : TRADE, i, l), 0, 0, 0, yaw), bit(() => rig(kind as ShipKind, WHOLE, war ? WAR : i % 2 ? TRADE : { ...TRADE, sail: TRADE.sail2, sail2: TRADE.sail }, i, l), 0, 0, 0, yaw)] }); }
  return out;
}
/** Where the wind blows to, as the smoke goes (horizon.ts). */
const WIND = Math.atan2(0.93, 0.36) + Math.PI;
function moving(): THREE.Object3D {
  const r = rnd(77), list: Mover[] = [], dx = -Math.sin(WIND), dz = -Math.cos(WIND);
  const fly = (x: number, y: number, z: number, high: number, size: number): void => { const off = high * (0.45 + r() * 0.35), to: V3 = [x + dx * off + (r() - 0.5) * 26, y + high, z + dz * off + (r() - 0.5) * 26], phase = r() * 40, motion = { how: 'fly', from: [x, y, z], to, phase } as const, kind = Math.floor(r() * 3), yaw = Math.atan2(x - to[0], z - to[2]); list.push({ prop: kite(kind, size * (kind === 1 ? 0.8 : 1), Math.floor(r() * 5), 1), at: { p: to, yaw, tilt: [0.35, 0] }, motion }, { prop: [part(pole([0, 0, 0], [to[0] - x, to[1] - y, to[2] - z], 0.035, 0.035, 3), { c: '#cfc4a6', surf: 'none', clear: 0.3 })], at: { p: [x, y, z] }, motion: { ...motion, line: true } }); };
  capes.MILLS.forEach(([x, z, s], i) => { const X = x + OX, Z = z + OZ, y = contHeight(X, Z), fx = Math.sin(WIND), fz = Math.cos(WIND), hub: V3 = [X + fx * 4.35 * s, y + (MILL_H - 0.2) * s, Z + fz * 4.35 * s]; list.push({ prop: sails(11.5 * s, CLOTH[i % 3]!), at: { p: hub, yaw: WIND }, motion: { how: 'turn', at: hub, axis: [fx, 0, fz], speed: 0.55 + r() * 0.3, phase: r() * 6 } }); fly(X + 14, y + 1, Z + 9, 70 + r() * 60, 12 + r() * 5); });
  for (const v of capes.capeVillages()) for (let i = 0; i < (v.high ? 3 : 2); i++) fly(v.x + (r() - 0.5) * v.reach, v.y + (v.high ? 8 : 1), v.z + (r() - 0.5) * v.reach, 55 + r() * 85, 10 + r() * 9);
  for (const q of [...capes.ROCKS, ...capes.ARCHES.map(([x, z]) => ({ x, z }))]) for (let i = 0; i < 4; i++) { const R = 24 + r() * 46, a = r() * 6.28, at: V3 = [q.x + OX, 45 + r() * 95, q.z + OZ], way = r() < 0.5 ? -1 : 1; list.push({ prop: gull(1.5), at: { p: [at[0] + Math.sin(a) * R, at[1], at[2] + Math.cos(a) * R], yaw: a + (way * Math.PI) / 2, tilt: [0, way * -0.35] }, motion: { how: 'wheel', at, speed: (way * (7 + r() * 4)) / R, phase: 0 } }); }
  return createMoving(list, [OX, 0, OZ]);
}
export const southStage = (): ReturnType<typeof createStage> => createStage('southcape', pieces, moving);
