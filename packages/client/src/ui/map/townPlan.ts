import { FOOTPRINTS, contHeight, waterAt, type WireTown } from '@frontier/shared';
import { BUILDINGS, halfOf, type BuildingId, type TownLayout } from '@frontier/shared/settlements';
import { townGround } from '../../game/townGround.ts';
import { div, h } from '../dom.ts';

/** One settlement as a surveyor would draw it: the lie of the land, streets, every house, and what stands where. */
export interface TownPlanSheet {
  readonly el: HTMLElement;
  draw(t: WireTown): void;
  /** Lots one may choose between, and the chosen one. */
  offer(lots: readonly string[], chosen: string | null, choose: (lot: string) => void): void;
  me(x: number, z: number, yaw: number, inside: boolean): void;
}
const NS = 'http://www.w3.org/2000/svg', SAMPLES = 116;
const svg = (tag: string, parent: Element, at: Record<string, string | number>): SVGElement => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(at)) e.setAttribute(k, String(v)); parent.appendChild(e); return e; };
const WALLS: ReadonlySet<string> = new Set(['palisade', 'stone_wall', 'round_tower', 'stone_gate', 'wooden_gate', 'palisade_gate']);
const WATERSIDE: ReadonlySet<string> = new Set(['jetty', 'quay', 'bridge', 'plank_bridge', 'boat']);
/** Smaller than this it is a barrel, and nobody draws barrels. */
const LEAST_M = 1.5;

export function createTownPlan(parent: Element, px: number): TownPlanSheet {
  const el = div('plan', parent);
  el.style.width = el.style.height = `${px}px`;
  const ground = h('canvas', 'plan__ground', el, { width: SAMPLES, height: SAMPLES }), sheet = document.createElementNS(NS, 'svg');
  sheet.setAttribute('class', 'plan__sheet');
  el.appendChild(sheet);
  const names = div('plan__names', el), mine = div('plan__me', el);
  let shown: TownLayout | null = null, cx = 0, cz = 0, r = 60, lots: SVGElement | null = null, works = '';
  const toX = (x: number): number => ((x - cx) / (2 * r) + 0.5) * px, toY = (z: number): number => ((z - cz) / (2 * r) + 0.5) * px;

  /** Water, and hills by a light from the north-west, on parchment. */
  const drawGround = (): void => {
    const g = ground.getContext('2d'), step = (2 * r) / SAMPLES;
    if (!g) return;
    const img = g.createImageData(SAMPLES, SAMPLES), high = new Float32Array((SAMPLES + 1) ** 2);
    for (let j = 0; j <= SAMPLES; j++) for (let i = 0; i <= SAMPLES; i++) high[j * (SAMPLES + 1) + i] = contHeight(cx - r + i * step, cz - r + j * step);
    for (let j = 0; j < SAMPLES; j++) for (let i = 0; i < SAMPLES; i++) {
      const k = j * (SAMPLES + 1) + i, y = high[k]!, dx = (high[k + 1]! - y) / step, dz = (high[k + SAMPLES + 1]! - y) / step, w = waterAt(cx - r + (i + 0.5) * step, cz - r + (j + 0.5) * step);
      const light = Math.max(-1, Math.min(1, (dx + dz) * -1.5)) * 26, line = Math.floor(y / 2) !== Math.floor((y + (Math.abs(dx) + Math.abs(dz)) * step) / 2) ? -13 : 0, grain = Math.sin(i * 12.9898 + j * 78.233) * 4;
      const c = w ? [118 - Math.min(26, w.depth * 9), 146 - Math.min(22, w.depth * 8), 146] : [214 + light + line + grain, 197 + light + line + grain, 154 + light * 0.8 + line + grain];
      img.data.set([c[0]!, c[1]!, c[2]!, 255], (j * SAMPLES + i) * 4);
    }
    g.putImageData(img, 0, 0);
  };

  const drawTown = (t: WireTown, l: TownLayout): void => {
    sheet.replaceChildren(); names.replaceChildren();
    sheet.setAttribute('viewBox', `${cx - r} ${cz - r} ${2 * r} ${2 * r}`);
    const under = svg('g', sheet, {}), over = svg('g', sheet, {}), line = (p: readonly { x: number; z: number }[]): string => `M${p.map((q) => `${q.x.toFixed(1)} ${q.z.toFixed(1)}`).join('L')}`;
    if (l.stage >= 3) svg('path', under, { d: `${line(l.plan.square.rim)}Z`, class: 'plan__square' });
    for (const s of l.streets) svg('path', under, { d: line(s.points), class: 'plan__verge', 'stroke-width': s.half * 2 + 1.3 });
    for (const s of l.streets) svg('path', under, { d: line(s.points), class: `plan__street is-${s.paved}`, 'stroke-width': s.half * 2 });
    for (const s of l.town?.strips ?? []) svg('path', under, { d: line(s.points), class: 'plan__strip', 'stroke-width': s.half * 2 - 0.4 });
    for (const s of l.structures) {
      // Beds, corn and washing: a plan shows what one would bump into, and the field as a whole.
      if (FOOTPRINTS[s.kind].k === 'none' && s.kind !== 'garden') continue;
      const { hx, hz } = halfOf(s.kind);
      if (Math.max(hx, hz) * s.s < LEAST_M) continue;
      const wall = WALLS.has(s.kind), water = WATERSIDE.has(s.kind), low = !wall && !water && Math.min(hx, hz) < 1.2, a = (-s.yaw * 180) / Math.PI;
      if (low) continue;
      const g = svg('g', over, { transform: `translate(${s.x.toFixed(1)} ${s.z.toFixed(1)}) rotate(${a.toFixed(1)}) scale(${s.s})`, class: wall ? 'plan__wall' : water ? 'plan__water' : s.kind.startsWith('field') || s.kind === 'garden' ? 'plan__field' : 'plan__house' });
      svg('rect', g, { x: -hx, y: -Math.max(hz, wall ? 0.7 : 0), width: hx * 2, height: Math.max(hz, wall ? 0.7 : 0) * 2 });
      // The ridge of the roof runs along the longer side.
      if (!wall && !water && Math.min(hx, hz) > 2) svg('path', g, { d: hx >= hz ? `M${-hx * 0.8} 0H${hx * 0.8}` : `M0 ${-hz * 0.8}V${hz * 0.8}`, class: 'plan__ridge' });
    }
    const label = (id: BuildingId, lot: string, cls: string): void => {
      const at = l.fronts.get(id) ?? l.plan.lots.find((q) => q.name === lot);
      if (!at || BUILDINGS[id].lot === 'ring') return;
      const n = div(`plan__name ${cls}`, names, BUILDINGS[id].name);
      n.style.transform = `translate(${toX(at.x).toFixed(1)}px,${toY(at.z).toFixed(1)}px) translate(-50%,2px)`;
    };
    for (const b of t.built) if (b.kind !== 'well') label(b.kind, b.lot, b.harmed ? 'is-harmed' : b.shut ? 'is-shut' : '');
    for (const b of t.works) label(b.kind, b.lot, 'is-works');
    lots = svg('g', sheet, {});
  };

  return {
    el,
    draw(t) {
      const l = townGround.layoutOf(t.id), key = `${t.id}${t.works.map((w) => w.kind).join()}`;
      el.classList.toggle('is-blank', !l);
      if (!l) { if (shown) { shown = null; sheet.replaceChildren(); names.replaceChildren(); ground.getContext('2d')?.clearRect(0, 0, SAMPLES, SAMPLES); } return; }
      if (l === shown && key === works) return;
      const again = shown?.plan === l.plan && shown.radius === l.radius;
      shown = l; works = key;
      ({ x: cx, z: cz } = l.plan.centre);
      r = Math.max(46, l.radius + 14);
      if (!again) drawGround();
      drawTown(t, l);
    },
    offer(list, chosen, choose) {
      if (!lots || !shown) return;
      lots.replaceChildren();
      const on = new Set(list);
      for (const l of shown.plan.lots) {
        if (!on.has(l.name)) continue;
        const g = svg('rect', lots, { x: -l.hx, y: -l.hz, width: l.hx * 2, height: l.hz * 2, transform: `translate(${l.x.toFixed(1)} ${l.z.toFixed(1)}) rotate(${((-l.yaw * 180) / Math.PI).toFixed(1)})`, class: `plan__lot ${l.name === chosen ? 'is-chosen' : ''}` });
        g.addEventListener('click', () => choose(l.name));
      }
    },
    me(x, z, yaw, inside) {
      mine.hidden = !inside || !shown;
      if (!mine.hidden) mine.style.transform = `translate(${toX(x).toFixed(1)}px,${toY(z).toFixed(1)}px) rotate(${(180 - (yaw * 180) / Math.PI).toFixed(0)}deg)`;
    },
  };
}
