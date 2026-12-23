import { valeSpawns, valeRoadDistance } from '@frontier/shared';
const s = valeSpawns(), camps = new Map<number, typeof s[number][]>(); for (const q of s) camps.set(q.camp, [...(camps.get(q.camp) ?? []), q]);
const c = [...camps.values()].map((g) => ({ x: g[0]!.x, z: g[0]!.z, n: g.length })); let close = 0, least = 99; for (let i = 0; i < c.length; i++) for (let k = 0; k < i; k++) { const d = Math.hypot(c[i]!.x - c[k]!.x, c[i]!.z - c[k]!.z); if (d < 13) close++; least = Math.min(least, d); }
const by: Record<string, number> = {}; for (const q of s) by[q.enemy] = (by[q.enemy] ?? 0) + 1;
console.log(s.length, 'enemies in', c.length, 'groups,', c.filter((g) => valeRoadDistance(g.x, g.z) < 17).length, 'by a road; pairs of groups closer than 13 m:', close, 'closest', least.toFixed(1)); console.log(JSON.stringify(by));
