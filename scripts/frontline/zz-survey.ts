import { biomeAt, cellGround, contHeight, contRoadDistance, contSlope, regionAt, waterAt } from '../../packages/shared/src/index.ts';
import { FRONT_PLAN, settleFrontline, HAUNTS } from '../../packages/shared/src/frontline/index.ts';
import { CRAFT_NODES, nodesNear } from '../../packages/shared/src/crafts/index.ts';
import { stoutness } from '../../packages/shared/src/frontline/gear/trees.ts';
import { PEOPLE } from '../../packages/shared/src/index.ts';
import { installRealLand } from '../../packages/server/src/world/land.ts';
installRealLand(); settleFrontline();
const H = FRONT_PLAN.portal; console.log('portal', JSON.stringify({x:H.x,z:H.z,r:(H as any).r}), 'nodes', FRONT_PLAN.nodes.map((n) => `${n.id} ${n.name} ${Math.round(n.x)},${Math.round(n.z)} r${n.r} ${Math.round(Math.hypot(n.x-H.x,n.z-H.z))}`).filter((s)=>Number(s.split(' ').at(-1))<1500).join('; '));
console.log('haunts', HAUNTS.map((h) => `${(h as any).id ?? ''} ${Math.round(h.x)},${Math.round(h.z)} r${h.r}`).join('; '));
for (const k of ['front:smith','front:captain','front:quartermaster','shore:hanna','shore:rufus','shore:hamo','front:scout','front:healer']) { const p = (PEOPLE as any)[k]; if (p) console.log(k, p.x, p.z); }
const off = (o: {x:number;z:number}) => Math.hypot(o.x - H.x, o.z - H.z);
const trees = nodesNear('continent', H.x, H.z, 460).filter((n) => n.tree);
console.log('fellable by ring', [100,150,200,250,300,350,400,450].map((r) => `${r}: ${trees.filter((t) => off(t) < r).length}`).join(', '));
for (const m of ['strand_iron','wreck_oak','red_flax']) console.log(m, CRAFT_NODES.filter((n) => n.zone === 'continent' && n.material.id === m && off(n) < 450).map((n) => `${Math.round(n.x)},${Math.round(n.z)} (${Math.round(off(n))})`).join('; '));
// grid
const S = 24; const R = 456;
console.log('map: rows z from -R to R (north = -z?), each', S, 'm: region/biome letter, slope, trees');
const L: Record<string,string> = {};
const cells: string[] = [];
const allTrees: any[] = []; for (let cx = Math.floor((H.x-R)/64); cx <= Math.floor((H.x+R)/64); cx++) for (let cz = Math.floor((H.z-R)/64); cz <= Math.floor((H.z+R)/64); cz++) for (const p of cellGround(cx, cz).scatter) allTrees.push(p);
console.log('kinds near', JSON.stringify(Object.entries(allTrees.reduce((a: any, p) => { const k = p.kind + (stoutness(p) ? '*' : ''); a[k] = (a[k] ?? 0) + 1; return a; }, {})).sort((a: any, b: any) => b[1] - a[1])));
for (let z = -R; z <= R; z += S) { let b = '', s = '', t = ''; for (let x = -R; x <= R; x += S) { const wx = H.x + x, wz = H.z + z, bi = biomeAt(wx, wz); L[bi] ??= String.fromCharCode(65 + Object.keys(L).length); b += waterAt(wx, wz) ? '~' : contRoadDistance(wx, wz) < 12 ? '=' : L[bi]; const sl = contSlope(wx, wz, 3); s += waterAt(wx, wz) ? '~' : String(Math.min(9, Math.floor(sl * 10))); const n = trees.filter((q) => Math.abs(q.x - wx) < S/2 && Math.abs(q.z - wz) < S/2).length; t += n ? Math.min(9, n) : allTrees.some((q) => Math.abs(q.x - wx) < S/2 && Math.abs(q.z - wz) < S/2) ? '.' : ' '; } console.log(String(Math.round(H.z + z)).padStart(6), b, s, '|' + t + '|'); }
console.log(L, 'x from', H.x - R, 'to', H.x + R, 'heights: portal', contHeight(H.x, H.z));
