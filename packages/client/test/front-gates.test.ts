import { expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { frontierWorld?: string }).frontierWorld = 'frontline'; });
import { installLand, PEOPLE, type Land } from '@frontier/shared';
import { FRONT_HOME, FRONT_PLAN, behindWall, frontNow, ringAt } from '@frontier/shared/frontline';
import { byGate } from '../src/ui/frontline/gates.ts';

/** Whoever goes where the arrow points comes home through a gate, and out again, and stands before no palisade. */
/** The files are read by server code, which the client must not be compiled against. */
const { readLand } = await import(/* @vite-ignore */ new URL('../../server/src/world/land.ts', import.meta.url).href) as { readLand(dir: URL): Land };
installLand(readLand(new URL('../../shared/assets/frontline/', import.meta.url)));
const node = { ...frontNow().nodes[FRONT_HOME.id]!, plots: { board: 1, shrine: 1, palisade: 1 } }, nodes = new Map([[FRONT_HOME.id, node]]), P = (id: string) => { const p = PEOPLE[id as keyof typeof PEOPLE]!; return { x: p.x, z: p.z }; };
function walk(from: { x: number; z: number }, to: { x: number; z: number }): { through: number; left: number } {
  const at = { ...from }, { gates } = ringAt(FRONT_HOME); let through = 0;
  for (let k = 0; k < 4000 && Math.hypot(to.x - at.x, to.z - at.z) > 1; k++) {
    const g = byGate(nodes, at, to) ?? to, l = Math.hypot(g.x - at.x, g.z - at.z) || 1, was = behindWall(FRONT_HOME, at), step = Math.min(0.5, l); at.x += ((g.x - at.x) / l) * step; at.z += ((g.z - at.z) / l) * step;
    if (behindWall(FRONT_HOME, at) !== was) { through++; const off = Math.min(...gates.map((q) => Math.hypot(q.x - at.x, q.z - at.z))); expect(off, `through the wall at ${at.x.toFixed(0)}, ${at.z.toFixed(0)}`).toBeLessThan(3.4); }
  }
  return { through, left: Math.hypot(to.x - at.x, to.z - at.z) };
}
it('leads home through a gate from every side, and out again', () => {
  const inside = ['shore:hanna', 'front:healer', 'front:captain', 'front:smith'].map(P).filter((p) => behindWall(FRONT_HOME, p)); expect(inside.length).toBeGreaterThan(1);
  for (const to of inside) for (let a = 0; a < 8; a++) { const out = { x: FRONT_HOME.x + Math.sin(a * 0.785) * 170, z: FRONT_HOME.z + Math.cos(a * 0.785) * 170 }; for (const [u, v] of [[out, to], [to, out]] as const) { const r = walk(u, v); expect(r.left).toBeLessThan(1.1); expect(r.through).toBe(1); } }
});
it('walks round it when it lies between', () => {
  for (let a = 0; a < 8; a++) { const at = (k: number) => ({ x: FRONT_HOME.x + Math.sin(k * 0.785) * 150, z: FRONT_HOME.z + Math.cos(k * 0.785) * 150 }), r = walk(at(a), at(a + 4)); expect(r.left).toBeLessThan(1.1); expect(r.through).toBe(0); }
});
it('goes straight on where no wall stands, and between two who are both within', () => {
  const [a, b] = [P('shore:hanna'), P('front:healer')], out = { x: FRONT_HOME.x, z: FRONT_HOME.z + 170 };
  expect(byGate(nodes, a, b)).toBeNull(); expect(byGate(new Map([[FRONT_HOME.id, { ...node, plots: {} }]]), out, a)).toBeNull(); expect(byGate(nodes, { x: FRONT_PLAN.nodes[5]!.x, z: FRONT_PLAN.nodes[5]!.z }, a)).toBeNull();
});
