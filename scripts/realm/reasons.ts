/**
 * How much of a country has a reason to go there. `npx tsx scripts/realm/reasons.ts [region ...]`
 * Walks the dry ground on a 60 m grid and asks two things of every step: how far is it to anything at all (a hub, a named
 * place, a camp, a thing, somebody with a name), and does any quest send one within 130 m of it.
 */
import { BOOKS, REGIONS, contSites, planOf, regionAt, waterAt, contSlope } from '@frontier/shared';
import { installRealLand } from '../../packages/server/src/world/land.ts';
installRealLand();
const only = process.argv.slice(2), P = (n: number): string => `${Math.round(n * 100)}%`.padStart(5);
console.log('region        km2  quests  areas/without a quest  something<100 m  <180 m  quest<130 m  median giver to goal');
for (const id of Object.keys(REGIONS) as (keyof typeof REGIONS)[]) {
  if (only.length && !only.includes(id)) continue;
  const book = BOOKS.find((b) => b.id === id), plan = book ? planOf(id) : null, spots: { x: number; z: number; r: number }[] = [], goals: { x: number; z: number; r: number }[] = [], away: number[] = [], wanted = new Set<string>();
  for (const s of contSites()) if (s.region === id && s.kind !== 'founding' && s.kind !== 'bridge') spots.push({ x: s.x, z: s.z, r: s.r });
  if (book && plan) {
    for (const p of plan.places.values()) spots.push({ x: p.outline.x, z: p.outline.z, r: p.hub ? p.outline.r : 35 });
    for (const t of plan.things) spots.push({ x: t.x, z: t.z, r: 0 });
    for (const s of plan.spawns) spots.push({ x: s.x, z: s.z, r: 0 });
    for (const t of Object.values(book.tales) as any[]) {
      if (t.kind === 'task') { /* counts as a reason as well */ }
      const g = plan.people.get(t.giver);
      for (const goal of t.goals as any[]) {
        const place = goal.area ? plan.places.get(goal.area) : null, who = goal.who ? plan.people.get(goal.who) : goal.t === 'talk' ? plan.people.get(t.ender) : null, at = place ? { x: place.outline.x, z: place.outline.z, r: place.hub ? 40 : place.outline.r } : who ? { ...who, r: 20 } : null;
        if (!at) continue;
        if (goal.area) wanted.add(goal.area);
        goals.push(at); if (g && goal.t !== 'talk') away.push(Math.hypot(at.x - g.x, at.z - g.z));
      }
    }
  }
  let n = 0, near = 0, mid = 0, asked = 0;
  for (let x = -5090; x < 5120; x += 60) for (let z = -5090; z < 5120; z += 60) {
    if (regionAt(x, z) !== id || waterAt(x, z) || contSlope(x, z, 4) > 0.9) continue;
    n++; let d = Infinity; for (const s of spots) d = Math.min(d, Math.hypot(s.x - x, s.z - z) - s.r);
    if (d < 100) near++; if (d < 180) mid++;
    if (goals.some((g) => Math.hypot(g.x - x, g.z - z) < g.r + 130)) asked++;
  }
  const areas = plan ? [...plan.places.values()].filter((p) => !p.hub) : [], idle = areas.filter((p) => !wanted.has(p.row.id)); away.sort((a, b) => a - b);
  console.log(`${id.padEnd(12)} ${(n * 0.0036).toFixed(1).padStart(4)}  ${String(book ? Object.keys(book.tales).length : 0).padStart(5)}  ${String(areas.length).padStart(4)}/${String(idle.length).padEnd(2)}                ${P(near / n)}          ${P(mid / n)}   ${P(asked / n)}        ${away.length ? `${Math.round(away[away.length >> 1]!)} m` : '-'}`);
}
