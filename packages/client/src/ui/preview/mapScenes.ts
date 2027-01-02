import { TALES, ZONES, goalCountOf, type ClassId, type WireTale } from '@frontier/shared';
import { NO_CRAFTS, OPEN_TRADES, cutsFor, madeItem, materialOf, patternOf } from '@frontier/shared/crafts';
import { FRONT_PLAN, crudeKit, newWar, wireConvoys, wireLands, wireNode, wirePickets, type NodeId, type War } from '@frontier/shared/frontline';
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
function stand(f: Fake, x = 330, z = -1480): void {
  f.player((q.get('class') as ClassId | null) ?? 'warrior', 14);
  const w = war(), at = performance.now(), front: FrontView = { nodes: new Map(FRONT_PLAN.nodes.map((d) => [d.id, { ...wireNode(FRONT_PLAN, w, d.id), at }])), lands: wireLands(w), convoys: wireConvoys(w), convoysAt: at, pickets: new Map(wirePickets(FRONT_PLAN, w).map((p) => [p.id, p])), mine: new Map() };
  Object.assign(f.state, { zone: 'continent', zoneDef: ZONES.continent, world: null, finds: new Map(), war: { holds: new Map(), marches: [], marchesAt: 0 }, front, great: [], ownCamp: null, trouble: [] });
  f.stand(num('x', x), num('z', z), num('yaw', 2.2));
}
const settled = (): boolean => { const w = document.querySelector('.atlas__wait'); return w !== null && (w as HTMLElement).hidden && (!q.has('out') || document.querySelector('.atlas__zone') !== null) && [...document.querySelectorAll<HTMLImageElement>('.atlas img')].every((i) => i.complete && (!i.classList.contains('is-fine') || getComputedStyle(i).opacity === '1')); };
const press = (label: string, n = 1): void => { for (let i = 0; i < n; i++) document.querySelector<HTMLElement>(`.atlas [aria-label="${label}"]`)?.click(); };
/** Points at the zone of the continent of that name, or at a sign of the map. */
const point = (what: string): void => { const el = [...document.querySelectorAll<HTMLElement>('.atlas__zone, .sig')].find((e) => !e.hidden && (e.innerText.replace(/\s+/g, ' ').startsWith(what) || e.getAttribute('aria-label') === what)); if (!el) return; const r = (el.querySelector('.sig__art') ?? el).getBoundingClientRect(), at = { bubbles: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 }; el.dispatchEvent(new PointerEvent('pointerenter', at)); (el.classList.contains('sig') ? el : document.querySelector('.win--atlas .win__body')!).dispatchEvent(new PointerEvent('pointermove', at)); };
const painted = (): boolean => { const c = document.querySelector<HTMLCanvasElement>('.mini__land canvas'); return (c?.getContext('2d')?.getImageData(c.width / 2, c.height / 2, 1, 1).data[3] ?? 0) > 0; };
/** So far with each of its goals: a share of it, 1 for done. */
const going = (f: Fake, id: string, share: readonly number[], status: 'active' | 'ready' = 'active', off = 60): WireTale => { const d = TALES[`tale:shore:${id}`]!, me = f.state.me!; return { id: d.id, status, parts: d.goals.map((g, i) => Math.floor(goalCountOf(g) * (share[i] ?? 0))), goals: d.goals.map((_, i) => ({ g: i, x: me.x + off, z: me.z - off / 2 + i * 20, r: 8 })) }; };
export const MAP_SCENES: Record<string, Scene> = {
  /** The crafting window as somebody sees it in his first minutes: &goods=wreck_oak:4,strand_iron:2 &parts=4,2 (how far the smith's quest is; none: without it) &pick=<pattern> &done=1 (just made) &tab=All recipes */
  frontcraft: { freeze: 5000, before: ensureLand, run(f, at) {
    stand(f, -175.5, -854.6); let n = 0; const cls = f.state.classId!, kit = crudeKit(cls, () => `k${n++}`), parts = q.get('parts')?.split(',').map(Number);
    f.state.inv = { ...f.state.inv!, goods: Object.fromEntries((q.get('goods') ?? 'wreck_oak:4,strand_iron:2').split(',').filter(Boolean).map((g) => [g.split(':')[0]!, Number(g.split(':')[1])])) }; f.dress([...kit.bag], kit.gear); f.state.self.combat = false;
    f.state.crafts = { ...NO_CRAFTS, now: OPEN_TRADES }; if (parts) f.state.tales = { ...f.state.tales, log: [{ id: 'tale:shore:first', status: 'active', parts, goals: parts.map((_, g) => ({ g, x: -120, z: -890, r: 8 })) }] };
    const npc = f.person('object', 'station', 'Crafting Bench', 1, 1.4, { station: 'smith' }).id;
    at(100, () => { f.bus.emit({ e: 'local:tales' }); f.bus.emit({ e: 'local:inventory' }); }); at(3000, () => f.bus.emit({ e: 'local:workshop', npc, trade: 'smith' }));
    at(3600, () => document.querySelector<HTMLElement>(`.wb [data-pattern="${q.get('pick') ?? ''}"]`)?.click()); if (q.get('tab')) at(3900, () => [...document.querySelectorAll<HTMLElement>('.craft__tabRow .pick')].find((b) => b.textContent === q.get('tab'))?.click());
    if (q.get('done')) at(4200, () => { const arm = patternOf({ warrior: 'woodwright:axe', mage: 'woodwright:staff', ranger: 'woodwright:bow' }[cls])!, m = materialOf('wreck_oak')!, item = madeItem(arm, m, cutsFor(arm, cls)[0]!.id, m.needs, 'Rowan', 'made1'); f.dress([...f.state.inv!.bag, item], f.state.inv!.gear); f.bus.emit({ e: 'crafted', item } as never); });
  } },
  /** The quests in the corner of the screen: &n=5, &follow=1 */
  frontquests: { freeze: 5000, before: ensureLand, done: painted, run(f, at) {
    stand(f, -176, -856); const all = [going(f, 'bed', [0.5, 1, 0]), going(f, 'first', [0.5, 0.5, 0, 0], 'active', 40), going(f, 'pot', [1], 'ready', 90), going(f, 'kerf', [0], 'active', 150), going(f, 'saws', [0.5], 'active', 170)].slice(0, num('n', 4));
    at(100, () => { f.state.tales = { ...f.state.tales, log: all }; f.bus.emit({ e: 'local:tales' }); });
    at(600, () => document.querySelectorAll<HTMLElement>('.tracker .quest')[num('follow', 1)]?.click());
  } },
  /** &zoom=1 or 2: steps closer round where I stand; &out=1: the continent; &over=<name>: what is under the pointer. */
  frontmap: { freeze: 3600, before: ensureLand, done: settled, run(f, at, open) { stand(f); at(100, () => open('KeyM')); at(900, () => { if (q.has('me')) press('My position'); press('Zoom in', num('zoom', 0)); if (q.has('out')) press('Continent map'); }); at(3300, () => { if (q.has('over')) point(q.get('over')!); }); } },
  /** The HUD with the small round map; the picture waits until its ground is painted. */
  fronthud: { freeze: 5000, before: ensureLand, done: painted, run(f) { stand(f); } },
};
