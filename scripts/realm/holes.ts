import { BOOKS, CELL_M, contRoadDistance, contSlope, findsNear, holdOn, lengthOf, planOf, realmCell, regionAt, waterAt, waystoneAt, waystoneSites, type RegionId } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
import { afoot } from './afoot.ts';
/** Why there is nobody: every way from waystone to waystone, and what lies along it wherever one runs longer than ten seconds without an enemy within 30 m: `npx tsx scripts/realm/holes.ts <region> ...` */
installRealLand();
const PACE = 7;
for (const id of process.argv.slice(2) as RegionId[]) {
  const plans = BOOKS.map((q) => planOf(q.id)!), stones = waystoneSites().filter((q) => q.region === id).map((q) => ({ id: q.id, ...waystoneAt(q) })), why = new Map<string, number>(), lines: string[] = [];
  const foes = (x: number, z: number): boolean => { for (let i = Math.floor((x - 30) / CELL_M); i <= Math.floor((x + 30) / CELL_M); i++) for (let k = Math.floor((z - 30) / CELL_M); k <= Math.floor((z + 30) / CELL_M); k++) if (realmCell(i, k).spawns.some((s) => Math.hypot(s.x - x, s.z - z) < 30)) return true; return false; };
  const what = (x: number, z: number): string => { const w = waterAt(x, z)?.depth ?? 0; if (w > 0.9) return 'deep'; if (w > 0.1) return 'wade'; if (holdOn(x, z, 10)) return 'hold'; if (plans.some((p) => p.safe.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + 18))) return 'calm'; if (contSlope(x, z) > 0.9) return 'cliff'; if (contSlope(x, z) > 0.6) return 'steep'; if (regionAt(x, z) !== id) return `other`; if (findsNear(x, z, 26).length) return 'find'; return contRoadDistance(x, z) < 12 ? 'road' : 'open'; };
  let ways = 0, far = 0;
  for (let i = 0; i < stones.length; i++) for (let k = i + 1; k < stones.length; k++) {
    const a = stones[i]!, b = stones[k]!, way = afoot(a, b), L = way ? lengthOf(way) : 0; if (!way || L < 300 || L > 1600) continue;
    ways++;
    let run: [number, number][] = [], s = 0;
    const end = (): void => { if (run.length * 0.5 > 10) { const n = new Map<string, number>(); for (const [x, z] of run) { const w = what(x, z); n.set(w, (n.get(w) ?? 0) + 1); why.set(w, (why.get(w) ?? 0) + 0.5); } far++; lines.push(`${(run.length * 0.5).toFixed(0).padStart(4)} s ${a.id}>${b.id} ${run[0]![0].toFixed(0)}/${run[0]![1].toFixed(0)} .. ${run.at(-1)![0].toFixed(0)}/${run.at(-1)![1].toFixed(0)}: ${[...n].sort((x, y) => y[1] - x[1]).map(([w, c]) => `${w} ${c / 2}`).join(', ')}`); } run = []; };
    for (let j = 1; j < way.length; j++) { const u = way[j - 1]!, v = way[j]!, l = Math.hypot(v.x - u.x, v.z - u.z); for (; s < l; s += PACE / 2) { const x = u.x + ((v.x - u.x) * s) / l, z = u.z + ((v.z - u.z) * s) / l; const w = what(x, z); if (w === 'calm' || w === 'hold' || foes(x, z)) end(); else run.push([x, z]); } s -= l; }
    end();
  }
  console.log(`== ${id}: ${ways} ways, ${far} holes; seconds in them: ${[...why].sort((a, b) => b[1] - a[1]).map(([w, c]) => `${w} ${c}`).join(', ')}`);
  for (const l of [...new Set(lines)].sort().reverse().slice(0, 9)) console.log(l);
}
