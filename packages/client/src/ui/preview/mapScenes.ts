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
const settled = (): boolean => { const w = document.querySelector('.atlas__wait'); return w !== null && (w as HTMLElement).hidden && (!q.has('out') || document.querySelector('.atlas__zone') !== null) && [...document.querySelectorAll<HTMLImageElement>('.atlas img')].every((i) => i.complete && (!i.classList.contains('is-fine') || getComputedStyle(i).opacity === '1')); };
const press = (label: string, n = 1): void => { for (let i = 0; i < n; i++) document.querySelector<HTMLElement>(`.atlas [aria-label="${label}"]`)?.click(); };
/** Points at the zone of the continent of that name, or at a sign of the map. */
const point = (what: string): void => { const el = [...document.querySelectorAll<HTMLElement>('.atlas__zone, .sig')].find((e) => !e.hidden && (e.innerText.replace(/\s+/g, ' ').startsWith(what) || e.getAttribute('aria-label') === what)); if (!el) return; const r = (el.querySelector('.sig__art') ?? el).getBoundingClientRect(), at = { bubbles: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 }; el.dispatchEvent(new PointerEvent('pointerenter', at)); (el.classList.contains('sig') ? el : document.querySelector('.win--atlas .win__body')!).dispatchEvent(new PointerEvent('pointermove', at)); };
const painted = (): boolean => { const c = document.querySelector<HTMLCanvasElement>('.mini__land canvas'); return (c?.getContext('2d')?.getImageData(c.width / 2, c.height / 2, 1, 1).data[3] ?? 0) > 0; };
export const MAP_SCENES: Record<string, Scene> = {
  /** &zoom=1 or 2: steps closer round where I stand; &out=1: the continent; &over=<name>: what is under the pointer. */
  frontmap: { freeze: 3600, before: ensureLand, done: settled, run(f, at, open) { stand(f); at(100, () => open('KeyM')); at(900, () => { if (q.has('me')) press('My position'); press('Zoom in', num('zoom', 0)); if (q.has('out')) press('Continent map'); }); at(3300, () => { if (q.has('over')) point(q.get('over')!); }); } },
  /** The HUD with the small round map; the picture waits until its ground is painted. */
  fronthud: { freeze: 5000, before: ensureLand, done: painted, run(f) { stand(f); } },
};
