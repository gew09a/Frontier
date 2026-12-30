import { ZONES, type ClassId } from '@frontier/shared';
import { FRONT_PLAN, newWar, wireConvoys, wireLands, wireNode, wirePickets, type NodeId, type War } from '@frontier/shared/frontline';
import type { FrontView } from '../../contracts.ts';
import { ensureLand } from '../../net/land.ts';
import type { Fake } from './fake.ts';
import type { Scene } from './scenes.ts';

/** The map of the second world: /ui-preview.html?world=frontline&scene=frontmap. &ours=1,2,9 numbers of places that are ours, &x= &z= where I stand, &zoom= steps closer, &out=1 the continent */
const q = new URLSearchParams(location.search), num = (k: string, or: number): number => Number(q.get(k) ?? or);
function war(): War {
  const w = newWar(FRONT_PLAN, 0), ours = (q.get('ours') ?? '1,2,9').split(',').filter(Boolean).map((n) => `shore.${n}` as NodeId);
  for (const id of ours) { const n = w.nodes[id]; if (!n) continue; Object.assign(n, { phase: 'front', garrison: 14, growth: 2, camps: [], quarters: [], plots: { palisade: 1, barracks: 1 } }); }
  for (const p of FRONT_PLAN.pickets) if (ours.includes(p.near)) Object.assign(w.pickets[p.id]!, { by: 'ours', men: 0, guard: 4 });
  w.lands.shore!.alert = 34;
  const go = (id: number, kind: 'supply' | 'raiders', mine: boolean, from: NodeId, to: NodeId, at: number): void => { const way = FRONT_PLAN.ways.findIndex((v) => (v.a === from && v.b === to) || (v.a === to && v.b === from)); if (way >= 0) w.convoys.push({ id, kind, from, to, via: [to], at, mps: 1.4, count: mine ? 0 : 40, load: {}, halted: false, ours: mine, way, length: 1000, guard: 6, ambush: null, hurt: 0, hostile: !mine }); };
  go(1, 'supply', true, 'shore.0', 'shore.2', 520); go(2, 'raiders', false, 'shore.5', 'shore.2', 700);
  return w;
}
function stand(f: Fake): void {
  f.player((q.get('class') as ClassId | null) ?? 'warrior', 14);
  const w = war(), at = performance.now(), front: FrontView = { nodes: new Map(FRONT_PLAN.nodes.map((d) => [d.id, { ...wireNode(FRONT_PLAN, w, d.id), at }])), lands: wireLands(w), convoys: wireConvoys(w), convoysAt: at, pickets: new Map(wirePickets(FRONT_PLAN, w).map((p) => [p.id, p])), mine: new Map() };
  Object.assign(f.state, { zone: 'continent', zoneDef: ZONES.continent, world: null, finds: new Map(), war: { holds: new Map(), marches: [], marchesAt: 0 }, front, great: [], ownCamp: null, trouble: [] });
  f.stand(num('x', 330), num('z', -1480), num('yaw', 2.2));
}
const settled = (): boolean => !document.querySelector('.land__wait:not([hidden])');
const closer = (n: number): void => { for (let i = 0; i < n; i++) document.querySelector<HTMLElement>('.land__tool')?.click(); };
export const MAP_SCENES: Record<string, Scene> = {
  frontmap: { freeze: 2600, before: ensureLand, done: settled, run(f, at, open) { stand(f); at(100, () => open('KeyM')); if (q.has('all')) at(400, () => document.querySelectorAll<HTMLElement>('.land__tool')[3]?.click()); at(500, () => closer(num('zoom', 0))); } },
  fronthud: { freeze: 5000, before: ensureLand, run(f) { stand(f); } },
};
