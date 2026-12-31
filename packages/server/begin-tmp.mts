import { FRONT_PLAN, FRONT_HOME, outpostNet, openFront, newWar } from '@frontier/shared/frontline';
import { installRealLand } from '/tmp/w/next/packages/server/src/world/land.ts';
installRealLand(); const plan: any = FRONT_PLAN; const w = newWar(plan, Date.now(), 0); const o: any = openFront(plan, w, undefined as any); const net: any = outpostNet(plan);
const home = plan.nodes.find((n: any) => /portal/i.test(n.name)) ?? plan.nodes[0]; console.log('home', home.name, home.x, home.z, Object.keys(net), Object.keys(o));
const list = (net.posts ?? net.list ?? net.outposts ?? []).map((d: any) => ({ id: d.id, x: Math.round(d.x), z: Math.round(d.z), kind: d.kind, far: Math.round(Math.hypot(d.x - home.x, d.z - home.z)), ...(o.posts[d.id] ?? {}) }));
list.sort((a: any, b: any) => a.far - b.far); for (const p of list.slice(0, 40)) console.log(p.id, p.far, p.x, p.z, p.kind, p.by, 'men', p.men, 'lvl', p.lvl);
import { beginOutposts, FRONT_PLAN as P } from '@frontier/shared/frontline';
const b: any = (openFront as any)(plan, w, undefined); const m = list.map((d: any) => ({ ...d, ...b.posts[d.id] })).filter((d: any) => d.men > 0); console.log('manned', m.filter((d: any) => d.by === 'theirs').length, 'theirs', m.filter((d: any) => d.by === 'ours').length, 'ours of', list.length); void beginOutposts; void P;
