import { atan2, cos, hypot, sin } from '../../../exact.ts';
import { contRoadDistance, contSlope } from '../../../continent/index.ts';
import type { Structure, StructureKind } from '../../../frontier/layout.ts';
import { depthAt } from '../../../realm/ground.ts';
import { hashString, mulberry32 } from '../../../rng.ts';
import { standing } from '../../install.ts';
import { ringOf } from '../../layouts/desk.ts';
import { inside } from '../../../war/layoutGround.ts';
import { FRONT_HOME, FRONT_PLAN } from '../../plan.ts';
import { FRONT_ON } from '../switch.ts';

/** Who waits at the portal to go to our line: four squads by their fires, beside the roads that lead out to it, well clear of the camp itself. */
export interface ReserveMan { readonly x: number; readonly z: number; readonly yaw: number; readonly doing: 'sit' | null }
export const RESERVE = { squads: 4, men: 6, /** So far from the banner of the camp. */ from: 52, to: 122, /** And from its wall, outside. */ wall: 15 } as const;
interface Spot { readonly x: number; readonly z: number; readonly yaw: number }
const toWall = (l: readonly { readonly x: number; readonly z: number }[], x: number, z: number): number => l.reduce((m, a, i) => { const b = l[(i + 1) % l.length]!, dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.min(m, hypot(a.x + dx * t - x, a.z + dz * t - z)); }, Infinity);
let known: { spots: Spot[]; men: ReserveMan[]; structures: Structure[]; clears: { x: number; z: number; r: number }[] } | null = null;
function lay(): NonNullable<typeof known> {
  const { banner } = FRONT_HOME, { portal } = FRONT_PLAN, wall = ringOf(FRONT_HOME).line, rng = mulberry32(hashString('our reserve')), spots: Spot[] = [], structures: Structure[] = [], men: ReserveMan[] = [], ring: { q: Spot; v: number }[] = [];
  // Beside a road, on the level, and not where people come out of the portal.
  for (let i = 0; i < 72; i++) for (let d: number = RESERVE.from; d <= RESERVE.to; d += 6) {
    const a = (i / 72) * Math.PI * 2, x = banner.x + sin(a) * d, z = banner.z + cos(a) * d, road = contRoadDistance(x, z); if (road < 9 || depthAt(x, z) > 0.05 || contSlope(x, z, 6) > 0.22 || hypot(x - portal.x, z - portal.z) < 48 || inside(wall, x, z) || toWall(wall, x, z) < RESERVE.wall) continue;
    if ([0, 1, 2, 3, 4, 5].some((k) => depthAt(x + sin(k) * 9, z + cos(k) * 9) > 0.1 || contRoadDistance(x + sin(k) * 9, z + cos(k) * 9) < 1.5)) continue; ring.push({ q: { x, z, yaw: a }, v: road * 0.6 + d * 0.05 + contSlope(x, z, 6) * 30 });
  }
  for (const { q } of ring.sort((p, r) => p.v - r.v)) { if (spots.length >= RESERVE.squads) break; if (spots.every((s) => hypot(s.x - q.x, s.z - q.z) > 26)) spots.push(q); }
  const put = (kind: StructureKind, x: number, z: number, yaw: number, s = 1): void => { structures.push({ kind, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, yaw, s, seed: Math.floor(rng() * 1e9) }); };
  for (const [n, s] of spots.entries()) {
    const at = (a: number, d: number): { x: number; z: number } => ({ x: s.x + sin(s.yaw + a) * d, z: s.z + cos(s.yaw + a) * d }); put('campfire', s.x, s.z, 0);
    for (const [a, d] of [[2.3, 7], [3.2, 7.2], [4.1, 7]] as const) { const p = at(a, d); put('ours_tent', p.x, p.z, s.yaw + a + Math.PI + (rng() - 0.5) * 0.4); } { const p = at(1.1, 5.4); put('weapon_rack', p.x, p.z, s.yaw + 2.4); } { const p = at(-0.9, 5.8); put(n % 2 ? 'crates' : 'barrels', p.x, p.z, rng() * 6); } if (n % 2 === 0) { const p = at(0.2, 6); put('ours_banner', p.x, p.z, s.yaw); }
    for (let k = 0; k < RESERVE.men; k++) { const sits = k < 4, a = sits ? 0.5 + k * 1.55 : k === 4 ? 0.25 : -0.35, p = at(a, sits ? 2.6 : 4.4); men.push({ x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100, yaw: sits ? atan2(s.x - p.x, s.z - p.z) : s.yaw + a, doing: sits ? 'sit' : null }); }
  }
  return { spots, men, structures, clears: spots.map((s) => ({ x: s.x, z: s.z, r: 12 })) };
}
if (FRONT_ON) standing('our reserve', () => { known = lay(); return { structures: known.structures, clears: known.clears }; });
/** The middle of each of their camps. */
export const reserveSpots = (): readonly { readonly x: number; readonly z: number }[] => (known ??= lay()).spots;
/** Squad by squad: the last man of every squad is the first to go. */
export function reserveMen(): readonly ReserveMan[] { const { men } = (known ??= lay()); return men.map((_, i) => men[(i % RESERVE.squads) * RESERVE.men + Math.floor(i / RESERVE.squads)]!).filter(Boolean); }
