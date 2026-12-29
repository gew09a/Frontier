import { ENEMIES, type EnemyId } from '@frontier/shared';
import { FRONT_PLAN as plan, bordersOf, foeFor, homeOf, stretchOf, worksOf, type StretchId, type WireLine } from '@frontier/shared/frontline';
import { lineGround } from '../game/lineGround.ts';
import { showLine } from '../render/frontline/line.ts';

/**
 * A stretch of the line of the Vhar: ?mode=continent&world=frontline&line=shore.0|shore.2/4[&dug=0..4][&how=sally|open|burnt|ruin][&right=0&ahead=30&yaw=0][&men=0]. Without a border's name it is
 * the first one from the portal that has a road. Stands so many metres right of its gate and before it, looking at it. All others round the portal stand as on the first morning.
 */
let shown = false;
export function placeLine(s: URLSearchParams): { view(s: URLSearchParams): { x: number; z: number; yaw: number }; men(): { unit: string; x: number; z: number; yaw: number }[] } | null {
  if (!s.has('line')) return null;
  const home = homeOf(plan).id, fronts = bordersOf(plan).filter((b) => b.a === home || b.b === home), st = stretchOf(plan, s.get('line') as StretchId) ?? fronts[Number(s.get('line') || 0) % fronts.length]!.stretches.find((q) => q.road)!, held = st.a === home ? st.b : st.b === home ? st.a : st.b, step = Number(s.get('dug') ?? 4), how = s.get('how');
  const list: WireLine[] = fronts.filter((b) => b.id !== st.border).map((b) => ({ id: b.id, held: b.a === home ? b.b : b.a, step: 4 })); list.push({ id: st.border, held, step, ...(how === 'ruin' ? { ruin: true as const } : how ? { open: [[st.n, how as 'open'] as const] } : {}) });
  lineGround.set(list); if (!shown) { shown = true; showLine(lineGround); }
  const w = worksOf(st, held), g = w.gate, by = [plan.nodes.findIndex((n) => n.id === held)];
  return {
    view(q) { const c = Math.cos(g.yaw), n = Math.sin(g.yaw), right = Number(q.get('right') ?? 0), ahead = Number(q.get('ahead') ?? 34); return { x: g.x + c * right + n * ahead, z: g.z - n * right + c * ahead, yaw: g.yaw + Math.PI + (Number(q.get('yaw') ?? 0) * Math.PI) / 180 }; },
    men: () => (how === 'ruin' ? [] : bordersOf(plan).find((b) => b.id === st.border)!.stretches.filter((q) => Math.abs(q.n - st.n) < 2).flatMap((q) => worksOf(q, held).posts).filter((p) => p.from <= step && step <= (p.to ?? 4))).map((p, i) => ({ unit: ENEMIES[foeFor(p.squad === 'wall' || p.man % 5 === 3 ? 'shot' : p.man === 15 ? 'lead' : p.man === 16 || p.man === 0 ? 'heavy' : p.man === 4 ? 'beast' : 'foot', 12 + by.length, (i * 0.37) % 1) as EnemyId]!.id, x: p.x, z: p.z, yaw: p.yaw, ...(p.up !== undefined ? { up: p.up } : {}) })),
  };
}
