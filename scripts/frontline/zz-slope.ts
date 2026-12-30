import { biomeAt, contRoadDistance, contSlope, contHeight, regionAt, waterAt } from '../../packages/shared/src/index.ts';
import { FRONT_PLAN, settleFrontline } from '../../packages/shared/src/frontline/index.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
installRealLand(); settleFrontline(); const H = FRONT_PLAN.portal;
const steep = (x: number, z: number): number => { let m = 0; for (let a = 0; a < 8; a++) m = Math.max(m, contSlope(x + Math.sin(a * 0.785) * 8, z + Math.cos(a * 0.785) * 8, 3)); return m; };
const out: any[] = [];
for (let x = H.x - 420; x < H.x + 420; x += 10) for (let z = H.z - 420; z < H.z + 420; z += 10) { const d = Math.hypot(x - H.x, z - H.z); if (d < 130 || d > 420 || waterAt(x, z) || contRoadDistance(x,z) < 5) continue; const s = steep(x, z), h = contSlope(x, z, 2); if (s > 0.45 && h < 0.5) out.push({ x, z, s, d }); }
// windows of 40 m
const bins = new Map<string, any[]>(); for (const o of out) { const k = `${Math.round(o.x / 60) * 60},${Math.round(o.z / 60) * 60}`; (bins.get(k) ?? bins.set(k, []).get(k)!).push(o); }
for (const [k, l] of [...bins].sort((a, b) => b[1].length - a[1].length).slice(0, 30)) { const [x, z] = k.split(',').map(Number) as [number, number]; console.log(k, 'n', l.length, 'dist', Math.round(Math.hypot(x - H.x, z - H.z)), 'max', Math.max(...l.map((o) => o.s)).toFixed(2), biomeAt(x, z), regionAt(x, z), 'h', contHeight(x, z).toFixed(0)); }
