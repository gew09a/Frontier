import { expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { frontierWorld?: string }).frontierWorld = 'frontline'; });
import { installLand, PEOPLE, PLACES, type Land } from '@frontier/shared';
import { CRAFT_NODES } from '@frontier/shared/crafts';
import { FRONT_HOME, FRONT_PLAN, behindWall, frontNow, ringAt } from '@frontier/shared/frontline';
import { byGate } from '../src/ui/frontline/gates.ts';
import { aldermarkGround } from '../src/ui/logic/route/grounds.ts';
import { createGuide } from '../src/ui/logic/route/guide.ts';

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

/** One for all of them, as a page has: with the zones round the coast it takes some fifty megabytes. */
let sheet: ReturnType<typeof aldermarkGround> | null = null;
/** As the page does it (ui/tracking.ts): the way over the land knows no palisade, and its road runs right through the camp. */
function led(from: { x: number; z: number }, to: { x: number; z: number }): { gone: number; through: number; left: number } {
  const guide = createGuide(sheet ??= aldermarkGround()), me = { x: from.x, z: from.z, mode: 0 }; let now = 1000, gone = 0, through = 0;
  for (let k = 0; k < 6000 && Math.hypot(to.x - me.x, to.z - me.z) > 3; k++) {
    now += 80; guide.work(50, now); const l = guide.lead('t', me as never, 1, to, now); if (!guide.way('t')) continue; const g = byGate(nodes, me, to, l) ?? l, d = Math.hypot(g.x - me.x, g.z - me.z) || 1, was = behindWall(FRONT_HOME, me), step = Math.min(0.6, d);
    me.x += ((g.x - me.x) / d) * step; me.z += ((g.z - me.z) / d) * step; gone += step; if (behindWall(FRONT_HOME, me) !== was) through++;
  }
  return { gone: Math.round(gone), through, left: Math.round(Math.hypot(to.x - me.x, to.z - me.z)) };
}
/** Five spots round the camp, one on every side of it where there is land: metres east and south of it. */
const ROUND = [[-250, -60], [-60, -290], [230, -250], [60, 290], [330, 80]].map(([x, z]) => ({ x: FRONT_HOME.x + x!, z: FRONT_HOME.z + z! }));
it('does not lead in circles round the camp, whatever the road says', () => {
  const rise = PLACES['front:shore.0_hill' as keyof typeof PLACES]!, homes = ['front:scout', 'shore:hamo', 'front:smith', 'shore:rufus'].map(P), all = [rise, ...ROUND], bad: string[] = [];
  for (const h of homes) for (const o of all) for (const [a, b] of [[h, o], [o, h]] as const) { const r = led(a, b), air = Math.hypot(a.x - b.x, a.z - b.z); if (r.left > 3 || r.through > 1 || r.gone > air * 1.5 + /* once along the wall to the gate */ 160) bad.push(`${Math.round(a.x)},${Math.round(a.z)} to ${Math.round(b.x)},${Math.round(b.z)}: ${r.gone} m for ${Math.round(air)}, ${r.through} times through the wall, ${r.left} left`); }
  expect(bad).toEqual([]);
}, 200_000);

it('nor from one trunk to the next with the camp between them', () => {
  const round = CRAFT_NODES.filter((n) => /wreck_oak|strand_iron|red_flax/.test(n.id) && Math.hypot(n.x - FRONT_HOME.x, n.z - FRONT_HOME.z) < 260).map(({ x, z }) => ({ x, z })), herd = ROUND[3]!, bad: string[] = [];
  for (const a of [herd, ...round]) for (const b of round) { const air = Math.hypot(a.x - b.x, a.z - b.z); if (air < 90) continue; const r = led(a, b); if (r.left > 3 || r.through > 0 || r.gone > air * 1.5 + 120) bad.push(`${Math.round(a.x)},${Math.round(a.z)} to ${Math.round(b.x)},${Math.round(b.z)}: ${r.gone} m for ${Math.round(air)}, ${r.through} times through the wall, ${r.left} left`); }
  expect(bad).toEqual([]);
}, 400_000);
