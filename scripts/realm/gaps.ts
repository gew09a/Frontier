/**
 * Where no quest sends one, and which finds would change that. `npx tsx scripts/realm/gaps.ts <region> [how many]`
 * Takes the finds one after the other, always the one with the most ground nobody is sent to within 130 m, and says what
 * it is, where, who is nearest, and how much is covered from there on. `--draw`: the country in signs, `o` is ground without a reason.
 */
import { BOOKS, FINDS, contSlope, findsOf, holdDef, holdOfGoal, planOf, regionAt, waterAt } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
installRealLand();
const args = process.argv.slice(2), id = args[0]! as (typeof BOOKS)[number]['id'], most = Number(args.find((a) => /^\d+$/.test(a)) ?? 20), book = BOOKS.find((b) => b.id === id)!, plan = planOf(id), R = 130, STEP = 60;
type Goal = { x: number; z: number; r: number };
const goals: Goal[] = [], used = new Set<string>(), idle = new Set([...plan.places.values()].filter((p) => !p.hub).map((p) => p.row.id as string));
for (const t of Object.values(book.tales) as any[]) for (const g of t.goals as any[]) {
  if (g.t === 'find') { used.add(g.id); const f = FINDS[g.id as keyof typeof FINDS]; if (f) goals.push({ x: f.x, z: f.z, r: 0 }); continue; }
  const hold = holdDef(holdOfGoal(g) ?? ''); if (hold) { goals.push(hold); continue; }
  const place = g.area ? plan.places.get(g.area) : null, who = g.who ? plan.people.get(g.who) : g.t === 'talk' ? plan.people.get(t.ender) : null;
  if (g.area) idle.delete(g.area);
  if (place) goals.push({ x: place.outline.x, z: place.outline.z, r: place.hub ? 40 : place.outline.r }); else if (who) goals.push({ ...who, r: 20 });
}
const cells: { x: number; z: number }[] = []; let all = 0;
for (let x = -5090; x < 5120; x += STEP) for (let z = -5090; z < 5120; z += STEP) {
  if (regionAt(x, z) !== id || waterAt(x, z) || contSlope(x, z, 4) > 0.9) continue;
  all++; if (!goals.some((g) => Math.hypot(g.x - x, g.z - z) < g.r + R)) cells.push({ x, z });
}
const share = (): string => `${Math.round((1 - open.length / all) * 100)}%`, crew = [...plan.people.values()] as { x: number; z: number; id?: string }[], names = [...plan.people.keys()];
let open = cells;
console.log(`${id}: ${share()} of the ground has a quest near it. Areas without one: ${[...idle].join(', ') || 'none'}`);
if (args.includes('--draw')) for (let z = Math.min(...cells.map((c) => c.z)); z <= Math.max(...cells.map((c) => c.z)); z += STEP * 2) { let s = ''; for (let x = Math.min(...cells.map((c) => c.x)); x <= Math.max(...cells.map((c) => c.x)); x += STEP) s += cells.some((c) => c.x === x && (c.z === z || c.z === z + STEP)) ? 'o' : regionAt(x, z) === id ? '.' : ' '; console.log(s); }
const pool = findsOf(id).filter((f) => !used.has(f.id));
if (!pool.length) { console.log('There are no finds here, or none left.'); process.exit(0); }
for (let i = 0; i < most && open.length; i++) {
  const gain = (f: { x: number; z: number }): number => open.reduce((n, c) => n + (Math.hypot(c.x - f.x, c.z - f.z) < R ? 1 : 0), 0), best = pool.reduce((a, f) => (gain(f) > gain(a) ? f : a));
  const g = gain(best); if (g < 3) break;
  open = open.filter((c) => Math.hypot(c.x - best.x, c.z - best.z) >= R);
  const near = names.map((n, k) => ({ n: n.replace(`${id}:`, ''), d: Math.hypot(crew[k]!.x - best.x, crew[k]!.z - best.z) })).sort((a, b) => a.d - b.d).slice(0, 4).map((p) => `${p.n} ${Math.round(p.d)}`).join(', ');
  console.log(`${best.id.split(':')[2]!.padEnd(12)} +${String(g).padStart(2)} ${share()} L${best.level} (${Math.round(best.x)}, ${Math.round(best.z)}) ${best.name} | ${near}`);
}
process.exit(0);
