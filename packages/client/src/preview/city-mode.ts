import { installLand, landInstalled, regionAt } from '@frontier/shared';
import { BUILDINGS, layoutOf, newSettlement, planOf, setStage, type BuildingId, type Stage } from '@frontier/shared/settlements';
import { structureFeed } from '../render/env/continent/index.ts';
import { createSettlementScenery } from '../render/env/settlements/source.ts';
import { PRACTICE_LAND } from './practice-land.ts';

/**
 * A settlement on the continent, for pictures: `&city=<x>,<z>,<stage>[,<id>]` on any ?mode=continent page, `&works=1` for scaffolds,
 * `&bare=1` for one in which nobody has built anything. Then `x` and `z` are metres from its square, or `&stand=` names a spot:
 * gate0…, street0…, lane0…, quay, green, over (with a height), lot:<name>.
 */
export interface CitySpots { x: number; z: number; stand(name: string): { x: number; z: number; yaw: number } | null }
export function placeCity(q: URLSearchParams): CitySpots | null {
  const spec = q.get('city');
  if (!spec) return null;
  if (q.get('land') !== 'real' && !landInstalled()) installLand(PRACTICE_LAND);
  const [x, z, stage, id] = spec.split(',') as [string, string, string, string?], s = newSettlement({ id: id ?? 'preview', origin: 'site', x: Number(x), z: Number(z), yaw: 0, region: regionAt(Number(x), Number(z)) ?? 'hollowdown', name: 'Preview' });
  setStage(s, Number(stage) as Stage);
  const plan = planOf(s), free = new Set(plan.lots.map((l) => l.name)), built: { kind: BuildingId; lot: string }[] = [];
  if (!q.has('bare')) for (const b of Object.values(BUILDINGS)) {
    if (b.from > s.stage || (b.lot === 'shore' && !plan.shore)) continue;
    if (b.lot === 'green' || b.lot === 'ring') { built.push({ kind: b.id, lot: b.lot }); continue; }
    const lot = plan.lots.find((l) => free.has(l.name) && l.kind === b.lot && l.from <= s.stage);
    if (lot) { free.delete(lot.name); built.push({ kind: b.id, lot: lot.name }); }
  }
  s.built = built;
  if (q.has('works')) { const last = built.filter((b) => b.lot !== 'green' && b.lot !== 'ring').slice(-2); s.built = built.filter((b) => !last.includes(b)); s.works = last.map((b) => ({ ...b, left: 1, whole: 1 })); }
  const view = createSettlementScenery();
  view.set([s]);
  while (view.work(s.x, s.z, () => true)) { /* until it stands */ }
  structureFeed.add(view.source);
  const l = layoutOf(s);
  console.info(`city: ${l.structures.length} things, ${l.doors.length} doors`);
  const back = (x: number, z: number, yaw: number, d: number) => ({ x: x + Math.sin(yaw) * d, z: z + Math.cos(yaw) * d, yaw });
  return {
    ...plan.centre,
    stand(name) {
      const k = Number(name.match(/\d+$/)?.[0] ?? 0);
      if (name.startsWith('gate')) { const ring = [...plan.rings].reverse().find((r) => r.from <= s.stage), g = ring?.gates[k % ring.gates.length]; return g ? back(g.x, g.z, g.yaw + Math.PI, -17) : null; }
      if (name.startsWith('street') || name.startsWith('lane')) {
        const list = l.streets.filter((r) => (name.startsWith('street') ? r.kind === 'main' || r.kind === 'road' : r.kind === 'street' || r.kind === 'lane') && r.points.length > 8 && r.points[0] !== r.points[r.points.length - 1]), r = list[k % list.length];
        if (!r) return null;
        const i = Math.min(r.points.length - 1, Math.round(r.points.length * 0.6)), a = r.points[i]!, b = r.points[Math.max(0, i - 4)]!;
        return { x: a.x, z: a.z, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
      }
      if (name === 'quay' && plan.shore) { const m = plan.shore.line[1]!, e = plan.shore.line[plan.shore.line.length - 2]!, yaw = Math.atan2(e.x - m.x, e.z - m.z); return { x: m.x - plan.shore.ox * 4, z: m.z - plan.shore.oz * 4, yaw: yaw + 0.25 }; }
      if (name === 'over') return back(plan.centre.x, plan.centre.z, 2.7, -l.radius * 1.15);
      if (name.startsWith('lot:')) { const lot = plan.lots.find((q) => q.name === name.slice(4)); return lot ? back(lot.x, lot.z, lot.yaw + Math.PI + 0.5, -13) : null; }
      return { ...plan.greens.wake, yaw: Math.atan2(plan.greens.hearth.x - plan.greens.wake.x, plan.greens.hearth.z - plan.greens.wake.z) };
    },
  };
}
