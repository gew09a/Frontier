import { atan2, cos, hypot, sin } from '../../exact.ts';
import type { StructureKind } from '../../frontier/layout.ts';
import type { Side } from './types.ts';

/** The walls of a fort: from corner to corner of a crooked outline, longer towards the enemy than deep, with the way in at the back. Nobody draws it with a compass, and no two are alike. */
export interface WallPiece { readonly kind: 'wall' | 'gate' | 'tower'; readonly is: StructureKind; readonly x: number; readonly z: number; readonly yaw: number; readonly s: number; readonly tower: boolean; /** 0 to 1: how far the building of it has to be. */ readonly when: number }
/** Corners as somebody paces them out: to the right, and ahead. */
const CORNERS: readonly (readonly (readonly [number, number])[])[] = [
  [[-17, 9], [-6, 17], [9, 16], [18, 7], [15, -12], [-2, -17], [-15, -11]],
  [[-19, 4], [-12, 15], [6, 18], [17, 12], [16, -9], [3, -16], [-14, -13]],
  [[-15, 12], [2, 16], [18, 11], [19, -5], [8, -16], [-11, -15], [-19, -3]],
];
const KIT: Readonly<Record<Side, { wall: StructureKind; gate: StructureKind; tower: StructureKind; open: number }>> = { theirs: { wall: 'field_palisade', gate: 'field_gate', tower: 'host_tower', open: 8.4 }, ours: { wall: 'palisade', gate: 'palisade_gate', tower: 'watchtower', open: 7.2 } };
export function wallsOf(side: Side, at: { x: number; z: number; yaw: number }, rng: () => number, size = 1): WallPiece[] {
  const kit = KIT[side], shape = CORNERS[Math.floor(rng() * CORNERS.length)]!, flip = rng() < 0.5 ? -1 : 1, s = sin(at.yaw), c = cos(at.yaw), out: WallPiece[] = [];
  const pts = shape.map(([r, a]) => { const right = r * size * flip * (0.92 + rng() * 0.16), ahead = a * size * (0.92 + rng() * 0.16); return { x: at.x + right * c + ahead * s, z: at.z - right * s + ahead * c, ahead: a }; }); if (flip < 0) pts.reverse();
  // The way in: through the side that lies furthest back.
  let back = 0, deep = Infinity; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]!, a = p.ahead + q.ahead; if (a < deep) { deep = a; back = i; } });
  const middle = { x: at.x, z: at.z }, total = pts.length;
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % total]!, dx = q.x - p.x, dz = q.z - p.z, l = hypot(dx, dz) || 1, ux = dx / l, uz = dz / l; let yaw = atan2(-uz, ux); if (sin(yaw) * ((p.x + q.x) / 2 - middle.x) + cos(yaw) * ((p.z + q.z) / 2 - middle.z) < 0) yaw += Math.PI;
    const run = (from: number, to: number): void => { const n = Math.max(1, Math.round((to - from) / 4.9)), w = (to - from) / n; if (to - from < 1.4) return; for (let k = 0; k < n; k++) { const m = from + w * (k + 0.5); out.push({ kind: 'wall', is: kit.wall, x: p.x + ux * m, z: p.z + uz * m, yaw, s: Math.max(0.6, w / 4.9), tower: false, when: 0.1 + 0.72 * ((i + (k + 0.5) / n) / total) }); } };
    if (i === back) { const m = l / 2; run(0, m - kit.open / 2); run(m + kit.open / 2, l); out.push({ kind: 'gate', is: kit.gate, x: p.x + ux * m, z: p.z + uz * m, yaw, s: 1, tower: false, when: 0.86 }); } else run(0, l);
  });
  // Two towers, inside the corners from which one sees most.
  const high = pts.map((p, i) => ({ p, i })).sort((a, b) => b.p.ahead - a.p.ahead); for (const { p } of [high[0]!, high[Math.min(high.length - 1, 2)]!]) { const dx = middle.x - p.x, dz = middle.z - p.z, l = hypot(dx, dz) || 1; out.push({ kind: 'tower', is: kit.tower, x: p.x + (dx / l) * 3.4, z: p.z + (dz / l) * 3.4, yaw: at.yaw, s: 1, tower: true, when: 0.95 }); }
  return out;
}
