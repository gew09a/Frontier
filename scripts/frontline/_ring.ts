import { writeFileSync } from 'node:fs';
import { installRealLand } from '/tmp/w/n-ours/packages/server/src/world/land.ts';
import { FRONT_PLAN as plan, homeOf, newWar } from '@frontier/shared/frontline';
import { contHeight } from '@frontier/shared';
import * as F from '/tmp/w/n-ours/packages/shared/src/frontline/outposts/index.ts';
import { depthAt } from '/tmp/w/n-ours/packages/shared/src/realm/ground.ts';
import { contRoads } from '/tmp/w/n-ours/packages/shared/src/continent/index.ts';
installRealLand(); let t = performance.now(); const net = F.outpostNet(plan); console.log('net', Math.round(performance.now() - t), 'sites', net.sites.length);
const w = newWar(plan, 0, 1), o = F.openFront(plan, w, null), f = F.frontOf(plan, { ...w, front: o })!, l = F.layNow(f), home = homeOf(plan);
const ours = net.sites.map((_, i) => l.side[i] === 'ours'), site = (x: string) => F.siteNo(net, x);
const ids = Object.keys(o.line!), works = ids.map((id) => { const t0 = performance.now(), w = F.wallWorks(net, site, id)!; return { id, w, ms: performance.now() - t0 }; });
console.log('walls', ids.length, 'metres', works.reduce((m, q) => m + q.w.paces.length, 0), 'items', works.reduce((m, q) => m + q.w.items.length, 0), 'posts', works.reduce((m, q) => m + q.w.posts.length, 0), 'gates', works.reduce((m, q) => m + q.w.gates.length, 0), 'ms', works.map((q) => Math.round(q.ms)).join(' '));
const by: Record<string, number> = {}; for (const q of works) for (const p of q.w.posts) by[p.doing] = (by[p.doing] ?? 0) + 1; console.log(JSON.stringify(by)); const kinds: Record<string, number> = {}; for (const q of works) for (const p of q.w.items) kinds[p.it.kind] = (kinds[p.it.kind] ?? 0) + 1; console.log(JSON.stringify(kinds));
// How much of it is open: metres of the path with nothing across it.
for (const q of works) { let gap = 0, shut = 0; for (const p of q.w.paces) { if (p.shut) { shut++; continue; } if (!q.w.items.some(({ it }) => /^ours_(bank|baskets|wagon|abatis|pale|sacks|stores|gate)$/.test(it.kind) && Math.hypot(it.x - p.x, it.z - p.z) < 3.4)) gap++; } console.log(q.id, q.w.paces.length, 'm, open', gap, 'shut', shut, 'posts', q.w.posts.length); }
const plans = works.map((q) => ({ ...q.w.plan, pts: q.w.paces.map((p) => [p.x, p.z]) }));
// SHOTS: from inside, along it, at a gate from both sides, from outside.
const shots: unknown[] = [], look = (n: string, x: number, z: number, tx: number, tz: number): void => { shots.push({ n, x: +x.toFixed(1), z: +z.toFixed(1), tx: +tx.toFixed(1), tz: +tz.toFixed(1) }); };
const G = works.flatMap((q) => q.w.gates.map((g) => ({ ...g, id: q.id })));
for (const [i, g] of G.entries()) { const s = Math.sin(g.yaw), c = Math.cos(g.yaw); console.log('gate', i, g.id, g.x, g.z); look(`gate${i}in`, g.x - s * 24 + c * 3, g.z - c * 24 - s * 3, g.x, g.z); look(`gate${i}out`, g.x + s * 30 + c * 6, g.z + c * 30 - s * 6, g.x, g.z); }
for (const [i, q] of works.entries()) { const p = q.w.paces, a = p[Math.floor(p.length * 0.35)]!, b = p[Math.floor(p.length * 0.75)]!; look(`along${i}`, a.x - a.nx * 7, a.z - a.nz * 7, b.x - b.nx * 1, b.z - b.nz * 1); look(`out${i}`, a.x + a.nx * 17, a.z + a.nz * 17, a.x - a.nz * 5, a.z + a.nx * 5); look(`flank${i}`, a.x + a.nx * 9, a.z + a.nz * 9, b.x + b.nx * 2, b.z + b.nz * 2); }
for (const id of ['o6', 'o8', 'o99', 'o151', 'o458', 'o760', 'o809']) { const d = net.sites[site(id)]!, w = o.posts[id as F.OutpostId]!, y = (w.face ?? 0) / 16 * Math.PI * 2; look(`strong_${id}`, d.x - Math.sin(y) * 19 + Math.cos(y) * 4, d.z - Math.cos(y) * 19 - Math.sin(y) * 4, d.x + Math.sin(y) * 10, d.z + Math.cos(y) * 10); }
{ const m = F.reserveMen(); for (const i of [0, 1]) { const q = m[i]!; look(`reserve${i}`, q.x - 14, q.z - 6, q.x, q.z); } look('portal', plan.portal.x + 30, plan.portal.z + 10, 300, -1000); { const g = G[4]!, q = Math.sin(g.yaw), c = Math.cos(g.yaw); look('near_gate', g.x + q * 13 + c * 4, g.z + c * 13 - q * 4, g.x - c * 2, g.z + q * 2); look('near_gatein', g.x - q * 12 + c * 5, g.z - c * 12 - q * 5, g.x, g.z); }
for (const [i, q] of works.entries()) { const p = q.w.paces, a = p[Math.floor(p.length * 0.5)]!, b = p[Math.floor(p.length * 0.72)]!; look(`close${i}`, a.x + a.nx * 8, a.z + a.nz * 8, b.x, b.z); look(`behind${i}`, a.x - a.nx * 9, a.z - a.nz * 9, a.x + a.nz * -4, a.z + a.nx * 4); }
console.log('reserve', JSON.stringify(m.slice(0, 4))); }
writeFileSync('/tmp/w-logs/away/ours/shots.json', JSON.stringify(shots));
console.log('strong', net.sites.filter((q) => q.post && o.posts[q.post.id]!.under === q.id).map((q) => q.id).join(' '), 'thin', l.ours.thin);
const fr = net.sites.flatMap((s, i) => (s.post && l.front[i] ? [i] : [])), men = (s: string): number => fr.filter((i) => l.side[i] === s).reduce((m, i) => m + o.posts[net.sites[i]!.post!.id]!.men, 0);
console.log('front ours', fr.filter((i) => l.side[i] === 'ours').length, men('ours'), 'theirs', fr.filter((i) => l.side[i] === 'theirs').length, men('theirs'), 'all theirs', Object.values(o.posts).filter((p) => p.by === 'theirs').reduce((m, p) => m + p.men, 0), 'garrison', w.nodes[home.id].garrison, 'portal', plan.portal, 'home', home.x, home.z);
console.log('hushed ours', fr.filter((i) => l.side[i] === 'ours' && F.isHushed(net, i)).length);
if (process.env.MAP) { const R = 700, S = 4, W = (2 * R) / S, img: number[] = []; for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const x = home.x - R + i * S, z = home.z - R + j * S; img.push(depthAt(x, z) > 0.3 ? -1 : Math.round(contHeight(x, z) * 10) / 10); }
  writeFileSync(process.env.MAP, JSON.stringify({ R, S, W, cx: home.x, cz: home.z, img, walls: plans, sites: net.sites.map((s, i) => [s.x, s.z, ours[i] ? 1 : 0, l.front[i] ? 1 : 0, s.id, F.isHushed(net, i) ? 1 : 0]), roads: contRoads().map((r) => r.points.map((p) => [p.x, p.z])), portal: plan.portal })); }
