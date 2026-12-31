import { writeFileSync } from 'node:fs';
import { installRealLand } from '/tmp/w/n-ours/packages/server/src/world/land.ts';
import { FRONT_PLAN as plan, homeOf, newWar } from '@frontier/shared/frontline';
import { contHeight } from '@frontier/shared';
import * as F from '/tmp/w/n-ours/packages/shared/src/frontline/outposts/index.ts';
import { depthAt } from '/tmp/w/n-ours/packages/shared/src/realm/ground.ts';
import { contRoads } from '/tmp/w/n-ours/packages/shared/src/continent/index.ts';
import { ringOf, wallPlan } from '/tmp/w/n-ours/packages/shared/src/frontline/outposts/ours/ring.ts';
installRealLand(); let t = performance.now(); const net = F.outpostNet(plan); console.log('net', Math.round(performance.now() - t), 'sites', net.sites.length);
const w = newWar(plan, 0, 1), o = F.openFront(plan, w, null), f = F.frontOf(plan, { ...w, front: o })!, l = F.layNow(f), home = homeOf(plan);
const extra = (process.env.TAKE ?? '').split(',').filter(Boolean); const ours = net.sites.map((s, i) => l.side[i] === 'ours' || extra.includes(s.id));
t = performance.now(); const ids = ringOf(net, (i) => ours[i]!); console.log('ring', (performance.now() - t).toFixed(1), 'walls', ids.length);
const plans = ids.map((id) => wallPlan(net, (s) => F.siteNo(net, s), id)!); const len = plans.map((p) => Math.hypot(p.to.x - p.from.x, p.to.z - p.from.z));
console.log('metres', Math.round(len.reduce((a, b) => a + b, 0)), 'lengths', len.map(Math.round).sort((a, b) => a - b).join(' '));
const fr = net.sites.flatMap((s, i) => (s.post && l.front[i] ? [i] : [])), men = (s: string): number => fr.filter((i) => l.side[i] === s).reduce((m, i) => m + o.posts[net.sites[i]!.post!.id]!.men, 0);
console.log('front ours', fr.filter((i) => l.side[i] === 'ours').length, men('ours'), 'theirs', fr.filter((i) => l.side[i] === 'theirs').length, men('theirs'), 'all theirs', Object.values(o.posts).filter((p) => p.by === 'theirs').reduce((m, p) => m + p.men, 0), 'garrison', w.nodes[home.id].garrison, 'portal', plan.portal, 'home', home.x, home.z);
console.log('hushed ours', fr.filter((i) => l.side[i] === 'ours' && F.isHushed(net, i)).length);
if (process.env.MAP) { const R = 700, S = 4, W = (2 * R) / S, img: number[] = []; for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const x = home.x - R + i * S, z = home.z - R + j * S; img.push(depthAt(x, z) > 0.3 ? -1 : Math.round(contHeight(x, z) * 10) / 10); }
  writeFileSync(process.env.MAP, JSON.stringify({ R, S, W, cx: home.x, cz: home.z, img, walls: plans, sites: net.sites.map((s, i) => [s.x, s.z, ours[i] ? 1 : 0, l.front[i] ? 1 : 0, s.id, F.isHushed(net, i) ? 1 : 0]), roads: contRoads().map((r) => r.points.map((p) => [p.x, p.z])), portal: plan.portal })); }
